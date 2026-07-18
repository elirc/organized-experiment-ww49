/**
 * What this file does:
 * Stores refund records and shapes them for operational views.
 * What calls it:
 * Refund and dashboard services.
 * What it calls:
 * The demo store, orders repository, and users repository.
 * One thing a junior engineer would likely get wrong:
 * Loading refunds without their parent order context and forcing authorization to guess who owns them.
 */

import type { Refund, SafeRefund } from "@/domain/models";
import { cloneRecord, getStore } from "@/lib/demo/store";
import { ordersRepository } from "@/repositories/ordersRepository";
import { usersRepository } from "@/repositories/usersRepository";

function toSafeRefund(refund: Refund): SafeRefund {
  const order = ordersRepository.findById(refund.orderId);
  const customer = order ? usersRepository.findById(order.customerId) : null;

  // ⚠️ SENIOR NOTE: Refund views almost always need parent order context; omitting that relationship makes later auth checks error-prone.
  return {
    ...cloneRecord(refund),
    orderNumber: order?.number ?? "Unknown order",
    customerName: customer?.name ?? "Unknown customer",
  };
}

export const refundsRepository = {
  list(): SafeRefund[] {
    return getStore().refunds.map((refund) => toSafeRefund(refund));
  },

  findById(id: string): Refund | null {
    const refund = getStore().refunds.find((candidate) => candidate.id === id);
    return refund ? cloneRecord(refund) : null;
  },

  create(refund: Refund): Refund {
    getStore().refunds.unshift(cloneRecord(refund));
    return cloneRecord(refund);
  },

  update(refund: Refund): Refund {
    const store = getStore();
    const index = store.refunds.findIndex((candidate) => candidate.id === refund.id);
    store.refunds[index] = cloneRecord(refund);
    return cloneRecord(store.refunds[index]);
  },
};
