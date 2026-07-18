# Journal

## First-Pass Mental Model

Marketplace Desk is a learning-focused order-management system. The first screen is protected by a server-side session check and renders dashboard data from `dashboardService.getSnapshot` (`src/app/page.tsx` lines 24-34). The dashboard composes orders, refunds, order creation, and coupon management (`src/app/page.tsx` lines 36-76). Mutations are initiated by client components through `useApiMutation` (`src/hooks/useApiMutation.ts` lines 29-64), handled by App Router API routes such as `/api/orders` (`src/app/api/orders/route.ts` lines 17-38), enforced by services such as `orderService` (`src/services/orderService.ts` lines 71-193), and persisted in a zero-install in-memory store (`src/lib/demo/store.ts` lines 56-64 and 262-280).

## Important Discoveries

- There is no external database or ORM. Repositories read and write `getStore()` from `src/lib/demo/store.ts` lines 266-280.
- Authentication is real enough to teach boundaries, but demo-grade. Login creates a server-side session token (`src/services/authService.ts` lines 18-47), cookies store only the random token (`src/lib/auth/session.ts` lines 20-48), and demo passwords are plaintext (`src/services/authService.ts` lines 20-24).
- Authorization is centralized. The permission matrix lives in `src/lib/auth/permissions.ts` lines 14-40, while ownership checks live in `src/lib/auth/authorize.ts` lines 23-84.
- Runtime validation is hand-written instead of using a schema library. Shared primitives live in `src/lib/validation/common.ts` lines 23-112, and order payload parsing lives in `src/lib/validation/orderSchemas.ts` lines 16-81.
- The most important state machine is fulfillment. Allowed transitions are declared in `src/services/fulfillmentService.ts` lines 18-25 and enforced in lines 44-51.

## Why These Teaching Anchors Were Chosen

- `src/app/page.tsx` is the dashboard hub because it performs the server-side auth redirect, loads the aggregate snapshot, and chooses the major UI regions (`src/app/page.tsx` lines 24-78).
- `src/hooks/useApiMutation.ts` is the client mutation pattern because login, sign-out, coupon, order, fulfillment, and refund actions call it (`src/hooks/useApiMutation.ts` lines 3-12).
- `src/services/orderService.ts` is the business-rule anchor because it handles listing, reading, creating, pricing, coupon usage, cancellation, and audit events (`src/services/orderService.ts` lines 71-193).
- `src/services/refundService.ts` is the financial-control anchor because request, approve, and execute are deliberately separate (`src/services/refundService.ts` lines 52-172).
- `src/lib/auth/authorize.ts` and `src/lib/auth/permissions.ts` are the security anchors because route handlers rely on `requireActor`, then services rely on these permission helpers (`src/app/api/orders/route.ts` lines 17-38, `src/lib/auth/authorize.ts` lines 17-84, `src/lib/auth/permissions.ts` lines 28-40).

## Where A Junior Might Get Confused

- A Next.js "backend" is present even though there is no `server.ts`; route handlers under `src/app/api` are the backend entry points (`src/app/api/orders/route.ts` lines 17-38 and `src/app/api/session/route.ts` lines 19-44).
- TypeScript types do not validate HTTP input; runtime parsers do that in `src/lib/validation/common.ts` lines 23-112.
- Button visibility is not security. `RefundQueue` hides approve and execute buttons unless the actor role is admin or finance (`src/components/refunds/RefundQueue.tsx` lines 27-76), but real enforcement happens in `refundService.approveRefund` and `executeRefund` (`src/services/refundService.ts` lines 92-172).

## Where A Mid-Level Engineer Should Slow Down

- Order creation does not trust the UI for prices. It looks up products, calculates subtotals, evaluates coupons, computes shipping, persists the order, increments coupon usage, and records audit history (`src/services/orderService.ts` lines 34-65 and 111-158).
- Refund execution changes two resources: the refund and the parent order (`src/services/refundService.ts` lines 145-161). This is the first place to think about transaction boundaries.
- Dashboard aggregation depends on service-level filtering, not component filtering (`src/services/dashboardService.ts` lines 20-39).

## Where A Senior Engineer Should Be Skeptical

- `secure: false` is set on the session cookie (`src/lib/auth/session.ts` lines 41-48). That is acceptable only for local demo usage.
- Repository `update` functions do not guard against missing indexes (`src/repositories/ordersRepository.ts` lines 47-51 and `src/repositories/refundsRepository.ts` lines 44-48).
- The in-memory store is process-local and resets outside the running process (`src/lib/demo/store.ts` lines 262-280).
- There is no Git metadata in this folder, so history-based exercises in this suite are realistic simulations rather than actual commit archaeology.

## How To Use Checkpoints

Treat each checkpoint like an operations handoff. If you can trace what happens from "customer requests a refund" to "finance executes it" using `OrderActionPanel` lines 112-158, `src/app/api/orders/[orderId]/refunds/route.ts` lines 17-33, `refundService` lines 52-172, and `RefundQueue` lines 45-80, you are learning to read the system instead of memorizing pages.

