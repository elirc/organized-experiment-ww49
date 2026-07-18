/**
 * What this file does:
 * Displays the role-aware order list on the dashboard.
 * What calls it:
 * `src/app/page.tsx`.
 * What it calls:
 * UI badge and money formatter helpers.
 * One thing a junior engineer would likely get wrong:
 * Moving filtering logic into the component instead of trusting the service-layer result.
 */

import Link from "next/link";

import type { SafeOrder } from "@/domain/models";
import { formatMoney } from "@/lib/money";

import { Badge } from "@/components/ui/Badge";

export function OrderList({ orders }: { orders: SafeOrder[] }) {
  return (
    <div className="space-y-4">
      {orders.map((order) => (
        <Link
          className="block rounded-[1.5rem] border border-stone-200 bg-stone-50 px-5 py-4 transition hover:border-stone-900 hover:bg-white"
          href={`/orders/${order.id}`}
          key={order.id}
        >
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <div className="flex items-center gap-3">
                <h3 className="text-lg font-semibold text-stone-900">{order.number}</h3>
                <Badge value={order.status} />
                <Badge label={order.fulfillmentStatus} value={order.fulfillmentStatus} />
              </div>
              <p className="mt-2 text-sm text-stone-600">
                {order.customerName} - {order.customerEmail}
              </p>
              <p className="mt-2 text-sm text-stone-500">{order.items.map((item) => `${item.name} x${item.quantity}`).join(", ")}</p>
            </div>
            <div className="text-left lg:text-right">
              <p className="text-sm font-semibold uppercase tracking-[0.22em] text-stone-500">Total</p>
              <p className="mt-2 text-2xl font-semibold text-stone-900">{formatMoney(order.totalCents)}</p>
              <p className="mt-2 text-sm text-stone-500">Refunded: {formatMoney(order.refundedCents)}</p>
            </div>
          </div>
        </Link>
      ))}
    </div>
  );
}
