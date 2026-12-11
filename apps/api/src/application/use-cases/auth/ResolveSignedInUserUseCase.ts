import { inject, injectable } from "inversify";
import { TOKENS } from "@/di/tokens";
import type { User } from "@/domain/entities/User";
import { UnauthorizedError } from "@/domain/errors";
import type { ISessionProvider } from "@/domain/providers/ISessionProvider";
import { isDeleted } from "@/domain/rules/signInDecision";

export interface ResolveSignedInUserInput {
  headers: Headers;
}

export interface ResolveSignedInUserOutput {
  user: User;
  /** The API key that signed the request in; null for a Session cookie. */
  apiKeyId: string | null;
}

/**
 * Who is calling: the User of the request's Session, and the API key that signed the request
 * in when one did. No valid Session, or a deleted User's old Session, is refused with
 * `UnauthorizedError`, so a deleted User is refused everywhere (Auth ADR 0001).
 */
@injectable()
export class ResolveSignedInUserUseCase {
  constructor(@inject(TOKENS.SessionProvider) private readonly sessions: ISessionProvider) {}

  async execute(input: ResolveSignedInUserInput): Promise<ResolveSignedInUserOutput> {
    const resolution = await this.sessions.resolve(input.headers);
    if (resolution.kind === "none") throw new UnauthorizedError();
    if (resolution.kind === "key-refused") {
      throw resolution.reason === "expired"
        ? new UnauthorizedError("API key expired", "API_KEY_EXPIRED")
        : new UnauthorizedError("API key invalid", "API_KEY_INVALID");
    }
    if (isDeleted(resolution.user)) throw new UnauthorizedError();
    return { user: resolution.user, apiKeyId: resolution.apiKeyId };
  }
}
