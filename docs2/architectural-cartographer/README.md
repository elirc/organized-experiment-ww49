# Architectural Cartographer

This suite is a top-down map of the Marketplace Desk codebase. Use it when you want to understand how the whole system thinks before you touch a feature. The repo is a Next.js App Router project with server-rendered pages, API route handlers, client components for mutations, service-layer business rules, repository wrappers over an in-memory demo store, cookie-backed demo sessions, and Node test files. Those claims are anchored in `package.json` lines 1-21, `src/app/page.tsx` lines 24-78, `src/app/api/orders/route.ts` lines 17-38, `src/hooks/useApiMutation.ts` lines 24-71, `src/services/orderService.ts` lines 71-193, `src/repositories/ordersRepository.ts` lines 27-53, `src/lib/demo/store.ts` lines 262-280, `src/lib/auth/session.ts` lines 20-53, and `src/tests/data-isolation.test.ts` lines 1-19.

## Recommended Reading Order

1. `00-reading-map.md`: build the first mental model and choose the top files to read.
2. `01-junior-engineer.md`: learn setup, folders, entry points, components, routes, and beginner TypeScript patterns.
3. `02-mid-level-engineer.md`: trace a feature end to end and learn where state, contracts, and service boundaries live.
4. `03-senior-engineer.md`: critique the system, identify risks, and practice ownership judgment.
5. `04-reference-suite.md`: keep this nearby while reviewing diffs, debugging, or explaining the system out loud.

## How To Work Through Checkpoints

Every checkpoint includes questions and a self-grading section immediately after the questions. Answer before reading the rubric, then compare your answer to the rubric. A strong answer should cite real files and line ranges. For example, if you say "refund execution updates the order total," the support is `src/services/refundService.ts` lines 145-161.

## What This Suite Is Not

It is not a passive tour. It is a map for learning how to read unfamiliar systems. When the docs ask you to explain a flow, speak it as if you were explaining the warehouse-to-finance handoff in this app: a dashboard button starts the request, the route validates it, the service enforces the rule, the repository persists it, and the UI refreshes from server data.

