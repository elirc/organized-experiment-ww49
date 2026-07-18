/**
 * What this file does:
 * Parses coupon creation payloads.
 * What calls it:
 * `src/app/api/coupons/route.ts`.
 * What it calls:
 * Shared validation primitives and coupon enums.
 * One thing a junior engineer would likely get wrong:
 * Letting clients create inactive or nonsensical coupons that services then have to clean up later.
 */

import { couponTypes } from "@/domain/models";

import {
  expectArray,
  expectBoolean,
  expectEnum,
  expectInteger,
  expectObject,
  expectString,
} from "./common";

export function parseCreateCouponInput(payload: unknown): {
  code: string;
  type: "PERCENT" | "FIXED";
  amount: number;
  minSubtotalCents: number;
  usageLimit: number;
  active: boolean;
  applicableProductIds: string[] | null;
} {
  const object = expectObject(payload);
  const rawApplicable = object.applicableProductIds;

  return {
    // ⚠️ SENIOR NOTE: Codes are normalized before the uniqueness check so `launch15` and `LAUNCH15` do not behave like different coupons.
    code: expectString(object.code, "code", { minLength: 4, maxLength: 20 }).toUpperCase(),
    type: expectEnum(object.type, "type", couponTypes),
    amount: expectInteger(object.amount, "amount", { min: 1, max: 10_000 }),
    minSubtotalCents: expectInteger(object.minSubtotalCents, "minSubtotalCents", { min: 0, max: 1_000_000 }),
    usageLimit: expectInteger(object.usageLimit, "usageLimit", { min: 1, max: 10_000 }),
    active: expectBoolean(object.active, "active"),
    applicableProductIds:
      rawApplicable === undefined || rawApplicable === null
        ? null
        : expectArray(rawApplicable, "applicableProductIds").map((item, index) =>
            expectString(item, `applicableProductIds[${index}]`, { minLength: 3, maxLength: 120 }),
          ),
  };
}
