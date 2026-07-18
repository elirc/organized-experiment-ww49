/**
 * What this file does:
 * Enforces refund request, approval, and execution rules.
 * What calls it:
 * Refund route handlers, dashboard pages, and tests.
 * What it calls:
 * Order and refund repositories, authorization helpers, and audit service.
 * One thing a junior engineer would likely get wrong:
 * Combining approval and execution into one step and losing the financial control point that finance teams depend on.
 */

import type { Order, Refund, SessionActor } from "@/domain/models";
import {
  assertCanApproveRefund,
  assertCanExecuteRefund,
  assertCanRequestRefund,
  assertCanViewRefund,
} from "@/lib/auth/authorize";
import { ConflictError, NotFoundError, ValidationError } from "@/lib/errors";
import { ordersRepository } from "@/repositories/ordersRepository";
import { refundsRepository } from "@/repositories/refundsRepository";
import { auditService } from "@/services/auditService";

function requireOrder(orderId: string): Order {
  const order = ordersRepository.findById(orderId);

  if (!order) {
    throw new NotFoundError("Order not found.");
  }

  return order;
}

function refundableBalance(order: Order): number {
  return order.totalCents - order.refundedCents;
}

export const refundService = {
  listRefunds(actor: SessionActor) {
    const refunds = refundsRepository.list();

    if (actor.role === "CUSTOMER") {
      return refunds.filter((refund) => {
        const order = requireOrder(refund.orderId);
        return order.customerId === actor.id;
      });
    }

    return refunds;
  },

  requestRefund(
    actor: SessionActor,
    orderId: string,
    input: { amountCents: number; reason: string },
  ): Refund {
    const order = requireOrder(orderId);
    assertCanRequestRefund(actor, order);

    if (!order.paymentCaptured) {
      throw new ConflictError("Refunds are blocked until payment is captured.");
    }

    if (input.amountCents > refundableBalance(order)) {
      throw new ValidationError("Refund exceeds the remaining refundable balance.");
    }

    const refund = refundsRepository.create({
      id: crypto.randomUUID(),
      orderId,
      status: "REQUESTED",
      amountCents: input.amountCents,
      reason: input.reason,
      requestedByUserId: actor.id,
      approvedByUserId: null,
      executedByUserId: null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });

    auditService.record({
      entityType: "REFUND",
      entityId: refund.id,
      action: "requested",
      actorUserId: actor.id,
      summary: `${actor.name} requested a refund on ${order.number}.`,
    });

    return refund;
  },

  approveRefund(actor: SessionActor, refundId: string): Refund {
    assertCanApproveRefund(actor);
    const refund = refundsRepository.findById(refundId);

    if (!refund) {
      throw new NotFoundError("Refund not found.");
    }

    if (refund.status !== "REQUESTED") {
      throw new ConflictError("Only requested refunds can be approved.");
    }

    const order = requireOrder(refund.orderId);
    assertCanViewRefund(actor, refund, order);

    const updatedRefund: Refund = {
      ...refund,
      status: "APPROVED",
      approvedByUserId: actor.id,
      updatedAt: new Date().toISOString(),
    };

    refundsRepository.update(updatedRefund);

    auditService.record({
      entityType: "REFUND",
      entityId: refund.id,
      action: "approved",
      actorUserId: actor.id,
      summary: `${actor.name} approved refund ${refund.id} for ${order.number}.`,
    });

    return updatedRefund;
  },

  executeRefund(actor: SessionActor, refundId: string): Refund {
    assertCanExecuteRefund(actor);
    const refund = refundsRepository.findById(refundId);

    if (!refund) {
      throw new NotFoundError("Refund not found.");
    }

    if (refund.status !== "APPROVED") {
      throw new ConflictError("Only approved refunds can be executed.");
    }

    const order = requireOrder(refund.orderId);

    if (refund.amountCents > refundableBalance(order)) {
      throw new ConflictError("Refund can no longer be executed because the remaining balance changed.");
    }

    const updatedOrder: Order = {
      ...order,
      refundedCents: order.refundedCents + refund.amountCents,
      status:
        order.refundedCents + refund.amountCents >= order.totalCents ? "REFUNDED" : "PARTIALLY_REFUNDED",
      updatedAt: new Date().toISOString(),
    };
    const updatedRefund: Refund = {
      ...refund,
      status: "EXECUTED",
      executedByUserId: actor.id,
      updatedAt: new Date().toISOString(),
    };

    // ⚠️ SENIOR NOTE: A real system would execute payment-provider calls and local writes inside an idempotent transaction or outbox workflow.
    ordersRepository.update(updatedOrder);
    refundsRepository.update(updatedRefund);

    auditService.record({
      entityType: "REFUND",
      entityId: refund.id,
      action: "executed",
      actorUserId: actor.id,
      summary: `${actor.name} executed refund ${refund.id} for ${order.number}.`,
    });

    return updatedRefund;
  },
};
