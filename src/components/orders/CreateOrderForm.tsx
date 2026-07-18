"use client";

/**
 * What this file does:
 * Creates new orders through the REST API while keeping product selection explicit for learning.
 * What calls it:
 * The dashboard page for roles that can create orders.
 * What it calls:
 * `useApiMutation`.
 * One thing a junior engineer would likely get wrong:
 * Sending every form field directly, including zero-quantity items, and making validation and pricing harder downstream.
 */

import { useState } from "react";

import type { Coupon, Product, SafeUser } from "@/domain/models";
import { useApiMutation } from "@/hooks/useApiMutation";

export function CreateOrderForm({
  customers,
  coupons,
  products,
}: {
  customers: SafeUser[];
  coupons: Coupon[];
  products: Product[];
}) {
  const [customerId, setCustomerId] = useState(customers[0]?.id ?? "");
  const [couponCode, setCouponCode] = useState("");
  const [notes, setNotes] = useState("");
  const [addressName, setAddressName] = useState(customers[0]?.name ?? "");
  const [line1, setLine1] = useState("100 Market Street");
  const [city, setCity] = useState("San Francisco");
  const [stateCode, setStateCode] = useState("CA");
  const [postalCode, setPostalCode] = useState("94105");
  const [country, setCountry] = useState("US");
  const [quantities, setQuantities] = useState<Record<string, number>>(
    Object.fromEntries(products.map((product) => [product.id, 0])),
  );
  const { run, pending, error } = useApiMutation();

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const items = products
      .map((product) => ({
        productId: product.id,
        quantity: quantities[product.id] ?? 0,
      }))
      .filter((item) => item.quantity > 0);

    await run({
      url: "/api/orders",
      body: {
        customerId,
        couponCode,
        notes,
        shippingAddress: {
          name: addressName,
          line1,
          city,
          state: stateCode,
          postalCode,
          country,
        },
        items,
      },
    });
  }

  return (
    <form className="space-y-5" onSubmit={onSubmit}>
      <div className="grid gap-4 lg:grid-cols-2">
        <label className="block">
          <span className="text-sm font-semibold text-stone-700">Customer</span>
          <select
            className="mt-2 w-full rounded-2xl border border-stone-200 bg-stone-50 px-4 py-3"
            onChange={(event) => {
              const selectedCustomer = customers.find((customer) => customer.id === event.target.value);
              setCustomerId(event.target.value);
              setAddressName(selectedCustomer?.name ?? "");
            }}
            value={customerId}
          >
            {customers.map((customer) => (
              <option key={customer.id} value={customer.id}>
                {customer.name}
              </option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="text-sm font-semibold text-stone-700">Coupon</span>
          <select
            className="mt-2 w-full rounded-2xl border border-stone-200 bg-stone-50 px-4 py-3"
            onChange={(event) => setCouponCode(event.target.value)}
            value={couponCode}
          >
            <option value="">No coupon</option>
            {coupons.map((coupon) => (
              <option key={coupon.id} value={coupon.code}>
                {coupon.code}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {products.map((product) => (
          <label className="block rounded-[1.5rem] border border-stone-200 bg-stone-50 px-4 py-3" key={product.id}>
            <span className="text-sm font-semibold text-stone-900">{product.name}</span>
            <span className="mt-1 block text-sm text-stone-500">{product.sku}</span>
            <input
              className="mt-3 w-full rounded-xl border border-stone-200 bg-white px-3 py-2"
              min={0}
              onChange={(event) =>
                setQuantities((current) => ({
                  ...current,
                  [product.id]: Number(event.target.value),
                }))
              }
              type="number"
              value={quantities[product.id] ?? 0}
            />
          </label>
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <label className="block">
          <span className="text-sm font-semibold text-stone-700">Recipient</span>
          <input
            className="mt-2 w-full rounded-2xl border border-stone-200 bg-stone-50 px-4 py-3"
            onChange={(event) => setAddressName(event.target.value)}
            value={addressName}
          />
        </label>
        <label className="block">
          <span className="text-sm font-semibold text-stone-700">Address line 1</span>
          <input
            className="mt-2 w-full rounded-2xl border border-stone-200 bg-stone-50 px-4 py-3"
            onChange={(event) => setLine1(event.target.value)}
            value={line1}
          />
        </label>
      </div>
      <div className="grid gap-4 lg:grid-cols-4">
        <label className="block">
          <span className="text-sm font-semibold text-stone-700">City</span>
          <input
            className="mt-2 w-full rounded-2xl border border-stone-200 bg-stone-50 px-4 py-3"
            onChange={(event) => setCity(event.target.value)}
            value={city}
          />
        </label>
        <label className="block">
          <span className="text-sm font-semibold text-stone-700">State</span>
          <input
            className="mt-2 w-full rounded-2xl border border-stone-200 bg-stone-50 px-4 py-3"
            onChange={(event) => setStateCode(event.target.value)}
            value={stateCode}
          />
        </label>
        <label className="block">
          <span className="text-sm font-semibold text-stone-700">Postal code</span>
          <input
            className="mt-2 w-full rounded-2xl border border-stone-200 bg-stone-50 px-4 py-3"
            onChange={(event) => setPostalCode(event.target.value)}
            value={postalCode}
          />
        </label>
        <label className="block">
          <span className="text-sm font-semibold text-stone-700">Country</span>
          <input
            className="mt-2 w-full rounded-2xl border border-stone-200 bg-stone-50 px-4 py-3"
            onChange={(event) => setCountry(event.target.value)}
            value={country}
          />
        </label>
      </div>
      <label className="block">
        <span className="text-sm font-semibold text-stone-700">Ops note</span>
        <textarea
          className="mt-2 min-h-28 w-full rounded-2xl border border-stone-200 bg-stone-50 px-4 py-3"
          onChange={(event) => setNotes(event.target.value)}
          value={notes}
        />
      </label>
      {error ? <p className="text-sm text-rose-700">{error}</p> : null}
      <button
        className="rounded-full bg-stone-950 px-5 py-3 text-sm font-semibold uppercase tracking-[0.24em] text-stone-50 transition hover:bg-stone-800 disabled:cursor-not-allowed disabled:opacity-70"
        disabled={pending}
        type="submit"
      >
        {pending ? "Creating..." : "Create order"}
      </button>
    </form>
  );
}
