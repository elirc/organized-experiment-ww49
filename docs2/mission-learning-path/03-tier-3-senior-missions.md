### Mission 18: Reverse-Engineer the Architecture Decisions
**Tier:** Senior  
**Time Estimate:** 60 minutes  
**Goal:** Infer why the codebase is layered the way it is.
**The Concept:** Architecture is the workflow policy behind the warehouse floor.
**Design Intent Before You Read the Code:** Pages should not own business rules, routes should not own pricing, repositories should not own authorization, and services should coordinate rules. Poor architecture hides important decisions in random files.
**Find It In The Code:** Open `src/app/page.tsx` lines 24-78, `src/app/api/orders/route.ts` lines 28-38, `src/services/orderService.ts` lines 93-158, and `src/repositories/ordersRepository.ts` lines 27-53.

```ts
const snapshot = dashboardService.getSnapshot(currentActor); // Page asks for a view model.
const input = parseCreateOrderInput(await request.json()); // Route validates boundary input.
const order = orderService.createOrder(actor, input); // Service owns business rules.
ordersRepository.create(order); // Repository owns persistence write.
```

**The Aha Moment:** The architecture is designed to make business rules reviewable.
**Socratic Checkpoint:** 1. Why are pages thin? 2. Why are services central? 3. Why do repositories clone? 4. Which layer would change for a real database? 5. What pattern should future features follow?
**How to self-grade:** Strong answers cite every file above plus `src/lib/demo/store.ts` lines 262-280.
**Connects To:** Mission 19 and Mission 22.

### Mission 19: Find the Bugs Before They Happen
**Tier:** Senior  
**Time Estimate:** 60 minutes  
**Goal:** Identify likely bugs by reading boundaries and assumptions.
**The Concept:** Senior debugging is pre-debugging: you inspect where handoffs could drop an order.
**Design Intent Before You Read the Code:** Risk hides at trust boundaries, multi-write operations, and direct object access. Poor systems do not make these boundaries visible.
**Find It In The Code:** Open `src/repositories/ordersRepository.ts` lines 47-51, `src/repositories/refundsRepository.ts` lines 44-48, `src/services/refundService.ts` lines 145-161, and `src/lib/auth/session.ts` lines 41-48.

```ts
const index = store.orders.findIndex((candidate) => candidate.id === order.id);
store.orders[index] = cloneRecord(order); // If index is -1, this writes an unexpected property instead of throwing clearly.
```

```ts
ordersRepository.update(updatedOrder);
refundsRepository.update(updatedRefund); // Two writes need transactional thinking in production.
```

**The Aha Moment:** Read for the assumptions code does not check.
**Socratic Checkpoint:** 1. What happens if update cannot find a record? 2. What happens if refund write succeeds but order write fails? 3. Why is `secure: false` risky? 4. What direct URL access risk is already handled? 5. Which tests are missing?
**How to self-grade:** Strong answers cite repository update lines, refund execution lines, session cookie lines, and `src/services/orderService.ts` lines 82-90 for read access.
**Connects To:** Mission 20 and Mission 23.

### Mission 20: The Bug Injection Challenge
**Tier:** Senior  
**Time Estimate:** 75 minutes  
**Goal:** Practice turning user-visible symptoms into targeted tests.
**The Concept:** A bug report is a shipment complaint. You trace the station most likely to have failed.
**Design Intent Before You Read the Code:** Bugs should be reproduced at the smallest layer that proves the rule. Poor debugging starts in the UI for every problem.
**Find It In The Code:** Open `src/tests/*.test.ts`, `src/services/fulfillmentService.ts` lines 44-51, and `src/services/refundService.ts` lines 127-172.

```ts
assert.throws(() => assertValidFulfillmentTransition("PACKED", "PICKING"), (error) => {
  assert.ok(error instanceof ConflictError); // Test exact business failure.
  assert.equal(error.status, 409); // Test API-relevant status.
  return true;
});
```

**The Aha Moment:** The right test level makes the bug obvious.
**Socratic Checkpoint:** 1. Which bug belongs in a parser test? 2. Which bug belongs in a service test? 3. Which bug needs route integration? 4. Why reset the store? 5. Which existing test is your model?
**How to self-grade:** Strong answers cite `src/tests/validation-boundary.test.ts` lines 7-37, `src/tests/order-state-transitions.test.ts` lines 7-15, and `src/lib/demo/store.ts` lines 278-280.
**Connects To:** Mission 23.

### Mission 21: Performance X-Ray
**Tier:** Senior  
**Time Estimate:** 60 minutes  
**Goal:** Spot performance limits before they matter.
**The Concept:** Performance is the speed of the whole fulfillment line, not just one worker moving fast.
**Design Intent Before You Read the Code:** Small demo scans are fine, but production code should avoid repeated linear joins and unstable IDs. Poor scaling hides in harmless-looking maps and finds.
**Find It In The Code:** Open `src/repositories/ordersRepository.ts` lines 16-30, `src/services/orderService.ts` lines 67-69, and `src/services/dashboardService.ts` lines 20-39.

```ts
const customer = usersRepository.findById(order.customerId); // Repeated lookup per order.
return getStore().orders.map((order) => toSafeOrder(order)); // Fine for tiny seed data, N+1-shaped later.
```

