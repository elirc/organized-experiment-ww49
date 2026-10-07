# Testing Rationale

## `finance-only refund approval rejects a customer actor`
- Test file: `src/tests/auth-permissions.test.ts`
- Why this behavior matters in production:
  Refund approval is a financial control point. If the wrong role can call `approveRefund()` in `src/services/refundService.ts`, the UI role gating in `src/components/refunds/RefundQueue.tsx` is irrelevant because a direct API call still succeeds.
- What class of bug this catches:
  Missing or regressed service-layer authorization.
- What a more thorough production suite would add:
  Route-level tests against `src/app/api/refunds/[refundId]/approve/route.ts`, plus positive cases for finance and admin actors.
- **Clarification:** the test proves a CUSTOMER is rejected. It does not prove the action is "finance-only": ADMIN also holds `refunds:approve` (`src/lib/auth/permissions.ts:29`).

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

## Does `npm test` Run These Tests?
Yes. The `test` script in `package.json` lists all four files by name:

```text
node --loader ./scripts/alias-loader.mjs --experimental-strip-types --test src/tests/auth-permissions.test.ts src/tests/validation-boundary.test.ts src/tests/order-state-transitions.test.ts src/tests/data-isolation.test.ts
```

Facts read from the repo (no command was run for this review):

| Question | Answer | Where it comes from |
| --- | --- | --- |
| Do all four listed files exist? | Yes, and there are no other test files in `src/tests` | the tracked file list |
| Does it need `node_modules`? | No. The tests import only `node:test`, `node:assert/strict`, and files under `src/`. None of the imported modules touch `next`, `react`, or any package | by reading the imports of the four test files and of the services they call |
| Why the loader? | Source files import with `@/...` and without `.ts` extensions. `scripts/alias-loader.mjs:28-53` maps `@/` to `src/` and tries `.ts`, `.tsx`, `.js`, `.mjs` and `index.*` | by reading |
| Why `--experimental-strip-types`? | Node removes TypeScript types at load time. This only works because the code uses no TypeScript-only runtime syntax such as `enum` or parameter properties | by reading `src/domain/models.ts:12-57`, which uses `as const` arrays instead of enums |
| Warnings? | Both `--loader` and `--experimental-strip-types` are experimental Node flags, so expect `ExperimentalWarning` lines on stderr. Warnings do not fail a `node --test` run | Node's documentation for those flags |
| Will a new test file run automatically? | No. A new file must be added to the script by hand, because the script lists files instead of using a glob | by reading `package.json` |
| Does `npm run typecheck` work without install? | No. It runs `node node_modules/typescript/bin/tsc` | by reading `package.json` |

`resetStore()` (`src/lib/demo/store.ts:278-280`) replaces the global store. Two tests call it (`auth-permissions.test.ts:12`, `data-isolation.test.ts:11`). The other two do not need it: they test pure functions with no store access.

## What Each Test Proves, And What It Does Not
| Test | Proves | Does not prove |
| --- | --- | --- |
| `finance-only refund approval rejects a customer actor` (`src/tests/auth-permissions.test.ts:9-20`) | A CUSTOMER calling `approveRefund()` gets `AuthorizationError` with status 403 | That FINANCE or ADMIN *can* approve (no positive case); anything about execute; anything about the route or cookie |
| `order schema rejects string quantities before any service code runs` (`src/tests/validation-boundary.test.ts:7-37`) | `parseCreateOrderInput()` rejects `quantity: "2"` with 400 | Range limits (1-25), address rules, coupon code handling, or that the route actually calls the parser |
| `fulfillment transition guard blocks packed orders from moving back to picking` (`src/tests/order-state-transitions.test.ts:7-15`) | One illegal move throws `ConflictError` 409 | Any legal move; any other illegal move; the role check in `transition()`; the cancel path that skips this guard (F3) |
| `customer order listing only returns orders owned by that customer` (`src/tests/data-isolation.test.ts:8-19`) | Alex's list is exactly `["ORD-1001"]` | Detail access (`getOrder()`), refund list isolation, or that Blair sees only `ORD-1002` |

The test titles promise slightly more than the bodies check. "finance-only" is asserted only from the negative side, and "before any service code runs" is true because the test never calls a service, not because it checks call order.

