## Story 1: Make Refund Status Easier To Scan
**Difficulty:** Easy  
**Estimated Time:** 1 hour  
**Skills You'll Practice:** reading props, editing presentational components, status styling  
**The Story:** As a finance user, I want refund statuses to be visually distinct so that I can scan the queue faster.
**Acceptance Criteria:**
- [ ] `REQUESTED`, `APPROVED`, `EXECUTED`, and `REJECTED` each have distinct badge colors.
- [ ] Existing order and fulfillment badges still render.
- [ ] Unknown statuses still fall back to the default badge style.
**Files You'll Likely Touch:** `src/components/ui/Badge.tsx` because badge colors are centralized in the `palette` object at lines 12-27.
**High-Level Implementation Plan:**
1. Open `src/components/ui/Badge.tsx` and inspect the existing `palette` keys.
2. Adjust only the refund status color values.
3. Verify `RefundQueue` still passes `refund.status` to `Badge` in `src/components/refunds/RefundQueue.tsx` lines 36-39.
**Tips:**
- Keep the fallback expression in `Badge` lines 39-42 unchanged.
- Do not add status-specific styling inside `RefundQueue`; that would duplicate the centralized pattern.
- Use existing domain statuses from `src/domain/models.ts` lines 47-54.
**What Could Go Wrong:**
- You may accidentally remove order status styles and make `OrderList` badges lose colors.
- You may change label text instead of color, affecting user-facing copy.
**Stretch Goal:** Add a subtle style for `UNFULFILLED`, which currently falls back because it is not in the palette.
**Connects To:** Story 2, because both are small UI changes that teach centralized presentation patterns.

## Story 2: Add SKU Visibility To Coupon Product Choices
**Difficulty:** Easy  
**Estimated Time:** 1 hour  
**Skills You'll Practice:** JSX mapping, select options, domain data display  
**The Story:** As an operations user, I want coupon product choices to show SKU and name so that I choose the right product.
**Acceptance Criteria:**
- [ ] The coupon "Applies to" dropdown shows both product name and SKU.
- [ ] The submitted `applicableProductIds` value remains the product ID.
- [ ] The "All products" option still works.
**Files You'll Likely Touch:** `src/components/coupons/CouponPanel.tsx` because it renders product options at lines 112-124.
**High-Level Implementation Plan:**
1. Open `CouponPanel` and find the `products.map` inside the select.
2. Change the visible option text to include `product.sku` while keeping `value={product.id}`.
3. Check `Product` shape in `src/domain/models.ts` lines 74-79.
**Tips:**
- Do not change the payload built in `onSubmit` lines 43-54.
- The service expects IDs, not names or SKUs.
- Keep the empty option value for all products.
**What Could Go Wrong:**
- Changing the option value to SKU would break coupon product scoping.
- Removing the empty option would make all-product coupons harder to create.
**Stretch Goal:** Display product SKU next to order line items more prominently on the order detail page.
**Connects To:** Story 3, because both teach safe display changes without changing business logic.

## Story 3: Clarify Empty Operational Notes
**Difficulty:** Easy  
**Estimated Time:** 1 hour  
**Skills You'll Practice:** conditional rendering, copy changes, order detail reading  
**The Story:** As a support user, I want empty order notes to be obvious so that I know there is no hidden context.
**Acceptance Criteria:**
- [ ] Empty notes display a clearer sentence than the current fallback.
- [ ] Non-empty notes still display unchanged.
- [ ] Only the order detail page copy changes.
**Files You'll Likely Touch:** `src/app/orders/[orderId]/page.tsx` because notes render at lines 92-95.
**High-Level Implementation Plan:**
1. Open the order detail page and find the notes section.
2. Replace the fallback string inside `{order.notes || "No operational notes."}`.
3. Do not change `order.notes` storage or validation.
**Tips:**
- The detail page is a server component, so this is just JSX output.
- Notes are validated during create order parsing in `src/lib/validation/orderSchemas.ts` line 69.
- Keep the same class names to avoid layout churn.
**What Could Go Wrong:**
- Editing create-order defaults would change behavior instead of just display.
- Removing the fallback would render an empty paragraph.
**Stretch Goal:** Show a small badge when an order has notes.
**Connects To:** Story 4, because you will start showing more computed dashboard information next.

