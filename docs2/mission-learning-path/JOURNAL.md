# Mission Journal

## Mission Design Rationale

The mission order follows how a senior engineer reads this repo: first identify the runtime and entry points, then learn domain language, then trace UI components, then trace API and service boundaries, then evaluate architecture and risk. The codebase supports that path because `package.json` lines 6-13 expose scripts, `src/domain/models.ts` lines 12-190 exposes the vocabulary, `src/app/page.tsx` lines 24-78 exposes the dashboard, `src/hooks/useApiMutation.ts` lines 24-71 exposes client mutations, and the services expose the rules.

## Why Missions Are Ordered This Way

Missions 1-8 build orientation: app heartbeat, folders, TypeScript, components, routes, props, data flow, and navigation. Missions 9-17 build mid-level judgment: state location, custom hooks, side effects, API contracts, middleware-like chains, end-to-end tracing, diff review, composition, and type inference. Missions 18-24 build ownership: architecture decisions, bugs, performance, security, tests, and history.

## Chosen Code Paths

- Login was chosen because it spans UI, API, auth service, sessions, cookies, and redirects (`src/components/auth/LoginForm.tsx` lines 31-41, `src/app/api/session/route.ts` lines 19-31, `src/services/authService.ts` lines 18-47, `src/lib/auth/session.ts` lines 41-48).
- Create order was chosen because it teaches server-authoritative pricing (`src/components/orders/CreateOrderForm.tsx` lines 42-68, `src/services/orderService.ts` lines 111-158).
- Refund execution was chosen because it is the riskiest financial workflow (`src/services/refundService.ts` lines 127-172).
- Fulfillment was chosen because it has a visible state machine (`src/services/fulfillmentService.ts` lines 18-51).

## Skills By Tier

- Junior: locate files, identify ownership, read typed props, trace one route.
- Mid-Level: follow a mutation end to end, understand contracts, review diffs, predict side effects.
- Senior: evaluate security, performance, transactions, tests, and maintainability.

## What A Senior Engineer Would Do Differently At Each Checkpoint

A senior answer will not stop at "this works." It will ask: who owns the rule, what happens if the user bypasses the UI, how does stale data behave, what should be tested, and how would this change under real persistence. Those questions point to services (`src/services`), route handlers (`src/app/api`), and tests (`src/tests`).

