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
