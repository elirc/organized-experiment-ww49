/**
 * What this file does:
 * Validates fulfillment state transitions and maps them back onto order status safely.
 * What calls it:
 * `src/app/api/orders/[orderId]/fulfillment/route.ts` and transition tests.
 * What it calls:
 * Order repository, authorization helpers, and audit service.
 * One thing a junior engineer would likely get wrong:
 * Updating fulfillment status with a free-form string and silently allowing impossible transitions.
 */

import type { FulfillmentStatus, Order, SessionActor } from "@/domain/models";
import { assertCanReadOrder, assertCanUpdateFulfillment } from "@/lib/auth/authorize";
import { ConflictError, NotFoundError } from "@/lib/errors";
import { ordersRepository } from "@/repositories/ordersRepository";
import { auditService } from "@/services/auditService";

const allowedTransitions: Record<FulfillmentStatus, FulfillmentStatus[]> = {
  UNFULFILLED: ["PICKING", "CANCELED"],
  PICKING: ["PACKED", "CANCELED"],
  PACKED: ["SHIPPED"],
  SHIPPED: ["DELIVERED"],
  DELIVERED: [],
  CANCELED: [],
};

function mapOrderStatus(nextStatus: FulfillmentStatus, currentOrder: Order): Order["status"] {
  switch (nextStatus) {
    case "PICKING":
      return "READY_TO_PICK";
    case "PACKED":
      return "PACKED";
    case "SHIPPED":
      return "SHIPPED";
    case "DELIVERED":
      return "DELIVERED";
    case "CANCELED":
      return "CANCELED";
    default:
      return currentOrder.status;
  }
}

export function assertValidFulfillmentTransition(
  currentStatus: FulfillmentStatus,
  nextStatus: FulfillmentStatus,
): void {
  if (!allowedTransitions[currentStatus].includes(nextStatus)) {
    throw new ConflictError(`Cannot move fulfillment from ${currentStatus} to ${nextStatus}.`);
  }
}

export const fulfillmentService = {
  transition(actor: SessionActor, orderId: string, nextStatus: FulfillmentStatus): Order {
    assertCanUpdateFulfillment(actor);
    const order = ordersRepository.findById(orderId);

    if (!order) {
      throw new NotFoundError("Order not found.");
    }

    assertCanReadOrder(actor, order);
    assertValidFulfillmentTransition(order.fulfillmentStatus, nextStatus);

    const updatedOrder: Order = {
      ...order,
      fulfillmentStatus: nextStatus,
      status: mapOrderStatus(nextStatus, order),
      updatedAt: new Date().toISOString(),
    };

    // ⚠️ SENIOR NOTE: State-machine rules belong in one file so new statuses do not accidentally bypass validation in a later route.
    ordersRepository.update(updatedOrder);

    auditService.record({
      entityType: "ORDER",
      entityId: updatedOrder.id,
      action: "fulfillment_transition",
      actorUserId: actor.id,
      summary: `${actor.name} moved ${updatedOrder.number} to ${nextStatus}.`,
    });

    return updatedOrder;
  },
};
