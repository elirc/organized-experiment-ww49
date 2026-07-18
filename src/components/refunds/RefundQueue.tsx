"use client";

/**
 * What this file does:
 * Displays refund work queues and exposes approve/execute actions to finance roles.
 * What calls it:
 * The dashboard page and order detail page.
 * What it calls:
 * `useApiMutation`, UI badge, and server-refreshed route handlers.
 * One thing a junior engineer would likely get wrong:
 * Letting button visibility stand in for permission enforcement instead of relying on the finance service checks.
 */

import type { SafeRefund, SessionActor } from "@/domain/models";
import { formatMoney } from "@/lib/money";
import { useApiMutation } from "@/hooks/useApiMutation";

import { Badge } from "@/components/ui/Badge";

export function RefundQueue({
  actor,
  refunds,
}: {
  actor: SessionActor;
  refunds: SafeRefund[];
}) {
  const { run, pending, error } = useApiMutation();
  const canApprove = actor.role === "ADMIN" || actor.role === "FINANCE";

  return (
    <div className="space-y-4">
      {refunds.map((refund) => (
        <div className="rounded-[1.5rem] border border-stone-200 bg-stone-50 px-5 py-4" key={refund.id}>
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <div className="flex items-center gap-3">
                <h3 className="text-lg font-semibold text-stone-900">{refund.orderNumber}</h3>
                <Badge value={refund.status} />
              </div>
              <p className="mt-2 text-sm text-stone-600">
                {refund.customerName} - {formatMoney(refund.amountCents)}
              </p>
              <p className="mt-2 text-sm text-stone-500">{refund.reason}</p>
            </div>
            {canApprove ? (
              <div className="flex flex-wrap gap-3">
                {refund.status === "REQUESTED" ? (
                  <button
                    className="rounded-full border border-cyan-700 px-4 py-2 text-sm font-semibold text-cyan-800 transition hover:bg-cyan-50"
                    disabled={pending}
                    onClick={() =>
                      run({
                        url: `/api/refunds/${refund.id}/approve`,
                      })
                    }
                    type="button"
                  >
                    Approve
                  </button>
                ) : null}
                {refund.status === "APPROVED" ? (
                  <button
                    className="rounded-full border border-emerald-700 px-4 py-2 text-sm font-semibold text-emerald-800 transition hover:bg-emerald-50"
                    disabled={pending}
                    onClick={() =>
                      run({
                        url: `/api/refunds/${refund.id}/execute`,
                      })
                    }
                    type="button"
                  >
                    Execute
                  </button>
                ) : null}
              </div>
            ) : null}
          </div>
        </div>
      ))}
      {error ? <p className="text-sm text-rose-700">{error}</p> : null}
    </div>
  );
}
