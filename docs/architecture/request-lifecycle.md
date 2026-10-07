# Request Lifecycle

**Correction (applies to every trace below):** "Returns `200` with `{ actor }`" is shorthand. The real body is always the envelope from `src/lib/http/api.ts:16-26`: `{ "ok": true, "data": { "actor": ... } }`. Errors use `{ "ok": false, "error": { "code", "message", "details" } }` (`:28-44`). `details` is only filled by validation errors.

Request: Sign in as operations user
1. `src/app/api/session/route.ts` - `POST` reads JSON, calls `parseLoginInput()`, and delegates to `authService.login()`.
2. `src/lib/validation/authSchemas.ts` - `parseLoginInput()` normalizes email and rejects empty credentials.
   **Clarification:** "empty" here means "too short after trimming": email needs 3-120 characters and password 4-80 (`src/lib/validation/authSchemas.ts:22-23`, trimming at `src/lib/validation/common.ts:41`). The password is trimmed too, so `" demo-ops "` still logs in, and a real password that starts or ends with a space could never be used (by reading). A 3-character password gets `400`; a wrong 8-character one gets `401`.
3. `src/services/authService.ts` - `login()` loads the user, compares the demo password, creates a session, and records an audit entry.
4. `src/repositories/usersRepository.ts` - `findByEmail()` loads the account.
5. `src/repositories/sessionsRepository.ts` - `create()` stores the session token.
6. `src/services/auditService.ts` - `record()` writes a login audit event through `src/repositories/auditLogRepository.ts`.
7. `src/lib/auth/session.ts` - `writeSessionCookie()` sets the cookie token on the response path.
8. Returns `200` with `{ actor }`

Request: Create a new order with an optional coupon
1. `src/app/api/orders/route.ts` - `POST` calls `requireActor()`, parses the body with `parseCreateOrderInput()`, and then calls `orderService.createOrder()`.
2. `src/lib/auth/session.ts` - `requireActor()` resolves the cookie token and rejects anonymous requests.
3. `src/lib/validation/orderSchemas.ts` - `parseCreateOrderInput()` validates customer id, item quantities, shipping address, and optional coupon code.
4. `src/services/orderService.ts` - `createOrder()` enforces order-creation permissions, builds authoritative line items, computes totals, and optionally evaluates a coupon.
5. `src/repositories/usersRepository.ts` - `findById()` confirms the target account is a `CUSTOMER`.
6. `src/repositories/productsRepository.ts` - `findMany()` loads canonical product prices.
7. `src/services/couponService.ts` - `evaluateCoupon()` checks eligibility and computes `discountCents` when a coupon code is present.
8. `src/repositories/ordersRepository.ts` - `create()` persists the order.
9. `src/repositories/couponsRepository.ts` - `incrementUsage()` updates the coupon usage counter after the order is created.
10. `src/services/auditService.ts` - `record()` logs the order creation event.
11. Returns `201` with `{ order }`

Request: Move an order from packed to shipped
1. `src/app/api/orders/[orderId]/fulfillment/route.ts` - `POST` authenticates, parses `nextStatus`, and calls `fulfillmentService.transition()`.
2. `src/lib/auth/session.ts` - `requireActor()` loads the session actor.
3. `src/lib/validation/orderSchemas.ts` - `parseFulfillmentInput()` rejects unknown status values.
4. `src/services/fulfillmentService.ts` - `transition()` checks `assertCanUpdateFulfillment()`, loads the order, validates the transition, maps fulfillment status back to order status, and writes an audit entry.
5. `src/lib/auth/authorize.ts` - `assertCanUpdateFulfillment()` and `assertCanReadOrder()` enforce role and resource access.
6. `src/repositories/ordersRepository.ts` - `findById()` reads the order, then `update()` writes the new statuses.
7. `src/services/auditService.ts` - `record()` logs the fulfillment transition.
8. Returns `200` with `{ order }`

Request: Reject an unauthorized refund approval attempt
1. `src/app/api/refunds/[refundId]/approve/route.ts` - `POST` authenticates and calls `refundService.approveRefund()`.
2. `src/lib/auth/session.ts` - `requireActor()` resolves the caller.
3. `src/services/refundService.ts` - `approveRefund()` immediately calls `assertCanApproveRefund()`.
4. `src/lib/auth/authorize.ts` - `assertCanApproveRefund()` throws `AuthorizationError` for non-finance roles.
   **Clarification:** "non-finance" means every role except FINANCE and ADMIN; ADMIN holds all actions (`src/lib/auth/permissions.ts:29`). As Alex (CUSTOMER) the result is `403` with code `FORBIDDEN`.
5. `src/lib/http/api.ts` - `handleRouteError()` converts the exception into the stable error envelope.
6. Returns `403` with `{ ok: false, error: { code: "FORBIDDEN", ... } }`

