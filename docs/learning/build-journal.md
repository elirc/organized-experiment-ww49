# Build Journal

## Stage 1 - Framed the architecture
- Built: a modular-monolith shape inside one Next.js app.
- Decisions: keep service and repository boundaries even though persistence is a demo store.
- Why: the prompt emphasized backend-oriented product engineering and reviewable business logic.

## Stage 2 - Chose the no-install stack variant
- Built: a TypeScript-first Next.js app with manual validation and an in-memory data seam.
- Decisions: replace PostgreSQL/Prisma/Zod/React Query with `src/lib/demo/store.ts`, `src/lib/validation/*.ts`, and `src/hooks/useApiMutation.ts`.
- Why: the user explicitly asked for a learning project with no installs.

## Stage 3 - Defined the domain model and auth boundary
- Built: `src/domain/models.ts`, `src/lib/auth/permissions.ts`, `src/lib/auth/authorize.ts`, `src/services/authService.ts`.
- Decisions: single merchant with ownership-based isolation instead of full multi-tenancy.
- Why: it teaches explicit scoping without turning the whole repo into a tenant-plumbing exercise.

## Stage 4 - Implemented order, coupon, fulfillment, and refund services
- Built: `src/services/orderService.ts`, `src/services/couponService.ts`, `src/services/fulfillmentService.ts`, `src/services/refundService.ts`.
- Decisions: split refund request from approval and execution; centralize fulfillment transitions in one file.
- Why: those are the workflows most likely to become unsafe if spread across handlers.

## Stage 5 - Added the App Router UI and REST endpoints
- Built: server pages in `src/app/page.tsx` and `src/app/orders/[orderId]/page.tsx`, plus route handlers under `src/app/api/**`.
- Decisions: server-rendered page shells with client mutation widgets.
- Why: it keeps the request flow easy to trace while still feeling like a real operations app.

## Stage 6 - Added targeted tests and learning docs
- Built: four focused tests in `src/tests/*.test.ts` and the documentation set under `docs/`.
- Decisions: test the highest-risk failure modes first.
- Why: auth, validation, transition rules, and isolation are the categories most likely to produce real incidents.

## PR Slices
### Slice 1 - Domain and application skeleton
- Purpose in one sentence: Create the shared language, error model, auth matrix, repositories, and service boundaries.
- Novel logic files:
  `src/domain/models.ts`
  `src/lib/errors.ts`
  `src/lib/auth/permissions.ts`
  `src/lib/auth/authorize.ts`
  `src/lib/demo/store.ts`
  `src/repositories/*.ts`
  `src/services/authService.ts`
  `src/services/auditService.ts`
- Reviewer focus:
  `src/domain/models.ts` - review the order snapshots and statuses around the middle of the file; verify the domain language supports the workflows.
  `src/lib/auth/authorize.ts` - review ownership checks in `canReadOrder()` and refund permission helpers.
  `src/lib/demo/store.ts` - review seed data and cloning strategy; verify store records are not returned by reference.
- One thing a junior reviewer would approve without questioning that a stronger reviewer would flag:
  "It is just demo data" can hide broken ownership assumptions or mutable shared state.

### Slice 2 - Request boundary and auth/session flow
- Purpose in one sentence: Make session creation, auth resolution, and request parsing explicit at the HTTP edge.
- Novel logic files:
  `src/lib/auth/session.ts`
  `src/lib/http/api.ts`
  `src/lib/validation/authSchemas.ts`
  `src/lib/validation/orderSchemas.ts`
  `src/lib/validation/couponSchemas.ts`
  `src/lib/validation/refundSchemas.ts`
  `src/app/api/session/route.ts`
  `src/app/api/orders/route.ts`
- Reviewer focus:
  `src/lib/auth/session.ts` - check that the cookie only stores a token and always resolves the actor server-side.
  `src/lib/validation/orderSchemas.ts` - review item quantity and address parsing near `parseCreateOrderInput()`.
  `src/app/api/orders/route.ts` - verify auth, validation, and service calls stay in that order.
- One thing a junior reviewer would approve without questioning that a stronger reviewer would flag:
  Parsing JSON directly in services instead of validating at the route edge.

### Slice 3 - Orders and coupons
- Purpose in one sentence: Implement authoritative order pricing and coupon eligibility.
- Novel logic files:
  `src/services/orderService.ts`
  `src/services/couponService.ts`
  `src/app/api/coupons/route.ts`
  `src/app/api/orders/[orderId]/cancel/route.ts`
- Reviewer focus:
  `src/services/orderService.ts` - inspect `buildOrderItems()` and `createOrder()` for server-authoritative totals.
  `src/services/couponService.ts` - inspect `evaluateCoupon()` for usage-limit and min-subtotal checks.
  `src/repositories/couponsRepository.ts` - verify usage increments happen after order creation, not before.
- One thing a junior reviewer would approve without questioning that a stronger reviewer would flag:
  Letting the frontend provide prices or discount totals.

### Slice 4 - Fulfillment and refund workflows
- Purpose in one sentence: Add state transitions and financial controls.
- Novel logic files:
  `src/services/fulfillmentService.ts`
  `src/services/refundService.ts`
  `src/app/api/orders/[orderId]/fulfillment/route.ts`
  `src/app/api/orders/[orderId]/refunds/route.ts`
  `src/app/api/refunds/[refundId]/approve/route.ts`
  `src/app/api/refunds/[refundId]/execute/route.ts`
- Reviewer focus:
  `src/services/fulfillmentService.ts` - inspect `allowedTransitions` and `mapOrderStatus()`.
  `src/services/refundService.ts` - inspect `refundableBalance()`, `approveRefund()`, and `executeRefund()`.
  `src/lib/auth/authorize.ts` - verify refund approval and execution require finance-level access.
- One thing a junior reviewer would approve without questioning that a stronger reviewer would flag:
  Treating approval and execution as the same state change.

### Slice 5 - Dashboard UI, tests, and docs
- Purpose in one sentence: Expose the workflows in the UI and leave a teachable trail through tests and docs.
- Novel logic files:
  `src/app/page.tsx`
  `src/app/orders/[orderId]/page.tsx`
  `src/components/orders/CreateOrderForm.tsx`
  `src/components/orders/OrderActionPanel.tsx`
  `src/components/refunds/RefundQueue.tsx`
  `src/tests/*.test.ts`
  `docs/**/*.md`
- Reviewer focus:
  `src/app/page.tsx` - ensure the page consumes `dashboardService.getSnapshot()` instead of reconstructing business logic.
  `src/components/orders/OrderActionPanel.tsx` - ensure the UI maps to specific endpoints and does not pretend to enforce permissions.
  `src/tests/data-isolation.test.ts` - verify the customer isolation regression is explicitly covered.
- One thing a junior reviewer would approve without questioning that a stronger reviewer would flag:
  A polished UI that still hides, rather than solves, server-side rule mistakes.
