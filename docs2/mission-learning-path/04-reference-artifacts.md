### Mission 25: Write the Docs That Don't Exist
**Tier:** Senior  
**Time Estimate:** 90 minutes  
**Goal:** Turn code-reading skill into durable work aids.
**The Concept:** Documentation is the shared operations manual that prevents each new engineer from rediscovering the same rules.
**Design Intent Before You Read the Code:** Workflow docs should be action references, not essays. They should point to the exact files that own each decision. Poor docs describe features without telling engineers where to work.
**Find It In The Code:** Use `src/app/page.tsx` lines 24-78, `src/hooks/useApiMutation.ts` lines 24-71, `src/services/orderService.ts` lines 93-193, `src/services/refundService.ts` lines 52-172, and `src/lib/auth/permissions.ts` lines 28-40.

```text
Workflow reference rule:
Start at the user action, trace to hook, route, parser, service, repository, store, and refresh.
```

**The Aha Moment:** Good docs tell the next engineer where to put the next change.
**Socratic Checkpoint:** 1. Which flow deserves the first doc? 2. Which file owns permissions? 3. Which service owns financial risk? 4. Which tests prove boundaries? 5. Which gap should be documented honestly?
**How to self-grade:** Strong answers cite exact files and mention the missing real database/ORM and missing Git metadata.
**Connects To:** Every mission before this one.

## Doc 1: Junior Onboarding Checklist

- Run `npm install`, `npm run dev`, `npm run typecheck`, and `npm run test` using scripts from `package.json` lines 6-13.
- Read `src/domain/models.ts` lines 12-190 before touching feature code.
- Read `src/app/page.tsx` lines 24-78 to understand the dashboard.
- For a first PR, change a small component such as `Badge` (`src/components/ui/Badge.tsx` lines 12-45) or `SectionCard` (`src/components/ui/SectionCard.tsx` lines 12-28).
- Ask: which service owns this rule, which route exposes it, which test protects it?

## Doc 2: Architecture Guide For New Engineers

Navigate by layers: route in `src/app`, component in `src/components`, domain type in `src/domain/models.ts`, service in `src/services`, repository in `src/repositories`, store in `src/lib/demo/store.ts`, and test in `src/tests`. The create-order flow is the best practice path: `CreateOrderForm` lines 42-68, `/api/orders` lines 28-38, `parseCreateOrderInput` lines 16-70, `orderService.createOrder` lines 93-158.

## Doc 3: Code Review Checklist

- Did the change update domain types if vocabulary changed?
- Did route handlers remain thin?
- Did the service enforce permissions and business rules?
- Did validation reject hostile or malformed input?
- Did client code keep using the stable response envelope?
- Did tests cover the risky rule?

Use `src/lib/http/api.ts` lines 16-58, `src/lib/validation/common.ts` lines 23-112, and `src/lib/auth/authorize.ts` lines 17-84 as review anchors.

## Doc 4: Debugging Playbook

Login: `LoginForm` lines 31-41, `/api/session` lines 19-31, `authService` lines 18-71, `session.ts` lines 20-53.  
Create order: `CreateOrderForm` lines 42-68, `/api/orders` lines 28-38, `orderSchemas` lines 16-70, `orderService` lines 93-158.  
Fulfillment: `OrderActionPanel` lines 51-109, fulfillment route lines 17-33, `fulfillmentService` lines 18-85.  
Refunds: `OrderActionPanel` lines 112-158, refund routes lines 17-33, `refundService` lines 52-172.

## Doc 5: Change Playbook

1. Branch locally if using Git; this folder currently has no `.git` metadata.
2. Add or adjust types in `src/domain/models.ts`.
3. Add validation in `src/lib/validation`.
4. Add service rules in `src/services`.
5. Add repository access only when persistence needs change.
6. Add route handlers in `src/app/api`.
7. Add UI in `src/components` or pages in `src/app`.
8. Add tests in `src/tests`.
9. Run `npm run typecheck`, `npm run lint`, and `npm run test`.

## Doc 6: Senior Ownership Notes

Monitor auth hardening, transactional refund execution, repository update safety, route integration tests, and the migration path from demo store to database. Leave the explicit service/repository layering alone unless a refactor makes boundaries clearer. Evidence: `src/services/refundService.ts` lines 145-161, `src/lib/auth/session.ts` lines 41-48, `src/repositories/ordersRepository.ts` lines 47-51, and `src/lib/demo/store.ts` lines 262-280.

## Doc 7: Interview Walkthrough

"I worked on a Next.js order operations app. The dashboard is server-rendered and protected by session checks (`src/app/page.tsx` lines 24-34). Client mutations share a hook (`src/hooks/useApiMutation.ts` lines 24-71). API routes validate and delegate (`src/app/api/orders/route.ts` lines 28-38). Services own business rules such as pricing, fulfillment, permissions, and refunds (`src/services/orderService.ts` lines 93-193, `src/services/refundService.ts` lines 52-172). Repositories isolate an in-memory store (`src/repositories/ordersRepository.ts` lines 27-53, `src/lib/demo/store.ts` lines 262-280). The key lesson is that operational software becomes maintainable when rules are visible at the right layer."

