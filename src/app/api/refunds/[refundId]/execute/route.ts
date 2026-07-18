/**
 * What this file does:
 * Executes an approved refund and updates the order's refunded totals.
 * What calls it:
 * The finance refund queue.
 * What it calls:
 * Session resolution, refund service, and route error mapping.
 * One thing a junior engineer would likely get wrong:
 * Updating only the refund record and forgetting the parent order's refundable balance.
 */

import { requireActor } from "@/lib/auth/session";
import { handleRouteError, ok } from "@/lib/http/api";
import { refundService } from "@/services/refundService";

export async function POST(
  _request: Request,
  context: {
    params: Promise<{ refundId: string }>;
  },
) {
  try {
    const actor = await requireActor();
    const { refundId } = await context.params;
    const refund = refundService.executeRefund(actor, refundId);

    return ok({ refund });
  } catch (error) {
    return handleRouteError(error);
  }
}
