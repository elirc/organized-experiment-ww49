# Architecture README

## Summary
This project is a zero-install learning build of a marketplace order management system. It keeps the production-style boundaries the prompt asked for, but replaces PostgreSQL, Prisma, Zod, and React Query with a local in-memory store, manual runtime validation, and a thin fetch hook because the user explicitly asked not to install anything.

The important architectural tradeoff is that the structure is production-minded even though the persistence layer is a demo seam. Requests still flow through `src/app/api/**/route.ts`, validation still happens in `src/lib/validation/*.ts`, authorization still lives in `src/lib/auth/authorize.ts`, business rules still live in `src/services/*.ts`, and persistence still goes through `src/repositories/*.ts`.

## Folder Map
- `src/app`
  Example files: `src/app/page.tsx`, `src/app/login/page.tsx`, `src/app/orders/[orderId]/page.tsx`, `src/app/api/orders/route.ts`.
  This is the App Router surface. Pages load authenticated server views and route handlers translate HTTP requests into service calls.
- `src/components`
  Example files: `src/components/orders/CreateOrderForm.tsx`, `src/components/orders/OrderActionPanel.tsx`, `src/components/refunds/RefundQueue.tsx`.
  These files render UI and trigger mutations, but they do not own pricing, permissions, or state transitions.
- `src/domain`
  Example file: `src/domain/models.ts`.
  This file defines the shared language of the app: roles, statuses, orders, refunds, coupons, and safe response shapes.
- `src/lib`
  Example files: `src/lib/auth/session.ts`, `src/lib/auth/authorize.ts`, `src/lib/http/api.ts`, `src/lib/validation/orderSchemas.ts`, `src/lib/demo/store.ts`.
  This layer holds cross-cutting concerns: auth/session plumbing, authorization, error mapping, runtime validation, money helpers, and the demo persistence seam.
- `src/repositories`
  Example files: `src/repositories/ordersRepository.ts`, `src/repositories/refundsRepository.ts`, `src/repositories/couponsRepository.ts`.
  Repositories are the only layer allowed to mutate or read the in-memory store directly.
- `src/services`
  Example files: `src/services/orderService.ts`, `src/services/fulfillmentService.ts`, `src/services/refundService.ts`, `src/services/dashboardService.ts`.
  This is where the real application logic lives: order pricing, coupon evaluation, fulfillment transitions, refund approvals, and dashboard aggregation.
- `src/tests`
  Example files: `src/tests/auth-permissions.test.ts`, `src/tests/data-isolation.test.ts`.
  The tests target the risk-heavy areas: permissions, validation boundaries, transitions, and ownership filtering.
- `docs`
  Example files: `docs/architecture/request-lifecycle.md`, `docs/learning/flow-traces.md`.
  These are code-anchored learning notes for reading the project like a stronger backend engineer.

## Major Decisions
### 1. Service and repository split
Why it matters: coupon math, fulfillment transitions, and refund rules become unreviewable if routes mutate the store directly.

Options:
- Put all logic in route handlers.
  Pros: fewer files.
  Cons: HTTP concerns and business rules tangle immediately.
- Put logic in pages/components.
  Pros: fast demo iteration.
  Cons: permissions and money rules drift into the UI.
- Use a service layer over repositories.
  Pros: business rules stay centralized and testable.
  Cons: more files.

Choice: service layer plus repositories.

Why this won: `src/services/orderService.ts`, `src/services/fulfillmentService.ts`, and `src/services/refundService.ts` each own one workflow family, while `src/repositories/*.ts` stay persistence-focused.

What engineers notice:
- Junior: "There are a lot of files for a simple app."
- Mid-level: "The route handlers are intentionally thin."
- Senior: "This is the seam that keeps future payment, DB, or multi-tenant changes from becoming a rewrite."

### 2. Single-merchant auth with ownership, not full multi-tenancy
Why it matters: the prompt allowed multi-tenancy, but only if it is clearly realistic and worth the complexity.

Options:
- Add tenant scoping now.
  Pros: closer to B2B SaaS patterns.
  Cons: doubles the teaching surface immediately.
- Skip all scoping.
  Pros: simplest code.
  Cons: misses the data-isolation lessons.
