# Mid-Level Engineer Guide

## Full-Stack Architecture Diagram

```text
Browser
  |
  | clicks form/button in client component
  v
useApiMutation
  | fetch JSON, parse { ok, data/error }, refresh route
  v
Next.js API route under src/app/api
  | requireActor, parse request payload
  v
Service layer
  | authorization, state transitions, pricing, audit events
  v
Repository layer
  | clone records, read/write getStore()
  v
In-memory demo store
```

This diagram is grounded in `useApiMutation` (`src/hooks/useApiMutation.ts` lines 29-64), API route structure (`src/app/api/orders/route.ts` lines 28-38), service orchestration (`src/services/orderService.ts` lines 93-158), repository writes (`src/repositories/ordersRepository.ts` lines 42-53), and demo store persistence (`src/lib/demo/store.ts` lines 262-280).

## Type System Deep Dive

The domain model uses literal arrays to keep runtime lists and TypeScript unions in sync. `roles`, `orderStatuses`, `fulfillmentStatuses`, `refundStatuses`, and `couponTypes` are declared as const arrays and converted into union types (`src/domain/models.ts` lines 12-57). That means the same vocabulary drives permissions, validation, services, and UI badges.

Actual code from `src/domain/models.ts` lines 36-45:

```ts
export const fulfillmentStatuses = [
  "UNFULFILLED",
  "PICKING",
  "PACKED",
  "SHIPPED",
  "DELIVERED",
  "CANCELED",
] as const; // The literal strings stay narrow instead of becoming generic string[].

export type FulfillmentStatus = (typeof fulfillmentStatuses)[number]; // Union type from the array values.
```

Safe response shapes are explicit. `SafeUser` removes passwords, and safe order/refund types add UI-ready context (`src/domain/models.ts` lines 178-188). This prevents components from needing to join customer data themselves.

## State Management Deep Dive

There is no global client state library. The important state home is split by responsibility:

- Server state for the dashboard comes from `dashboardService.getSnapshot` in the server component (`src/app/page.tsx` lines 31-34 and `src/services/dashboardService.ts` lines 20-39).
- Temporary form state lives in client components, such as `CreateOrderForm` state fields (`src/components/orders/CreateOrderForm.tsx` lines 28-40).
- Mutation state lives inside `useApiMutation` (`src/hooks/useApiMutation.ts` lines 24-71).
- Persistent application state lives in the demo store (`src/lib/demo/store.ts` lines 56-64 and 262-280).

The mental model is an order-packing station: the form table can hold drafts, but the official order shelf is the store, and every refresh re-reads the shelf.

## API Contract Map

- `POST /api/session`: body `{ email, password }`, returns `{ actor }`, writes cookie (`src/app/api/session/route.ts` lines 19-31).
- `DELETE /api/session`: clears server session and cookie (`src/app/api/session/route.ts` lines 34-44).
- `GET /api/orders`: returns visible orders for actor (`src/app/api/orders/route.ts` lines 17-26).
- `POST /api/orders`: parses create-order input and returns created order (`src/app/api/orders/route.ts` lines 28-38).
- `GET /api/orders/[orderId]`: returns one authorized order (`src/app/api/orders/[orderId]/route.ts` lines 16-31).
- `POST /api/orders/[orderId]/cancel`: cancels through service (`src/app/api/orders/[orderId]/cancel/route.ts` lines 16-31).
- `POST /api/orders/[orderId]/fulfillment`: transitions fulfillment (`src/app/api/orders/[orderId]/fulfillment/route.ts` lines 17-33).
- `POST /api/orders/[orderId]/refunds`: creates refund request (`src/app/api/orders/[orderId]/refunds/route.ts` lines 17-33).
- `POST /api/refunds/[refundId]/approve`: approves requested refund (`src/app/api/refunds/[refundId]/approve/route.ts` lines 16-31).
- `POST /api/refunds/[refundId]/execute`: executes approved refund (`src/app/api/refunds/[refundId]/execute/route.ts` lines 16-31).
- `GET /api/coupons` and `POST /api/coupons`: list and create coupons (`src/app/api/coupons/route.ts` lines 17-36).

All route success and error responses are shaped by `ok` and `handleRouteError` (`src/lib/http/api.ts` lines 16-58).

Details for this map, read from the cited lines (nothing was run; `docs/learning/testing-rationale.md` lists scenarios to confirm them):
- `GET /api/coupons` is the only handler with no `requireActor()`; it answers `200` with all coupons to anonymous callers (`src/app/api/coupons/route.ts` lines 17-24).
- Every route that reads a body answers `500 INTERNAL_SERVER_ERROR` when the body is not valid JSON, because `SyntaxError` is not an `AppError` (`src/lib/http/api.ts` lines 46-57). Without a session the same request gets `401` first.
- Cancel, approve, and execute ignore the request body entirely.
- Full status-code table per route: `docs/architecture/auth-and-permissions.md`, section "Route-By-Route Gate Table".

## Component Interaction Map