Request: Execute the same refund twice
1. `src/app/api/refunds/[refundId]/execute/route.ts:22-25` - `requireActor()`, read `refundId`, call `refundService.executeRefund()`. No body is read.
2. `src/services/refundService.ts:128` - `assertCanExecuteRefund()` passes for FINANCE.
3. `src/services/refundService.ts:129-137` - load refund; first call finds `APPROVED`.
4. `src/services/refundService.ts:139-143` - load order, check `amountCents <= totalCents - refundedCents`.
5. `src/services/refundService.ts:145-161` - build the updated order (`refundedCents += amount`, status `PARTIALLY_REFUNDED` for 7,900 of 25,600) and refund (`EXECUTED`), then write order first, refund second.
6. Returns `200`.
7. Second call: step 3 now finds `EXECUTED` and throws `ConflictError("Only approved refunds can be executed.")` - `409`. `refundedCents` stays 7,900.
Why it is safe here: the status check and the write are in the same synchronous function, so no second request can run between them in one Node process. With a real database the two writes at `:160-161` need one transaction and the status check needs a conditional update (F10).

Request: Cancel an order
1. `src/app/api/orders/[orderId]/cancel/route.ts:23-25` - `requireActor()`, read `orderId`, call `orderService.cancelOrder()`. Any request body is ignored.
2. `src/services/orderService.ts:162` - `assertCanCancelOrders()`; FINANCE gets `403`.
3. `src/services/orderService.ts:163-167` - load order or `404`.
4. `src/services/orderService.ts:169-171` - `409` if fulfillment is `SHIPPED` or `DELIVERED`. Seed `ORD-1002` hits this.
5. `src/services/orderService.ts:173-181` - write `status: CANCELED`, `fulfillmentStatus: CANCELED`.
6. `src/services/orderService.ts:183-189` - audit `canceled`.
7. Returns `200` with the updated order.
What does not happen: no money moves (`refundedCents` unchanged, no refund row), the coupon redemption is kept (F7), and there is no check that the order is already canceled (F4). Seed `ORD-1001` (PACKED) cancels successfully (F3).

Request: Create an order with an exhausted coupon
1-3. Same as "Create a new order" steps 1-3.
4. `src/services/orderService.ts:103-111` - permission, customer check, line items.
5. `src/services/couponService.ts:71-73` - `usedCount >= usageLimit` throws `ConflictError` - `409`.
6. Nothing was written: the coupon is evaluated before `ordersRepository.create()` (`src/services/orderService.ts:112-114` vs `:144`).

Request: Any POST with a broken JSON body
1. Route runs `requireActor()` first. If there is no session, the answer is `401` and the body is never read.
2. With a session, `await request.json()` throws `SyntaxError`.
3. `src/lib/http/api.ts:29` - not an `AppError`, so the fallback at `:46-57` returns `500 INTERNAL_SERVER_ERROR` (F1).
4. `POST /api/session` has no auth step, so a broken login body is a `500` for anyone.

Request: Sign out
1. `src/components/layout/SignOutButton.tsx:24-30` - `run({ url: "/api/session", method: "DELETE", redirectTo: "/login" })`.
2. `src/app/api/session/route.ts:36` - read the cookie (name hard-coded a second time).
3. `src/services/authService.ts:49-55` - delete the server session if a token was sent.
4. `src/lib/auth/session.ts:51-53` - delete the cookie.
5. Returns `200 { signedOut: true }`. Re-using the old token afterwards gives `401`.

## Status Code Reference
| Status | Code string | Thrown as | Typical source |
| --- | --- | --- | --- |
| 400 | `VALIDATION_ERROR` | `ValidationError` (`src/lib/errors.ts:49-53`) | parsers in `src/lib/validation`; also service checks such as "Refund exceeds the remaining refundable balance." (`src/services/refundService.ts:64-66`) |
| 401 | `AUTHENTICATION_REQUIRED` | `AuthenticationError` (`:31-35`) | `requireActor()`, wrong login |
| 403 | `FORBIDDEN` | `AuthorizationError` (`:37-41`) | `src/lib/auth/authorize.ts` |
| 404 | `NOT_FOUND` | `NotFoundError` (`:43-47`) | services loading orders and refunds |
| 409 | `CONFLICT` | `ConflictError` (`:55-59`) | state guards, duplicate coupon code, usage limit |
| 500 | `INTERNAL_SERVER_ERROR` | anything else | invalid JSON body (F1), or a real bug |

The same business problem can map to different codes depending on where it is caught. "Refund larger than the balance" is `400` at request time (`refundService.ts:64-66`) and `409` at execution time (`:141-143`). That is deliberate: at request time the input is bad; at execution time the world changed.

## Page Requests (Not API)
Pages do not go through `handleRouteError()`.

| Page | Anonymous | Signed in but not allowed | Evidence |
| --- | --- | --- | --- |
| `/` | redirect to `/login` | n/a; every role sees a filtered dashboard | `src/app/page.tsx:25-29` |
| `/login` | renders form | redirect to `/` when already signed in | `src/app/login/page.tsx:17-22` |
| `/orders/[orderId]` | redirect to `/login` | uncaught `AuthorizationError` or `NotFoundError`, no `error.tsx` | `src/app/orders/[orderId]/page.tsx:29-37` (F12, by reading) |

After every successful mutation, `useApiMutation` calls `router.refresh()` (`src/hooks/useApiMutation.ts:52-58`), which re-runs these server components and re-reads the store. No client cache has to be invalidated.
