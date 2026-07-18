/**
 * What this file does:
 * Authenticates demo users, creates sessions, and resolves actors from tokens.
 * What calls it:
 * Session route handlers and the session helper in `src/lib/auth/session.ts`.
 * What it calls:
 * User and session repositories plus the audit service.
 * One thing a junior engineer would likely get wrong:
 * Collapsing login and authorization into one function and making later RBAC changes risky.
 */

import type { SessionActor } from "@/domain/models";
import { AuthenticationError } from "@/lib/errors";
import { sessionsRepository } from "@/repositories/sessionsRepository";
import { usersRepository } from "@/repositories/usersRepository";
import { auditService } from "@/services/auditService";

export const authService = {
  login(input: { email: string; password: string }): { token: string; actor: SessionActor } {
    const user = usersRepository.findByEmail(input.email);

    // ⚠️ SENIOR NOTE: This zero-install build compares plaintext demo passwords only because the user asked for no extra dependencies.
    if (!user || user.password !== input.password) {
      throw new AuthenticationError("Incorrect email or password.");
    }

    const session = sessionsRepository.create({
      id: crypto.randomUUID(),
      token: crypto.randomUUID(),
      userId: user.id,
      expiresAt: new Date(Date.now() + 8 * 60 * 60 * 1000).toISOString(),
    });
    const actor = usersRepository.toSafeUser(user);

    auditService.record({
      entityType: "SESSION",
      entityId: session.id,
      action: "login",
      actorUserId: actor.id,
      summary: `${actor.name} signed in.`,
    });

    return {
      token: session.token,
      actor,
    };
  },

  logout(token: string | null): void {
    if (!token) {
      return;
    }

    sessionsRepository.deleteByToken(token);
  },

  getActorFromToken(token: string): SessionActor | null {
    const session = sessionsRepository.findByToken(token);

    if (!session) {
      return null;
    }

    if (new Date(session.expiresAt).getTime() < Date.now()) {
      sessionsRepository.deleteByToken(token);
      return null;
    }

    const user = usersRepository.findById(session.userId);
    return user ? usersRepository.toSafeUser(user) : null;
  },
};
