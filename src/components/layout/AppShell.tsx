/**
 * What this file does:
 * Wraps authenticated pages with the shared brand frame and session summary.
 * What calls it:
 * The dashboard and order detail pages.
 * What it calls:
 * The sign-out button and child content.
 * One thing a junior engineer would likely get wrong:
 * Putting auth checks in the shell instead of in the page loader, which hides the real access boundary.
 */

import type { SessionActor } from "@/domain/models";

import { SignOutButton } from "./SignOutButton";

export function AppShell({
  actor,
  children,
}: {
  actor: SessionActor;
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top_left,_rgba(251,191,36,0.28),_transparent_36%),linear-gradient(180deg,_#fffdf7_0%,_#f4efe7_100%)]">
      <div className="mx-auto flex min-h-screen max-w-7xl flex-col px-6 py-8 lg:px-10">
        <header className="rounded-[2rem] border border-stone-200/80 bg-white/90 p-6 shadow-[0_24px_70px_-42px_rgba(51,33,22,0.55)] backdrop-blur">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-3xl">
              <p className="text-sm font-semibold uppercase tracking-[0.32em] text-amber-700">Marketplace desk</p>
              <h1 className="mt-3 text-4xl font-semibold tracking-tight text-stone-900">
                Order management with explicit workflow boundaries.
              </h1>
              <p className="mt-3 max-w-2xl text-base leading-7 text-stone-600">
                This learning build keeps auth, permissions, order rules, fulfillment transitions, and refund
                approvals in separate files so you can trace how a production CRUD system stays reviewable.
              </p>
            </div>
            <div className="flex items-start justify-between gap-6 rounded-[1.5rem] border border-stone-200 bg-stone-50/90 px-5 py-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.24em] text-stone-500">Signed in as</p>
                <p className="mt-2 text-lg font-semibold text-stone-900">{actor.name}</p>
                <p className="text-sm text-stone-600">{actor.email}</p>
                <p className="mt-3 text-xs font-semibold uppercase tracking-[0.24em] text-amber-700">{actor.role}</p>
              </div>
              <SignOutButton />
            </div>
          </div>
        </header>
        <main className="mt-8 flex-1">{children}</main>
      </div>
    </div>
  );
}
