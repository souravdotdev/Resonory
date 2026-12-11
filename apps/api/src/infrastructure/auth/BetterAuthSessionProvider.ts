import { inject, injectable } from "inversify";
import { APIError } from "better-auth/api";
import { TOKENS } from "@/di/tokens";
import type { User } from "@/domain/entities/User";
import type { ISessionProvider, SessionResolution } from "@/domain/providers/ISessionProvider";
import { toUser } from "@/infrastructure/mappers/userMapper";

/** The User Better Auth's get-session returns: the `users` row, with optional fields possibly missing. */
export type SessionUser = {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
  image?: string | null;
  createdAt: Date;
  updatedAt: Date;
  // Declared to Better Auth as an additional User field in createAuth.
  deletedAt?: Date | null;
};

/** The one piece of Better Auth's server API this adapter uses. */
export interface SessionApi {
  getSession(context: { headers: Headers }): Promise<{ user: SessionUser } | null>;
}

/** Resolves a request's Session through Better Auth, which checks the `sessions` table every time. */
@injectable()
export class BetterAuthSessionProvider implements ISessionProvider {
  constructor(@inject(TOKENS.Auth) private readonly auth: { api: SessionApi }) {}

  async resolve(headers: Headers): Promise<SessionResolution> {
    // Unlike a missing/malformed Session cookie (which `getSession` answers with a
    // plain `null`), a present-but-bad API key header makes `getSession` throw a coded
    // APIError. A key that is unknown, disabled or expired is reported with its reason
    // (Auth ADR 0002); any other APIError (e.g. a rate limit) is not about the key, so it
    // stays the same "no Session" null as before. Anything else is a real failure.
    const session = await this.auth.api.getSession({ headers }).catch((error: unknown) => {
      if (!(error instanceof APIError)) throw error;
      const code = (error.body as { code?: string } | undefined)?.code;
      if (code === "KEY_EXPIRED") return { keyFailure: "expired" } as const;
      if (code === "INVALID_API_KEY" || code === "KEY_DISABLED") {
        return { keyFailure: "invalid" } as const;
      }
      return null;
    });
    if (session === null) return null;
    if ("keyFailure" in session) return session;

    // Better Auth may leave the nullable columns out; as a row they're null.
    const { user } = session;
    return toUser({ ...user, image: user.image ?? null, deletedAt: user.deletedAt ?? null });
  }
}
