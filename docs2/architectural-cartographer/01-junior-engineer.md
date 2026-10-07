# Junior Engineer Guide

## Setup And Run

This project uses npm scripts from `package.json` lines 6-13. Dependencies are already represented by `package.json` lines 22-29 and `node_modules` exists in this workspace, but a fresh clone should run:

```bash
npm install
npm run dev
```

Open `http://localhost:3000`. The README gives the default Next.js dev-server procedure (`README.md` lines 3-15). The reconstructed project-specific procedure is:

1. Install dependencies with `npm install`.
2. No `.env` file is required; no env var reads were found in `src` and persistence comes from the in-memory store (`src/lib/demo/store.ts` lines 262-280).
3. No database migration or seed command is required; demo users, products, coupons, orders, refunds, and audit logs are seeded in `createDemoStore` (`src/lib/demo/store.ts` lines 66-260).
4. Run `npm run dev` for the app, `npm run lint` for linting, `npm run typecheck` for TypeScript, and `npm run test` for Node tests (`package.json` lines 6-13).

**Correction:** "`node_modules` exists in this workspace" is not true for a fresh clone of this repo; `node_modules` is git-ignored (`.gitignore`) and not present. Of the four scripts, only `npm run test` should work without `npm install`: by reading, it needs nothing but Node 22 and `scripts/alias-loader.mjs`, and the four test files import no packages. `dev`, `lint`, and `typecheck` all need installed packages (`typecheck` calls `node node_modules/typescript/bin/tsc`).

**Acceptance check for this section:** after setup, `npm test` should report four passing tests and no failures; signing in as `owen@market.dev` / `demo-ops` shows two orders, `ORD-1001` and `ORD-1002`.

## Top-Level Orientation

- `src/app`: Next.js App Router pages and API route handlers. Examples: dashboard page (`src/app/page.tsx` lines 24-78), login page (`src/app/login/page.tsx` lines 17-31), and `/api/orders` route (`src/app/api/orders/route.ts` lines 17-38).
- `src/components`: React components. Server-rendered pages pass data into client components such as `CreateOrderForm` (`src/components/orders/CreateOrderForm.tsx` lines 19-198) and `RefundQueue` (`src/components/refunds/RefundQueue.tsx` lines 20-83).
- `src/domain`: shared TypeScript domain types and enums (`src/domain/models.ts` lines 12-190).
- `src/hooks`: custom React hooks. The important hook is `useApiMutation` (`src/hooks/useApiMutation.ts` lines 24-71).
- `src/lib`: cross-cutting helpers for auth, validation, HTTP responses, demo store, errors, and money (`src/lib/http/api.ts` lines 16-58, `src/lib/money.ts` lines 14-27).
- `src/repositories`: data access wrappers over the demo store (`src/repositories/ordersRepository.ts` lines 27-53).
- `src/services`: business rules and orchestration (`src/services/orderService.ts` lines 71-193).
- `src/tests`: Node test files using `node:test` and `node:assert/strict` (`src/tests/order-state-transitions.test.ts` lines 1-15).

## One Level Deeper: Frontend

- `src/app/page.tsx`: authenticated dashboard. It redirects anonymous users and renders summary metrics, orders, refunds, create-order controls, and coupon controls (`src/app/page.tsx` lines 24-76).
- `src/components/orders`: order display and workflows. `OrderList` is simple display (`src/components/orders/OrderList.tsx` lines 19-50), while `CreateOrderForm` builds an order payload (`src/components/orders/CreateOrderForm.tsx` lines 42-68).
- `src/components/refunds`: `RefundQueue` displays refund records and posts approve/execute actions (`src/components/refunds/RefundQueue.tsx` lines 20-83).

## One Level Deeper: Backend

- `src/app/api`: route handlers. The pattern is authenticate, parse, call service, return `ok`, catch `handleRouteError` (`src/app/api/orders/route.ts` lines 17-38).
- `src/services`: business rules. Order pricing and cancellation live in `orderService` (`src/services/orderService.ts` lines 93-193), fulfillment state transitions live in `fulfillmentService` (`src/services/fulfillmentService.ts` lines 18-85), and refund financial rules live in `refundService` (`src/services/refundService.ts` lines 52-172).
- `src/repositories`: persistence boundary. Repositories clone records from `getStore()` so callers do not mutate shared objects accidentally (`src/repositories/ordersRepository.ts` lines 32-53 and `src/lib/demo/store.ts` lines 274-280).

