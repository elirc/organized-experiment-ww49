/**
 * What this file does:
 * Provides the only supported way to read users from the demo store.
 * What calls it:
 * Auth, dashboard, and order services.
 * What it calls:
 * The demo store module.
 * One thing a junior engineer would likely get wrong:
 * Returning full user records to the UI, including password fields that should never cross the server boundary.
 */

import type { SafeUser, User } from "@/domain/models";
import { cloneRecord, getStore } from "@/lib/demo/store";

function toSafeUser(user: User): SafeUser {
  const { password: _, ...safeUser } = user;

  // ⚠️ SENIOR NOTE: Safe-user mapping belongs close to the persistence layer so password fields never accidentally reach the UI.
  return safeUser;
}

export const usersRepository = {
  findByEmail(email: string): User | null {
    const user = getStore().users.find((candidate) => candidate.email === email);
    return user ? cloneRecord(user) : null;
  },

  findById(id: string): User | null {
    const user = getStore().users.find((candidate) => candidate.id === id);
    return user ? cloneRecord(user) : null;
  },

  listCustomers(): SafeUser[] {
    return getStore()
      .users.filter((user) => user.role === "CUSTOMER")
      .map((user) => toSafeUser(cloneRecord(user)));
  },

  toSafeUser,
};
