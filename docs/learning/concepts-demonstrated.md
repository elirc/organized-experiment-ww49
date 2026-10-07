# Concepts Demonstrated

## Service layer
Where to look: `src/services/orderService.ts` - `createOrder()` owns pricing, coupon application, and order persistence orchestration.
Also see: `src/services/refundService.ts` for a multi-step financial workflow.
Risk if wrong: Business rules drift into routes or components and become hard to audit.

## Repository pattern
Where to look: `src/repositories/ordersRepository.ts` - `findSafeById()` and `update()` isolate store access.
Also see: `src/repositories/refundsRepository.ts` for persistence plus view shaping.
Risk if wrong: Services mutate persistence directly and data access conventions become inconsistent.

## Validation boundary
Where to look: `src/lib/validation/orderSchemas.ts` - `parseCreateOrderInput()` and `parseFulfillmentInput()` validate external input before service code runs.
Also see: `src/app/api/orders/route.ts` for how parsed input is handed into the service layer.
Risk if wrong: Malformed or hostile payloads reach pricing and transition logic.

## Auth/session flow
Where to look: `src/services/authService.ts` - `login()` and `getActorFromToken()` resolve identity from a server-side session store.
Also see: `src/lib/auth/session.ts` for cookie reads and writes.
Risk if wrong: Cookies become a spoofable identity source or stale sessions stay valid.

## Role-based access control
Where to look: `src/lib/auth/permissions.ts` - `rolePermissions` and `hasAction()` define the role matrix.
Also see: `src/lib/auth/authorize.ts` for resource-level checks layered on top of roles.
Risk if wrong: Sensitive actions such as refund approval become callable by the wrong actors.

## Ownership-based data isolation
Where to look: `src/services/orderService.ts` - `listOrders()` filters customer results through `canReadOrder()`.
Also see: `src/tests/data-isolation.test.ts` for the regression test that guards the filter.
Risk if wrong: Customers see other customers' orders.

## Status and state transitions
Where to look: `src/services/fulfillmentService.ts` - `allowedTransitions` and `assertValidFulfillmentTransition()`.
Also see: `src/tests/order-state-transitions.test.ts` for an invalid transition example.
Risk if wrong: Orders regress to impossible states and downstream operations lose trust in the workflow.

## Coupon pricing as a server-authoritative rule
Where to look: `src/services/couponService.ts` - `evaluateCoupon()` checks eligibility and computes `discountCents`.
Also see: `src/services/orderService.ts` where coupon evaluation is incorporated into order totals.
Risk if wrong: Clients could smuggle discounted totals or invalid coupon applications.

## Refund control split: request vs approve vs execute
Where to look: `src/services/refundService.ts` - `requestRefund()`, `approveRefund()`, `executeRefund()`.
Also see: `src/components/refunds/RefundQueue.tsx` for the UI that reflects those states without enforcing them.
Risk if wrong: Finance loses its approval checkpoint and over-refunds become easier.

## Audit logging
Where to look: `src/services/auditService.ts` - `record()` appends an audit event for orders, coupons, refunds, and sessions.
Also see: `src/repositories/auditLogRepository.ts`.
Risk if wrong: Teams lose the ability to answer who changed what and when.

## Error envelope design
Where to look: `src/lib/http/api.ts` - `handleRouteError()` maps exceptions to the `{ ok, error }` response shape.
Also see: `src/lib/errors.ts` for the typed error classes that feed it.
Risk if wrong: Client mutation handling becomes inconsistent and brittle.

## UI as a thin client over server rules
Where to look: `src/components/orders/OrderActionPanel.tsx` - buttons map to specific API endpoints rather than mutating state locally.
Also see: `src/hooks/useApiMutation.ts`.
Risk if wrong: The UI starts pretending it is the source of truth for permissions or statuses.

## Future multi-tenancy seam
Where to look: `src/lib/auth/authorize.ts` and `src/repositories/*.ts` - these are the files that would absorb a future `tenantId`.
Also see: `docs/architecture/auth-and-permissions.md` for the concrete migration notes.
Risk if wrong: Adding tenants later would require rewriting every service and repository call.

## Where Each Concept Is Incomplete
The concepts above are real. This table lists the places where the code shows the concept only partly, so you can learn from the gap as well. Finding numbers refer to [the architecture README](../architecture/README.md#verified-findings).

| Concept | Gap | Evidence | Finding |
| --- | --- | --- | --- |
| Validation boundary | Invalid JSON is not treated as invalid input; it becomes a 500 | `src/lib/http/api.ts:46-57` | F1 |
| Auth/session flow | One route skips it | `src/app/api/coupons/route.ts:17-24` | F2 |
| Status and state transitions | Cancellation bypasses the state table; two writers share `Order.status` | `src/services/orderService.ts:169-178`, `src/services/fulfillmentService.ts:65-70` | F3, F5 |
| Coupon pricing | Product scope is checked but not used in the math | `src/services/couponService.ts:79-93` | F8 |
| Refund control split | Split by role, not by person; approval skips the balance check | `src/services/refundService.ts:92-125` | F6, F9 |
| Audit logging | Write-only; failed attempts and logouts are not recorded | `src/repositories/auditLogRepository.ts:22-24` | F15 |
| Repository pattern | `update()` does not handle a missing record | `src/repositories/ordersRepository.ts:47-51` | F14 |
| Transactions (implicit) | Multi-write steps rely on synchronous code instead of a transaction | `src/services/refundService.ts:160-161` | F10 |

## Concepts Present But Not Listed Above
### Snapshotting
Where to look: `src/services/orderService.ts:43-58` copies `sku`, `name`, and `unitPriceCents` into each `OrderItem`, and `:123-130` copies the coupon terms into `couponSnapshot`.
Risk if wrong: Editing a product price would silently change old order totals.

### Integer money
Where to look: `src/lib/money.ts:14-20` and `src/services/couponService.ts:90-93`, where the percent discount uses `Math.floor` on integer cents.
Risk if wrong: Floating-point totals drift by fractions of a cent and refunds stop matching.

### Typed errors as an HTTP contract
Where to look: `src/lib/errors.ts:12-59` gives each class a status and code; services throw them and never import anything from Next.js.
Risk if wrong: Services would need to know about HTTP, and the same rule would return different codes on different routes.

### Server components reading services directly
Where to look: `src/app/page.tsx:25-32` and `src/app/orders/[orderId]/page.tsx:29-38`. Reads go page -> service, not page -> fetch -> API route.
Risk if wrong: Two read paths (page and API) could apply different filters. Here both call the same service methods (`orderService.listOrders()` from `src/app/api/orders/route.ts:20` and from `src/services/dashboardService.ts:21`).
