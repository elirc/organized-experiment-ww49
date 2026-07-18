"use client";

/**
 * What this file does:
 * Ends the current demo session and returns the user to the login page.
 * What calls it:
 * The app shell header.
 * What it calls:
 * `useApiMutation`.
 * One thing a junior engineer would likely get wrong:
 * Clearing only local UI state and forgetting to invalidate the server-side session cookie.
 */

import { useApiMutation } from "@/hooks/useApiMutation";

export function SignOutButton() {
  const { run, pending, error } = useApiMutation();

  return (
    <div className="flex flex-col items-end gap-2">
      <button
        className="rounded-full border border-stone-300 px-4 py-2 text-sm font-semibold text-stone-700 transition hover:border-stone-900 hover:text-stone-900"
        disabled={pending}
        onClick={() =>
          run({
            url: "/api/session",
            method: "DELETE",
            redirectTo: "/login",
          })
        }
        type="button"
      >
        {pending ? "Signing out..." : "Sign out"}
      </button>
      {error ? <p className="text-sm text-rose-700">{error}</p> : null}
    </div>
  );
}