## Frontend Entry Point Walkthrough

Actual code from `src/app/page.tsx` lines 24-34:

```tsx
export default async function Home() {
  const actor = await getOptionalActor(); // Ask the server-side session helper who is signed in.

  if (!actor) {
    redirect("/login"); // Stop anonymous users before rendering dashboard data.
  }

  const currentActor = actor; // Keep a non-null actor for the rest of the page.
  const snapshot = dashboardService.getSnapshot(currentActor); // Load the page view model through services.
  const canCreateOrders =
    currentActor.role === "ADMIN" || currentActor.role === "OPERATIONS" || currentActor.role === "SUPPORT"; // UI gate only; service still enforces.
```

## Backend Entry Point Walkthrough

Actual code from `src/app/api/orders/route.ts` lines 28-38:

```ts
export async function POST(request: Request) {
  try {
    const actor = await requireActor(); // Authentication boundary: anonymous requests fail here.
    const input = parseCreateOrderInput(await request.json()); // Runtime validation before business logic.
    const order = orderService.createOrder(actor, input); // Business rules decide pricing, coupon, status, and audit.

    return ok({ order }, 201); // Stable success envelope consumed by useApiMutation.
  } catch (error) {
    return handleRouteError(error); // Stable failure envelope consumed by useApiMutation.
  }
}
```

## TypeScript Orientation

- Literal arrays become union types. `roles` and `Role` are declared in `src/domain/models.ts` lines 12-21.
- API-safe shapes are explicit. `SafeUser` removes `password`, while `SafeOrder` and `SafeRefund` add display fields (`src/domain/models.ts` lines 178-188).
- Hook options are typed. `RunOptions` restricts methods to `"POST" | "DELETE"` (`src/hooks/useApiMutation.ts` lines 17-22).
- Validation returns typed values after parsing unknown input (`src/lib/validation/orderSchemas.ts` lines 16-32).

## React Component Anatomy 1: Simple Badge

Actual code from `src/components/ui/Badge.tsx` lines 12-45 (**Note:** the snippet is shortened. The real `palette` has 14 keys, one per order and refund status plus `true`/`false`, at lines 12-27; `UNFULFILLED` is not one of them and uses the fallback style):