```ts
return `ORD-${1000 + ordersRepository.list().length + 1}`; // Length-derived identifiers are not concurrency-safe.
```

**The Aha Moment:** Demo-simple code often shows exactly where production architecture must grow.
**Socratic Checkpoint:** 1. Where is the N+1-shaped pattern? 2. Why can order numbers collide? 3. What would a DB index solve? 4. What dashboard metrics recompute every load? 5. Which optimization is premature for this demo?
**How to self-grade:** Strong answers cite the files above and distinguish demo acceptability from production risk.
**Connects To:** Mission 18 and Mission 24.

### Mission 22: The Security Audit
**Tier:** Senior  
**Time Estimate:** 70 minutes  
**Goal:** Audit auth, authorization, validation, and sensitive data handling.
**The Concept:** Security is the locked chain of custody for each order and refund.
**Design Intent Before You Read the Code:** Cookies identify sessions, services enforce permissions, parsers validate inputs, and safe models prevent leaks. Poor security trusts the browser.
**Find It In The Code:** Open `src/lib/auth/session.ts` lines 20-53, `src/services/authService.ts` lines 18-71, `src/lib/auth/permissions.ts` lines 28-40, `src/lib/auth/authorize.ts` lines 17-84, and `src/repositories/usersRepository.ts` lines 15-20.

```ts
return authService.getActorFromToken(token); // Cookie token is resolved server-side.
const { password: _, ...safeUser } = user; // Strip secret before UI-facing user shape.
if (!hasAction(actor.role, action)) throw new AuthorizationError(); // Central action enforcement.
```

**The Aha Moment:** This app teaches the right security shape even though its credentials are demo-grade.
**Socratic Checkpoint:** 1. What is stored in the cookie? 2. What is not safe for production? 3. Where are role actions declared? 4. Where is ownership checked? 5. Which endpoint might need stricter access?
**How to self-grade:** Strong answers cite `session.ts` lines 20-53, `authService.ts` lines 20-24, `permissions.ts` lines 28-40, `authorize.ts` lines 23-84, `usersRepository.ts` lines 15-20, and `src/app/api/coupons/route.ts` lines 17-24.
**Connects To:** Mission 23.

### Mission 23: Write the Test That Doesn't Exist
**Tier:** Senior  
**Time Estimate:** 75 minutes  
**Goal:** Design a missing test for a risky behavior.
**The Concept:** A good test is a guardrail at the loading dock where mistakes are most expensive.
**Design Intent Before You Read the Code:** Tests should target permission boundaries, validation boundaries, state transitions, and money updates. Poor tests only assert rendering or happy paths.
**Find It In The Code:** Open `src/tests/auth-permissions.test.ts` lines 9-19, `src/tests/validation-boundary.test.ts` lines 7-37, and `src/services/refundService.ts` lines 127-172.

```ts
test("finance-only refund approval rejects a customer actor", () => {
  resetStore(); // Isolate stateful demo data.
  const actor = usersRepository.toSafeUser(usersRepository.findById("user_customer_alex")!);
  assert.throws(() => refundService.approveRefund(actor, "refund_2001"), /* assert typed error */);
});
```

**The Aha Moment:** Existing tests show the local testing style; reuse it before inventing a new one.
**Socratic Checkpoint:** 1. What missing refund execution test would you write? 2. What setup needs `resetStore`? 3. Which actor should execute? 4. What order fields should change? 5. What assertion proves the financial rule?
**How to self-grade:** Strong answers cite `src/services/refundService.ts` lines 145-161 and propose assertions for refund status, order refunded cents, and order status.
**Connects To:** Mission 24.

### Mission 24: The Git History Tells a Story
**Tier:** Senior  
**Time Estimate:** 45 minutes  
**Goal:** Practice inferring architecture evolution from commit messages.
**The Concept:** History tells you why the order desk is arranged this way. In this folder there is no `.git`, so this is a simulated archaeology exercise.
**Design Intent Before You Read the Code:** Real history helps explain constraints. When history is absent, infer evolution from code seams and tests.
**Find It In The Code:** Open `src/services/orderService.ts` lines 93-158, `src/services/refundService.ts` lines 92-172, `src/lib/http/api.ts` lines 16-58, and `src/tests/data-isolation.test.ts` lines 8-19.

```text
Simulated commit: "Move order totals server-side"
Evidence: parseCreateOrderInput accepts product IDs and quantities, while orderService computes subtotal, discount, shipping, and total.
```

**The Aha Moment:** Even without Git metadata, code structure reveals what problems the project was built to teach.
**Socratic Checkpoint:** 1. What change likely introduced `SafeUser`? 2. What change likely introduced refund approval? 3. What change likely introduced response envelopes? 4. What change likely introduced state-machine tests? 5. What change likely introduced data isolation tests?
**How to self-grade:** Strong answers cite `src/domain/models.ts` lines 178-190, `src/services/refundService.ts` lines 92-172, `src/lib/http/api.ts` lines 16-58, `src/tests/order-state-transitions.test.ts` lines 7-15, and `src/tests/data-isolation.test.ts` lines 8-19.
**Connects To:** Ongoing ownership: use inferred history to review future changes.

