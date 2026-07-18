import assert from "node:assert/strict";
import test from "node:test";

import { ConflictError } from "../lib/errors";
import { assertValidFulfillmentTransition } from "../services/fulfillmentService";

test("fulfillment transition guard blocks packed orders from moving back to picking", () => {
  // Why this matters:
  // Status regressions are classic source-of-truth bugs. Once warehouse staff pack an order, moving backward should be explicit and reviewed.
  assert.throws(() => assertValidFulfillmentTransition("PACKED", "PICKING"), (error) => {
    assert.ok(error instanceof ConflictError);
    assert.equal(error.status, 409);
    return true;
  });
});
