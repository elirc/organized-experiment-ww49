/**
 * What this file does:
 * Owns all order persistence and resource loading for the demo app.
 * What calls it:
 * Order, fulfillment, refund, and dashboard services.
 * What it calls:
 * The demo store and user repository.
 * One thing a junior engineer would likely get wrong:
 * Writing update-by-id helpers that skip ownership-aware reads and make authorization easy to bypass.
 */

import type { Order, SafeOrder } from "@/domain/models";
import { cloneRecord, getStore } from "@/lib/demo/store";
import { usersRepository } from "@/repositories/usersRepository";

function toSafeOrder(order: Order): SafeOrder {
  const customer = usersRepository.findById(order.customerId);

  // ⚠️ SENIOR NOTE: Safe-order shaping joins customer context here so upper layers do not duplicate enrichment and accidentally skip it later.
  return {
    ...cloneRecord(order),
    customerName: customer?.name ?? "Unknown customer",
    customerEmail: customer?.email ?? "unknown@example.com",
  };
}

export const ordersRepository = {
  list(): SafeOrder[] {
    return getStore().orders.map((order) => toSafeOrder(order));
  },

  findById(id: string): Order | null {
    const order = getStore().orders.find((candidate) => candidate.id === id);
    return order ? cloneRecord(order) : null;
  },

  findSafeById(id: string): SafeOrder | null {
    const order = getStore().orders.find((candidate) => candidate.id === id);
    return order ? toSafeOrder(order) : null;
  },

  create(order: Order): Order {
    getStore().orders.unshift(cloneRecord(order));
    return cloneRecord(order);
  },

  update(order: Order): Order {
    const store = getStore();
    const index = store.orders.findIndex((candidate) => candidate.id === order.id);
    store.orders[index] = cloneRecord(order);
    return cloneRecord(store.orders[index]);
  },
};
