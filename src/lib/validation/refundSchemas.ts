/**
 * What this file does:
 * Parses refund request payloads.
 * What calls it:
 * Refund route handlers for create, approve, and execute flows.
 * What it calls:
 * Shared validation primitives.
 * One thing a junior engineer would likely get wrong:
 * Accepting arbitrary refund amounts and forcing the financial safety checks to happen too late.
 */

import { expectInteger, expectObject, expectString } from "./common";

export function parseCreateRefundInput(payload: unknown): {
  amountCents: number;
  reason: string;
} {
  const object = expectObject(payload);

  return {
    // ⚠️ SENIOR NOTE: Refund amount validation belongs at the boundary and again in the service so malformed and stale requests both fail safely.
    amountCents: expectInteger(object.amountCents, "amountCents", { min: 1, max: 1_000_000 }),
    reason: expectString(object.reason, "reason", { minLength: 8, maxLength: 240 }),
  };
}
