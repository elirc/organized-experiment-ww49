/**
 * What this file does:
 * Returns one order after the service layer verifies the current actor can read it.
 * What calls it:
 * Direct API consumers and documentation traces.
 * What it calls:
 * The session helper, order service, and route error mapper.
 * One thing a junior engineer would likely get wrong:
 * Looking up the order by id in the route and leaking whether the record exists before authorization runs.
 */

import { requireActor } from "@/lib/auth/session";
import { handleRouteError, ok } from "@/lib/http/api";
import { orderService } from "@/services/orderService";

export async function GET(
  _request: Request,
  context: {
    params: Promise<{ orderId: string }>;
  },
) {
  try {
    const actor = await requireActor();
    const { orderId } = await context.params;
    const order = orderService.getOrder(actor, orderId);

    return ok({ order });
  } catch (error) {
    return handleRouteError(error);
  }
}
