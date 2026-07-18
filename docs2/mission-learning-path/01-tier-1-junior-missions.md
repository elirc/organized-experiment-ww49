### Mission 1: The App's Heartbeat
**Tier:** Junior  
**Time Estimate:** 25 minutes  
**Goal:** Identify how the app starts, builds, checks types, and runs tests.
**The Concept:** A codebase has a heartbeat: scripts, runtime, entry points, and tests. In Marketplace Desk, that heartbeat is like the opening shift checklist before orders can move.
**Design Intent Before You Read the Code:** `package.json` owns scripts and dependencies. `README.md` gives generic Next setup. `scripts/alias-loader.mjs` exists so Node tests can resolve the `@/` alias. If this is implemented poorly, developers cannot run the same checks locally.
**Find It In The Code:** Open `package.json` lines 1-29, `README.md` lines 3-15, and `scripts/alias-loader.mjs` lines 28-53.

```json
{
  "scripts": {
    "dev": "next dev", // Starts the App Router dev server.
    "build": "next build", // Builds production output.
    "typecheck": "node node_modules/typescript/bin/tsc --noEmit", // Checks TS without emitting JS.
    "test": "node --loader ./scripts/alias-loader.mjs --experimental-strip-types --test ..." // Runs Node tests with TS and path alias support.
  }
}
```

```js
export async function resolve(specifier, context, defaultResolve) {
  if (specifier.startsWith("@/")) { // Tests use the same import alias as app code.
    const mapped = await existingUrl(path.join(sourceRoot, specifier.slice(2)));
    if (mapped) return { shortCircuit: true, url: mapped }; // Resolve to src path.
  }
  return defaultResolve(specifier, context, defaultResolve); // Let Node handle everything else.
}
```

**The Aha Moment:** Before reading features, learn how the project proves it still runs.
**Socratic Checkpoint:** 1. Which command starts the app? 2. Which command checks TypeScript? 3. Why does the test command need a loader? 4. Does the README contain app-specific setup? 5. What is missing from environment setup?
**How to self-grade:** Strong answers cite `package.json` lines 6-13, `README.md` lines 3-15, and `scripts/alias-loader.mjs` lines 28-53. They also note no env vars or seed scripts are needed because data is seeded in `src/lib/demo/store.ts` lines 66-260.
**Connects To:** Mission 2, because scripts tell you how to run the app before folders tell you where to read.

### Mission 2: The Folder Mental Map
**Tier:** Junior  
**Time Estimate:** 30 minutes  
**Goal:** Build a folder-by-folder map of responsibilities.
**The Concept:** Folders are the warehouse zones: pages receive customers, services enforce policy, repositories touch shelves, and domain models label every box.
**Design Intent Before You Read the Code:** `src/app` owns routing, `src/components` owns UI, `src/services` owns rules, `src/repositories` owns data access, and `src/lib` owns shared infrastructure. Poor folder boundaries make bugs hard to trace.
**Find It In The Code:** Open `src/app/page.tsx` lines 14-22, `src/services/dashboardService.ts` lines 12-18, `src/repositories/ordersRepository.ts` lines 12-14, and `src/lib/demo/store.ts` lines 56-64.

```tsx
import { AppShell } from "@/components/layout/AppShell"; // UI shell.
import { CouponPanel } from "@/components/coupons/CouponPanel"; // Feature component.
import { getOptionalActor } from "@/lib/auth/session"; // Shared auth infrastructure.
import { dashboardService } from "@/services/dashboardService"; // Business/data aggregation.
```

```ts
type DemoStore = {
  users: User[]; // Auth and ownership data.
  sessions: Session[]; // Server-side login state.
  products: Product[]; // Catalog used for pricing.
  orders: Order[]; // Operational records.
  refunds: Refund[]; // Finance workflow records.
};
```

**The Aha Moment:** A folder name is a promise about what kind of decision belongs there.
**Socratic Checkpoint:** 1. Which folder owns routes? 2. Which folder owns visual components? 3. Which folder owns permission-sensitive business decisions? 4. Which folder touches the store? 5. Which folder has pure domain vocabulary?
**How to self-grade:** Strong answers cite `src/app/page.tsx` lines 14-22, `src/services/dashboardService.ts` lines 20-39, `src/repositories/ordersRepository.ts` lines 27-53, and `src/domain/models.ts` lines 12-190.
**Connects To:** Mission 3 and Mission 4, because folders lead into TypeScript contracts and components.

### Mission 3: TypeScript Is a Contract
**Tier:** Junior  
**Time Estimate:** 35 minutes  
**Goal:** Understand how domain types constrain the app vocabulary.
**The Concept:** TypeScript is the order form template: it limits what can be written in each box before the workflow starts.
**Design Intent Before You Read the Code:** Domain enums should be centralized. API-safe shapes should prevent secrets from reaching UI code. If implemented poorly, any string can become a status and password fields can leak.
**Find It In The Code:** Open `src/domain/models.ts` lines 12-57 and 178-190.

