/**
 * What this file does:
 * Owns coupon administration and server-authoritative discount evaluation.
 * What calls it:
 * The order service, coupon routes, and dashboard pages.
 * What it calls:
 * Coupon and product repositories, authorization helpers, and audit service.
 * One thing a junior engineer would likely get wrong:
 * Applying discounts from client-submitted totals instead of recalculating from canonical line items.
 */

import type { Coupon, CouponSnapshot, Product, SessionActor } from "@/domain/models";
import { assertCanManageCoupons } from "@/lib/auth/authorize";
import { ConflictError, ValidationError } from "@/lib/errors";
import { clampMoney } from "@/lib/money";
import { couponsRepository } from "@/repositories/couponsRepository";
import { productsRepository } from "@/repositories/productsRepository";
import { auditService } from "@/services/auditService";

export const couponService = {
  listCoupons(): Coupon[] {
    return couponsRepository.list();
  },

  createCoupon(
    actor: SessionActor,
    input: {
      code: string;
      type: "PERCENT" | "FIXED";
      amount: number;
      minSubtotalCents: number;
      usageLimit: number;
      active: boolean;
      applicableProductIds: string[] | null;
    },
  ): Coupon {
    assertCanManageCoupons(actor);

    if (couponsRepository.findByCode(input.code)) {
      throw new ConflictError("Coupon codes must be unique.");
    }

    if (input.type === "PERCENT" && input.amount > 90) {
      throw new ValidationError("Percentage discounts above 90 are blocked in this demo.");
    }

    const coupon = couponsRepository.create({
      id: crypto.randomUUID(),
      ...input,
      usedCount: 0,
    });

    auditService.record({
      entityType: "COUPON",
      entityId: coupon.id,
      action: "created",
      actorUserId: actor.id,
      summary: `${actor.name} created coupon ${coupon.code}.`,
    });

    return coupon;
  },

  evaluateCoupon(code: string, products: Product[], subtotalCents: number): CouponSnapshot & { couponId: string } {
    const coupon = couponsRepository.findByCode(code);

    if (!coupon || !coupon.active) {
      throw new ValidationError("Coupon is not active.");
    }

    if (coupon.usedCount >= coupon.usageLimit) {
      throw new ConflictError("Coupon usage limit has been reached.");
    }

    if (subtotalCents < coupon.minSubtotalCents) {
      throw new ValidationError("Order subtotal does not meet the coupon minimum.");
    }

    if (coupon.applicableProductIds?.length) {
      const includesApplicableProduct = products.some((product) =>
        coupon.applicableProductIds?.includes(product.id),
      );

      if (!includesApplicableProduct) {
        throw new ValidationError("Coupon does not apply to the selected products.");
      }
    }

    // ⚠️ SENIOR NOTE: Discount math runs after all eligibility checks so every order path uses one deterministic coupon decision.
    const discountCents =
      coupon.type === "PERCENT"
        ? clampMoney(Math.floor((subtotalCents * coupon.amount) / 100), 0, subtotalCents)
        : clampMoney(coupon.amount, 0, subtotalCents);

    return {
      couponId: coupon.id,
      code: coupon.code,
      type: coupon.type,
      amount: coupon.amount,
      discountCents,
    };
  },

  listProducts(): Product[] {
    return productsRepository.list();
  },
};
