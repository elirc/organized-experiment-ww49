# Domain Model

## Mermaid Diagram
```mermaid
erDiagram
  USER ||--o{ SESSION : owns
  USER ||--o{ ORDER : places
  USER ||--o{ REFUND : requests
  COUPON ||--o{ ORDER : applied_to
  ORDER ||--|{ ORDER_ITEM : contains
  ORDER ||--o{ REFUND : has
  USER ||--o{ AUDIT_LOG : acts_in
  ORDER ||--o{ AUDIT_LOG : emits
  REFUND ||--o{ AUDIT_LOG : emits
  COUPON ||--o{ AUDIT_LOG : emits
```

## Entities
### User
- Schema/model file: `src/domain/models.ts` - `User`, `SafeUser`, `Role`
- Primary service file: `src/services/authService.ts` - `login()` and `getActorFromToken()`
- Notes: users carry role information used by `src/lib/auth/permissions.ts`.

### Session
- Schema/model file: `src/domain/models.ts` - `Session`
- Primary service file: `src/services/authService.ts` - `login()`, `logout()`, `getActorFromToken()`
- Notes: the session cookie stores only the token; actor lookup happens through `src/lib/auth/session.ts`.

### Product
- Schema/model file: `src/domain/models.ts` - `Product`
- Primary service file: `src/services/orderService.ts` - `createOrder()` via `buildOrderItems()`
- Notes: product prices are authoritative server data for order math.

### Coupon
- Schema/model file: `src/domain/models.ts` - `Coupon`, `CouponSnapshot`, `CouponType`
- Primary service file: `src/services/couponService.ts` - `createCoupon()` and `evaluateCoupon()`
- Notes: orders snapshot coupon details so later coupon edits do not mutate historical totals.

### Order
- Schema/model file: `src/domain/models.ts` - `Order`, `OrderItem`, `AddressSnapshot`, `OrderStatus`, `FulfillmentStatus`
- Primary service file: `src/services/orderService.ts` - `listOrders()`, `getOrder()`, `createOrder()`, `cancelOrder()`
- Notes: the order is the central aggregate. Fulfillment and refund workflows both pivot on it.

### Refund
- Schema/model file: `src/domain/models.ts` - `Refund`, `RefundStatus`
- Primary service file: `src/services/refundService.ts` - `requestRefund()`, `approveRefund()`, `executeRefund()`
- Notes: refund approval and execution are intentionally separate states.

### AuditLog
- Schema/model file: `src/domain/models.ts` - `AuditLog`
- Primary service file: `src/services/auditService.ts` - `record()`
- Notes: order, refund, coupon, and session actions all record audit entries.

## Relationship Notes
- `Order.customerId` points to a `User` with role `CUSTOMER`. `src/services/orderService.ts` validates that invariant in `createOrder()`.
- `Order.couponId` is optional, but `Order.couponSnapshot` is immutable once the order is created.
- `Refund.orderId` points to exactly one order, and `src/services/refundService.ts` recalculates refundable balance from the order before approving or executing.
- `Session.userId` maps a cookie token back to a real actor in `src/services/authService.ts`.

## Domain Invariants
- Order totals are server-authoritative.
  Enforced in `src/services/orderService.ts` by `buildOrderItems()` and coupon evaluation.
- Coupon usage is bounded.
  Enforced in `src/services/couponService.ts` by `evaluateCoupon()` and persisted in `src/repositories/couponsRepository.ts`.
- Fulfillment transitions are finite.
  Enforced in `src/services/fulfillmentService.ts` by `assertValidFulfillmentTransition()`.
- Refunds cannot exceed remaining refundable balance.
  Enforced in `src/services/refundService.ts` by `refundableBalance()` and the guards in `requestRefund()` and `executeRefund()`.

## What A Junior Engineer Often Misses Here
- Historical orders should not point only to live product and coupon records. `src/domain/models.ts` intentionally includes `OrderItem` and `CouponSnapshot` so order history remains stable.
- Refund logic is not just "make a refund row." The order aggregate also changes, which is why `src/services/refundService.ts` updates both the refund and the parent order.
