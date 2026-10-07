# Load-Bearing Files

## src/lib/auth/authorize.ts
- What it does: Centralizes resource-level authorization decisions.
- What calls it: `src/services/orderService.ts`, `src/services/fulfillmentService.ts`, `src/services/refundService.ts`.
  **Correction:** also `src/services/couponService.ts` (`assertCanManageCoupons()`, `:13`, `:37`).
- What it calls: `src/lib/auth/permissions.ts`, `src/lib/errors.ts`.
- What would break or become insecure if this file were wrong: Customers could see other customers' orders or approve refunds they should never touch.
- What a junior engineer would likely miswrite here: Role-only checks without comparing `actor.id` to `order.customerId`.

## src/services/orderService.ts
- What it does: Owns order creation, listing, cancellation, pricing, and coupon application.
- What calls it: `src/app/api/orders/route.ts`, `src/app/api/orders/[orderId]/cancel/route.ts`, `src/services/dashboardService.ts`.
- What it calls: `src/repositories/usersRepository.ts`, `src/repositories/productsRepository.ts`, `src/repositories/ordersRepository.ts`, `src/services/couponService.ts`, `src/services/auditService.ts`.
- What would break or become insecure if this file were wrong: Totals, coupon usage, customer scoping, and cancellation rules would all drift.
- What a junior engineer would likely miswrite here: Trusting client totals or updating order status directly in the UI.

## src/services/fulfillmentService.ts
- What it does: Enforces the fulfillment state machine.
- What calls it: `src/app/api/orders/[orderId]/fulfillment/route.ts`, `src/tests/order-state-transitions.test.ts`.
- What it calls: `src/lib/auth/authorize.ts`, `src/repositories/ordersRepository.ts`, `src/services/auditService.ts`.
- What would break or become insecure if this file were wrong: Impossible state regressions could happen and warehouse actions would stop being auditable.
- What a junior engineer would likely miswrite here: Treating status transitions like unrestricted enum updates.

## src/services/refundService.ts
- What it does: Governs refund request, approval, and execution flows.
- What calls it: `src/app/api/orders/[orderId]/refunds/route.ts`, `src/app/api/refunds/[refundId]/approve/route.ts`, `src/app/api/refunds/[refundId]/execute/route.ts`, `src/services/dashboardService.ts`.
- What it calls: `src/lib/auth/authorize.ts`, `src/repositories/refundsRepository.ts`, `src/repositories/ordersRepository.ts`, `src/services/auditService.ts`.
- What would break or become insecure if this file were wrong: Over-refunds, unapproved payouts, or cross-customer refund access would become possible.
- What a junior engineer would likely miswrite here: Combining approval and execution or forgetting to update the parent order's refunded balance.

## src/lib/validation/orderSchemas.ts
- What it does: Parses and rejects invalid order and fulfillment payloads before services run.
- What calls it: `src/app/api/orders/route.ts`, `src/app/api/orders/[orderId]/fulfillment/route.ts`.
- What it calls: `src/lib/validation/common.ts`, `src/domain/models.ts`.
- What would break or become insecure if this file were wrong: Invalid quantities and unknown statuses would leak into core business logic.
- What a junior engineer would likely miswrite here: Accepting raw `request.json()` and relying on TypeScript types instead of runtime checks.

## src/repositories/ordersRepository.ts
- What it does: Shapes persisted order records into safe, display-ready order objects.
- What calls it: `src/services/orderService.ts`, `src/services/fulfillmentService.ts`, `src/services/refundService.ts`.
- What it calls: `src/lib/demo/store.ts`, `src/repositories/usersRepository.ts`.
- What would break or become insecure if this file were wrong: Order reads would lose customer context or mutate shared state unexpectedly.
- What a junior engineer would likely miswrite here: Returning mutable store references directly.

## src/services/dashboardService.ts
- What it does: Aggregates the home page model from several services.
- What calls it: `src/app/page.tsx`.
- What it calls: `src/services/orderService.ts`, `src/services/refundService.ts`, `src/services/couponService.ts`, `src/repositories/usersRepository.ts`.
- What would break or become insecure if this file were wrong: Pages would start duplicating filtering rules or expose data the actor should not see.
- What a junior engineer would likely miswrite here: Building this snapshot directly inside the page component.

