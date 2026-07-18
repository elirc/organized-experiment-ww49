# Senior Engineer Guide

## Architectural Critique

| Dimension | Score | Evidence |
| --- | ---: | --- |
| Scalability | 2/5 | The store is in-memory and process-local (`src/lib/demo/store.ts` lines 262-280). This is fine for training but not production. |
| TypeScript discipline | 4/5 | `strict` is enabled (`tsconfig.json` lines 2-8), domain unions are explicit (`src/domain/models.ts` lines 12-57), and validation converts unknown payloads (`src/lib/validation/orderSchemas.ts` lines 16-81). |
| Separation of concerns | 4/5 | Routes call services, services call repositories, repositories call store (`src/app/api/orders/route.ts` lines 28-38, `src/services/orderService.ts` lines 93-158, `src/repositories/ordersRepository.ts` lines 42-53). |
| Testability | 3/5 | Core services and validation have focused Node tests (`src/tests` lines cited below), but route handlers and client interactions are not tested. |
| Maintainability | 4/5 | Permission matrix, error mapping, validation, and money utilities are centralized (`src/lib/auth/permissions.ts` lines 28-40, `src/lib/http/api.ts` lines 16-58, `src/lib/money.ts` lines 14-27). |
| Security posture | 2/5 | Auth and ownership checks exist, but cookies use `secure: false` and demo passwords are plaintext (`src/lib/auth/session.ts` lines 41-48, `src/services/authService.ts` lines 20-24). |
| Performance | 3/5 | Data set is tiny; repositories do repeated linear scans and service aggregation recomputes every page load (`src/repositories/ordersRepository.ts` lines 16-39, `src/services/dashboardService.ts` lines 20-39). |

## Performance Audit

Finding: `toSafeOrder` loads a user for each order (`src/repositories/ordersRepository.ts` lines 16-24), and `list` maps every order through it (`src/repositories/ordersRepository.ts` lines 27-30). With a real database this becomes an N+1 query pattern.

Corrected production-style shape:

```ts
// Based on src/repositories/ordersRepository.ts lines 16-30.
// Build a user lookup once, then enrich every order from the map.
function listSafeOrdersWithUserMap(): SafeOrder[] {
  const store = getStore(); // Same store boundary as current repository.
  const usersById = new Map(store.users.map((user) => [user.id, user]));

  return store.orders.map((order) => {
    const customer = usersById.get(order.customerId); // No repeated repository lookup.
    return {
      ...cloneRecord(order),
      customerName: customer?.name ?? "Unknown customer",
      customerEmail: customer?.email ?? "unknown@example.com",
    };
  });
}
```

Finding: `nextOrderNumber` derives the number from `ordersRepository.list().length` (`src/services/orderService.ts` lines 67-69). In concurrent production traffic this can collide. A real database sequence or unique order-number service would be needed.

## Security Audit

Finding: session cookies are HTTP-only and same-site lax, which is good, but `secure` is false (`src/lib/auth/session.ts` lines 41-48). For production:

```ts
// Based on src/lib/auth/session.ts lines 41-48.
(await cookies()).set(SESSION_COOKIE, token, {
  httpOnly: true, // Keep JavaScript from reading the token.
  sameSite: "lax", // Keep basic CSRF resistance.
  secure: process.env.NODE_ENV === "production", // Require HTTPS in production.
  path: "/",
  maxAge: 60 * 60 * 8,
});
```

Finding: plaintext demo passwords are compared directly (`src/services/authService.ts` lines 20-24). This is acceptable for the zero-install demo but must become password hashing in production.

```ts
// Based on src/services/authService.ts lines 20-24.
// Production intent: compare a submitted password to a stored password hash.
const passwordMatches = await verifyPassword(input.password, user.passwordHash);
if (!user || !passwordMatches) {
  throw new AuthenticationError("Incorrect email or password.");
}
```

Finding: the coupon GET route does not require an actor (`src/app/api/coupons/route.ts` lines 17-24). If coupon data is considered internal pricing strategy, require `requireActor()` before listing.

## TypeScript Discipline Review

Strong points:

- Domain status values are represented as unions, not unbounded strings (`src/domain/models.ts` lines 23-57).
- API input parsers return typed objects (`src/lib/validation/orderSchemas.ts` lines 16-32).
- The custom hook has a typed options object (`src/hooks/useApiMutation.ts` lines 17-22).

Weak points:

- `ordersRepository.update` assumes the record exists and writes to `store.orders[index]` without checking `index === -1` (`src/repositories/ordersRepository.ts` lines 47-51).
- `refundsRepository.update` has the same risk (`src/repositories/refundsRepository.ts` lines 44-48).
- `RunOptions.body` is `unknown`, which is flexible but means API-specific payload contracts are not encoded at call sites (`src/hooks/useApiMutation.ts` lines 17-22).

## Custom Abstractions Inventory

