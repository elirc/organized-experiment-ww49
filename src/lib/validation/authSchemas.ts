/**
 * What this file does:
 * Parses login payloads at the auth boundary.
 * What calls it:
 * `src/app/api/session/route.ts`.
 * What it calls:
 * The shared validation primitives.
 * One thing a junior engineer would likely get wrong:
 * Accepting empty credentials and pushing the error deeper into the auth service.
 */

import { expectObject, expectString } from "./common";

export function parseLoginInput(payload: unknown): {
  email: string;
  password: string;
} {
  const object = expectObject(payload);

  return {
    // ⚠️ SENIOR NOTE: Normalizing the email here prevents subtle auth bugs where the same account can log in with multiple casings.
    email: expectString(object.email, "email", { minLength: 3, maxLength: 120 }).toLowerCase(),
    password: expectString(object.password, "password", { minLength: 4, maxLength: 80 }),
  };
}