## Story 4: Add A Dashboard Metric For Active Coupons
**Difficulty:** Medium  
**Estimated Time:** 2 hours  
**Skills You'll Practice:** service aggregation, typed metrics, dashboard rendering  
**The Story:** As an operations user, I want to see how many coupons are active so that pricing controls are visible at a glance.
**Acceptance Criteria:**
- [ ] The dashboard shows an "Active coupons" metric card.
- [ ] The count includes only coupons where `active === true`.
- [ ] TypeScript knows about the new metric.
- [ ] Existing metrics still render.
**Files You'll Likely Touch:** `src/domain/models.ts` because `DashboardSnapshot.metrics` is typed at lines 170-175; `src/services/dashboardService.ts` because metrics are calculated at lines 32-38; `src/app/page.tsx` because metric cards render at lines 40-57.
**High-Level Implementation Plan:**
1. Add `activeCouponCount: number` to the `DashboardSnapshot.metrics` type.
2. In `dashboardService.getSnapshot`, compute it from `couponService.listCoupons()`.
3. In `Home`, add a metric card near the existing cards.
4. Run typecheck.
**Tips:**
- Avoid calling `couponService.listCoupons()` twice if you can store it in a local variable.
- Match existing metric card structure in `src/app/page.tsx` lines 41-56.
- Keep metrics service-side; do not count in JSX.
**What Could Go Wrong:**
- Adding JSX before updating the type will produce TypeScript errors.
- Counting all coupons instead of active coupons will violate the story.
**Stretch Goal:** Add a second metric for coupons at usage limit.
**Connects To:** Story 5, because it also reads existing data and presents it in a focused UI.

## Story 5: Show Remaining Refundable Balance On Order Detail
**Difficulty:** Medium  
**Estimated Time:** 2 hours  
**Skills You'll Practice:** derived values, currency formatting, order detail UI  
**The Story:** As a support user, I want to see the remaining refundable balance so that I do not request an invalid refund.
**Acceptance Criteria:**
- [ ] Order detail shows remaining refundable balance.
- [ ] The value equals `order.totalCents - order.refundedCents`.
- [ ] The value is formatted with `formatMoney`.
- [ ] Refund request max value remains unchanged.
**Files You'll Likely Touch:** `src/app/orders/[orderId]/page.tsx` because totals render at lines 59-63; `src/components/orders/OrderActionPanel.tsx` because refund amount max is already based on remaining balance at lines 127-137.
**High-Level Implementation Plan:**
1. Compute `remainingRefundableCents` in the order detail page after loading the order.
2. Render it near the existing totals section.
3. Use `formatMoney` from `src/lib/money.ts` lines 22-27.
4. Confirm `OrderActionPanel` still uses the same calculation for `max`.
**Tips:**
- This is display-only; do not change `refundService` yet.
- Use cents arithmetic, not floating point dollars.
- Keep the business rule in `refundService` lines 64-65 as the true enforcement.
**What Could Go Wrong:**
- Showing the value without service enforcement could mislead reviewers; cite the service guard in your PR.
- Computing with formatted strings would create math bugs.
**Stretch Goal:** Disable the refund form when remaining balance is zero.
**Connects To:** Story 6, because the next story introduces a new API-backed action.

## Story 6: Add A Reject Refund Action
**Difficulty:** Medium  
**Estimated Time:** 4 hours  
**Skills You'll Practice:** API route creation, service method design, permissions, tests  
**The Story:** As a finance user, I want to reject an invalid refund request so that the queue reflects final decisions.
**Acceptance Criteria:**
- [ ] Finance and admin users can reject a `REQUESTED` refund.
- [ ] Customers cannot reject refunds.
- [ ] Rejected refunds display as `REJECTED`.
- [ ] Rejecting non-requested refunds returns a conflict error.
- [ ] A service test covers customer rejection denial or invalid status.
**Files You'll Likely Touch:** `src/services/refundService.ts` because approval/execution rules live at lines 92-172; `src/app/api/refunds/[refundId]/reject/route.ts` as a new route mirroring approve at `src/app/api/refunds/[refundId]/approve/route.ts` lines 16-31; `src/components/refunds/RefundQueue.tsx` because action buttons render at lines 45-76; `src/tests/auth-permissions.test.ts` or a new test file for service behavior.
**High-Level Implementation Plan:**
1. Add `rejectRefund(actor, refundId)` to `refundService`.
2. Reuse `assertCanApproveRefund` for finance/admin permission.
3. Require current status `REQUESTED`, then update status to `REJECTED`.
4. Add a route handler under `src/app/api/refunds/[refundId]/reject/route.ts`.
5. Add a Reject button in `RefundQueue` for requested refunds.
6. Add a Node test using the style in `src/tests/auth-permissions.test.ts` lines 9-19.
**Tips:**
- `RefundStatus` already includes `REJECTED` in `src/domain/models.ts` lines 47-54.
- `Badge` already includes `REJECTED` in `src/components/ui/Badge.tsx` lines 21-24.
- Follow `approveRefund` structure in `src/services/refundService.ts` lines 92-125.
**What Could Go Wrong:**
- You may add the button but forget service enforcement.
- You may allow rejecting an already executed refund.
- You may forget to refresh the UI via `useApiMutation`, but `RefundQueue` already uses it.
**Stretch Goal:** Add a rejection reason field.
**Connects To:** Story 7, because both add new workflow behavior.