- `useApiMutation`: shared client mutation abstraction (`src/hooks/useApiMutation.ts` lines 24-71).
- `ok` and `handleRouteError`: HTTP response envelope abstraction (`src/lib/http/api.ts` lines 16-58).
- Validation primitives: `expectObject`, `expectString`, `expectInteger`, and friends (`src/lib/validation/common.ts` lines 23-112).
- Authorization helpers: action checks and ownership checks (`src/lib/auth/authorize.ts` lines 17-84).
- Repositories: data access wrappers over demo store (`src/repositories/ordersRepository.ts` lines 27-53).
- `auditService.record`: event logging abstraction (`src/services/auditService.ts` lines 14-29).

## Testing Assessment

Existing tests cover customer refund approval denial (`src/tests/auth-permissions.test.ts` lines 9-19), malformed order quantities (`src/tests/validation-boundary.test.ts` lines 7-37), invalid fulfillment regression (`src/tests/order-state-transitions.test.ts` lines 7-15), and customer order isolation (`src/tests/data-isolation.test.ts` lines 8-19). Missing high-value tests include successful order creation with coupon usage, refund execution updating parent order totals, expired session cleanup, and repository update failure behavior.

Complete runnable test to add:

```ts
import assert from "node:assert/strict";
import test from "node:test";

import { resetStore } from "../lib/demo/store";
import { usersRepository } from "../repositories/usersRepository";
import { ordersRepository } from "../repositories/ordersRepository";
import { refundService } from "../services/refundService";

test("executing an approved refund updates the parent order refunded balance", () => {
  resetStore();
  const finance = usersRepository.toSafeUser(usersRepository.findById("user_finance")!);

  const approved = refundService.approveRefund(finance, "refund_2001");
  const executed = refundService.executeRefund(finance, approved.id);
  const order = ordersRepository.findById("order_1002")!;

  assert.equal(executed.status, "EXECUTED");
  assert.equal(order.refundedCents, 7900);
  assert.equal(order.status, "PARTIALLY_REFUNDED");
});
```

This test targets `refundService.executeRefund` lines 127-172 and the seeded refund in `src/lib/demo/store.ts` lines 215-228.

## Bug Injection Exercise

Do not modify production code. Use these as thinking drills.

1. Symptom: a customer can see another customer's refund in the queue. Test scenario: log in as Alex and assert only refunds attached to Alex's orders appear. Relevant code: `refundService.listRefunds` lines 38-50 and `src/tests/data-isolation.test.ts` lines 8-19.
2. Symptom: a packed order can move backward to picking. Test scenario: assert `assertValidFulfillmentTransition("PACKED", "PICKING")` throws. Relevant code: `src/services/fulfillmentService.ts` lines 18-51.
3. Symptom: creating an order with `"2"` as quantity succeeds. Test scenario: call `parseCreateOrderInput` with a string quantity. Relevant code: `src/lib/validation/orderSchemas.ts` lines 33-48 and `src/tests/validation-boundary.test.ts` lines 7-37.
4. Symptom: executing a refund does not reduce the remaining refundable balance. Test scenario: execute `refund_2001`, then read `order_1002.refundedCents`. Relevant code: `src/services/refundService.ts` lines 145-161.
5. Symptom: support staff can create coupons. Test scenario: use a support actor against `couponService.createCoupon`. Relevant code: `src/lib/auth/permissions.ts` lines 28-35 and `src/services/couponService.ts` lines 25-61.

## Git History Learning Exercise

This folder is not a Git repository, so these are realistic commit-message drills rather than actual history.

1. `Add service-layer authorization for order reads`: implies a move from route-only auth to reusable service ownership checks, visible in `src/services/orderService.ts` lines 82-90.
2. `Introduce refund approval before execution`: implies financial checkpoint separation, visible in `src/services/refundService.ts` lines 92-172.
3. `Centralize mutation response envelopes`: implies client code had duplicated error parsing before `src/lib/http/api.ts` lines 16-58 and `src/hooks/useApiMutation.ts` lines 41-58.
4. `Move product pricing server-side`: implies earlier code may have trusted client totals; current order input accepts only IDs and quantities (`src/lib/validation/orderSchemas.ts` lines 16-70).
5. `Add customer data isolation tests`: implies ownership leaks were a risk; see `src/tests/data-isolation.test.ts` lines 8-19.

## If I Owned This Codebase

| Item | Effort | Impact | Why |
| --- | --- | --- | --- |
| Replace demo store with a real DB and migrations | Large | High | Persistence is in-memory (`src/lib/demo/store.ts` lines 262-280). |
| Add transactional refund execution | Medium | High | Refund execution updates order and refund separately (`src/services/refundService.ts` lines 145-161). |
| Harden auth for production | Medium | High | Plaintext demo passwords and non-secure local cookies are documented risks (`src/services/authService.ts` lines 20-24, `src/lib/auth/session.ts` lines 41-48). |
| Add route-handler integration tests | Medium | Medium | Current tests target services and validation, not API handlers (`src/tests/*.test.ts`). |
| Make repository update methods throw on missing records | Small | Medium | Current update methods assume index exists (`src/repositories/ordersRepository.ts` lines 47-51). |
| Add typed API clients for mutation payloads | Medium | Medium | `useApiMutation` accepts `unknown` bodies (`src/hooks/useApiMutation.ts` lines 17-22). |

