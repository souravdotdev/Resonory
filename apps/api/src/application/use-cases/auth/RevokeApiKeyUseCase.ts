import { inject, injectable } from "inversify";
import { TOKENS } from "@/di/tokens";
import { NotFoundError } from "@/domain/errors";
import type { IApiKeyProvider } from "@/domain/providers/IApiKeyProvider";

export interface RevokeApiKeyInput {
  userId: string;
  keyId: string;
}

/**
 * Revokes one of the User's API keys by deleting it, so its next request is refused. A key
 * that isn't the User's, or was already revoked, is a `NotFoundError`, so nothing reveals
 * whose a key is.
 */
@injectable()
export class RevokeApiKeyUseCase {
  constructor(@inject(TOKENS.ApiKeyProvider) private readonly apiKeys: IApiKeyProvider) {}

  async execute(input: RevokeApiKeyInput): Promise<void> {
    const revoked = await this.apiKeys.revoke(input.userId, input.keyId);
    if (!revoked) throw new NotFoundError("The User has no such API key");
  }
}
