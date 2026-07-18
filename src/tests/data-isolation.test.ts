import assert from "node:assert/strict";
import test from "node:test";

import { resetStore } from "../lib/demo/store";
import { usersRepository } from "../repositories/usersRepository";
import { orderService } from "../services/orderService";

test("customer order listing only returns orders owned by that customer", () => {
  // Why this matters:
  // Ownership leaks are easy to miss in CRUD apps. This test guards against a future refactor that drops the customer filter.
  resetStore();
  const actor = usersRepository.toSafeUser(usersRepository.findById("user_customer_alex")!);
  const orders = orderService.listOrders(actor);

  assert.deepEqual(
    orders.map((order) => order.number),
    ["ORD-1001"],
  );
});
