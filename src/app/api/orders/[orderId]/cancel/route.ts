/**
 * What this file does:
 * Cancels an order through the centralized order service.
 * What calls it:
 * The order detail action panel.
 * What it calls:
 * The session helper, order service, and route error mapper.
 * One thing a junior engineer would likely get wrong:
 * Implementing cancellation as a raw repository update and bypassing shipment checks.
 */

import { requireActor } from "@/lib/auth/session";
import { handleRouteError, ok } from "@/lib/http/api";
import { orderService } from "@/services/orderService";

export async function POST(
  _request: Request,
  context: {
    params: Promise<{ orderId: string }>;
  },
) {
  try {
    const actor = await requireActor();
    const { orderId } = await context.params;
    const order = orderService.cancelOrder(actor, orderId);

    return ok({ order });
  } catch (error) {
    return handleRouteError(error);
  }
}
