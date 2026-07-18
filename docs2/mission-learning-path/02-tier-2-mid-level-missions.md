### Mission 9: State Has a Home and a Reason
**Tier:** Mid-Level  
**Time Estimate:** 45 minutes  
**Goal:** Identify which state belongs in React, services, repositories, or the store.
**The Concept:** State is inventory. Draft quantities can sit at the packing table, but official order records belong on the store shelf.
**Design Intent Before You Read the Code:** Local UI state should be temporary. Server-authoritative state should come from services and repositories. Poor state placement creates stale or insecure workflows.
**Find It In The Code:** Open `src/components/orders/CreateOrderForm.tsx` lines 28-40, `src/hooks/useApiMutation.ts` lines 24-71, `src/services/dashboardService.ts` lines 20-39, and `src/lib/demo/store.ts` lines 56-64.

```tsx
const [quantities, setQuantities] = useState<Record<string, number>>(/* draft input */); // Local form state.
const { run, pending, error } = useApiMutation(); // Mutation UI state.
```

```ts
const orders = orderService.listOrders(actor); // Server-derived page state.
return { orders, refunds, products, metrics }; // Snapshot is rebuilt from source-of-truth data.
```

**The Aha Moment:** State location tells you who is allowed to believe it.
**Socratic Checkpoint:** 1. Which state is temporary? 2. Which state is persistent? 3. Which state controls UI feedback? 4. Why does the server recalculate totals? 5. What state should not be stored in React?
**How to self-grade:** Strong answers cite `CreateOrderForm` lines 28-40 and 42-68, `useApiMutation` lines 24-71, and `orderService.createOrder` lines 111-135.
**Connects To:** Mission 10 and Mission 14.

### Mission 10: The Custom Hook Ecosystem
**Tier:** Mid-Level  
**Time Estimate:** 45 minutes  
**Goal:** Understand the shared mutation hook and its tradeoffs.
**The Concept:** `useApiMutation` is the shared radio channel between UI desks and backend routes.
**Design Intent Before You Read the Code:** Mutation code should be consistent: set pending, clear error, fetch, parse envelope, refresh, optionally redirect. Poor implementation causes duplicated error handling.
**Find It In The Code:** Open `src/hooks/useApiMutation.ts` lines 17-71, `src/components/auth/LoginForm.tsx` lines 31-41, and `src/components/layout/SignOutButton.tsx` lines 21-35.

```ts
type RunOptions = {
  url: string; // Endpoint chosen by caller.
  method?: "POST" | "DELETE"; // Narrow allowed methods.
  body?: unknown; // Payload is route-specific.
  redirectTo?: string; // Optional navigation after success.
};
```

```ts
const response = await fetch(options.url, { method: options.method ?? "POST", body: options.body ? JSON.stringify(options.body) : undefined });
const payload = await response.json(); // Assumes API route returns JSON envelope.
if (!response.ok || !payload.ok) throw new Error(payload.error?.message ?? "Request failed.");
router.refresh(); // Re-read server-rendered data.
```

**The Aha Moment:** A hook can make client code simple only if every API route keeps the same contract.
**Socratic Checkpoint:** 1. What does the hook assume about responses? 2. Why call `router.refresh`? 3. When is `redirectTo` used? 4. What limitation comes from `body?: unknown`? 5. Which components call the hook?
**How to self-grade:** Strong answers cite `src/hooks/useApiMutation.ts` lines 17-71, `LoginForm` lines 31-41, `SignOutButton` lines 21-35, and `src/lib/http/api.ts` lines 16-58.
**Connects To:** Mission 11 and Mission 12.

### Mission 11: Side Effects Are Promises to the System
**Tier:** Mid-Level  
**Time Estimate:** 45 minutes  
**Goal:** Trace side effects after order creation.
**The Concept:** A side effect is a promise that another shelf changed: order created, coupon usage incremented, audit record written.
**Design Intent Before You Read the Code:** Side effects must happen in the service layer in a deliberate order. Poor ordering creates mismatched totals, coupon counts, and audit history.
**Find It In The Code:** Open `src/services/orderService.ts` lines 111-158 and `src/repositories/couponsRepository.ts` lines 30-37.

```ts
ordersRepository.create(order); // Persist the new order first.

if (order.couponId) {
  couponsRepository.incrementUsage(order.couponId); // Record coupon use only after order creation.
}

auditService.record({ action: "created", summary: `${actor.name} created order ${order.number} for ${customer.name}.` }); // Write operational history.
```

**The Aha Moment:** The service is where related writes become one business event.
**Socratic Checkpoint:** 1. Why increment coupon usage after order creation? 2. What gets audited? 3. What could fail between writes? 4. What would a real database transaction improve? 5. Which tests should cover this?
**How to self-grade:** Strong answers cite `src/services/orderService.ts` lines 144-158, `src/repositories/couponsRepository.ts` lines 30-37, and note transaction risk similar to `refundService` lines 159-161.
**Connects To:** Mission 14 and Mission 21.

