/**
 * What this file does:
 * Wraps audit log creation so core services can record business events consistently.
 * What calls it:
 * Auth, order, coupon, fulfillment, and refund services.
 * What it calls:
 * The audit log repository.
 * One thing a junior engineer would likely get wrong:
 * Writing audit messages ad hoc and ending up with inconsistent events that are hard to search later.
 */

import { auditLogRepository } from "@/repositories/auditLogRepository";

export const auditService = {
  record(input: {
    entityType: "ORDER" | "COUPON" | "REFUND" | "SESSION";
    entityId: string;
    action: string;
    actorUserId: string;
    summary: string;
  }): void {
    // ⚠️ SENIOR NOTE: A small helper like this is where richer metadata or outbox events would be added later without touching every service.
    auditLogRepository.create({
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
      ...input,
    });
  },
};
