# Reference Suite

## Doc 1: Junior Onboarding Guide

Start with `package.json` lines 6-13 for scripts, then `src/domain/models.ts` lines 12-190 for vocabulary, then `src/app/page.tsx` lines 24-78 for the main page. Run `npm install`, `npm run dev`, `npm run typecheck`, and `npm run test`; those scripts are declared in `package.json` lines 6-13. No environment variables, migrations, or seed scripts are required because demo data is created in `src/lib/demo/store.ts` lines 66-260 and exposed through `getStore` lines 266-280.

First PR checklist:

- Can you name the route, service, repository, and model touched by the change?
- Did you update a service rule instead of putting business logic only in a component?
- Did you add or update a test if permissions, validation, state transitions, or money changed?
- Did you keep API responses compatible with `useApiMutation` (`src/hooks/useApiMutation.ts` lines 41-58)?

## Doc 2: Mid-Level Architecture Guide

The system is layered: pages and components render workflows, route handlers authenticate and parse, services enforce business decisions, repositories isolate storage, and the demo store holds records. Concrete examples: `OrderActionPanel` posts workflow actions (`src/components/orders/OrderActionPanel.tsx` lines 37-158), route handlers call services (`src/app/api/orders/[orderId]/fulfillment/route.ts` lines 17-33), services enforce state machines (`src/services/fulfillmentService.ts` lines 18-85), repositories write cloned records (`src/repositories/ordersRepository.ts` lines 42-53), and the store is process-global (`src/lib/demo/store.ts` lines 262-280).

Data-flow rule: if a feature changes what users may do, look at `src/lib/auth/permissions.ts` lines 28-40, then `src/lib/auth/authorize.ts` lines 17-84, then the relevant service.

## Doc 3: Senior Ownership Guide

Technical debt register:

- Demo persistence is not durable (`src/lib/demo/store.ts` lines 262-280).
- Passwords are plaintext demo values (`src/services/authService.ts` lines 20-24).
- Session cookie `secure` is false (`src/lib/auth/session.ts` lines 41-48).
- Refund execution lacks a transaction boundary (`src/services/refundService.ts` lines 145-161).
- Repository update methods do not handle missing indexes (`src/repositories/ordersRepository.ts` lines 47-51 and `src/repositories/refundsRepository.ts` lines 44-48).

Upgrade path: production auth, database with migrations, transactional service methods, route integration tests, then typed API clients.

## Doc 4: Code Review Guide

Review in this order:

1. Domain vocabulary: did types or statuses change in `src/domain/models.ts` lines 12-190?
2. Authorization: did permission matrix and ownership checks move together (`src/lib/auth/permissions.ts` lines 28-40 and `src/lib/auth/authorize.ts` lines 17-84)?
3. Validation: does incoming HTTP data pass through parser functions (`src/lib/validation/common.ts` lines 23-112)?
4. Services: are business rules centralized in services like `orderService`, `fulfillmentService`, or `refundService`?
5. Persistence: are repositories used instead of direct store access outside repository files?
6. UI: does JSX display state but not become the only enforcement point?
7. Tests: does the change resemble existing tests in `src/tests` lines cited above?

Example review comment: "This button check mirrors `RefundQueue` lines 45-76, but the service must still enforce the rule the way `refundService.approveRefund` does in lines 92-105."

## Doc 5: Debugging Guide

For login bugs: inspect `LoginForm` lines 31-41, `/api/session` lines 19-31, `authService.login` lines 18-47, and cookie writing lines 41-48 in `src/lib/auth/session.ts`.

For order bugs: inspect `CreateOrderForm` lines 42-68, `parseCreateOrderInput` lines 16-70, `orderService.createOrder` lines 93-158, and `ordersRepository.create` lines 42-45.

For refund bugs: inspect `OrderActionPanel` lines 112-158, `src/app/api/orders/[orderId]/refunds/route.ts` lines 17-33, `refundService` lines 52-172, and `RefundQueue` lines 45-80.

For permission bugs: inspect `permissions.ts` lines 28-40, `authorize.ts` lines 17-84, then the service method.

## Doc 6: Change Playbook

To add a feature:

1. Add or adjust domain types in `src/domain/models.ts`.
2. Add validation at the HTTP edge in `src/lib/validation`.
3. Add service behavior under `src/services`.
4. Add repository methods only if persistence access changes.
5. Add route handlers under `src/app/api`.
6. Add or update components under `src/components`.
7. Add tests under `src/tests` when validation, permissions, money, or state transitions change.
8. Run `npm run typecheck`, `npm run lint`, and `npm run test` from scripts in `package.json` lines 6-13.

## Doc 7: Interview Walkthrough

Talk track:

"Marketplace Desk is a Next.js App Router training app for marketplace operations. The dashboard is server-rendered and protected by a session check (`src/app/page.tsx` lines 24-34). Client components use one mutation hook (`src/hooks/useApiMutation.ts` lines 24-71). API routes parse requests and call services (`src/app/api/orders/route.ts` lines 28-38). Services own business rules, such as order pricing and cancellation (`src/services/orderService.ts` lines 93-193) and refund approval/execution (`src/services/refundService.ts` lines 92-172). Repositories wrap an in-memory demo store (`src/repositories/ordersRepository.ts` lines 27-53 and `src/lib/demo/store.ts` lines 262-280). The most important design choice is keeping permissions, validation, state transitions, and persistence boundaries explicit so new engineers can reason about operational risk."