- Use role-based auth plus customer ownership scoping.
  Pros: still demonstrates isolation without introducing tenant plumbing everywhere.
  Cons: multi-tenant seams are deferred.

Choice: single merchant with ownership-based isolation.

Why this won: `src/lib/auth/authorize.ts` and `src/services/orderService.ts` still show explicit resource scoping through `canReadOrder()` and `listOrders()`, which captures the habit of reviewable isolation without adding `tenantId` to every type in v1.

What engineers notice:
- Junior: "Customers only see their own orders."
- Mid-level: "The isolation check is in the service path, not just in the UI."
- Senior: "The repo boundaries make a later `tenantId` migration feasible."

### 3. Zero-install runtime validation instead of Zod
Why it matters: the preferred stack called for Zod, but the user required no additional installs.

Options:
- Ignore the constraint and install Zod anyway.
  Pros: best library fit.
  Cons: violates the user instruction.
- Skip runtime validation entirely.
  Pros: fastest.
  Cons: unsafe and teaches the wrong habit.
- Build a small validation layer that mimics the same boundary placement.
  Pros: keeps the architectural lesson intact.
  Cons: less ergonomic than Zod.

Choice: manual validators in `src/lib/validation/*.ts`.

Why this won: the code still demonstrates the correct boundary placement. `src/app/api/orders/route.ts` calls `parseCreateOrderInput()`, not the service directly.

## Deviation From The Preferred Stack
- Kept: Next.js, React, TypeScript, Tailwind-style utility classes, REST APIs.
- Deviated: no PostgreSQL, Prisma, Zod, or React Query because the user asked for a no-install learning project.
- Replacement seams:
  `src/lib/demo/store.ts` stands in for a DB.
  `src/lib/validation/*.ts` stands in for Zod schemas.
  `src/hooks/useApiMutation.ts` stands in for React Query mutations.

## If You Later Add The Preferred Stack
- Replace `src/lib/demo/store.ts` and `src/repositories/*.ts` with Prisma-backed repositories.
- Replace `src/lib/validation/*.ts` with Zod schemas of the same names.
- Replace `src/hooks/useApiMutation.ts` with React Query hooks that call the same REST endpoints.
- Keep the service layer and auth/authorization files intact. Those are the most reusable parts of the design.