```tsx
const palette: Record<string, string> = {
  CONFIRMED: "bg-sky-100 text-sky-900", // Domain status controls visual style.
  REQUESTED: "bg-amber-100 text-amber-900", // Refund states share the same component.
  true: "bg-emerald-100 text-emerald-900", // Booleans work for coupon active/inactive badges.
  false: "bg-stone-200 text-stone-900",
};

export function Badge({ value, label }: { value: string | boolean; label?: string }) {
  const key = String(value); // Normalize boolean or string into a palette key.

  return (
    <span className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold tracking-[0.18em] uppercase ${palette[key] ?? "bg-stone-100 text-stone-900"}`}>
      {label ?? key.replaceAll("_", " ")} {/* Display friendly text unless a label overrides it. */}
    </span>
  );
}
```

## React Component Anatomy 2: Order List

Actual code from `src/components/orders/OrderList.tsx` lines 19-47:

```tsx
export function OrderList({ orders }: { orders: SafeOrder[] }) {
  return (
    <div className="space-y-4">
      {orders.map((order) => ( // The component trusts the service-filtered list it receives.
        <Link href={`/orders/${order.id}`} key={order.id}>
          <h3>{order.number}</h3> {/* Order number comes from SafeOrder. */}
          <Badge value={order.status} /> {/* Domain status becomes UI. */}
          <Badge label={order.fulfillmentStatus} value={order.fulfillmentStatus} />
          <p>{order.customerName} - {order.customerEmail}</p> {/* Repository enriched this shape. */}
          <p>{formatMoney(order.totalCents)}</p> {/* Currency formatting is centralized. */}
        </Link>
      ))}
    </div>
  );
}
```

## React Component Anatomy 3: Create Order Form

Actual code from `src/components/orders/CreateOrderForm.tsx` lines 42-68:

```tsx
async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
  event.preventDefault(); // Keep React in control of submission.

  const items = products
    .map((product) => ({
      productId: product.id, // Send identity, not product name or price.
      quantity: quantities[product.id] ?? 0,
    }))
    .filter((item) => item.quantity > 0); // Do not send zero-quantity lines.

  await run({
    url: "/api/orders", // Route handler owns authentication and validation.
    body: {
      customerId,
      couponCode,
      notes,
      shippingAddress: { name: addressName, line1, city, state: stateCode, postalCode, country },
      items,
    },
  });
}
```

## Backend Anatomy 1: Session Route

Actual code from `src/app/api/session/route.ts` lines 19-31:

```ts
export async function POST(request: Request) {
  try {
    const input = parseLoginInput(await request.json()); // Normalize email and require a password.
    const result = authService.login(input); // Server compares credentials and creates session.

    await writeSessionCookie(result.token); // Cookie stores token, not the full user.

    return ok({ actor: result.actor }); // UI receives safe actor data only.
  } catch (error) {
    return handleRouteError(error);
  }
}
```

## Backend Anatomy 2: Fulfillment Route

Actual code from `src/app/api/orders/[orderId]/fulfillment/route.ts` lines 17-31:

```ts
export async function POST(request: Request, context: { params: Promise<{ orderId: string }> }) {
  try {
    const actor = await requireActor(); // Must be signed in.
    const { orderId } = await context.params; // Dynamic route segment from URL.
    const input = parseFulfillmentInput(await request.json()); // nextStatus must be in fulfillmentStatuses.
    const order = fulfillmentService.transition(actor, orderId, input.nextStatus); // State machine lives in service.

    return ok({ order });
  } catch (error) {
    return handleRouteError(error);
  }
}
```

## Backend Anatomy 3: Refund Execution Route

Actual code from `src/app/api/refunds/[refundId]/execute/route.ts` lines 16-30:

```ts
export async function POST(_request: Request, context: { params: Promise<{ refundId: string }> }) {
  try {
    const actor = await requireActor(); // Finance/admin permission is checked deeper.
    const { refundId } = await context.params; // Identify the requested refund.
    const refund = refundService.executeRefund(actor, refundId); // Service updates refund and parent order.

    return ok({ refund });
  } catch (error) {
    return handleRouteError(error);
  }
}
```

## Domain Glossary

- Actor: the signed-in safe user resolved from the session token (`src/lib/auth/session.ts` lines 20-39 and `src/domain/models.ts` line 190).
- Role: one of admin, operations, support, warehouse, finance, or customer (`src/domain/models.ts` lines 12-21).
- Order: a purchased set of product line items with status, fulfillment state, totals, payment flag, address, and notes (`src/domain/models.ts` lines 118-138).
- Fulfillment status: warehouse progress from unfulfilled through delivered or canceled (`src/domain/models.ts` lines 36-45).
- Coupon: a percent or fixed discount with minimum subtotal, usage limit, active flag, and optional product scope (`src/domain/models.ts` lines 81-91).
- Coupon snapshot: the historical discount record stored on an order so later coupon edits do not rewrite past totals (`src/domain/models.ts` lines 111-126).
- Refund: a financial request with requested, approved, rejected, or executed state (`src/domain/models.ts` lines 140-151).
- Safe user/order/refund: API-facing versions enriched or stripped for UI safety (`src/domain/models.ts` lines 178-188).
- Demo store: the in-memory persistence layer created by `createDemoStore` and accessed through `getStore` (`src/lib/demo/store.ts` lines 56-64 and 266-280).

## Junior Socratic Checkpoint

1. Why does the dashboard call `dashboardService.getSnapshot` instead of reading repositories directly?
2. What prevents an anonymous user from loading `/`?
3. Why does `CreateOrderForm` send product IDs and quantities instead of totals?
4. Which file decides whether a warehouse user can update fulfillment?
5. What does `useApiMutation` expect every API response to look like?
6. Why is hiding a button in JSX not enough for security?
7. What data disappears from `SafeUser`?

### How To Self-Grade

A strong answer cites `src/app/page.tsx` lines 24-34 and `src/services/dashboardService.ts` lines 20-39 for dashboard loading, `src/components/orders/CreateOrderForm.tsx` lines 42-68 and `src/services/orderService.ts` lines 111-135 for server-side pricing, `src/lib/auth/permissions.ts` lines 28-40 for role actions, `src/hooks/useApiMutation.ts` lines 41-58 and `src/lib/http/api.ts` lines 16-58 for response contracts, and `src/repositories/usersRepository.ts` lines 15-20 for `SafeUser`.

