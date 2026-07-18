/**
 * What this file does:
 * Centralizes permission checks and resource-level ownership rules for the application.
 * What calls it:
 * Services call these helpers before mutating orders, coupons, fulfillment, or refunds.
 * What it calls:
 * The role-action matrix in `permissions.ts` and typed application errors.
 * One thing a junior engineer would likely get wrong:
 * Checking role names without also checking whether the current user owns the loaded resource.
 */

import type { Order, Refund, SessionActor } from "@/domain/models";
import { AuthorizationError } from "@/lib/errors";

import { hasAction, type Action } from "./permissions";

export function assertHasAction(actor: SessionActor, action: Action): void {
  if (!hasAction(actor.role, action)) {
    throw new AuthorizationError();
  }
}

export function canReadOrder(actor: SessionActor, order: Order): boolean {
  if (hasAction(actor.role, "orders:read:all")) {
    return true;
  }

  // ⚠️ SENIOR NOTE: Ownership checks must run against the loaded order, not just the incoming orderId, or direct-object access leaks appear.
  return hasAction(actor.role, "orders:read:own") && actor.id === order.customerId;
}

export function assertCanReadOrder(actor: SessionActor, order: Order): void {
  if (!canReadOrder(actor, order)) {
    throw new AuthorizationError("You cannot access this order.");
  }
}

export function assertCanRequestRefund(actor: SessionActor, order: Order): void {
  if (hasAction(actor.role, "refunds:request")) {
    if (actor.role === "CUSTOMER" && actor.id !== order.customerId) {
      throw new AuthorizationError("Customers can only request refunds for their own orders.");
    }

    return;
  }

  throw new AuthorizationError("You cannot request a refund for this order.");
}

export function assertCanApproveRefund(actor: SessionActor): void {
  assertHasAction(actor, "refunds:approve");
}

export function assertCanExecuteRefund(actor: SessionActor): void {
  assertHasAction(actor, "refunds:execute");
}

export function assertCanManageCoupons(actor: SessionActor): void {
  assertHasAction(actor, "coupons:manage");
}

export function assertCanCreateOrders(actor: SessionActor): void {
  assertHasAction(actor, "orders:create");
}

export function assertCanCancelOrders(actor: SessionActor): void {
  assertHasAction(actor, "orders:cancel");
}

export function assertCanUpdateFulfillment(actor: SessionActor): void {
  assertHasAction(actor, "fulfillment:update");
}

export function assertCanViewRefund(actor: SessionActor, refund: Refund, order: Order): void {
  if (hasAction(actor.role, "orders:read:all")) {
    return;
  }

  if (actor.role === "CUSTOMER" && order.customerId === actor.id) {
    return;
  }

  throw new AuthorizationError("You cannot view this refund.");
}
