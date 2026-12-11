import { inject, injectable } from "inversify";
import { TOKENS } from "@/di/tokens";
import { ForbiddenError } from "@/domain/errors";
import type { IApiKeyProvider } from "@/domain/providers/IApiKeyProvider";

export interface RequireApiKeyScopeInput {
  /** The API key that signed the request in (from `ResolveSignedInUserUseCase`); null when none did. */
  apiKeyId: string | null;
  /** What the route needs, as `resource:action` (`items:create`). */
  scope: string;
}

/**
 * Refuses a request whose API key may not do `scope` (Auth ADR 0002). The auth library
 * resolves a key to a Session without checking what it may do, so a route a key may use
 * calls this after sign-in. A key that lacks the scope is a `ForbiddenError`.
 */
@injectable()
export class RequireApiKeyScopeUseCase {
  constructor(@inject(TOKENS.ApiKeyProvider) private readonly apiKeys: IApiKeyProvider) {}

  async execute(input: RequireApiKeyScopeInput): Promise<void> {
    // A request that carries a key but names none has no key we can vouch for: no scopes.
    const scopes = input.apiKeyId === null ? [] : await this.apiKeys.scopesOfKey(input.apiKeyId);
    if (!scopes.includes(input.scope)) {
      throw new ForbiddenError(`The API key may not ${input.scope.replace(":", " ")}`);
    }
  }
}