`Home` renders `AppShell`, metric cards, `OrderList`, `RefundQueue`, `CreateOrderForm`, and `CouponPanel` (`src/app/page.tsx` lines 36-76). `AppShell` renders actor identity and `SignOutButton` (`src/components/layout/AppShell.tsx` lines 16-52). `OrderList` links to order detail pages (`src/components/orders/OrderList.tsx` lines 19-47). `OrderDetailPage` loads one order and renders `OrderActionPanel` (`src/app/orders/[orderId]/page.tsx` lines 35-105). `OrderActionPanel` owns cancel, fulfillment, and refund-request controls (`src/components/orders/OrderActionPanel.tsx` lines 21-161).

## Full-Stack Feature Trace: Request A Refund

1. UI condition: the refund request form is available to `CUSTOMER` or `SUPPORT` roles (`src/components/orders/OrderActionPanel.tsx` lines 112-156).
2. Client payload: amount and reason are posted to `/api/orders/${order.id}/refunds` (`src/components/orders/OrderActionPanel.tsx` lines 118-124).
3. Mutation hook: `run` sends JSON and refreshes the route after success (`src/hooks/useApiMutation.ts` lines 33-58).
4. Route: the refund route requires an actor, awaits `orderId`, parses input, and calls `refundService.requestRefund` (`src/app/api/orders/[orderId]/refunds/route.ts` lines 17-33).
5. Validation: amount must be an integer from 1 to 1,000,000 and reason must be 8-240 characters (`src/lib/validation/refundSchemas.ts` lines 14-25).
6. Authorization and business rules: service loads the order, checks request permission, checks payment captured, and checks refundable balance (`src/services/refundService.ts` lines 52-67).
   Note: the order is loaded before the permission check, so an unknown order id returns `404` even for a role that may not request refunds (line 57 before line 58). The payment check cannot fail today, because `createOrder()` always sets `paymentCaptured: true` (`src/services/orderService.ts` line 137).
7. Persistence: service creates a `REQUESTED` refund and records audit (`src/services/refundService.ts` lines 68-89).
8. Response: route returns `{ refund }` with HTTP 201 (`src/app/api/orders/[orderId]/refunds/route.ts` line 29).
9. UI update: the hook refreshes the server route, causing `OrderDetailPage` to reload refunds (`src/hooks/useApiMutation.ts` lines 52-58 and `src/app/orders/[orderId]/page.tsx` lines 35-39).

## Diff Reading Exercise

Hypothetical change: "Allow support agents to approve refunds."

Read the diff in this order:

1. Permission matrix: would `SUPPORT` gain `"refunds:approve"` in `src/lib/auth/permissions.ts` lines 28-35?
2. Service behavior: would `refundService.approveRefund` still run `assertCanApproveRefund` and status checks (`src/services/refundService.ts` lines 92-105)?
3. UI behavior: would `RefundQueue` expose approve buttons for support, or would support need a different workflow (`src/components/refunds/RefundQueue.tsx` lines 27-76)?
4. Tests: is there a test proving a customer still cannot approve refunds (`src/tests/auth-permissions.test.ts` lines 9-19), and should a support-specific test be added?

Strong review comment: "This is not only a UI change. The permission matrix, service checks, UI affordance, and auth tests must move together."

## Non-Obvious Patterns

- Service-first security: routes authenticate, but services authorize. This lets page loaders and API routes share rules (`src/app/orders/[orderId]/page.tsx` lines 35-38 and `src/services/orderService.ts` lines 82-90).
- Snapshot pricing: orders store coupon details and line totals at creation (`src/domain/models.ts` lines 111-138 and `src/services/orderService.ts` lines 111-135).
- Stable error envelopes: API errors are mapped centrally so client mutation handling stays generic (`src/lib/http/api.ts` lines 28-58 and `src/hooks/useApiMutation.ts` lines 41-50).
- Runtime validation boundary: HTTP payloads start as `unknown` and become typed only after parser functions (`src/lib/validation/orderSchemas.ts` lines 16-81).

## Mid-Level Socratic Checkpoint

1. Why is order creation not a simple repository insert?
2. Where does the app convert a raw cookie token into a safe actor?
3. Why does refund execution need to update the order?
4. What makes the fulfillment flow a state machine?
5. How does the API response contract simplify client code?
6. What bug would appear if `dashboardService` queried repositories directly for customer data?
7. What test would you add before changing refund approval permissions?
8. Which file would you edit first to add a new role action?

### How To Self-Grade

Expected answer for question 3 (from reading `refundService.ts` lines 127-172): executing seeded `refund_2001` as FINANCE moves `order_1002.refundedCents` from 0 to 7,900 and its status to `PARTIALLY_REFUNDED`; executing it a second time returns `409` and changes nothing. Without the order update, `refundableBalance()` (`src/services/refundService.ts` lines 34-36) would let the same money be refunded again.

A strong answer names route, service, repository, and store responsibilities with citations. It should cite `src/lib/auth/session.ts` lines 20-39 for actor resolution, `src/services/refundService.ts` lines 145-161 for refund execution, `src/services/fulfillmentService.ts` lines 18-51 for state-machine rules, `src/lib/http/api.ts` lines 16-58 plus `src/hooks/useApiMutation.ts` lines 41-58 for response contracts, and `src/lib/auth/permissions.ts` lines 14-40 for new action design.

