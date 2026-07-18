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
