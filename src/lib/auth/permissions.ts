/**
 * What this file does:
 * Declares the role-to-action matrix used by authorization checks.
 * What calls it:
 * `src/lib/auth/authorize.ts` and tests.
 * What it calls:
 * Domain role types only.
 * One thing a junior engineer would likely get wrong:
 * Hardcoding permission checks inline in routes until business rules drift and become unreviewable.
 */

import type { Role } from "@/domain/models";

export const actions = [
  "orders:create",
  "orders:read:all",
  "orders:read:own",
  "orders:cancel",
  "coupons:manage",
  "fulfillment:update",
  "refunds:request",
  "refunds:approve",
  "refunds:execute",
] as const;

export type Action = (typeof actions)[number];

const rolePermissions: Record<Role, Action[]> = {
  ADMIN: [...actions],
  OPERATIONS: ["orders:create", "orders:read:all", "orders:cancel", "coupons:manage"],
  SUPPORT: ["orders:create", "orders:read:all", "refunds:request"],
  WAREHOUSE: ["orders:read:all", "fulfillment:update"],
  FINANCE: ["orders:read:all", "refunds:approve", "refunds:execute"],
  CUSTOMER: ["orders:read:own", "refunds:request"],
};

export function hasAction(role: Role, action: Action): boolean {
  // ⚠️ SENIOR NOTE: A centralized matrix like this makes RBAC diffable in code review; scattered `role === ...` checks do not.
  return rolePermissions[role].includes(action);
}
