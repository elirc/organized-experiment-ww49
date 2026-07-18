/**
 * What this file does:
 * Approves a refund request without executing the payout.
 * What calls it:
 * The finance refund queue.
 * What it calls:
 * Session resolution, refund service, and route error mapping.
 * One thing a junior engineer would likely get wrong:
 * Combining approval and execution so there is no financial checkpoint between the two.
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
    const refund = refundService.approveRefund(actor, refundId);

    return ok({ refund });
  } catch (error) {
    return handleRouteError(error);
  }
}