## Verification Pass (refinement notes)
This section was added after re-reading every file in `src/`. Nothing was installed or executed for it: every claim below comes from reading the cited lines, and runtime consequences are predictions from that reading. [How to confirm these findings](#how-to-confirm-these-findings) lists the cheapest way to check each one yourself.

### Corrections to the sections above
- **Correction:** "Repositories are the only layer allowed to mutate or read the in-memory store directly" is true for application code, but two tests also call `resetStore()` from `src/lib/demo/store.ts:278-280` (`src/tests/auth-permissions.test.ts:12`, `src/tests/data-isolation.test.ts:11`). No service, route, page, or component imports `getStore()` (by searching `src/` for `getStore`).
- **Correction:** the summary says the app "keeps the production-style boundaries". The boundaries exist, but one route skips the authentication step: `GET /api/coupons` never calls `requireActor()` (`src/app/api/coupons/route.ts:17-24`). See finding F2.
- **Clarification:** "React Query" is replaced by `useApiMutation` for writes only. Reads are not fetched on the client at all; the server components call services directly (`src/app/page.tsx:32`, `src/app/orders/[orderId]/page.tsx:37-38`) and `router.refresh()` re-runs them after a write (`src/hooks/useApiMutation.ts:52-58`).

### Size of the codebase
The documentation set should stay proportional to the code it describes.

| Area | Files | Lines (incl. header comments) |
| --- | --- | --- |
| Backend: `src/app/api`, `src/services`, `src/repositories`, `src/lib`, `src/domain` | 36 | 2,355 |
| Frontend: pages, components, hook | 15 | 1,251 |
| Tests: `src/tests` | 4 | 91 |

Every source file starts with a 10-line "What this file does / What calls it / What it calls / One thing a junior engineer would likely get wrong" header (for example `src/services/orderService.ts:1-10`). Those headers are accurate in the files checked during this pass, with one exception: `src/lib/validation/refundSchemas.ts:4-5` says it is called by "Refund route handlers for create, approve, and execute flows", but only the create route imports it (`src/app/api/orders/[orderId]/refunds/route.ts:14`). The approve and execute routes take no body (`src/app/api/refunds/[refundId]/approve/route.ts:16-31`).

### Layer contract, as actually implemented
| Layer | Owns | Must not own | Evidence |
| --- | --- | --- | --- |
| Route handler | `requireActor()`, `await request.json()`, parser call, `ok()` / `handleRouteError()` | Prices, permissions, state rules | `src/app/api/orders/route.ts:28-38` |
| Parser (`src/lib/validation`) | Shape, type, length, enum checks; trimming; upper-casing codes | Existence checks (product exists, coupon active) | `src/lib/validation/orderSchemas.ts:33-70` |
| Service | Role checks, ownership checks, state guards, money math, audit writes | HTTP status codes (it throws typed errors instead) | `src/services/refundService.ts:127-172` |
| Repository | Cloning, enrichment (`toSafeOrder`, `toSafeRefund`), array writes | Any rule | `src/repositories/ordersRepository.ts:16-53` |
| Store | Seed data and the process-global singleton | Anything else | `src/lib/demo/store.ts:262-272` |

The order inside every authenticated route is: authenticate, then read params, then parse the body, then call the service. Because `requireActor()` runs first, an anonymous request with a broken body gets `401`, not `400` or `500`.

### Verified findings
Numbered so other docs can refer to them. Each one has evidence and a fix sketch. None of these were fixed in code; this pass only changes documentation.

**F1. Malformed JSON bodies return 500, not 400.**
Every POST route calls `await request.json()` inside its `try` (`src/app/api/session/route.ts:21`, `src/app/api/orders/route.ts:31`, `src/app/api/coupons/route.ts:29`, `src/app/api/orders/[orderId]/fulfillment/route.ts:26`, `src/app/api/orders/[orderId]/refunds/route.ts:26`). A body like `{not json` throws a `SyntaxError`, which is not an `AppError`, so `handleRouteError()` falls through to `INTERNAL_SERVER_ERROR` with status `500` (`src/lib/http/api.ts:46-57`). Fix sketch: add a `readJson(request)` helper that catches `SyntaxError` and throws `new ValidationError("Request body must be valid JSON.")`, and use it in all five routes.

**F2. `GET /api/coupons` is anonymous.**
`src/app/api/coupons/route.ts:17-24` lists every coupon, including `usageLimit`, `usedCount`, `minSubtotalCents`, and inactive coupons, without a session. `POST` on the same file does require one (`:28`). Fix sketch: call `requireActor()` in `GET`, and decide whether customers should see coupons at all.

**F3. A PACKED order can be canceled, although the state table says PACKED cannot move to CANCELED.**
`allowedTransitions.PACKED` is `["SHIPPED"]` (`src/services/fulfillmentService.ts:21`), so the warehouse route returns `409` for `PACKED -> CANCELED`. But `orderService.cancelOrder()` only blocks `SHIPPED` and `DELIVERED` (`src/services/orderService.ts:169-171`) and writes `fulfillmentStatus: "CANCELED"` directly (`:173-178`), bypassing `assertValidFulfillmentTransition()`. The seeded `ORD-1001` is PACKED, so the "Cancel order" button works on it. Fix sketch: route cancellation through the same transition guard, or make the rule explicit in one place and test both paths.

**F4. Cancel has no guard for already-canceled or refunded orders.**
Canceling a CANCELED order succeeds again and writes a second `canceled` audit entry. Canceling a REFUNDED order overwrites `status` with `CANCELED` while `refundedCents` stays. Evidence: `src/services/orderService.ts:161-191` checks only fulfillment status. The UI hides the button when `order.status === "CANCELED"` (`src/components/orders/OrderActionPanel.tsx:37`), but a direct API call is not stopped. Fix sketch: `if (order.status === "CANCELED") throw new ConflictError(...)`.

**F5. `Order.status` mixes fulfillment and refund state, so later writes erase earlier facts.**
`executeRefund()` sets `status` to `REFUNDED` or `PARTIALLY_REFUNDED` (`src/services/refundService.ts:145-151`). A later fulfillment move rewrites `status` from `mapOrderStatus()` (`src/services/fulfillmentService.ts:27-42`, `:65-70`), so a fully refunded unfulfilled order becomes `READY_TO_PICK` after "Start picking". Fix sketch: keep a separate `paymentStatus`/`refundStatus` field, or block fulfillment on fully refunded orders.

**F6. Approval does not re-check the balance, and there is no way out of APPROVED.**
`requestRefund()` checks `amountCents <= totalCents - refundedCents` (`src/services/refundService.ts:64-66`), but two pending requests can each pass that check. `approveRefund()` does not re-check (`:92-125`). `executeRefund()` does re-check (`:141-143`) and returns `409` for the second one, which is correct. The second refund then stays `APPROVED` forever: no code sets `REJECTED` (the value exists only in `src/domain/models.ts:47-52` and the badge palette), and there is no reject route. Fix sketch: re-check the balance at approval time, and add a reject path (this is Story 6 in `docs2/user-story-build-path/01-stories.md`).

**F7. Canceling an order does not release its coupon redemption.**
`createOrder()` increments `usedCount` (`src/services/orderService.ts:146-148`); `cancelOrder()` never decrements it. With `usageLimit: 1`, one canceled order uses the coupon up for good. Fix sketch: decrement in `cancelOrder()` when `order.couponId` is set, or document that redemptions are final.

**F8. Product-restricted coupons discount the whole subtotal.**
`evaluateCoupon()` only checks that at least one applicable product is in the cart (`src/services/couponService.ts:79-87`), then computes the discount from the full `subtotalCents` (`:90-93`). A 50% coupon limited to the mouse, on a keyboard + mouse cart (20,800 cents), gives 10,400 cents off, not 3,950. Fix sketch: compute an eligible subtotal from the matching line items and discount only that.

**F9. One ADMIN can request, approve, and execute the same refund.**
`ADMIN` holds every action (`src/lib/auth/permissions.ts:29`), and no service compares `requestedByUserId`, `approvedByUserId`, and `executedByUserId` (`src/services/refundService.ts:92-172`). The approve/execute split is a role split, not a person split. Fix sketch: reject approval when `actor.id === refund.requestedByUserId`, and execution when `actor.id === refund.approvedByUserId`.

**F10. Check-then-act steps that are only safe because everything is synchronous (by reading).**
- Coupon limit: `evaluateCoupon()` reads `usedCount` (`src/services/couponService.ts:71`); `incrementUsage()` adds 1 later with no limit check (`src/repositories/couponsRepository.ts:30-37`).
- Refund execution: balance check at `src/services/refundService.ts:141`, writes at `:160-161`.
- Order numbers: `ORD-${1000 + list().length + 1}` (`src/services/orderService.ts:67-69`).
- Coupon codes: `findByCode()` then `create()` (`src/services/couponService.ts:39-51`).
None of these functions contain an `await`, so two requests cannot interleave inside one Node process. With a real async database each becomes a race. Fix sketch: conditional updates (`UPDATE ... SET used_count = used_count + 1 WHERE used_count < usage_limit`), unique constraints, a sequence for order numbers, and one transaction for refund execution.

**F11. Dashboard "Revenue" counts canceled orders and ignores refunds.**
`grossRevenueCents` sums `totalCents` of every visible order (`src/services/dashboardService.ts:36`). Canceling `ORD-1001` leaves revenue unchanged. Fix sketch: exclude `CANCELED`, and decide whether to show net revenue (`total - refunded`).

**F12. Forbidden or missing orders on the detail page do not produce a 403/404 page (by reading).**
`src/app/orders/[orderId]/page.tsx:37` calls `orderService.getOrder()`, which throws `AuthorizationError` or `NotFoundError`. Nothing catches it, and there is no `error.tsx` or `not-found.tsx` under `src/app`. The user sees the framework's generic error screen. The data does not leak; only the response is wrong. Fix sketch: catch `NotFoundError` and call `notFound()`, and map `AuthorizationError` to a friendly page.

**F13. There is no SUPPORT demo account.**
`roles` and `rolePermissions` define `SUPPORT` (`src/domain/models.ts:15`, `src/lib/auth/permissions.ts:31`), but `createDemoStore()` seeds only ADMIN, OPERATIONS, FINANCE, WAREHOUSE and two CUSTOMER users (`src/lib/demo/store.ts:67-110`). The login shortcuts list five accounts and omit Blair (`src/components/auth/LoginForm.tsx:18-24`; Blair's password is also `demo-customer`, `store.ts:108`). The SUPPORT-only UI branches (`src/app/page.tsx:34`, `src/components/orders/OrderActionPanel.tsx:112`) cannot be exercised without editing the seed.

**F14. `update()` with an unknown id writes an array property named "-1".**
`findIndex()` returns `-1` and `store.orders[-1] = ...` succeeds silently (`src/repositories/ordersRepository.ts:47-51`, same in `src/repositories/refundsRepository.ts:44-48`). Services always load the record first, so this is latent. Fix sketch: throw `NotFoundError` when `index === -1`.

**F15. Smaller verified details.**
- `paymentCaptured` is always `true` at creation (`src/services/orderService.ts:137`), so the guard in `requestRefund()` (`src/services/refundService.ts:60-62`) cannot fire today (by reading).
- Seed order `ORD-1001` charges 1,200 shipping on a 20,800 subtotal (`src/lib/demo/store.ts:182-185`), but `createOrder()` gives free shipping from 20,000 (`src/services/orderService.ts:115`). The same cart created through the API costs 17,680, not 18,880.
- Free shipping is decided on the pre-discount subtotal (`src/services/orderService.ts:115`).
- Two lines with the same `productId` fail with "One or more products do not exist." because `findMany()` de-duplicates (`src/services/orderService.ts:37-41`).
- `auditLogRepository.list()` exists (`src/repositories/auditLogRepository.ts:22-24`) but nothing calls it; the audit trail is write-only (by reading).
- A refund can still be requested on a canceled order (`src/services/refundService.ts:52-90` has no order-status check). That may be intended, because cancel does not refund money by itself.

### Family defect patterns that were checked and NOT found
| Pattern | Result | Evidence |
| --- | --- | --- |
| Headerless or cookieless request falls back to an admin | Not present. No cookie returns `null` and `requireActor()` throws `401` | `src/lib/auth/session.ts:20-39` |
| Validation errors become 500 | Not for parser errors: `ValidationError` maps to `400` with `details`. Only JSON syntax errors become 500 (F1) | `src/lib/validation/common.ts:19-21`, `src/lib/errors.ts:49-53` |
| Permissions defined but never enforced | Not present. All nine actions in `src/lib/auth/permissions.ts:14-24` are checked by a helper in `src/lib/auth/authorize.ts`, and each helper is called by a service | by reading |
| Cross-customer reads (IDOR) | Not present for orders and refunds. Customers get `403` on another customer's order | `src/lib/auth/authorize.ts:23-30` |

### How to confirm these findings
The repo's own test style makes most findings cheap to confirm without installing anything: a `node:test` file that calls `resetStore()` and then a service, added to the `test` script in `package.json`. [testing-rationale.md](../learning/testing-rationale.md#scenarios-to-confirm-each-finding) lists one scenario per finding with the result the code predicts.

| Finding | Smallest confirmation |
| --- | --- |
| F1 | `curl -X POST localhost:3000/api/session -H 'content-type: application/json' -d '{not json'` against `npm run dev`; expect 500 |
| F2 | `curl localhost:3000/api/coupons` with no cookie; expect 200 and both seeded coupons |
| F3, F4 | `orderService.cancelOrder(ops, "order_1001")` twice after `resetStore()`; expect two successes |
| F5 | create an order, refund it fully, then `fulfillmentService.transition(warehouse, id, "PICKING")`; expect `status: "READY_TO_PICK"` |
| F6 | two full-amount refunds on one order, approve both, execute both; expect the second execute to throw `ConflictError` and the refund to stay `APPROVED` |
| F7 | coupon with `usageLimit: 1`, create an order with it, cancel, create again; expect `ConflictError` |
| F8 | 50% coupon limited to `prod_mouse` on keyboard + mouse; expect `discountCents` 10,400 |
| F9 | ADMIN requests, approves and executes one refund; expect all three ids to be `user_admin` |

The F-numbers are stable across these docs. Nothing in this section was run while writing it.