### Mission 12: The Full API Contract
**Tier:** Mid-Level  
**Time Estimate:** 55 minutes  
**Goal:** Build a route map and explain each endpoint's contract.
**The Concept:** The API contract is the shared language between the order desk and every specialist station.
**Design Intent Before You Read the Code:** Routes should share response envelopes and isolate parsing. Poor contracts make client code branch per endpoint.
**Find It In The Code:** Open `src/lib/http/api.ts` lines 16-58 and all route files under `src/app/api`.

```ts
export function ok<T>(data: T, init?: number): NextResponse {
  return NextResponse.json({ ok: true, data }, { status: init ?? 200 }); // One success shape.
}

export function handleRouteError(error: unknown): NextResponse {
  if (error instanceof AppError) return NextResponse.json({ ok: false, error: { code: error.code, message: error.message } }, { status: error.status });
  return NextResponse.json({ ok: false, error: { code: "INTERNAL_SERVER_ERROR", message: "An unexpected error occurred." } }, { status: 500 });
}
```

**The Aha Moment:** A stable envelope lets one hook handle every mutation.
**Socratic Checkpoint:** 1. What shape is success? 2. What shape is failure? 3. Which endpoints create records? 4. Which endpoints change workflow state? 5. Which endpoint lacks `requireActor` on GET?
**How to self-grade:** Strong answers cite `src/lib/http/api.ts` lines 16-58, `src/app/api/orders/route.ts` lines 17-38, refund route files lines 16-33, and `src/app/api/coupons/route.ts` lines 17-36.
**Connects To:** Mission 14 and Mission 15.

### Mission 13: The Middleware Chain
**Tier:** Mid-Level  
**Time Estimate:** 45 minutes  
**Goal:** Understand the request chain even though there is no Next middleware file.
**The Concept:** This app has a manual middleware chain: session helper, validator, service authorization, service rules, response mapper.
**Design Intent Before You Read the Code:** Cross-cutting concerns should be consistent even without framework middleware. Poor chains leave holes in some routes.
**Find It In The Code:** Open `src/app/api/orders/[orderId]/fulfillment/route.ts` lines 17-33, `src/lib/auth/session.ts` lines 31-39, `src/lib/validation/orderSchemas.ts` lines 73-81, and `src/services/fulfillmentService.ts` lines 53-85.

```ts
const actor = await requireActor(); // Authentication.
const input = parseFulfillmentInput(await request.json()); // Validation.
const order = fulfillmentService.transition(actor, orderId, input.nextStatus); // Authorization plus state-machine rules.
return ok({ order }); // Response contract.
```

**The Aha Moment:** Middleware is not always a file; sometimes it is a consistent sequence.
**Socratic Checkpoint:** 1. What is the first boundary? 2. What is the validation boundary? 3. Where is role permission checked? 4. Where is state transition checked? 5. Where are errors normalized?
**How to self-grade:** Strong answers cite `src/lib/auth/session.ts` lines 31-39, `src/lib/validation/orderSchemas.ts` lines 73-81, `src/services/fulfillmentService.ts` lines 55-64, and `src/lib/http/api.ts` lines 28-58.
**Connects To:** Mission 14.

### Mission 14: End-to-End Feature Trace
**Tier:** Mid-Level  
**Time Estimate:** 70 minutes  
**Goal:** Trace create order from UI to store and back.
**The Concept:** Creating an order is like assembling a shipment: customer, items, coupon, address, pricing, audit, then refreshed dashboard.
**Design Intent Before You Read the Code:** The client selects data, the server validates IDs, services calculate money, repositories persist, and the UI refreshes. Poor implementation trusts client totals.
**Find It In The Code:** Open `src/components/orders/CreateOrderForm.tsx` lines 42-68, `src/app/api/orders/route.ts` lines 28-38, `src/lib/validation/orderSchemas.ts` lines 16-70, `src/services/orderService.ts` lines 93-158, and `src/hooks/useApiMutation.ts` lines 52-58.

```tsx
const items = products.map((product) => ({ productId: product.id, quantity: quantities[product.id] ?? 0 })).filter((item) => item.quantity > 0); // Client sends IDs and quantities.
await run({ url: "/api/orders", body: { customerId, couponCode, shippingAddress, items } }); // Hook posts to API.
```

```ts
const input = parseCreateOrderInput(await request.json()); // Boundary rejects malformed payloads.
const order = orderService.createOrder(actor, input); // Service calculates totals and persists.
```

```ts
const { products, items, subtotalCents } = buildOrderItems(input.items); // Server-side product lookup.
const couponSnapshot = input.couponCode ? couponService.evaluateCoupon(input.couponCode, products, subtotalCents) : null; // Server-side discount.
ordersRepository.create(order); // Persist official record.
```

