/**
 * What this file does:
 * Renders the public login page and redirects authenticated users back to the dashboard.
 * What calls it:
 * The Next.js App Router when `/login` is requested.
 * What it calls:
 * The session helper and login form component.
 * One thing a junior engineer would likely get wrong:
 * Doing the redirect in the client and briefly flashing the login form to already-authenticated users.
 */

import { redirect } from "next/navigation";

import { LoginForm } from "@/components/auth/LoginForm";
import { getOptionalActor } from "@/lib/auth/session";

export default async function LoginPage() {
  const actor = await getOptionalActor();

  if (actor) {
    redirect("/");
  }

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top_left,_rgba(251,191,36,0.28),_transparent_36%),linear-gradient(180deg,_#fffdf7_0%,_#f4efe7_100%)] px-6 py-8 lg:px-10">
      <div className="mx-auto max-w-7xl">
        <LoginForm />
      </div>
    </div>
  );
}
