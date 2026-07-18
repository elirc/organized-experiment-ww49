# Request Lifecycle

Request: Sign in as operations user
1. `src/app/api/session/route.ts` - `POST` reads JSON, calls `parseLoginInput()`, and delegates to `authService.login()`.
2. `src/lib/validation/authSchemas.ts` - `parseLoginInput()` normalizes email and rejects empty credentials.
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
5. `src/lib/http/api.ts` - `handleRouteError()` converts the exception into the stable error envelope.
6. Returns `403` with `{ ok: false, error: { code: "FORBIDDEN", ... } }`
