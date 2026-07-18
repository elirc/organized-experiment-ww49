/**
 * What this file does:
 * Aggregates the dashboard view model for the home page.
 * What calls it:
 * `src/app/page.tsx`.
 * What it calls:
 * Order, coupon, refund, and product services.
 * One thing a junior engineer would likely get wrong:
 * Querying data directly from the page and duplicating role-aware filtering across components.
 */

import type { DashboardSnapshot, SessionActor } from "@/domain/models";
import { sumCents } from "@/lib/money";
import { usersRepository } from "@/repositories/usersRepository";
import { couponService } from "@/services/couponService";
import { orderService } from "@/services/orderService";
import { refundService } from "@/services/refundService";

export const dashboardService = {
  getSnapshot(actor: SessionActor): DashboardSnapshot {
    const orders = orderService.listOrders(actor);
    const refunds = refundService.listRefunds(actor);

    // ⚠️ SENIOR NOTE: Dashboard aggregation belongs in a service so role-aware filtering stays consistent across pages and APIs.
    return {
      actor,
      orders,
      coupons: couponService.listCoupons(),
      refunds,
      products: couponService.listProducts(),
      customers: usersRepository.listCustomers(),
      metrics: {
        orderCount: orders.length,
        openRefundCount: refunds.filter((refund) => refund.status !== "EXECUTED" && refund.status !== "REJECTED")
          .length,
        grossRevenueCents: sumCents(orders.map((order) => order.totalCents)),
        refundedCents: sumCents(orders.map((order) => order.refundedCents)),
      },
    };
  },
};
