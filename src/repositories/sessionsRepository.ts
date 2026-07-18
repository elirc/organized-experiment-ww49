/**
 * What this file does:
 * Stores and invalidates server-side sessions for the demo auth flow.
 * What calls it:
 * `authService` and session tests.
 * What it calls:
 * The demo store module.
 * One thing a junior engineer would likely get wrong:
 * Deleting sessions by user id instead of token and accidentally logging out every device without meaning to.
 */

import type { Session } from "@/domain/models";
import { cloneRecord, getStore } from "@/lib/demo/store";

export const sessionsRepository = {
  create(session: Session): Session {
    // ⚠️ SENIOR NOTE: Sessions are stored as independent records so logout and expiry revocation stay explicit instead of implicit.
    getStore().sessions.push(cloneRecord(session));
    return cloneRecord(session);
  },

  findByToken(token: string): Session | null {
    const session = getStore().sessions.find((candidate) => candidate.token === token);
    return session ? cloneRecord(session) : null;
  },

  deleteByToken(token: string): void {
    const store = getStore();
    store.sessions = store.sessions.filter((session) => session.token !== token);
  },
};