**The Aha Moment:** The browser proposes an order; the server creates the order.
**Socratic Checkpoint:** 1. What does the browser send? 2. What does validation reject? 3. Where are prices read? 4. Where is coupon eligibility checked? 5. Why does the page refresh?
**How to self-grade:** Strong answers cite every file in the mission and explicitly say client totals are not accepted.
**Connects To:** Mission 15 and Mission 23.

### Mission 15: Read the Diff Like an Engineer
**Tier:** Mid-Level  
**Time Estimate:** 45 minutes  
**Goal:** Practice reviewing a realistic change before trusting it.
**The Concept:** A diff is a changed order process. You review every station it passes through, not only the visible button.
**Design Intent Before You Read the Code:** Permission changes must update matrix, services, UI, and tests. Poor diffs update only one layer.
**Find It In The Code:** Open `src/lib/auth/permissions.ts` lines 28-40, `src/components/refunds/RefundQueue.tsx` lines 27-76, `src/services/refundService.ts` lines 92-172, and `src/tests/auth-permissions.test.ts` lines 9-19.

```ts
const rolePermissions = {
  FINANCE: ["orders:read:all", "refunds:approve", "refunds:execute"], // Permission source of truth.
  CUSTOMER: ["orders:read:own", "refunds:request"], // Customers must not approve.
};
```

```tsx
const canApprove = actor.role === "ADMIN" || actor.role === "FINANCE"; // UI affordance, not security.
```

**The Aha Moment:** A correct diff respects every boundary the feature crosses.
**Socratic Checkpoint:** 1. Where does permission live? 2. Where does UI visibility live? 3. Where does service enforcement live? 4. Which test protects the rule? 5. What comment would you leave on a UI-only change?
**How to self-grade:** Strong answers cite the four files above and state that UI checks are insufficient without service checks.
**Connects To:** Mission 18 and Mission 19.

### Mission 16: Composition Over Inheritance
**Tier:** Mid-Level  
**Time Estimate:** 35 minutes  
**Goal:** See how pages compose small components instead of subclassing behavior.
**The Concept:** The dashboard is built like an operations board: cards, lists, forms, and queues are assembled into one workspace.
**Design Intent Before You Read the Code:** Components should be composed with props. Poor designs create large inheritance-like component trees or hidden data coupling.
**Find It In The Code:** Open `src/app/page.tsx` lines 36-76 and `src/components/ui/SectionCard.tsx` lines 12-28.

```tsx
<SectionCard eyebrow="Operations" title="Orders">
  <OrderList orders={snapshot.orders} /> // SectionCard does layout; OrderList does order display.
</SectionCard>
```

```tsx
export function SectionCard({ title, eyebrow, children }: { title: string; eyebrow: string; children: React.ReactNode }) {
  return <section><p>{eyebrow}</p><h2>{title}</h2><div>{children}</div></section>; // Generic wrapper composed with specific children.
}
```

**The Aha Moment:** Composition keeps feature behavior visible at the page level.
**Socratic Checkpoint:** 1. What does `SectionCard` own? 2. What does it not own? 3. How does the dashboard assemble features? 4. Why is this easier to review? 5. Where could composition go too far?
**How to self-grade:** Strong answers cite `src/app/page.tsx` lines 58-73 and `src/components/ui/SectionCard.tsx` lines 12-28.
**Connects To:** Mission 18.

### Mission 17: TypeScript's Hidden Work
**Tier:** Mid-Level  
**Time Estimate:** 40 minutes  
**Goal:** Notice where TypeScript protects design decisions without runtime code.
**The Concept:** TypeScript is the quiet reviewer checking that statuses, roles, and safe shapes match the system vocabulary.
**Design Intent Before You Read the Code:** Types should make invalid states harder to express. Poor typing turns everything into strings and objects.
**Find It In The Code:** Open `src/domain/models.ts` lines 12-57, `src/hooks/useApiMutation.ts` lines 17-22, and `src/services/fulfillmentService.ts` lines 18-41.

```ts
const allowedTransitions: Record<FulfillmentStatus, FulfillmentStatus[]> = {
  UNFULFILLED: ["PICKING", "CANCELED"], // Every fulfillment status must have a key.
  DELIVERED: [], // Terminal states are explicit.
};
```

**The Aha Moment:** A good type can force future code to update every relevant case.
**Socratic Checkpoint:** 1. What does `Record<FulfillmentStatus, FulfillmentStatus[]>` force? 2. What does `RunOptions.method` restrict? 3. What does `SafeUser` prevent? 4. What still requires runtime validation? 5. Which file enables strict checking?
**How to self-grade:** Strong answers cite `src/services/fulfillmentService.ts` lines 18-25, `src/hooks/useApiMutation.ts` lines 17-22, `src/domain/models.ts` lines 178-190, `src/lib/validation/common.ts` lines 23-112, and `tsconfig.json` lines 2-8.
**Connects To:** Mission 23.

