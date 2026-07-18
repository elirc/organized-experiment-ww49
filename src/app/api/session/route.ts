/**
 * What this file does:
 * Creates and clears cookie-backed sessions for demo users.
 * What calls it:
 * Login and sign-out client components.
 * What it calls:
 * Auth schemas, auth service, session cookie helpers, and the HTTP response mapper.
 * One thing a junior engineer would likely get wrong:
 * Returning success before the cookie is written and then wondering why the next request still looks anonymous.
 */

import { cookies } from "next/headers";

import { clearSessionCookie, writeSessionCookie } from "@/lib/auth/session";
import { ok, handleRouteError } from "@/lib/http/api";
import { parseLoginInput } from "@/lib/validation/authSchemas";
import { authService } from "@/services/authService";

export async function POST(request: Request) {
  try {
    const input = parseLoginInput(await request.json());
    const result = authService.login(input);

    await writeSessionCookie(result.token);

    return ok({
      actor: result.actor,
    });
  } catch (error) {
    return handleRouteError(error);
  }
}

export async function DELETE() {
  try {
    const token = (await cookies()).get("marketplace_session")?.value ?? null;
    authService.logout(token);
    await clearSessionCookie();

    return ok({ signedOut: true });
  } catch (error) {
    return handleRouteError(error);
  }
}
