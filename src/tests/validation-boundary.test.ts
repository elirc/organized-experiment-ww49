import assert from "node:assert/strict";
import test from "node:test";

import { ValidationError } from "../lib/errors";
import { parseCreateOrderInput } from "../lib/validation/orderSchemas";

test("order schema rejects string quantities before any service code runs", () => {
  // Why this matters:
  // This catches malformed or hostile payloads at the boundary instead of letting them corrupt pricing and inventory logic.
  assert.throws(
    () =>
      parseCreateOrderInput({
        customerId: "user_customer_alex",
        couponCode: "LAUNCH15",
        notes: "rush this order",
        shippingAddress: {
          name: "Alex Carter",
          line1: "100 Market Street",
          city: "San Francisco",
          state: "CA",
          postalCode: "94105",
          country: "US",
        },
        items: [
          {
            productId: "prod_keyboard",
            quantity: "2",
          },
        ],
      }),
    (error) => {
      assert.ok(error instanceof ValidationError);
      assert.equal(error.status, 400);
      return true;
    },
  );
});
