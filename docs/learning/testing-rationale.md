# Testing Rationale

## `finance-only refund approval rejects a customer actor`
- Test file: `src/tests/auth-permissions.test.ts`
- Why this behavior matters in production:
  Refund approval is a financial control point. If the wrong role can call `approveRefund()` in `src/services/refundService.ts`, the UI role gating in `src/components/refunds/RefundQueue.tsx` is irrelevant because a direct API call still succeeds.
- What class of bug this catches:
  Missing or regressed service-layer authorization.
- What a more thorough production suite would add:
  Route-level tests against `src/app/api/refunds/[refundId]/approve/route.ts`, plus positive cases for finance and admin actors.

## `order schema rejects string quantities before any service code runs`
- Test file: `src/tests/validation-boundary.test.ts`
- Why this behavior matters in production:
  Order item quantities shape pricing, inventory assumptions, and fulfillment. Letting malformed values pass the request boundary would contaminate every downstream step.
- What class of bug this catches:
  Runtime validation gaps at the HTTP edge.
- What a more thorough production suite would add:
  More invalid payload variants for missing address fields, empty item arrays, unknown coupon codes, and unsupported fulfillment statuses.

## `fulfillment transition guard blocks packed orders from moving back to picking`
- Test file: `src/tests/order-state-transitions.test.ts`
- Why this behavior matters in production:
  Workflow regressions are subtle and expensive. Once staff pack an order, moving backwards should be explicit and audited, not an accidental enum write.
- What class of bug this catches:
  State-machine regressions in `src/services/fulfillmentService.ts`.
- What a more thorough production suite would add:
  Table-driven coverage for every allowed and disallowed transition, plus role-based fulfillment access checks.

## `customer order listing only returns orders owned by that customer`
- Test file: `src/tests/data-isolation.test.ts`
- Why this behavior matters in production:
  List endpoints are a classic source of privacy leaks because engineers often secure detail pages first and forget broad queries.
- What class of bug this catches:
  Ownership-filter regressions in `src/services/orderService.ts`.
- What a more thorough production suite would add:
  Detail-route access tests, refund visibility tests, and future tenant-scoped repository tests if the app becomes multi-tenant.

## Review Comment Summary
The test suite is intentionally light, but it is pointed at high-cost failures rather than convenience checks. If I were reviewing this as a real PR, I would accept the scope for a learning build because it covers the control points that most often cause incidents:
- auth and permission failure
- validation boundary failure
- state transition failure
- data isolation failure

The next expansion I would ask for in a production repo is integration coverage at the route layer so the HTTP boundary, cookie/session plumbing, and error envelope all get exercised together.