## Story 7: Add A Cancel Reason To Order Cancellation
**Difficulty:** Medium  
**Estimated Time:** 4 hours  
**Skills You'll Practice:** request payloads, validation, service auditing, controlled form state  
**The Story:** As an operations user, I want to include a cancellation reason so that audit history explains why an order was canceled.
**Acceptance Criteria:**
- [ ] Cancel order action sends a reason string.
- [ ] The API validates the reason length.
- [ ] The audit summary includes the reason.
- [ ] Shipped and delivered orders still cannot be canceled.
**Files You'll Likely Touch:** `src/components/orders/OrderActionPanel.tsx` because the cancel button posts at lines 37-49; `src/app/api/orders/[orderId]/cancel/route.ts` because it currently ignores request body at lines 16-31; `src/lib/validation/orderSchemas.ts` for a new cancel parser; `src/services/orderService.ts` because cancellation logic and audit live at lines 161-191.
**High-Level Implementation Plan:**
1. Add local state for cancel reason in `OrderActionPanel`.
2. Send `{ reason }` in the cancel mutation body.
3. Add `parseCancelOrderInput` in `orderSchemas`.
4. Update cancel route to parse request JSON.
5. Update `orderService.cancelOrder` signature to accept reason.
6. Include reason in audit summary.
7. Add or update a service test for shipped-order cancellation still failing.
**Tips:**
- Follow parser style from `parseCreateRefundInput` in `src/lib/validation/refundSchemas.ts` lines 14-25.
- Keep cancellation conflict rule from `src/services/orderService.ts` lines 169-170.
- Do not store the reason on `Order` unless you intentionally add a domain field.
**What Could Go Wrong:**
- Reading `request.json()` with no body can throw if old callers still post empty requests.
- Putting validation only in the component would not protect direct API calls.
**Stretch Goal:** Add cancellation reason to the order model and display it on detail pages.
**Connects To:** Story 8, because the next story adds a persisted domain field.

## Story 8: Add Internal Order Priority
**Difficulty:** Hard  
**Estimated Time:** 6 hours  
**Skills You'll Practice:** domain modeling, persistence, validation, UI, service defaults, tests  
**The Story:** As an operations user, I want to mark orders as normal, rush, or hold so that the team can triage work.
**Acceptance Criteria:**
- [ ] `Order` includes a priority value of `NORMAL`, `RUSH`, or `HOLD`.
- [ ] Seeded orders have a priority.
- [ ] Create order form lets eligible users choose priority.
- [ ] Order list and detail page display priority.
- [ ] Create-order API validates priority.
- [ ] Existing tests still pass.
**Files You'll Likely Touch:** `src/domain/models.ts` for order type and enum around lines 118-138; `src/lib/demo/store.ts` for seeded orders around lines 167-213; `src/components/orders/CreateOrderForm.tsx` for form state and payload around lines 28-68; `src/lib/validation/orderSchemas.ts` for parsing around lines 16-70; `src/services/orderService.ts` for order creation around lines 93-158; `src/components/orders/OrderList.tsx` and `src/app/orders/[orderId]/page.tsx` for display.
**High-Level Implementation Plan:**
1. Add `orderPriorities` and `OrderPriority` to `models.ts`.
2. Add `priority` to `Order`.
3. Update seed orders in `store.ts`.
4. Add priority state and select control to `CreateOrderForm`.
5. Include priority in the create-order payload.
6. Parse priority in `parseCreateOrderInput`.
7. Set priority in `orderService.createOrder`.
8. Render priority using `Badge` or plain text in list/detail views.
9. Add a validation test for invalid priority.
**Tips:**
- Model it like `fulfillmentStatuses` in `src/domain/models.ts` lines 36-45.
- Use `expectEnum` from `src/lib/validation/common.ts` lines 90-100.
- Keep service defaults explicit so old call sites are easy to reason about.
**What Could Go Wrong:**
- Forgetting seeded orders will break initialization.
- Adding priority to the UI but not validation will make direct API calls inconsistent.
- Adding a new badge value without palette styling may fall back to default.
**Stretch Goal:** Filter the dashboard order list by priority.
**Connects To:** Story 9, because both require full-stack domain changes.

