/**
 * What this file does:
 * Persists audit entries for privileged actions.
 * What calls it:
 * The audit service.
 * What it calls:
 * The demo store.
 * One thing a junior engineer would likely get wrong:
 * Treating audit logging as optional and losing the ability to answer who changed an order or approved a refund.
 */

import type { AuditLog } from "@/domain/models";
import { cloneRecord, getStore } from "@/lib/demo/store";

export const auditLogRepository = {
  create(entry: AuditLog): AuditLog {
    // ⚠️ SENIOR NOTE: Audit writes should feel append-only. Overwriting or reusing audit ids destroys trust in operational history.
    getStore().auditLogs.unshift(cloneRecord(entry));
    return cloneRecord(entry);
  },

  list(): AuditLog[] {
    return cloneRecord(getStore().auditLogs);
  },
};
