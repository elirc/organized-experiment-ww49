/**
 * What this file does:
 * Creates refund requests for a specific order.
 * What calls it:
 * The order detail action panel.
 * What it calls:
 * Session helpers, refund schema parsing, refund service, and route error mapping.
 * One thing a junior engineer would likely get wrong:
 * Letting the caller choose a refund status instead of starting every request in a known state.
 */

import { requireActor } from "@/lib/auth/session";
import { handleRouteError, ok } from "@/lib/http/api";
import { parseCreateRefundInput } from "@/lib/validation/refundSchemas";
import { refundService } from "@/services/refundService";

export async function POST(
  request: Request,
  context: {
    params: Promise<{ orderId: string }>;
  },
) {
  try {
    const actor = await requireActor();
    const { orderId } = await context.params;
    const input = parseCreateRefundInput(await request.json());
    const refund = refundService.requestRefund(actor, orderId, input);

    return ok({ refund }, 201);
  } catch (error) {
    return handleRouteError(error);
  }
}
