/**
 * What this file does:
 * Lists visible orders for the current actor and creates new orders through the service layer.
 * What calls it:
 * Dashboard UI components and any external client hitting `/api/orders`.
 * What it calls:
 * Auth session resolution, order schemas, order service, and the response mapper.
 * One thing a junior engineer would likely get wrong:
 * Treating GET and POST as thin wrappers around the repository and skipping the actor-aware service rules.
 */

import { requireActor } from "@/lib/auth/session";
import { handleRouteError, ok } from "@/lib/http/api";
import { parseCreateOrderInput } from "@/lib/validation/orderSchemas";
import { orderService } from "@/services/orderService";

export async function GET() {
  try {
    const actor = await requireActor();
    const orders = orderService.listOrders(actor);

    return ok({ orders });
  } catch (error) {
    return handleRouteError(error);
  }
}

export async function POST(request: Request) {
  try {
    const actor = await requireActor();
    const input = parseCreateOrderInput(await request.json());
    const order = orderService.createOrder(actor, input);

    return ok({ order }, 201);
  } catch (error) {
    return handleRouteError(error);
  }
}
