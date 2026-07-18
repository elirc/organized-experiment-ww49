/**
 * What this file does:
 * Loads one order, enforces server-side access, and exposes workflow actions in context.
 * What calls it:
 * The App Router when a user opens `/orders/[orderId]`.
 * What it calls:
 * Session helpers, the order service, refund service, and action panel component.
 * One thing a junior engineer would likely get wrong:
 * Fetching the order directly from the repository and skipping the service-layer access check.
 */

import Link from "next/link";
import { redirect } from "next/navigation";

import { AppShell } from "@/components/layout/AppShell";
import { OrderActionPanel } from "@/components/orders/OrderActionPanel";
import { Badge } from "@/components/ui/Badge";
import { SectionCard } from "@/components/ui/SectionCard";
import { getOptionalActor } from "@/lib/auth/session";
import { formatMoney } from "@/lib/money";
import { orderService } from "@/services/orderService";
import { refundService } from "@/services/refundService";

export default async function OrderDetailPage({
  params,
}: {
  params: Promise<{ orderId: string }>;
}) {
  const actor = await getOptionalActor();

  if (!actor) {
    redirect("/login");
  }

  const currentActor = actor;
  const { orderId } = await params;
  const order = orderService.getOrder(currentActor, orderId);
  const refunds = refundService.listRefunds(currentActor).filter((refund) => refund.orderId === order.id);

  return (
    <AppShell actor={currentActor}>
      <div className="space-y-6">
        <Link className="inline-flex rounded-full border border-stone-300 px-4 py-2 text-sm font-semibold text-stone-700 transition hover:border-stone-900 hover:text-stone-900" href="/">
          Back to dashboard
        </Link>
        <div className="grid gap-6 xl:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]">
          <SectionCard eyebrow="Order detail" title={order.number}>
            <div className="space-y-6">
              <div className="flex flex-wrap gap-3">
                <Badge value={order.status} />
                <Badge label={order.fulfillmentStatus} value={order.fulfillmentStatus} />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.24em] text-stone-500">Customer</p>
                  <p className="mt-2 text-lg font-semibold text-stone-900">{order.customerName}</p>
                  <p className="text-sm text-stone-600">{order.customerEmail}</p>
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.24em] text-stone-500">Totals</p>
                  <p className="mt-2 text-lg font-semibold text-stone-900">{formatMoney(order.totalCents)}</p>
                  <p className="text-sm text-stone-600">Refunded: {formatMoney(order.refundedCents)}</p>
                </div>
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.24em] text-stone-500">Line items</p>
                <div className="mt-3 space-y-3">
                  {order.items.map((item) => (
                    <div className="rounded-[1.5rem] border border-stone-200 bg-stone-50 px-4 py-3" key={item.productId}>
                      <div className="flex items-center justify-between gap-4">
                        <div>
                          <p className="font-semibold text-stone-900">{item.name}</p>
                          <p className="text-sm text-stone-500">
                            {item.sku} - quantity {item.quantity}
                          </p>
                        </div>
                        <p className="font-semibold text-stone-900">{formatMoney(item.lineTotalCents)}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.24em] text-stone-500">Shipping</p>
                  <p className="mt-2 text-sm text-stone-700">{order.shippingAddress.name}</p>
                  <p className="text-sm text-stone-600">
                    {order.shippingAddress.line1}, {order.shippingAddress.city}, {order.shippingAddress.state}{" "}
                    {order.shippingAddress.postalCode}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.24em] text-stone-500">Notes</p>
                  <p className="mt-2 text-sm leading-7 text-stone-600">{order.notes || "No operational notes."}</p>
                </div>
              </div>
            </div>
          </SectionCard>
          <SectionCard eyebrow="Workflow" title="Actions and refunds">
            <OrderActionPanel actor={currentActor} order={order} refunds={refunds} />
          </SectionCard>
        </div>
      </div>
    </AppShell>
  );
}