```ts
export const roles = ["ADMIN", "OPERATIONS", "SUPPORT", "WAREHOUSE", "FINANCE", "CUSTOMER"] as const;
export type Role = (typeof roles)[number]; // Role can only be one listed string.

export type SafeUser = Omit<User, "password">; // UI-safe user shape removes password.
export type SafeOrder = Order & {
  customerName: string; // Enriched for display.
  customerEmail: string;
};
```

**The Aha Moment:** The best type names teach the business domain before you read logic.
**Socratic Checkpoint:** 1. What roles exist? 2. Why use `as const`? 3. What does `SafeUser` remove? 4. What display data does `SafeOrder` add? 5. Which statuses belong to refunds?
**How to self-grade:** Strong answers cite `src/domain/models.ts` lines 12-57 and 178-188 and can explain why raw `User` should not cross into UI paths.
**Connects To:** Mission 6, because props are typed contracts between components.

### Mission 4: Your First React Component
**Tier:** Junior  
**Time Estimate:** 30 minutes  
**Goal:** Read a simple presentational component without getting lost in styling.
**The Concept:** A component is a reusable label maker. `Badge` turns domain status into consistent visual language across orders, refunds, and coupons.
**Design Intent Before You Read the Code:** Visual status mapping should be centralized. If implemented poorly, every feature invents its own colors and wording.
**Find It In The Code:** Open `src/components/ui/Badge.tsx` lines 12-45.

```tsx
const palette: Record<string, string> = {
  CONFIRMED: "bg-sky-100 text-sky-900", // Order status style.
  REQUESTED: "bg-amber-100 text-amber-900", // Refund status style.
  true: "bg-emerald-100 text-emerald-900", // Boolean style for active coupons.
};

export function Badge({ value, label }: { value: string | boolean; label?: string }) {
  const key = String(value); // Convert boolean/string to lookup key.
  return <span className={`${palette[key] ?? "bg-stone-100 text-stone-900"}`}>{label ?? key.replaceAll("_", " ")}</span>;
}
```

**The Aha Moment:** A small component can protect consistency across the whole operations surface.
**Socratic Checkpoint:** 1. What prop types does `Badge` accept? 2. What happens for an unknown status? 3. Why allow `label`? 4. Where is `Badge` used for orders? 5. Where is it used for refunds?
**How to self-grade:** Strong answers cite `src/components/ui/Badge.tsx` lines 29-45, `src/components/orders/OrderList.tsx` lines 30-34, and `src/components/refunds/RefundQueue.tsx` lines 36-39.
**Connects To:** Mission 6, because components communicate through props.

### Mission 5: Your First Node.js Route
**Tier:** Junior  
**Time Estimate:** 35 minutes  
**Goal:** Read a route handler that creates and lists orders.
**The Concept:** A route is the receiving desk: it checks identity, verifies the form, forwards to the right department, and returns a receipt.
**Design Intent Before You Read the Code:** Routes should be thin. They should authenticate, parse, delegate, and map errors. If implemented poorly, every route becomes a private version of the business layer.
**Find It In The Code:** Open `src/app/api/orders/route.ts` lines 17-38.

```ts
export async function GET() {
  const actor = await requireActor(); // Identify current user.
  const orders = orderService.listOrders(actor); // Service applies role-aware visibility.
  return ok({ orders }); // Stable response envelope.
}

export async function POST(request: Request) {
  const actor = await requireActor(); // Auth first.
  const input = parseCreateOrderInput(await request.json()); // Validate raw HTTP input.
  const order = orderService.createOrder(actor, input); // Business logic belongs here.
  return ok({ order }, 201); // Creation status.
}
```

**The Aha Moment:** A route is not the rule owner; it is the boundary into the rule owner.
**Socratic Checkpoint:** 1. What does `GET` return? 2. What does `POST` parse? 3. Where does authorization happen after `requireActor`? 4. What wraps success? 5. What wraps errors?
**How to self-grade:** Strong answers cite `src/app/api/orders/route.ts` lines 17-38, `src/services/orderService.ts` lines 72-90 and 93-158, and `src/lib/http/api.ts` lines 16-58.
**Connects To:** Mission 12, because this route is one piece of the API contract map.

### Mission 6: Props Are a Typed Contract
**Tier:** Junior  
**Time Estimate:** 30 minutes  
**Goal:** Understand how data moves from pages into components.
**The Concept:** Props are the packing slip between departments. The page says exactly what a component receives.
**Design Intent Before You Read the Code:** Components should receive already-shaped data. If implemented poorly, components fetch and filter data inconsistently.
**Find It In The Code:** Open `src/app/page.tsx` lines 58-73, `src/components/orders/OrderList.tsx` lines 19-20, and `src/components/coupons/CouponPanel.tsx` lines 21-29.