## Scenarios To Confirm Each Finding
None of these was run for this review. Each row is a scenario you can write as a `node:test` case in the existing style, with the result the code predicts when read line by line. The ids (P for service-level, R for route-level) are only labels for cross-references. Finding numbers refer to [the architecture README](../architecture/README.md#verified-findings).

| Id | Scenario | Predicted result | Finding |
| --- | --- | --- | --- |
| P1 | approve then execute `refund_2001` twice | first 200-equivalent, second 409; `refundedCents` 7,900; status `PARTIALLY_REFUNDED` | none (safe) |
| P2 | Blair requests 25,601 on a 25,600 order | 400; 25,600 accepted | none (safe) |
| P3 | two 25,600 requests on the same order, both approved, both executed | both approvals succeed; first executes; second 409 and stays APPROVED | F6 |
| P4 | coupon with `usageLimit: 1` used, order canceled, used again | second and third use 409; `usedCount` stays 1 | F7 |
| P5 | 50% coupon limited to mouse, cart keyboard + mouse | discount 10,400 | F8 |
| P6 | warehouse `PACKED -> CANCELED`; ops cancels PACKED `ORD-1001`; ops cancels SHIPPED `ORD-1002` | 409; success; 409 | F3 |
| P7 | cancel `ORD-1001` twice | second succeeds, one more audit row | F4 |
| P8 | fully refund a new order, then pick, then cancel | status REFUNDED, then READY_TO_PICK, then CANCELED | F4, F5 |
| P9 | ADMIN requests, approves, executes one refund | all three user ids are `user_admin` | F9 |
| P10 | Alex reads and refunds Blair's order; Alex's refund list | 403, 403, empty list; unknown id 404 | none (safe) |
| P11 | FINANCE cancels, OPERATIONS ships, WAREHOUSE executes, FINANCE creates order, FINANCE creates coupon; approve on missing id as CUSTOMER and as FINANCE | all 403; 403 then 404 | none (safe) |
| P12 | roles of seeded users | no SUPPORT | F13 |
| P13 | two lines with the same product | "One or more products do not exist." | F15 |
| P14 | totals for 1 mouse and for keyboard + mouse + LAUNCH15 | 9,100; 17,680 with free shipping; number `ORD-1004` | F15 |
| P15 | seed `ORD-1001` shipping | 1,200 on a 20,800 subtotal | F15 |
| P16 | revenue before and after canceling `ORD-1001` | 44,480 both times | F11 |
| P17 | duplicate coupon; PERCENT 91; lowercase code to the service; coupon for a made-up product | 409; 400; 400; accepted | F8 notes |
| P18 | login, then expire the session | actor, then `null`, session removed; uppercase email at service level 401 | none (safe) |
| P19 | refund request on a canceled order | accepted | F15 |
| P20 | `ordersRepository.update()` with an unknown id | array gets a `"-1"` property; length unchanged | F14 |
| R1 | `GET /api/orders` with no cookie | 401 `AUTHENTICATION_REQUIRED` | none (safe) |
| R2 | `GET /api/coupons` with no cookie | 200 with both coupons | F2 |
| R3 | login with `"  OWEN@market.dev "`; wrong password; 3-char password | 200 + `httpOnly`, `secure: false`, `maxAge` 28800; 401; 400 | none |
| R4 | `POST /api/orders` and `POST /api/session` with `{not json` | 500 `INTERNAL_SERVER_ERROR` | F1 |
| R5 | same broken body, no cookie | 401 | none |
| R6 | string quantity over HTTP | 400 with `details: [{ field: "items[0].quantity", ... }]` | none |
| R7 | approve, execute, execute over HTTP as FINANCE | 200, 200, 409 | none (safe) |
| R8 | approve over HTTP as Alex | 403 `FORBIDDEN` | none |
| R9 | warehouse posts `LOST`, `PICKING`, `SHIPPED` on PACKED `ORD-1001` | 400, 409, 200 | none |
| R10 | logout, then reuse the old token | 200, then 401 | none |

Route-level rows (R1-R10) need `next/server` and `next/headers`. Without installing Next.js, a small extra loader that points those two specifiers at shim files (a `NextResponse.json()` that returns a plain `Response`, and a `cookies()` backed by a `Map`) would let the real route files run under `node --test`. With `npm install`, `curl` against `npm run dev` is simpler.

## Tests Worth Adding, Tied To Findings
Write them in the existing style (`node:test`, `assert.throws`, `resetStore()` first) and add each file to the `test` script.

| Test | Expected today | Expected after the fix | Finding |
| --- | --- | --- | --- |
| `cancelOrder()` on a PACKED order | succeeds | decide: either allow and update `allowedTransitions.PACKED`, or 409 | F3 |
| `cancelOrder()` twice | succeeds twice | 409 the second time | F4 |
| fully refund, then `transition(..., "PICKING")` | status `READY_TO_PICK` | 409, or refund state kept in its own field | F5 |
| two full refunds, approve both | both approved | second approval 409 | F6 |
| coupon `usageLimit: 1`, create, cancel, create | 409 | allowed (if redemptions are released) | F7 |
| restricted 50% coupon on mixed cart | 10,400 | 3,950 | F8 |
| ADMIN approves own refund | succeeds | 403 or 409 | F9 |
| route POST with invalid JSON | 500 | 400 | F1 |
| `GET /api/coupons` without cookie | 200 | 401 | F2 |
| positive approve as FINANCE and as ADMIN | 200 | 200 | fills the gap in `auth-permissions.test.ts` |
| table of every pair in `allowedTransitions` | matches table | matches table | fills the gap in `order-state-transitions.test.ts` |
| Blair's list is `["ORD-1002"]`; Alex `getOrder("order_1002")` is 403 | as stated | as stated | fills the gap in `data-isolation.test.ts` |

Rows marked "Expected today" describe current behavior. A test that pins a bug should be written against the fixed behavior and fail first.
