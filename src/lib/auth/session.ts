/**
 * What this file does:
 * Resolves the signed-in actor from the cookie-backed session token and writes login/logout cookies.
 * What calls it:
 * Session route handlers and server components that need the current actor.
 * What it calls:
 * `next/headers`, repositories, and auth service helpers.
 * One thing a junior engineer would likely get wrong:
 * Trusting a cookie value as user identity without verifying it against a server-side session store.
 */

import { cookies } from "next/headers";

import type { SessionActor } from "@/domain/models";
import { AuthenticationError } from "@/lib/errors";
import { authService } from "@/services/authService";

const SESSION_COOKIE = "marketplace_session";

export async function getOptionalActor(): Promise<SessionActor | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;

  if (!token) {
    return null;
  }

  // ⚠️ SENIOR NOTE: The cookie only carries a random token. The user identity is still resolved server-side from the session store.
  return authService.getActorFromToken(token);
}

export async function requireActor(): Promise<SessionActor> {
  const actor = await getOptionalActor();

  if (!actor) {
    throw new AuthenticationError();
  }

  return actor;
}

export async function writeSessionCookie(token: string): Promise<void> {
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: false,
    path: "/",
    maxAge: 60 * 60 * 8,
  });
}

export async function clearSessionCookie(): Promise<void> {
  (await cookies()).delete(SESSION_COOKIE);
}
