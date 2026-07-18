"use client";

/**
 * What this file does:
 * Collects demo credentials and creates a session through the REST API.
 * What calls it:
 * `src/app/login/page.tsx`.
 * What it calls:
 * `useApiMutation`.
 * One thing a junior engineer would likely get wrong:
 * Letting the client decide which role was selected instead of logging in through the same server flow as every other request.
 */

import { useState } from "react";

import { useApiMutation } from "@/hooks/useApiMutation";

const demoUsers = [
  ["Admin", "ada@market.dev", "demo-admin"],
  ["Operations", "owen@market.dev", "demo-ops"],
  ["Finance", "farah@market.dev", "demo-finance"],
  ["Warehouse", "willa@market.dev", "demo-warehouse"],
  ["Customer", "alex@example.com", "demo-customer"],
] as const;

export function LoginForm() {
  const [email, setEmail] = useState("ada@market.dev");
  const [password, setPassword] = useState("demo-admin");
  const { run, pending, error } = useApiMutation();

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    await run({
      url: "/api/session",
      body: {
        email,
        password,
      },
      redirectTo: "/",
    });
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1.05fr)_minmax(320px,0.95fr)]">
      <section className="rounded-[2rem] border border-stone-200/80 bg-white/92 p-8 shadow-[0_30px_70px_-42px_rgba(51,33,22,0.55)]">
        <p className="text-sm font-semibold uppercase tracking-[0.32em] text-amber-700">Why this app exists</p>
        <h1 className="mt-4 text-5xl font-semibold tracking-tight text-stone-900">Learn how backend-oriented product engineers structure messy business rules.</h1>
        <p className="mt-5 max-w-2xl text-lg leading-8 text-stone-600">
          Orders, coupons, fulfillment updates, and refunds all feel like normal CRUD until the permission and state
          edges appear. This project keeps those edges visible in the codebase.
        </p>
        <div className="mt-8 grid gap-4 sm:grid-cols-2">
          {demoUsers.map(([label, demoEmail, demoPassword]) => (
            <button
              className="rounded-[1.5rem] border border-stone-200 bg-stone-50 px-5 py-4 text-left transition hover:border-amber-500 hover:bg-amber-50"
              key={demoEmail}
              onClick={() => {
                setEmail(demoEmail);
                setPassword(demoPassword);
              }}
              type="button"
            >
              <p className="text-sm font-semibold uppercase tracking-[0.24em] text-stone-500">{label}</p>
              <p className="mt-2 text-base font-semibold text-stone-900">{demoEmail}</p>
              <p className="mt-1 text-sm text-stone-600">{demoPassword}</p>
            </button>
          ))}
        </div>
      </section>
      <form
        className="rounded-[2rem] border border-stone-200/80 bg-stone-950 p-8 text-stone-50 shadow-[0_30px_70px_-42px_rgba(12,10,9,0.85)]"
        onSubmit={onSubmit}
      >
        <p className="text-sm font-semibold uppercase tracking-[0.3em] text-amber-300">Demo sign in</p>
        <div className="mt-8 space-y-5">
          <label className="block">
            <span className="text-sm font-semibold text-stone-200">Email</span>
            <input
              className="mt-2 w-full rounded-2xl border border-stone-700 bg-stone-900 px-4 py-3 text-stone-50 outline-none transition focus:border-amber-400"
              onChange={(event) => setEmail(event.target.value)}
              type="email"
              value={email}
            />
          </label>
          <label className="block">
            <span className="text-sm font-semibold text-stone-200">Password</span>
            <input
              className="mt-2 w-full rounded-2xl border border-stone-700 bg-stone-900 px-4 py-3 text-stone-50 outline-none transition focus:border-amber-400"
              onChange={(event) => setPassword(event.target.value)}
              type="password"
              value={password}
            />
          </label>
          {error ? <p className="text-sm text-rose-300">{error}</p> : null}
          <button
            className="w-full rounded-full bg-amber-400 px-5 py-3 text-sm font-semibold uppercase tracking-[0.24em] text-stone-950 transition hover:bg-amber-300 disabled:cursor-not-allowed disabled:opacity-70"
            disabled={pending}
            type="submit"
          >
            {pending ? "Signing in..." : "Open dashboard"}
          </button>
        </div>
      </form>
    </div>
  );
}
