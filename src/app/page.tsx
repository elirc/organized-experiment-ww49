/**
 * What this file does:
 * Loads the authenticated dashboard snapshot and renders the primary operational workspace.
 * What calls it:
 * The App Router when `/` is requested.
 * What it calls:
 * The session helper, dashboard service, and page-level UI components.
 * One thing a junior engineer would likely get wrong:
 * Fetching every data set directly here and bypassing the services that already encode auth-aware behavior.
 */

import { redirect } from "next/navigation";

import { AppShell } from "@/components/layout/AppShell";
import { CouponPanel } from "@/components/coupons/CouponPanel";
import { CreateOrderForm } from "@/components/orders/CreateOrderForm";
import { OrderList } from "@/components/orders/OrderList";
import { RefundQueue } from "@/components/refunds/RefundQueue";
import { SectionCard } from "@/components/ui/SectionCard";
import { getOptionalActor } from "@/lib/auth/session";
import { formatMoney } from "@/lib/money";
import { dashboardService } from "@/services/dashboardService";

export default async function Home() {
  const actor = await getOptionalActor();

  if (!actor) {
    redirect("/login");
  }

  const currentActor = actor;
  const snapshot = dashboardService.getSnapshot(currentActor);
  const canCreateOrders =
    currentActor.role === "ADMIN" || currentActor.role === "OPERATIONS" || currentActor.role === "SUPPORT";

  return (
    <AppShell actor={currentActor}>
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.2fr)_minmax(360px,0.8fr)]">
        <div className="space-y-6">
          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <div className="rounded-[1.75rem] border border-white/70 bg-white/85 p-5 shadow-[0_24px_60px_-36px_rgba(34,24,16,0.45)]">
              <p className="text-xs font-semibold uppercase tracking-[0.28em] text-stone-500">Orders</p>
              <p className="mt-3 text-4xl font-semibold text-stone-900">{snapshot.metrics.orderCount}</p>
            </div>
            <div className="rounded-[1.75rem] border border-white/70 bg-white/85 p-5 shadow-[0_24px_60px_-36px_rgba(34,24,16,0.45)]">
              <p className="text-xs font-semibold uppercase tracking-[0.28em] text-stone-500">Open refunds</p>
              <p className="mt-3 text-4xl font-semibold text-stone-900">{snapshot.metrics.openRefundCount}</p>
            </div>
            <div className="rounded-[1.75rem] border border-white/70 bg-white/85 p-5 shadow-[0_24px_60px_-36px_rgba(34,24,16,0.45)]">
              <p className="text-xs font-semibold uppercase tracking-[0.28em] text-stone-500">Revenue</p>
              <p className="mt-3 text-4xl font-semibold text-stone-900">{formatMoney(snapshot.metrics.grossRevenueCents)}</p>
            </div>
            <div className="rounded-[1.75rem] border border-white/70 bg-white/85 p-5 shadow-[0_24px_60px_-36px_rgba(34,24,16,0.45)]">
              <p className="text-xs font-semibold uppercase tracking-[0.28em] text-stone-500">Refunded</p>
              <p className="mt-3 text-4xl font-semibold text-stone-900">{formatMoney(snapshot.metrics.refundedCents)}</p>
            </div>
          </section>
          <SectionCard eyebrow="Operations" title="Orders">
            <OrderList orders={snapshot.orders} />
          </SectionCard>
          <SectionCard eyebrow="Finance" title="Refund queue">
            <RefundQueue actor={currentActor} refunds={snapshot.refunds} />
          </SectionCard>
        </div>
        <div className="space-y-6">
          {canCreateOrders ? (
            <SectionCard eyebrow="Support" title="Create an order">
              <CreateOrderForm customers={snapshot.customers} coupons={snapshot.coupons} products={snapshot.products} />
            </SectionCard>
          ) : null}
          <SectionCard eyebrow="Pricing" title="Coupons">
            <CouponPanel actor={currentActor} coupons={snapshot.coupons} products={snapshot.products} />
          </SectionCard>
        </div>
      </div>
    </AppShell>
  );
}
