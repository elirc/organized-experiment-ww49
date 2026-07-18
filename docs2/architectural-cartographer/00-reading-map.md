# Reading Map

## Mental Model

Marketplace Desk is a role-aware order operations app. Server components decide whether a user may enter a page (`src/app/page.tsx` lines 24-34 and `src/app/orders/[orderId]/page.tsx` lines 29-38), client components initiate mutations through one shared hook (`src/hooks/useApiMutation.ts` lines 24-71), API routes parse and authenticate requests (`src/app/api/orders/route.ts` lines 17-38), services enforce business rules (`src/services/orderService.ts` lines 71-193 and `src/services/refundService.ts` lines 38-173), repositories isolate persistence details (`src/repositories/ordersRepository.ts` lines 27-53), and the demo store acts like the warehouse shelf where orders, coupons, sessions, products, refunds, and audit logs sit (`src/lib/demo/store.ts` lines 56-64).

## Top 10 Files To Read In Order

1. `package.json` lines 1-21  
   Read it now to identify Next.js, scripts, and the Node test runner. Understand npm scripts before reading app code. After reading, explain why `npm run test` needs `scripts/alias-loader.mjs`.

2. `src/domain/models.ts` lines 12-190  
   Read it now because it names the domain. Understand roles, statuses, orders, refunds, coupons, and safe response shapes. After reading, explain why `SafeUser` omits `password`.

3. `src/lib/demo/store.ts` lines 56-280  
   Read it now because it is the data source. Understand that persistence is in-memory. After reading, explain what resets and what survives while the process is running.

4. `src/app/page.tsx` lines 24-78  
   Read it now because it is the authenticated dashboard entry. Understand the server-side redirect, snapshot load, and component composition. After reading, explain why the page calls a service instead of repositories.

5. `src/services/dashboardService.ts` lines 19-40  
   Read it now to see aggregation. Understand that metrics come from already filtered orders and refunds. After reading, explain how a customer dashboard avoids seeing everyone else's orders.

6. `src/hooks/useApiMutation.ts` lines 24-71  
   Read it now because every client mutation feels the same. Understand pending, error, fetch, JSON envelope handling, refresh, and optional redirect. After reading, explain why route responses need stable `{ ok, data/error }` envelopes.

7. `src/lib/auth/permissions.ts` lines 14-40 and `src/lib/auth/authorize.ts` lines 17-84  
   Read them now because role checks are the gate system. Understand action permissions and ownership checks. After reading, explain why `CUSTOMER` can request refunds but only for owned orders.

8. `src/app/api/orders/route.ts` lines 17-38  
   Read it now as the simplest API route. Understand authenticate, parse, call service, return JSON, catch errors. After reading, explain where validation and business logic happen.

9. `src/services/orderService.ts` lines 34-193  
   Read it now because it is the main business workflow. Understand product lookup, pricing, coupon evaluation, shipping, creation, cancellation, and auditing. After reading, explain why client-submitted totals are absent.

10. `src/services/refundService.ts` lines 38-173  
    Read it now because it has the highest risk. Understand request, approval, execution, refundable balance, and parent order updates. After reading, explain the difference between approved and executed.

## The 3 Most Important Data Flows

1. Login flow: `LoginForm` posts credentials (`src/components/auth/LoginForm.tsx` lines 31-41), `/api/session` parses and logs in (`src/app/api/session/route.ts` lines 19-31), `authService.login` creates a session (`src/services/authService.ts` lines 18-47), and the cookie helper writes the token (`src/lib/auth/session.ts` lines 41-48).

2. Create order flow: `CreateOrderForm` builds selected line items (`src/components/orders/CreateOrderForm.tsx` lines 42-68), `/api/orders` authenticates and parses (`src/app/api/orders/route.ts` lines 28-38), `orderService.createOrder` prices from products and coupons (`src/services/orderService.ts` lines 111-148), and dashboard refresh shows the new order via `useApiMutation` (`src/hooks/useApiMutation.ts` lines 52-58).

3. Refund execution flow: `RefundQueue` posts approve or execute actions (`src/components/refunds/RefundQueue.tsx` lines 45-74), refund routes call `refundService` (`src/app/api/refunds/[refundId]/approve/route.ts` lines 16-31 and `src/app/api/refunds/[refundId]/execute/route.ts` lines 16-31), and execution updates both order and refund (`src/services/refundService.ts` lines 145-161).

## Pre-Reading Checklist

1. Can you name every role in `src/domain/models.ts` lines 12-21?
2. Can you explain why `Order` stores `couponSnapshot` in `src/domain/models.ts` lines 118-138?
3. Can you find the dashboard route in `src/app/page.tsx` lines 24-78?
4. Can you name the one shared mutation hook in `src/hooks/useApiMutation.ts` lines 24-71?
5. Can you find the cookie name in `src/lib/auth/session.ts` line 18?
6. Can you find where permissions are declared in `src/lib/auth/permissions.ts` lines 14-40?
7. Can you find where HTTP errors become JSON in `src/lib/http/api.ts` lines 28-58?
8. Can you explain why `parseCreateOrderInput` excludes prices in `src/lib/validation/orderSchemas.ts` lines 16-70?
9. Can you find where products are seeded in `src/lib/demo/store.ts` lines 112-131?
10. Can you find the test proving customer order isolation in `src/tests/data-isolation.test.ts` lines 8-19?

## Red Flags Checklist

- A route mutates repositories directly instead of using a service. Compare the intended pattern in `src/app/api/orders/route.ts` lines 28-38.
- A client sends prices, statuses, or user roles that services trust. Order parsing rejects that design by accepting product IDs and quantities only (`src/lib/validation/orderSchemas.ts` lines 16-70).
- A permission check appears only in JSX. `RefundQueue` hides buttons (`src/components/refunds/RefundQueue.tsx` lines 45-76), but service checks are still required (`src/services/refundService.ts` lines 92-172).
- A refund update changes only the refund and not the parent order. Correct execution changes both (`src/services/refundService.ts` lines 145-161).
- A new fulfillment status is added without updating `allowedTransitions` and `mapOrderStatus` (`src/services/fulfillmentService.ts` lines 18-41).
- A response shape omits `{ ok: true }` or `{ ok: false }`, breaking `useApiMutation` assumptions (`src/hooks/useApiMutation.ts` lines 41-50 and `src/lib/http/api.ts` lines 16-58).
- A repository returns raw user records to UI paths. `usersRepository.toSafeUser` strips `password` (`src/repositories/usersRepository.ts` lines 15-20).
- A cookie or auth change treats the cookie as identity. `getOptionalActor` resolves server-side from token (`src/lib/auth/session.ts` lines 20-29).
- A test mutates the demo store without `resetStore`, which existing tests use before stateful scenarios (`src/tests/auth-permissions.test.ts` lines 9-19 and `src/tests/data-isolation.test.ts` lines 8-19).

