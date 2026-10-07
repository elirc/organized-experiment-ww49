# Flow Traces

## Flow: Sign in and establish a session
1. `src/components/auth/LoginForm.tsx` - submit handler calls `run()` from `useApiMutation()` with `POST /api/session`.
2. `src/hooks/useApiMutation.ts` - `run()` sends JSON and refreshes the router on success.
3. `src/app/api/session/route.ts` - `POST` parses the payload and calls `authService.login()`.
4. `src/lib/validation/authSchemas.ts` - `parseLoginInput()` validates `email` and `password`.
5. `src/services/authService.ts` - `login()` validates credentials and creates a session token.
6. `src/repositories/usersRepository.ts` - `findByEmail()` loads the user.
7. `src/repositories/sessionsRepository.ts` - `create()` persists the session token.
8. `src/services/auditService.ts` - `record()` logs the login event through `src/repositories/auditLogRepository.ts`.
9. `src/lib/auth/session.ts` - `writeSessionCookie()` stores the cookie-backed session token.
10. Returns `{ actor }`

## Flow: Create an order with coupon validation
1. `src/components/orders/CreateOrderForm.tsx` - form submit builds a body from selected customer, products, shipping, and optional coupon code.
2. `src/hooks/useApiMutation.ts` - `run()` sends `POST /api/orders`.
3. `src/app/api/orders/route.ts` - `POST` calls `requireActor()`, `parseCreateOrderInput()`, and `orderService.createOrder()`.
4. `src/lib/auth/session.ts` - `requireActor()` resolves the current session.
5. `src/lib/validation/orderSchemas.ts` - `parseCreateOrderInput()` checks item quantities and address fields.
6. `src/services/orderService.ts` - `createOrder()` checks `assertCanCreateOrders()`, runs `buildOrderItems()`, and calculates totals.
7. `src/repositories/usersRepository.ts` - `findById()` confirms the target user is a customer.
8. `src/repositories/productsRepository.ts` - `findMany()` loads authoritative prices.
9. `src/services/couponService.ts` - `evaluateCoupon()` validates coupon eligibility and computes the discount.
10. `src/repositories/ordersRepository.ts` - `create()` persists the order.
11. `src/repositories/couponsRepository.ts` - `incrementUsage()` updates coupon redemptions.
12. `src/services/auditService.ts` - `record()` logs the new order.
13. Returns `{ order }`

## Flow: Reject an invalid fulfillment transition
1. `src/components/orders/OrderActionPanel.tsx` - a fulfillment button posts `nextStatus` to `/api/orders/[orderId]/fulfillment`.
2. `src/hooks/useApiMutation.ts` - `run()` sends the JSON mutation.
3. `src/app/api/orders/[orderId]/fulfillment/route.ts` - `POST` authenticates, parses `nextStatus`, and calls `fulfillmentService.transition()`.
4. `src/lib/validation/orderSchemas.ts` - `parseFulfillmentInput()` rejects unknown statuses.
5. `src/services/fulfillmentService.ts` - `transition()` calls `assertValidFulfillmentTransition()`.
6. `src/services/fulfillmentService.ts` - `assertValidFulfillmentTransition()` throws `ConflictError` when the move is illegal.
7. `src/lib/http/api.ts` - `handleRouteError()` maps the failure to the JSON error envelope.
8. Returns `409` with `{ ok: false, error }`

## Flow: Customer requests a refund
1. `src/components/orders/OrderActionPanel.tsx` - refund form submit posts amount and reason to `/api/orders/[orderId]/refunds`.
2. `src/hooks/useApiMutation.ts` - `run()` sends the mutation.
3. `src/app/api/orders/[orderId]/refunds/route.ts` - `POST` authenticates, parses input, and calls `refundService.requestRefund()`.
4. `src/lib/validation/refundSchemas.ts` - `parseCreateRefundInput()` validates amount and reason.
5. `src/services/refundService.ts` - `requestRefund()` loads the order, calls `assertCanRequestRefund()`, checks refundable balance, and writes the refund.
6. `src/repositories/ordersRepository.ts` - `findById()` loads the parent order.
7. `src/repositories/refundsRepository.ts` - `create()` persists the requested refund.
8. `src/services/auditService.ts` - `record()` logs the refund request.
9. Returns `{ refund }`

