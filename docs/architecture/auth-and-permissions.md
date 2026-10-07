# Auth And Permissions

## Auth Flow
Session is created in `src/app/api/session/route.ts` when `POST` calls `parseLoginInput()` from `src/lib/validation/authSchemas.ts`, then `authService.login()` in `src/services/authService.ts`, then `writeSessionCookie()` in `src/lib/auth/session.ts`.

Session is resolved on server pages in `src/app/page.tsx` and `src/app/orders/[orderId]/page.tsx` by calling `getOptionalActor()` from `src/lib/auth/session.ts`. If the actor is missing, those files call `redirect("/login")` before any dashboard or order data loads.

Protected API routes verify session with `requireActor()` in `src/lib/auth/session.ts` before reaching business logic. Examples:
- `src/app/api/orders/route.ts`
- `src/app/api/orders/[orderId]/cancel/route.ts`
- `src/app/api/orders/[orderId]/fulfillment/route.ts`
- `src/app/api/coupons/route.ts`
- `src/app/api/refunds/[refundId]/approve/route.ts`

**Correction:** `src/app/api/coupons/route.ts` belongs on this list only for `POST` (`:26-36`). Its `GET` handler (`:17-24`) never calls `requireActor()`, so anyone can list coupons without signing in (finding F2 in [README.md](README.md#verified-findings)).

## Authorization Boundary
Authorization is centralized in `src/lib/auth/authorize.ts`.

That file owns:
- `assertHasAction()` for coarse-grained action checks
- `canReadOrder()` and `assertCanReadOrder()` for resource-level order access
- `assertCanRequestRefund()`
- `assertCanApproveRefund()`
- `assertCanExecuteRefund()`
- `assertCanManageCoupons()`
- `assertCanCreateOrders()`
- `assertCanCancelOrders()`
- `assertCanUpdateFulfillment()`

The role matrix itself lives in `src/lib/auth/permissions.ts` via `rolePermissions` and `hasAction()`.

## Role Matrix
- `ADMIN`
  Can do everything in `src/lib/auth/permissions.ts`.
- `OPERATIONS`
  Can create/read/cancel orders and manage coupons.
- `SUPPORT`
  Can create/read orders and request refunds.
- `WAREHOUSE`
  Can read orders and move fulfillment states.
- `FINANCE`
  Can read orders and approve/execute refunds.
- `CUSTOMER`
  Can read only their own orders and request refunds only for their own orders.

**Clarification:** `SUPPORT` and `ADMIN` can request a refund for *any* order. The ownership check in `assertCanRequestRefund()` only applies when `actor.role === "CUSTOMER"` (`src/lib/auth/authorize.ts:38-48`). No demo account has the `SUPPORT` role (finding F13).

## Where Permissions Actually Fire
- Order read access:
  `src/services/orderService.ts` calls `assertCanReadOrder()` in `getOrder()`.
- Order creation:
  `src/services/orderService.ts` calls `assertCanCreateOrders()` in `createOrder()`.
- Order cancellation:
  `src/services/orderService.ts` calls `assertCanCancelOrders()` in `cancelOrder()`.
- Coupon creation:
  `src/services/couponService.ts` calls `assertCanManageCoupons()` in `createCoupon()`.
- Fulfillment updates:
  `src/services/fulfillmentService.ts` calls `assertCanUpdateFulfillment()` before `assertValidFulfillmentTransition()`.
- Refund request:
  `src/services/refundService.ts` calls `assertCanRequestRefund()` in `requestRefund()`.
- Refund approval:
  `src/services/refundService.ts` calls `assertCanApproveRefund()` in `approveRefund()`.
- Refund execution:
  `src/services/refundService.ts` calls `assertCanExecuteRefund()` in `executeRefund()`.

## Why The Checks Live In Services Instead Of UI
Buttons are hidden in client components like `src/components/orders/OrderActionPanel.tsx` and `src/components/coupons/CouponPanel.tsx`, but those checks are presentational only. The real enforcement is still in the services above. That means a direct API call to `src/app/api/refunds/[refundId]/approve/route.ts` still fails if the actor does not have finance-level permissions.

## Ownership And Data Isolation
The app is not multi-tenant, but it still demonstrates explicit ownership isolation.

Example:
- `src/services/orderService.ts` - `listOrders()` returns all orders for internal roles, but filters through `canReadOrder()` for `CUSTOMER`.
- `src/lib/auth/authorize.ts` - `canReadOrder()` compares `actor.id` against `order.customerId`.
- `src/services/refundService.ts` - `listRefunds()` filters refund visibility for customers by resolving the parent order and checking `order.customerId`.

This is backed by `src/tests/data-isolation.test.ts`, which asserts that Alex only sees `ORD-1001`.

## What Would Change To Add Multi-Tenancy Later
The code does not currently include `tenantId`, but the seam is deliberate.

To add multi-tenancy:
- Add `tenantId` to the relevant types in `src/domain/models.ts`: `User`, `Coupon`, `Order`, `Refund`, `AuditLog`.
- Extend the session actor in `src/lib/auth/session.ts` and `src/services/authService.ts` to carry `tenantId`.
- Require repository methods in `src/repositories/*.ts` to accept `tenantId` and filter on it.
- Add tenant-aware checks to `src/lib/auth/authorize.ts`.
- Update `src/services/dashboardService.ts`, `src/services/orderService.ts`, and `src/services/refundService.ts` to pass tenant scope into all repository calls.

That would preserve the same architectural shape while turning ownership scoping into tenant scoping.

## Role x Action Matrix (exact)
Copied from `rolePermissions` in `src/lib/auth/permissions.ts:28-35`. `Y` means the role has the action.

| Action | ADMIN | OPERATIONS | SUPPORT | WAREHOUSE | FINANCE | CUSTOMER |
| --- | :-: | :-: | :-: | :-: | :-: | :-: |
| `orders:create` | Y | Y | Y | | | |
| `orders:read:all` | Y | Y | Y | Y | Y | |
| `orders:read:own` | Y | | | | | Y |
| `orders:cancel` | Y | Y | | | | |
| `coupons:manage` | Y | Y | | | | |
| `fulfillment:update` | Y | | | Y | | |
| `refunds:request` | Y | | Y | | | Y |
| `refunds:approve` | Y | | | | Y | |
| `refunds:execute` | Y | | | | Y | |

`hasAction()` is a plain `includes()` lookup (`src/lib/auth/permissions.ts:37-40`). `ADMIN: [...actions]` copies the whole list, so a new action is automatically granted to ADMIN (`:29`).

Every action in the table is checked somewhere (by reading):

| Action | Checked by | Called from |
| --- | --- | --- |
| `orders:create` | `assertCanCreateOrders()` `authorize.ts:62-64` | `orderService.createOrder()` `orderService.ts:103` |
| `orders:read:all` | `canReadOrder()` `authorize.ts:24`, `assertCanViewRefund()` `authorize.ts:75` | `getOrder()`, `listOrders()`, `fulfillmentService.transition()`, `approveRefund()` |
| `orders:read:own` | `canReadOrder()` `authorize.ts:29` | same as above |
| `orders:cancel` | `assertCanCancelOrders()` `authorize.ts:66-68` | `cancelOrder()` `orderService.ts:162` |
| `coupons:manage` | `assertCanManageCoupons()` `authorize.ts:58-60` | `createCoupon()` `couponService.ts:37` |
| `fulfillment:update` | `assertCanUpdateFulfillment()` `authorize.ts:70-72` | `transition()` `fulfillmentService.ts:55` |
| `refunds:request` | `assertCanRequestRefund()` `authorize.ts:38-48` | `requestRefund()` `refundService.ts:58` |
| `refunds:approve` | `assertCanApproveRefund()` `authorize.ts:50-52` | `approveRefund()` `refundService.ts:93` |
| `refunds:execute` | `assertCanExecuteRefund()` `authorize.ts:54-56` | `executeRefund()` `refundService.ts:128` |

## Route-By-Route Gate Table
"Auth" is the route-level check. "Service gate" is the first permission check inside the service. "Other guards" are the business checks that can also stop the request. Status codes come from `src/lib/errors.ts:31-59` via `handleRouteError()` in `src/lib/http/api.ts:28-57`.

| Method and path | Handler | Auth | Body parser | Service gate | Other guards (status) | Success |
| --- | --- | --- | --- | --- | --- | --- |
| `POST /api/session` | `src/app/api/session/route.ts:19-32` | none (login) | `parseLoginInput` | none | wrong email or password (401) | 200 `{ actor }` + cookie |
| `DELETE /api/session` | `src/app/api/session/route.ts:34-44` | none | none | none | none; works when signed out too | 200 `{ signedOut: true }` |
| `GET /api/orders` | `src/app/api/orders/route.ts:17-26` | `requireActor` | none | none; customers filtered by `canReadOrder` | none | 200 `{ orders }` |
| `POST /api/orders` | `src/app/api/orders/route.ts:28-38` | `requireActor` | `parseCreateOrderInput` | `orders:create` | customer must exist and be CUSTOMER (400); products exist (400); coupon checks (400/409) | 201 `{ order }` |
| `GET /api/orders/[orderId]` | `src/app/api/orders/[orderId]/route.ts:16-31` | `requireActor` | none | `canReadOrder` (403) | missing order (404) | 200 `{ order }` |
| `POST /api/orders/[orderId]/cancel` | `src/app/api/orders/[orderId]/cancel/route.ts:16-31` | `requireActor` | none (body ignored) | `orders:cancel` | missing (404); SHIPPED or DELIVERED (409) | 200 `{ order }` |
| `POST /api/orders/[orderId]/fulfillment` | `src/app/api/orders/[orderId]/fulfillment/route.ts:17-33` | `requireActor` | `parseFulfillmentInput` | `fulfillment:update`, then `canReadOrder` | missing (404); illegal move (409) | 200 `{ order }` |
| `POST /api/orders/[orderId]/refunds` | `src/app/api/orders/[orderId]/refunds/route.ts:17-33` | `requireActor` | `parseCreateRefundInput` | `refunds:request` (+ ownership for CUSTOMER) | missing order (404, checked *before* the role); payment not captured (409); amount over balance (400) | 201 `{ refund }` |
| `POST /api/refunds/[refundId]/approve` | `src/app/api/refunds/[refundId]/approve/route.ts:16-31` | `requireActor` | none | `refunds:approve` | missing (404); not REQUESTED (409); `assertCanViewRefund` (403) | 200 `{ refund }` |
| `POST /api/refunds/[refundId]/execute` | `src/app/api/refunds/[refundId]/execute/route.ts:16-31` | `requireActor` | none | `refunds:execute` | missing (404); not APPROVED (409); amount over balance (409) | 200 `{ refund }` |
| `GET /api/coupons` | `src/app/api/coupons/route.ts:17-24` | **none** | none | none | none | 200 `{ coupons }` |
| `POST /api/coupons` | `src/app/api/coupons/route.ts:26-36` | `requireActor` | `parseCreateCouponInput` | `coupons:manage` | duplicate code (409); PERCENT above 90 (400) | 201 `{ coupon }` |

Any POST with a body that is not valid JSON returns `500` instead of `400` (finding F1).

### Order of checks matters
- In `requestRefund()` the order is loaded first (`src/services/refundService.ts:57`), then the role is checked (`:58`). A WAREHOUSE user asking for a refund on a made-up order id gets `404`, not `403`. That tells a caller which ids exist. For a single-merchant demo this is minor (by reading).
- In `approveRefund()` and `executeRefund()` the role check runs first (`:93`, `:128`). A CUSTOMER gets `403` even for a refund id that does not exist; FINANCE gets `404`.
- In `approveRefund()` the status check (`:100-102`) runs before `assertCanViewRefund()` (`:105`). Today this does not matter, because every role with `refunds:approve` also has `orders:read:all`, so `assertCanViewRefund()` always passes for them (by reading `permissions.ts:29,33`). It would matter if a future role got `refunds:approve` without `orders:read:all`.

## Inside `requireActor()`
The whole authentication path is four small functions.

1. `getOptionalActor()` reads the `marketplace_session` cookie (`src/lib/auth/session.ts:18-21`). No cookie returns `null` (`:23-25`). There is no default user and no header-based fallback.
2. `authService.getActorFromToken(token)` looks the token up in the session list (`src/services/authService.ts:57-62`). Unknown token returns `null`.
3. If `expiresAt` is in the past, the session is deleted and `null` is returned (`src/services/authService.ts:64-67`).
4. The user is loaded by `session.userId` and stripped of `password` by `toSafeUser()` (`src/services/authService.ts:69-70`, `src/repositories/usersRepository.ts:15-20`).
5. `requireActor()` turns `null` into `AuthenticationError`, which `handleRouteError()` maps to `401` with code `AUTHENTICATION_REQUIRED` (`src/lib/auth/session.ts:31-39`, `src/lib/errors.ts:31-35`).

Session facts worth knowing:

| Fact | Value | Evidence |
| --- | --- | --- |
| Cookie name | `marketplace_session` (also hard-coded again in the DELETE route) | `src/lib/auth/session.ts:18`, `src/app/api/session/route.ts:36` |
| Cookie flags | `httpOnly: true`, `sameSite: "lax"`, `secure: false`, `path: "/"`, `maxAge: 28800` | `src/lib/auth/session.ts:42-48` |
| Server-side expiry | 8 hours from login | `src/services/authService.ts:31` |
| Token | `crypto.randomUUID()` | `src/services/authService.ts:29` |
| Login email handling | trimmed and lower-cased by the parser, not by the service | `src/lib/validation/authSchemas.ts:22`, `src/lib/validation/common.ts:41` |
| Password check | plaintext string compare | `src/services/authService.ts:22-25` |
| Logout | deletes the server session, then the cookie | `src/app/api/session/route.ts:34-40` |
| Old sessions on re-login | kept; every login adds a new session row | `src/repositories/sessionsRepository.ts:16-20` (by reading) |
| Sessions after restart | gone; the store is in memory | `src/lib/demo/store.ts:262-272` |

The parser lower-cases the email, so `OWEN@market.dev` works over HTTP. Calling `authService.login()` directly with upper-case letters fails with `401`, because `findByEmail()` is an exact compare (`src/repositories/usersRepository.ts:23-26`).

## UI Gates vs Service Gates
The UI hides buttons by role. The table checks whether each UI gate matches the service rule.

| UI gate | Roles shown | Service rule | Match? |
| --- | --- | --- | --- |
| "Create an order" card (`src/app/page.tsx:33-34`) | ADMIN, OPERATIONS, SUPPORT | `orders:create` | Yes |
| Coupon form (`src/components/coupons/CouponPanel.tsx:30`) | ADMIN, OPERATIONS | `coupons:manage` | Yes |
| Cancel button (`src/components/orders/OrderActionPanel.tsx:37`) | ADMIN, OPERATIONS, and status not CANCELED | `orders:cancel`; service does not check CANCELED | Role matches; the status check exists only in the UI (F4) |
| Fulfillment buttons (`OrderActionPanel.tsx:51-110`) | ADMIN, WAREHOUSE | `fulfillment:update` | Yes; buttons follow the happy path only and never offer `CANCELED` |
| Refund request form (`OrderActionPanel.tsx:112`) | CUSTOMER, SUPPORT | `refunds:request` (ADMIN too) | ADMIN can request over the API but gets no form |
| Approve / Execute (`src/components/refunds/RefundQueue.tsx:28`) | ADMIN, FINANCE | `refunds:approve`, `refunds:execute` | Yes |

The refund form's `max` attribute is the remaining balance (`OrderActionPanel.tsx:132`), but the form posts whatever number is typed; the real limit is in `refundService.requestRefund()` (`src/services/refundService.ts:64-66`).

## Separation Of Duties
The refund flow has three steps with three different actions, but nothing stops one person from doing all three when that person is ADMIN (finding F9). FINANCE cannot request a refund (no `refunds:request`), so for FINANCE the split is real between requester and approver. Approver and executor can still be the same FINANCE user. A stricter rule would compare `requestedByUserId`, `approvedByUserId`, and the actor id inside `approveRefund()` and `executeRefund()` (`src/services/refundService.ts:92-172`).

## Debugging Scenarios
| Symptom | Likely cause | Where to look |
| --- | --- | --- |
| Every API call returns 401 right after login | Cookie not set or blocked; server restarted (sessions are in memory) | `src/lib/auth/session.ts:41-49`, `src/lib/demo/store.ts:262-272` |
| Login with correct password returns 401 | Email typed with a different spelling; seed emails are exact | `src/lib/demo/store.ts:67-110`, `src/repositories/usersRepository.ts:23-26` |
| Customer opens an order link and sees a crash page | `getOrder()` threw 403/404 inside a page with no error boundary | `src/app/orders/[orderId]/page.tsx:37` (F12) |
| Finance gets 409 "Only requested refunds can be approved." | Refund already approved, or executed | `src/services/refundService.ts:100-102` |
| Finance gets 409 "Refund can no longer be executed..." | Another refund on the same order was executed first | `src/services/refundService.ts:141-143` (F6) |
| Warehouse gets 403 on fulfillment | The actor is not WAREHOUSE or ADMIN | `src/lib/auth/permissions.ts:32` |
| A client mutation shows "An unexpected error occurred." | Body was not valid JSON | `src/lib/http/api.ts:46-57` (F1) |