```tsx
<OrderList orders={snapshot.orders} /> // Page passes service-shaped SafeOrder[].
<RefundQueue actor={currentActor} refunds={snapshot.refunds} /> // Component gets actor plus records.
<CouponPanel actor={currentActor} coupons={snapshot.coupons} products={snapshot.products} /> // Coupon UI gets only what it needs.
```

```ts
export function OrderList({ orders }: { orders: SafeOrder[] }) { // Prop contract is explicit.
  return <div>{orders.map((order) => <Link href={`/orders/${order.id}`} key={order.id}>{order.number}</Link>)}</div>;
}
```

**The Aha Moment:** Good props let a component stay boring.
**Socratic Checkpoint:** 1. Where do dashboard props come from? 2. What type does `OrderList` require? 3. Why does `CouponPanel` need products? 4. Which component needs the actor role? 5. What would be risky about fetching inside each component?
**How to self-grade:** Strong answers cite `src/app/page.tsx` lines 31-73, `src/components/orders/OrderList.tsx` lines 19-50, and `src/components/coupons/CouponPanel.tsx` lines 21-38.
**Connects To:** Mission 9, because state ownership decides what becomes props.

### Mission 7: Following Data Into the App
**Tier:** Junior  
**Time Estimate:** 40 minutes  
**Goal:** Trace seeded data into the dashboard.
**The Concept:** The demo store is the warehouse shelf. The dashboard snapshot is the pick list for the screen.
**Design Intent Before You Read the Code:** Data should be seeded once, read through repositories, filtered through services, and displayed by pages. If implemented poorly, UI can leak data or mutate raw records.
**Find It In The Code:** Open `src/lib/demo/store.ts` lines 66-228, `src/services/dashboardService.ts` lines 20-39, and `src/app/page.tsx` lines 31-73.

```ts
const orders: Order[] = [
  { id: "order_1001", number: "ORD-1001", customerId: "user_customer_alex", status: "PACKED" },
  { id: "order_1002", number: "ORD-1002", customerId: "user_customer_blair", status: "SHIPPED" },
]; // Seeded operational records.
```

```ts
const orders = orderService.listOrders(actor); // Apply actor-aware filtering.
return { actor, orders, refunds, products, customers, metrics }; // Dashboard gets one coherent snapshot.
```

**The Aha Moment:** The dashboard does not own data rules; it receives a prepared operational snapshot.
**Socratic Checkpoint:** 1. Where are products seeded? 2. Where are orders seeded? 3. Where are refunds seeded? 4. Which service builds the snapshot? 5. Which page renders it?
**How to self-grade:** Strong answers cite `src/lib/demo/store.ts` lines 112-228, `src/services/dashboardService.ts` lines 20-39, and `src/app/page.tsx` lines 31-76.
**Connects To:** Mission 14, because full-stack traces start with knowing the data source.

### Mission 8: Navigation Is the App's Skeleton
**Tier:** Junior  
**Time Estimate:** 30 minutes  
**Goal:** Understand how users move between dashboard, login, and order detail.
**The Concept:** Navigation is the warehouse floor plan: login door, dashboard floor, order detail station.
**Design Intent Before You Read the Code:** Routes should protect their own access. If implemented poorly, users see flashes of unauthorized UI or direct URL access leaks records.
**Find It In The Code:** Open `src/app/login/page.tsx` lines 17-31, `src/app/page.tsx` lines 24-34, `src/components/orders/OrderList.tsx` lines 23-26, and `src/app/orders/[orderId]/page.tsx` lines 24-39.

```tsx
if (actor) redirect("/"); // Login page sends signed-in users home.
if (!actor) redirect("/login"); // Dashboard sends anonymous users to login.
<Link href={`/orders/${order.id}`}> // Order cards navigate to detail routes.
```

```ts
const { orderId } = await params; // Dynamic route segment.
const order = orderService.getOrder(currentActor, orderId); // Detail page enforces read access through service.
```

**The Aha Moment:** Navigation and authorization meet at page loaders, not only buttons.
**Socratic Checkpoint:** 1. What redirects an authenticated user away from login? 2. What redirects an anonymous user away from dashboard? 3. How is an order link built? 4. Where is dynamic `orderId` read? 5. Where is read access enforced?
**How to self-grade:** Strong answers cite `src/app/login/page.tsx` lines 17-31, `src/app/page.tsx` lines 24-34, `src/components/orders/OrderList.tsx` lines 23-26, and `src/app/orders/[orderId]/page.tsx` lines 35-39.
**Connects To:** Mission 14, because end-to-end traces often cross navigation boundaries.

