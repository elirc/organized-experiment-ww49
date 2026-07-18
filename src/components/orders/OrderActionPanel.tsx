"use client";

/**
 * What this file does:
 * Gives the order detail page the controlled buttons for cancel, fulfillment, and refund workflows.
 * What calls it:
 * `src/app/orders/[orderId]/page.tsx`.
 * What it calls:
 * `useApiMutation`.
 * One thing a junior engineer would likely get wrong:
 * Posting raw status strings from multiple buttons without keeping the route shape consistent.
 */

import { useState } from "react";

import type { SafeOrder, SafeRefund, SessionActor } from "@/domain/models";
import { useApiMutation } from "@/hooks/useApiMutation";

import { RefundQueue } from "@/components/refunds/RefundQueue";

export function OrderActionPanel({
  actor,
  order,
  refunds,
}: {
  actor: SessionActor;
  order: SafeOrder;
  refunds: SafeRefund[];
}) {
  const { run, pending, error } = useApiMutation();
  const [refundAmountCents, setRefundAmountCents] = useState(Math.max(order.totalCents - order.refundedCents, 100));
  const [refundReason, setRefundReason] = useState("Customer requested a refund after reviewing the shipment.");

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap gap-3">
        {(actor.role === "ADMIN" || actor.role === "OPERATIONS") && order.status !== "CANCELED" ? (
          <button
            className="rounded-full border border-rose-400 px-4 py-2 text-sm font-semibold text-rose-700 transition hover:bg-rose-50"
            disabled={pending}
            onClick={() =>
              run({
                url: `/api/orders/${order.id}/cancel`,
              })
            }
            type="button"
          >
            Cancel order
          </button>
        ) : null}
        {(actor.role === "ADMIN" || actor.role === "WAREHOUSE") && order.fulfillmentStatus === "UNFULFILLED" ? (
          <button
            className="rounded-full border border-amber-500 px-4 py-2 text-sm font-semibold text-amber-700 transition hover:bg-amber-50"
            disabled={pending}
            onClick={() =>
              run({
                url: `/api/orders/${order.id}/fulfillment`,
                body: { nextStatus: "PICKING" },
              })
            }
            type="button"
          >
            Start picking
          </button>
        ) : null}
        {(actor.role === "ADMIN" || actor.role === "WAREHOUSE") && order.fulfillmentStatus === "PICKING" ? (
          <button
            className="rounded-full border border-violet-500 px-4 py-2 text-sm font-semibold text-violet-700 transition hover:bg-violet-50"
            disabled={pending}
            onClick={() =>
              run({
                url: `/api/orders/${order.id}/fulfillment`,
                body: { nextStatus: "PACKED" },
              })
            }
            type="button"
          >
            Mark packed
          </button>
        ) : null}
        {(actor.role === "ADMIN" || actor.role === "WAREHOUSE") && order.fulfillmentStatus === "PACKED" ? (
          <button
            className="rounded-full border border-blue-500 px-4 py-2 text-sm font-semibold text-blue-700 transition hover:bg-blue-50"
            disabled={pending}
            onClick={() =>
              run({
                url: `/api/orders/${order.id}/fulfillment`,
                body: { nextStatus: "SHIPPED" },
              })
            }
            type="button"
          >
            Ship order
          </button>
        ) : null}
        {(actor.role === "ADMIN" || actor.role === "WAREHOUSE") && order.fulfillmentStatus === "SHIPPED" ? (
          <button
            className="rounded-full border border-emerald-500 px-4 py-2 text-sm font-semibold text-emerald-700 transition hover:bg-emerald-50"
            disabled={pending}
            onClick={() =>
              run({
                url: `/api/orders/${order.id}/fulfillment`,
                body: { nextStatus: "DELIVERED" },
              })
            }
            type="button"
          >
            Mark delivered
          </button>
        ) : null}
      </div>
      {actor.role === "CUSTOMER" || actor.role === "SUPPORT" ? (
        <form
          className="space-y-4 rounded-[1.5rem] border border-stone-200 bg-stone-50 p-5"
          onSubmit={async (event) => {
            event.preventDefault();

            await run({
              url: `/api/orders/${order.id}/refunds`,
              body: {
                amountCents: refundAmountCents,
                reason: refundReason,
              },
            });
          }}
        >
          <div className="grid gap-4 lg:grid-cols-[220px_minmax(0,1fr)]">
            <label className="block">
              <span className="text-sm font-semibold text-stone-700">Refund amount (cents)</span>
              <input
                className="mt-2 w-full rounded-2xl border border-stone-200 bg-white px-4 py-3"
                max={order.totalCents - order.refundedCents}
                min={1}
                onChange={(event) => setRefundAmountCents(Number(event.target.value))}
                type="number"
                value={refundAmountCents}
              />
            </label>
            <label className="block">
              <span className="text-sm font-semibold text-stone-700">Reason</span>
              <textarea
                className="mt-2 min-h-24 w-full rounded-2xl border border-stone-200 bg-white px-4 py-3"
                onChange={(event) => setRefundReason(event.target.value)}
                value={refundReason}
              />
            </label>
          </div>
          <button
            className="rounded-full bg-stone-950 px-5 py-3 text-sm font-semibold uppercase tracking-[0.22em] text-stone-50 transition hover:bg-stone-800 disabled:cursor-not-allowed disabled:opacity-70"
            disabled={pending}
            type="submit"
          >
            Request refund
          </button>
        </form>
      ) : null}
      {error ? <p className="text-sm text-rose-700">{error}</p> : null}
      <RefundQueue actor={actor} refunds={refunds} />
    </div>
  );
}
