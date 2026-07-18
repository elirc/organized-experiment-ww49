import assert from "node:assert/strict";
import test from "node:test";

import { resetStore } from "../lib/demo/store";
import { AuthorizationError } from "../lib/errors";
import { usersRepository } from "../repositories/usersRepository";
import { refundService } from "../services/refundService";

test("finance-only refund approval rejects a customer actor", () => {
  // Why this matters:
  // Refund approval is a financial control point. If a customer can call it directly, the UI permission model is meaningless.
  resetStore();
  const actor = usersRepository.toSafeUser(usersRepository.findById("user_customer_alex")!);

  assert.throws(() => refundService.approveRefund(actor, "refund_2001"), (error) => {
    assert.ok(error instanceof AuthorizationError);
    assert.equal(error.status, 403);
    return true;
  });
});
