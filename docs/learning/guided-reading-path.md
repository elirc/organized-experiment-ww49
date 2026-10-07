# Guided Reading Path

## Step 1 - src/domain/models.ts
**Why read this:** It defines the domain language used everywhere else.
**What to look for:** The status enums, `Order` snapshots, and `DashboardSnapshot`.
**What to trace:** This file is imported by `src/services/orderService.ts`, `src/services/refundService.ts`, `src/lib/auth/permissions.ts`, and `src/repositories/ordersRepository.ts`.
**What a junior would likely miss:** `couponSnapshot` and `OrderItem` are historical snapshots, not just normalized references.

## Step 2 - src/lib/errors.ts
**Why read this:** This is how the app turns business failures into reviewable API behavior.
**What to look for:** `AppError`, `AuthorizationError`, `ValidationError`, `ConflictError`.
**What to trace:** Called by `src/lib/validation/common.ts`, `src/lib/auth/authorize.ts`, and every service file.
**What a junior would likely miss:** Error classes are part of the API contract, not just exception plumbing.

## Step 3 - src/lib/auth/permissions.ts
**Why read this:** It shows the coarse-grained role matrix.
**What to look for:** `rolePermissions` and `hasAction()`.
**What to trace:** Used by `src/lib/auth/authorize.ts`.
**What a junior would likely miss:** This file only answers "can this role ever do this action," not "can this actor do it on this resource."

## Step 4 - src/lib/auth/authorize.ts
**Why read this:** This is the real authorization center.
**What to look for:** `canReadOrder()`, `assertCanRequestRefund()`, `assertCanApproveRefund()`.
**What to trace:** Called by `src/services/orderService.ts`, `src/services/fulfillmentService.ts`, and `src/services/refundService.ts`.
**What a junior would likely miss:** Resource ownership checks belong here, not in components.

## Step 5 - src/services/authService.ts
**Why read this:** It demonstrates the difference between authentication and authorization.
**What to look for:** `login()`, `logout()`, `getActorFromToken()`.
**What to trace:** Called by `src/app/api/session/route.ts` and `src/lib/auth/session.ts`; calls `src/repositories/usersRepository.ts` and `src/repositories/sessionsRepository.ts`.
**What a junior would likely miss:** The cookie is not identity. The token still has to be resolved server-side.

## Step 6 - src/lib/validation/orderSchemas.ts
**Why read this:** It shows how request parsing is separated from service logic.
**What to look for:** `parseCreateOrderInput()` and `parseFulfillmentInput()`.
**What to trace:** Called by `src/app/api/orders/route.ts` and `src/app/api/orders/[orderId]/fulfillment/route.ts`.
**What a junior would likely miss:** Quantity validation is a security boundary, not just UI nicety.

## Step 7 - src/services/orderService.ts
**Why read this:** This is the core service-layer example for CRUD plus business rules.
**What to look for:** `createOrder()`, `listOrders()`, `cancelOrder()`, `buildOrderItems()`.
**What to trace:** Called by `src/app/api/orders/route.ts`, `src/app/api/orders/[orderId]/cancel/route.ts`, and `src/services/dashboardService.ts`; calls repositories and `src/services/couponService.ts`.
**What a junior would likely miss:** The server recomputes totals from product prices and coupon logic. It does not trust the form.

## Step 8 - src/services/couponService.ts
**Why read this:** Coupon rules are where "simple CRUD" starts becoming real product engineering.
**What to look for:** `createCoupon()` and `evaluateCoupon()`.
**What to trace:** Called by `src/app/api/coupons/route.ts` and `src/services/orderService.ts`; calls coupon and product repositories.
**What a junior would likely miss:** Eligibility and discount math are one decision path and should not be split between files.

## Step 9 - src/services/fulfillmentService.ts
**Why read this:** This file is the clearest state-machine example in the repo.
**What to look for:** `allowedTransitions`, `assertValidFulfillmentTransition()`, `transition()`.
**What to trace:** Called by `src/app/api/orders/[orderId]/fulfillment/route.ts`; calls `src/repositories/ordersRepository.ts` and `src/services/auditService.ts`.
**What a junior would likely miss:** State transitions are business rules, not enum assignments.

## Step 10 - src/services/refundService.ts
**Why read this:** It shows multi-step financial workflow logic with approval and execution split apart.
**What to look for:** `requestRefund()`, `approveRefund()`, `executeRefund()`, `refundableBalance()`.
**What to trace:** Called by refund route handlers and `src/services/dashboardService.ts`; calls repositories and authorization helpers.
**What a junior would likely miss:** Approval and execution are separate controls for a reason.

## Step 11 - src/repositories/ordersRepository.ts
**Why read this:** It shows how persistence is shaped separately from services.
**What to look for:** `toSafeOrder()`, `findSafeById()`, `update()`.
**What to trace:** Called by `src/services/orderService.ts`, `src/services/fulfillmentService.ts`, and `src/services/refundService.ts`.
**What a junior would likely miss:** Repository shaping often prevents duplicate enrichment work higher up the stack.

## Step 12 - src/app/api/orders/route.ts
**Why read this:** It is the clearest request-edge example.
**What to look for:** `requireActor()`, `parseCreateOrderInput()`, `orderService.createOrder()`.
**What to trace:** Calls validation, auth, and service layers; mirrors the request traces in `docs/architecture/request-lifecycle.md`.
**What a junior would likely miss:** The route owns HTTP translation, not business decisions.

