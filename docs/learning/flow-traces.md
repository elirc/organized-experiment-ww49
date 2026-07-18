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