## Flow: Finance approves and executes a refund
1. `src/components/refunds/RefundQueue.tsx` - finance clicks `Approve`, then later `Execute`.
2. `src/hooks/useApiMutation.ts` - `run()` sends `POST /api/refunds/[refundId]/approve`.
3. `src/app/api/refunds/[refundId]/approve/route.ts` - route calls `refundService.approveRefund()`.
4. `src/services/refundService.ts` - `approveRefund()` calls `assertCanApproveRefund()`, verifies the refund is `REQUESTED`, and updates the refund record.
   **Clarification:** between those steps it also loads the parent order and calls `assertCanViewRefund()` (`src/services/refundService.ts:104-105`). It does **not** re-check the refundable balance; only request and execute do (F6 in [the architecture README](../architecture/README.md#verified-findings)).
5. `src/repositories/refundsRepository.ts` - `findById()` and `update()` persist the approval.
6. `src/services/auditService.ts` - `record()` logs the approval.
7. `src/components/refunds/RefundQueue.tsx` - finance clicks `Execute`.
8. `src/app/api/refunds/[refundId]/execute/route.ts` - route calls `refundService.executeRefund()`.
9. `src/services/refundService.ts` - `executeRefund()` checks remaining refundable balance, updates the parent order, updates the refund status, and records an audit event.
10. `src/repositories/ordersRepository.ts` - `update()` persists the new `refundedCents` and order status.
11. `src/repositories/refundsRepository.ts` - `update()` persists `EXECUTED`.
12. Returns `{ refund }`

## Flow: Customer is prevented from seeing another customer's orders
1. `src/app/page.tsx` - server page calls `dashboardService.getSnapshot(actor)`.
2. `src/services/dashboardService.ts` - `getSnapshot()` calls `orderService.listOrders(actor)`.
3. `src/services/orderService.ts` - `listOrders()` branches for `CUSTOMER` and filters through `canReadOrder()`.
4. `src/lib/auth/authorize.ts` - `canReadOrder()` compares `actor.id` to `order.customerId`.
5. `src/repositories/ordersRepository.ts` - `list()` returns all safe orders.
6. `src/tests/data-isolation.test.ts` - asserts that Alex only receives `ORD-1001`.
7. Returns only owned orders in the dashboard snapshot

Note: the snapshot also contains `coupons`, `products`, and `customers` for every role (`src/services/dashboardService.ts:28-31`). `customers` is only passed to `CreateOrderForm`, which renders only for ADMIN, OPERATIONS, and SUPPORT (`src/app/page.tsx:33-34`, `:66-70`), so a customer's browser never receives the other customers' names (by reading). Coupons are shown to every role in `CouponPanel` (`src/app/page.tsx:71-73`).

## Flow: Operations creates a coupon
1. `src/components/coupons/CouponPanel.tsx:40-55` - the form (shown only when `canManage`, `:30`) posts `code`, `type`, `amount`, `minSubtotalCents`, `usageLimit`, `active`, and `applicableProductIds` (one id or `null`).
2. `src/app/api/coupons/route.ts:26-36` - `requireActor()`, then `parseCreateCouponInput()`.
3. `src/lib/validation/couponSchemas.ts:23-50` - code 4-20 chars, upper-cased; `type` PERCENT or FIXED; `amount` 1-10,000; `minSubtotalCents` 0-1,000,000; `usageLimit` 1-10,000; `active` must be a real boolean; `applicableProductIds` absent, `null`, or an array of strings.
4. `src/services/couponService.ts:37` - `assertCanManageCoupons()`.
5. `src/services/couponService.ts:39-45` - duplicate code is 409; PERCENT above 90 is 400. The duplicate check runs first, so a duplicate with amount 95 gets 409.
6. `src/repositories/couponsRepository.ts:25-28` - `unshift()` puts the new coupon at the top of the list.
7. `src/services/auditService.ts:15-28` - audit `created`.
8. Returns `201 { coupon }`.

## Flow: Warehouse moves an order from UNFULFILLED to DELIVERED
1. `src/components/orders/OrderActionPanel.tsx:51-110` - exactly one fulfillment button is shown, matching the current `fulfillmentStatus`: Start picking, Mark packed, Ship order, Mark delivered.
2. Each click posts `{ nextStatus }` to `/api/orders/[orderId]/fulfillment`.
3. `src/services/fulfillmentService.ts:55-63` - role check, load order, `assertCanReadOrder()`, transition check.
4. `src/services/fulfillmentService.ts:65-73` - write both status fields; order status comes from `mapOrderStatus()`.
5. The four clicks produce order statuses `READY_TO_PICK`, `PACKED`, `SHIPPED`, `DELIVERED`.
6. Once `SHIPPED`, the cancel button still shows for ADMIN and OPERATIONS (it only hides when status is CANCELED, `OrderActionPanel.tsx:37`), but the service returns 409 (`src/services/orderService.ts:169-171`). The user sees the error message from `useApiMutation`.

## Flow: A session expires
1. Login stored `expiresAt = now + 8h` (`src/services/authService.ts:31`); the cookie also has `maxAge` 8h (`src/lib/auth/session.ts:47`).
2. On the next request, `getActorFromToken()` sees the past date, deletes the session, and returns `null` (`src/services/authService.ts:64-67`).
3. API routes answer 401; pages redirect to `/login` (`src/app/page.tsx:27-29`).
To see it, set `expiresAt` in the past in a `node:test` file and call `authService.getActorFromToken()` (scenario P18 in [testing-rationale.md](testing-rationale.md#scenarios-to-confirm-each-finding)).

## Flow: The server restarts
`getStore()` keeps the store on `globalThis.__MARKETPLACE_DEMO_STORE__` (`src/lib/demo/store.ts:262-272`). That survives module reloads inside one process (useful with dev-server hot reload), but not a restart. After a restart every order, coupon, and refund created through the UI is gone, the seed is back, and every session cookie points at a token that no longer exists, so everyone is signed out.

## Debugging Scenarios
| Symptom | Cause | Where to look |
| --- | --- | --- |
| "Coupon is not active." for a coupon you can see in the list | code typed with different case through a non-HTTP caller, or `active: false` | `src/services/couponService.ts:65-69`, `src/lib/validation/orderSchemas.ts:53-56` |
| "Coupon usage limit has been reached." although orders were canceled | cancel does not release usage (F7) | `src/services/orderService.ts:161-191` |
| "Order subtotal does not meet the coupon minimum." for DOCK50 on a dock-only cart | dock is 15,900, minimum is 10,000, so this should pass; check that quantity is not 0 (zero lines are filtered out in the form) | `src/components/orders/CreateOrderForm.tsx:45-50` |
| A discount looks too large | restricted coupon applied to the whole subtotal (F8) | `src/services/couponService.ts:90-93` |
| "One or more products do not exist." for real products | the same product appears twice in `items` (F15) | `src/services/orderService.ts:37-41` |
| Order shows READY_TO_PICK but Refunded equals the total | fulfillment overwrote the REFUNDED status (F5) | `src/services/fulfillmentService.ts:65-70` |
| An approved refund never leaves the queue | balance used up by another refund; no reject path (F6) | `src/services/refundService.ts:141-143` |
| Dashboard revenue did not drop after a cancel | revenue sums all orders (F11) | `src/services/dashboardService.ts:36` |
| "An unexpected error occurred." on a mutation | invalid JSON body (F1) or a real exception | `src/lib/http/api.ts:46-57` |
