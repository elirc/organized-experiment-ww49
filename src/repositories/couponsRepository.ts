/**
 * What this file does:
 * Encapsulates coupon reads, creation, and usage counter updates.
 * What calls it:
 * Coupon and order services.
 * What it calls:
 * The demo store.
 * One thing a junior engineer would likely get wrong:
 * Incrementing coupon usage outside the order creation path and letting totals and redemptions fall out of sync.
 */

import type { Coupon } from "@/domain/models";
import { cloneRecord, getStore } from "@/lib/demo/store";

export const couponsRepository = {
  list(): Coupon[] {
    return cloneRecord(getStore().coupons);
  },

  findByCode(code: string): Coupon | null {
    const coupon = getStore().coupons.find((candidate) => candidate.code === code);
    return coupon ? cloneRecord(coupon) : null;
  },

  create(coupon: Coupon): Coupon {
    getStore().coupons.unshift(cloneRecord(coupon));
    return cloneRecord(coupon);
  },

  incrementUsage(couponId: string): void {
    const coupon = getStore().coupons.find((candidate) => candidate.id === couponId);

    if (coupon) {
      // ⚠️ SENIOR NOTE: Coupon usage mutates only after the order is successfully created, which is the beginning of transactional thinking.
      coupon.usedCount += 1;
    }
  },
};