## Story 9: Add Audit Log Visibility For Admins
**Difficulty:** Hard  
**Estimated Time:** 7 hours  
**Skills You'll Practice:** repository reads, service access control, API route design, admin UI, tests  
**The Story:** As an admin, I want to view recent audit events so that I can understand who changed orders, coupons, sessions, and refunds.
**Acceptance Criteria:**
- [ ] Admin users can view audit log entries.
- [ ] Non-admin users cannot view audit logs.
- [ ] The dashboard shows a recent audit section for admins only.
- [ ] Audit entries include entity type, action, summary, and created time.
- [ ] A test proves non-admin access is denied at the service layer.
**Files You'll Likely Touch:** `src/repositories/auditLogRepository.ts` because it already has `list` at lines 22-24; `src/services/auditService.ts` because audit creation lives at lines 14-29 and may need list behavior; `src/lib/auth/permissions.ts` for a new action around lines 14-40; `src/lib/auth/authorize.ts` for an assert helper around lines 17-84; `src/app/api/audit/route.ts` as a new route; `src/app/page.tsx` for dashboard rendering; possibly `src/domain/models.ts` for `DashboardSnapshot`.
**High-Level Implementation Plan:**
1. Add an action such as `"audit:read"` to `actions`.
2. Grant it to `ADMIN` only in `rolePermissions`.
3. Add `assertCanReadAudit` in `authorize.ts`.
4. Add `auditService.listRecent(actor)` that checks permission and calls repository list.
5. Add `/api/audit` route if you want API access.
6. Add admin-only audit data to dashboard snapshot or a separate server call.
7. Render a compact recent audit section in `src/app/page.tsx`.
8. Add a service test for a non-admin actor.
**Tips:**
- Reuse authorization style from `assertCanManageCoupons` in `src/lib/auth/authorize.ts` lines 58-60.
- Audit log entries are typed in `src/domain/models.ts` lines 153-161.
- Existing services already write audit entries, such as `orderService` lines 150-156 and `refundService` lines 163-169.
**What Could Go Wrong:**
- Showing audit logs based only on an admin UI check would leak data through direct API calls.
- Adding audit logs to all dashboard snapshots may expose them to non-admin roles.
- Rendering too many audit entries could clutter the dashboard.
**Stretch Goal:** Add filters for entity type.
**Connects To:** Story 10, because audit visibility creates performance and ownership questions.

## Story 10: Add A Server-Side Dashboard Snapshot Cache
**Difficulty:** Expert  
**Estimated Time:** 10 hours  
**Skills You'll Practice:** architecture design, caching, invalidation, performance, testing strategy  
**The Story:** As an admin, I want dashboard snapshots to be cached safely so that repeated dashboard loads stay fast without showing stale workflow data after mutations.
**Acceptance Criteria:**
- [ ] Dashboard snapshot caching is scoped by actor role and actor ID where needed.
- [ ] Mutations that change orders, coupons, fulfillment, or refunds invalidate relevant cached snapshots.
- [ ] Customer users never receive another user's cached data.
- [ ] Tests cover cache isolation or invalidation at the service layer.
- [ ] The implementation includes comments explaining invalidation boundaries.
**Files You'll Likely Touch:** `src/services/dashboardService.ts` because snapshots are built at lines 20-39; `src/services/orderService.ts` because order mutations occur at lines 93-193; `src/services/refundService.ts` because refund mutations occur at lines 52-172; `src/services/couponService.ts` because coupon creation and evaluation live at lines 25-102; `src/services/fulfillmentService.ts` because fulfillment mutations happen at lines 53-85; `src/lib/demo/store.ts` if you add cache state near lines 262-280; `src/tests/data-isolation.test.ts` or a new test file.
**High-Level Implementation Plan:**
1. Design a cache key that includes role and actor ID for customer-sensitive snapshots.
2. Add cache storage in a new small module or inside `dashboardService`.
3. Update `dashboardService.getSnapshot` to return cached data when valid.
4. Add an invalidation function.
5. Call invalidation after order creation/cancellation, fulfillment transition, coupon creation, refund request/approve/execute/reject.
6. Add tests proving a customer cache does not leak another customer's orders.
7. Add tests proving mutation invalidates stale metrics.
8. Document the invalidation rules near the cache code.
**Tips:**
- Customer filtering happens in `orderService.listOrders` lines 72-80 and `refundService.listRefunds` lines 38-50, so cache keys must respect actor identity.
- Mutations already centralize side effects in services, which is where invalidation belongs.
- Do not cache raw repository objects without cloning; repositories currently clone records to prevent accidental mutation.
- Start with service tests before touching UI.
**What Could Go Wrong:**
- A role-only cache key could leak one customer's dashboard to another customer.
- Forgetting refund execution invalidation would leave refunded totals stale.
- Cache invalidation inside components would miss direct API calls.
**Stretch Goal:** Add lightweight cache hit/miss counters for development diagnostics.
**Connects To:** Future ownership work, because caching changes the architecture and demands clear invalidation discipline.

