/**
 * What this file does:
 * Applies one fulfillment transition to the selected order.
 * What calls it:
 * The order detail action panel.
 * What it calls:
 * Session resolution, fulfillment schema parsing, fulfillment service, and route error mapping.
 * One thing a junior engineer would likely get wrong:
 * Accepting arbitrary status strings and pushing impossible transitions into the repository layer.
 */

import { requireActor } from "@/lib/auth/session";
import { handleRouteError, ok } from "@/lib/http/api";
import { parseFulfillmentInput } from "@/lib/validation/orderSchemas";
import { fulfillmentService } from "@/services/fulfillmentService";

export async function POST(
  request: Request,
  context: {
    params: Promise<{ orderId: string }>;
  },
) {
  try {
    const actor = await requireActor();
    const { orderId } = await context.params;
    const input = parseFulfillmentInput(await request.json());
    const order = fulfillmentService.transition(actor, orderId, input.nextStatus);

    return ok({ order });
  } catch (error) {
    return handleRouteError(error);
  }
}
