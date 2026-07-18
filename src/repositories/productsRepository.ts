/**
 * What this file does:
 * Reads product records used to build authoritative order pricing.
 * What calls it:
 * `orderService` and dashboard views.
 * What it calls:
 * The demo store.
 * One thing a junior engineer would likely get wrong:
 * Trusting client-submitted product names or prices instead of reading the server-side catalog.
 */

import type { Product } from "@/domain/models";
import { cloneRecord, getStore } from "@/lib/demo/store";

export const productsRepository = {
  list(): Product[] {
    // ⚠️ SENIOR NOTE: Orders should always price against repository data, not against UI props, even in a demo.
    return cloneRecord(getStore().products);
  },

  findMany(ids: string[]): Product[] {
    return getStore()
      .products.filter((product) => ids.includes(product.id))
      .map((product) => cloneRecord(product));
  },
};
