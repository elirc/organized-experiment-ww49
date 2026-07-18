"use client";

/**
 * What this file does:
 * Shows coupon configuration and creation controls for privileged roles.
 * What calls it:
 * The dashboard page.
 * What it calls:
 * `useApiMutation`, badge rendering, and the shared data models.
 * One thing a junior engineer would likely get wrong:
 * Letting this component decide who can create coupons instead of treating its role check as presentational only.
 */

import { useState } from "react";

import type { Coupon, Product, SessionActor } from "@/domain/models";
import { useApiMutation } from "@/hooks/useApiMutation";

import { Badge } from "@/components/ui/Badge";

export function CouponPanel({
  actor,
  coupons,
  products,
}: {
  actor: SessionActor;
  coupons: Coupon[];
  products: Product[];
}) {
  const canManage = actor.role === "ADMIN" || actor.role === "OPERATIONS";
  const [code, setCode] = useState("SPRING10");
  const [type, setType] = useState<"PERCENT" | "FIXED">("PERCENT");
  const [amount, setAmount] = useState(10);
  const [minSubtotalCents, setMinSubtotalCents] = useState(10000);
  const [usageLimit, setUsageLimit] = useState(50);
  const [active, setActive] = useState(true);
  const [applicableProductId, setApplicableProductId] = useState("");
  const { run, pending, error } = useApiMutation();

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    await run({
      url: "/api/coupons",
      body: {
        code,
        type,
        amount,
        minSubtotalCents,
        usageLimit,
        active,
        applicableProductIds: applicableProductId ? [applicableProductId] : null,
      },
    });
  }

  return (
    <div className="space-y-6">
      {canManage ? (
        <form className="grid gap-4 rounded-[1.5rem] border border-stone-200 bg-stone-50 p-5" onSubmit={onSubmit}>
          <div className="grid gap-4 lg:grid-cols-3">
            <label className="block">
              <span className="text-sm font-semibold text-stone-700">Code</span>
              <input
                className="mt-2 w-full rounded-2xl border border-stone-200 bg-white px-4 py-3"
                onChange={(event) => setCode(event.target.value.toUpperCase())}
                value={code}
              />
            </label>
            <label className="block">
              <span className="text-sm font-semibold text-stone-700">Type</span>
              <select
                className="mt-2 w-full rounded-2xl border border-stone-200 bg-white px-4 py-3"
                onChange={(event) => setType(event.target.value as "PERCENT" | "FIXED")}
                value={type}
              >
                <option value="PERCENT">Percent</option>
                <option value="FIXED">Fixed</option>
              </select>
            </label>
            <label className="block">
              <span className="text-sm font-semibold text-stone-700">{type === "PERCENT" ? "Percent" : "Cents"}</span>
              <input
                className="mt-2 w-full rounded-2xl border border-stone-200 bg-white px-4 py-3"
                min={1}
                onChange={(event) => setAmount(Number(event.target.value))}
                type="number"
                value={amount}
              />
            </label>
          </div>
          <div className="grid gap-4 lg:grid-cols-4">
            <label className="block">
              <span className="text-sm font-semibold text-stone-700">Min subtotal (cents)</span>
              <input
                className="mt-2 w-full rounded-2xl border border-stone-200 bg-white px-4 py-3"
                onChange={(event) => setMinSubtotalCents(Number(event.target.value))}
                type="number"
                value={minSubtotalCents}
              />
            </label>
            <label className="block">
              <span className="text-sm font-semibold text-stone-700">Usage limit</span>
              <input
                className="mt-2 w-full rounded-2xl border border-stone-200 bg-white px-4 py-3"
                onChange={(event) => setUsageLimit(Number(event.target.value))}
                type="number"
                value={usageLimit}
              />
            </label>
            <label className="block">
              <span className="text-sm font-semibold text-stone-700">Applies to</span>
              <select
                className="mt-2 w-full rounded-2xl border border-stone-200 bg-white px-4 py-3"
                onChange={(event) => setApplicableProductId(event.target.value)}
                value={applicableProductId}
              >
                <option value="">All products</option>
                {products.map((product) => (
                  <option key={product.id} value={product.id}>
                    {product.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex items-end gap-3 rounded-2xl border border-stone-200 bg-white px-4 py-3">
              <input checked={active} onChange={(event) => setActive(event.target.checked)} type="checkbox" />
              <span className="text-sm font-semibold text-stone-700">Active</span>
            </label>
          </div>
          {error ? <p className="text-sm text-rose-700">{error}</p> : null}
          <button
            className="justify-self-start rounded-full bg-amber-400 px-5 py-3 text-sm font-semibold uppercase tracking-[0.24em] text-stone-950 transition hover:bg-amber-300 disabled:cursor-not-allowed disabled:opacity-70"
            disabled={pending}
            type="submit"
          >
            {pending ? "Saving..." : "Create coupon"}
          </button>
        </form>
      ) : (
        <p className="rounded-[1.5rem] border border-stone-200 bg-stone-50 px-5 py-4 text-sm text-stone-600">
          Coupon administration is intentionally restricted to ADMIN and OPERATIONS so pricing controls stay centralized.
        </p>
      )}
      <div className="space-y-4">
        {coupons.map((coupon) => (
          <div className="rounded-[1.5rem] border border-stone-200 bg-white px-5 py-4" key={coupon.id}>
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <div className="flex items-center gap-3">
                  <h3 className="text-lg font-semibold text-stone-900">{coupon.code}</h3>
                  <Badge label={coupon.active ? "Active" : "Inactive"} value={coupon.active} />
                </div>
                <p className="mt-2 text-sm text-stone-600">
                  {coupon.type === "PERCENT" ? `${coupon.amount}% off` : `${coupon.amount} cents off`} - minimum{" "}
                  {coupon.minSubtotalCents} cents
                </p>
              </div>
              <p className="text-sm text-stone-500">
                Used {coupon.usedCount} / {coupon.usageLimit}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