## src/app/api/orders/route.ts
- What it does: Represents the canonical request edge for order listing and creation.
- What calls it: Browser fetches from `src/components/orders/CreateOrderForm.tsx` and any direct REST consumer.
- What it calls: `src/lib/auth/session.ts`, `src/lib/validation/orderSchemas.ts`, `src/services/orderService.ts`, `src/lib/http/api.ts`.
- What would break or become insecure if this file were wrong: Order creation could bypass auth or validation and route-specific error envelopes would drift.
- What a junior engineer would likely miswrite here: Stuffing pricing logic into the handler because "it is only one endpoint."

## src/services/authService.ts
- What it does: Separates session creation from authorization logic.
- What calls it: `src/app/api/session/route.ts`, `src/lib/auth/session.ts`.
- What it calls: `src/repositories/usersRepository.ts`, `src/repositories/sessionsRepository.ts`, `src/services/auditService.ts`.
- What would break or become insecure if this file were wrong: Session tokens could resolve to the wrong user or fail to expire.
- What a junior engineer would likely miswrite here: Trusting cookie contents as if they were the actor record.

## src/lib/demo/store.ts
- What it does: Hosts the in-memory data seam that stands in for a real DB.
- What calls it: Every repository.
- What it calls: Domain types and internal seed helpers.
- What would break or become insecure if this file were wrong: Tests would become flaky, repository writes would mutate shared references, and the learning app would behave nondeterministically.
- What a junior engineer would likely miswrite here: Sharing mutable references between callers instead of cloning records.
- Note: cloning uses `structuredClone()` (`src/lib/demo/store.ts:274-276`). Repositories clone on the way in and on the way out (`src/repositories/ordersRepository.ts:42-52`). One write mutates in place: `incrementUsage()` changes `coupon.usedCount` on the stored object (`src/repositories/couponsRepository.ts:30-37`). That is safe because it is inside the repository.

## src/lib/auth/session.ts
- What it does: Reads and writes the `marketplace_session` cookie and turns it into an actor.
- What calls it: every authenticated route (`requireActor()`), the three pages (`getOptionalActor()`), and `src/app/api/session/route.ts`.
- What it calls: `next/headers`, `src/services/authService.ts`, `src/lib/errors.ts`.
- What would break or become insecure if this file were wrong: a default actor on a missing cookie would make every route public. Today a missing cookie returns `null` and the route returns 401 (`:20-39`).
- What a junior engineer would likely miswrite here: Putting the user id or role in the cookie instead of an opaque token.

## src/lib/http/api.ts
- What it does: Builds the `{ ok, data }` and `{ ok, error }` envelopes and maps `AppError.status` to the HTTP status.
- What calls it: all nine route files under `src/app/api`.
- What it calls: `next/server`, `src/lib/errors.ts`.
- What would break or become insecure if this file were wrong: `useApiMutation` reads `payload.ok` and `payload.error.message` (`src/hooks/useApiMutation.ts:41-50`); a changed envelope breaks every form.
- What a junior engineer would likely miswrite here: Returning `error.message` for unknown errors, which can leak internals. This file returns a fixed message instead (`:46-57`). Its gap is that JSON `SyntaxError`s also land in that 500 branch (F1).

## src/lib/auth/permissions.ts
- What it does: The role-to-action matrix and `hasAction()`.
- What calls it: only `src/lib/auth/authorize.ts`.
- What it calls: the `Role` type.
- What would break or become insecure if this file were wrong: one extra string in a role's array grants that role a whole workflow. `ADMIN: [...actions]` (`:29`) means every new action is granted to ADMIN automatically.
- What a junior engineer would likely miswrite here: Adding an action to `actions` without a helper in `authorize.ts` and a call in a service; the action then exists but is never enforced. Today all nine are enforced (see [auth-and-permissions.md](../architecture/auth-and-permissions.md#role-x-action-matrix-exact)).

## Change Impact Quick Table
| If you change | Re-check | Because |
| --- | --- | --- |
| `orderStatuses` or `fulfillmentStatuses` | `allowedTransitions`, `mapOrderStatus()`, `Badge` palette, `OrderActionPanel` buttons | `Record<FulfillmentStatus, ...>` forces a key, but the UI and order mapping do not (`src/services/fulfillmentService.ts:18-42`, `src/components/ui/Badge.tsx:12-27`) |
| `rolePermissions` | UI role checks in `page.tsx`, `CouponPanel`, `OrderActionPanel`, `RefundQueue` | the UI repeats role names instead of calling `hasAction()` |
| Seed data in `store.ts` | the four tests | `data-isolation.test.ts` expects exactly `["ORD-1001"]`; `auth-permissions.test.ts` uses `refund_2001` |
| `toSafeOrder()` | order list and detail pages | they render `customerName` and `customerEmail` |
