/**
 * What this file does:
 * Lists coupons and creates new ones through the coupon service.
 * What calls it:
 * Dashboard coupon tools and any direct REST client.
 * What it calls:
 * Session resolution, coupon schemas, coupon service, and route error mapping.
 * One thing a junior engineer would likely get wrong:
 * Putting coupon uniqueness and discount validation directly in the component instead of the service.
 */

import { requireActor } from "@/lib/auth/session";
import { handleRouteError, ok } from "@/lib/http/api";
import { parseCreateCouponInput } from "@/lib/validation/couponSchemas";
import { couponService } from "@/services/couponService";

export async function GET() {
  try {
    const coupons = couponService.listCoupons();
    return ok({ coupons });
  } catch (error) {
    return handleRouteError(error);
  }
}

export async function POST(request: Request) {
  try {
    const actor = await requireActor();
    const input = parseCreateCouponInput(await request.json());
    const coupon = couponService.createCoupon(actor, input);

    return ok({ coupon }, 201);
  } catch (error) {
    return handleRouteError(error);
  }
}