## Step 13 - src/app/page.tsx
**Why read this:** It shows how the server-rendered dashboard consumes the service layer.
**What to look for:** `getOptionalActor()`, `dashboardService.getSnapshot()`, and conditional composition of UI sections.
**What to trace:** Calls `src/services/dashboardService.ts` and renders `src/components/orders/OrderList.tsx`, `src/components/coupons/CouponPanel.tsx`, and `src/components/refunds/RefundQueue.tsx`.
**What a junior would likely miss:** Pages should compose already-prepared view models, not rebuild data access logic.

## Step 14 - src/tests/data-isolation.test.ts
**Why read this:** It proves the repo is teaching security boundaries, not just happy-path CRUD.
**What to look for:** The ownership assertion on order list results.
**What to trace:** Calls `src/services/orderService.ts` after resetting `src/lib/demo/store.ts`.
**What a junior would likely miss:** Isolation bugs often show up first in list endpoints, not detail endpoints.

**Correction to Step 4:** `authorize.ts` is also called by `src/services/couponService.ts` (`assertCanManageCoupons()` at `:13` and `:37`), not only by the order, fulfillment, and refund services.

## Reading Rungs With Expected Answers
Work through these after the 14 steps. Each one names the file to open, a question, and the answer you should reach. Answers were checked against the code by reading; nothing was executed.

### Rung 1 - `src/lib/demo/store.ts`
- Q: What is `ORD-1001`'s total, and how is it built?
- A: 18,880 cents = 20,800 subtotal - 3,120 LAUNCH15 discount + 1,200 shipping (`:182-185`).
- Q: Why does `getStore()` use `globalThis` instead of a module variable?
- A: So the same store survives module re-evaluation in one process, such as hot reload (`:262-272`). It does not survive a restart.

### Rung 2 - `src/lib/auth/permissions.ts`
- Q: Which role can cancel orders but not move fulfillment?
- A: OPERATIONS (`:30`).
- Q: Which actions does SUPPORT have, and who can log in as SUPPORT?
- A: `orders:create`, `orders:read:all`, `refunds:request` (`:31`). Nobody: no seeded user has that role (`src/lib/demo/store.ts:67-110`).

### Rung 3 - `src/lib/auth/authorize.ts`
- Q: Can SUPPORT request a refund on Blair's order?
- A: Yes. The ownership check at `:40-42` only applies to CUSTOMER.
- Q: What does `assertCanViewRefund()` add for FINANCE today?
- A: Nothing that can fail, because FINANCE has `orders:read:all` (`:75-77`).

### Rung 4 - `src/lib/validation/common.ts`
- Q: Does `expectString(" ab ", "x", { minLength: 3 })` pass?
- A: No. The value is trimmed to `"ab"` before the length check (`:41-45`).
- Q: Does `expectInteger(2.5, ...)` pass? `expectInteger("2", ...)`?
- A: Neither. Both fail `Number.isInteger` or the `typeof` check (`:67-69`).

### Rung 5 - `src/services/orderService.ts`
- Q: What total does a keyboard + mouse order with LAUNCH15 get through the API?
- A: 17,680: shipping is free because the 20,800 subtotal is at least 20,000 (`:115`). Compare with the seed in Rung 1.
- Q: Which fulfillment states can `cancelOrder()` cancel from?
- A: Every state except SHIPPED and DELIVERED, including PACKED and CANCELED (`:169-171`).

### Rung 6 - `src/services/couponService.ts`
- Q: Which check runs first: usage limit or minimum subtotal?
- A: Active, then usage limit, then minimum, then product scope (`:67-87`).
- Q: DOCK50 on a cart of one dock and one keyboard: what discount?
- A: 5,000. The dock is present, the subtotal 28,800 is over the 10,000 minimum, and FIXED 5,000 is under the subtotal (`:79-93`).

### Rung 7 - `src/services/fulfillmentService.ts`
- Q: Can a SHIPPED order be canceled through this service?
- A: No. `SHIPPED: ["DELIVERED"]` (`:22`).
- Q: Why is the `default` branch in `mapOrderStatus()` never hit?
- A: The only status it would handle is UNFULFILLED, and no transition leads to UNFULFILLED (`:18-25`, `:39-40`).

### Rung 8 - `src/services/refundService.ts`
- Q: Where is the refundable balance checked?
- A: In `requestRefund()` (`:64-66`, 400) and `executeRefund()` (`:141-143`, 409). Not in `approveRefund()`.
- Q: In what order are the order and the refund written during execution?
- A: Order first (`:160`), then refund (`:161`), then audit (`:163-169`).

### Rung 9 - `src/lib/http/api.ts`
- Q: What status does a `TypeError` thrown by a bug produce?
- A: 500 with `INTERNAL_SERVER_ERROR`; the original message is not returned (`:46-57`).

### Rung 10 - `src/hooks/useApiMutation.ts`
- Q: What does the user see when the server returns 409?
- A: The `error.message` from the envelope, stored in `error` state (`:41-50`, `:59-60`).
- Q: What happens if the response is not JSON at all?
- A: `response.json()` throws, the catch block stores the parse error's message (`:41`, `:59-60`).

### Rung 11 - Put it together
- Q: Alex opens `/orders/order_1002`. What happens, step by step?
- A: `getOptionalActor()` returns Alex (`src/app/orders/[orderId]/page.tsx:29`); `orderService.getOrder()` loads the order and `assertCanReadOrder()` throws `AuthorizationError` (`src/services/orderService.ts:82-90`); the page has no handler and there is no `error.tsx`, so Next.js shows its error screen (F12). No order data is rendered.
