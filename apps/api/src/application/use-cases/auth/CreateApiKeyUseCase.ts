import { inject, injectable } from "inversify";
import {
  toCreatedApiKeyOutput,
  type CreatedApiKeyOutput,
} from "@/application/dto/auth/ApiKeyOutput";
import { TOKENS } from "@/di/tokens";
import { ConflictError } from "@/domain/errors";
import type { IApiKeyProvider } from "@/domain/providers/IApiKeyProvider";

export interface CreateApiKeyInput {
  userId: string;
}

/**
 * Makes the User's API key. A User holds at most one (Auth ADR 0002): while they have one,
 * even an expired one, this is a `ConflictError` and the existing key is left alone, so they
 * revoke deliberately and never lock out a working extension by accident. The new key
 * expires a year on and can only create Items; the full key is in the output, once.
 */
@injectable()
export class CreateApiKeyUseCase {
  constructor(@inject(TOKENS.ApiKeyProvider) private readonly apiKeys: IApiKeyProvider) {}

  async execute(input: CreateApiKeyInput): Promise<CreatedApiKeyOutput> {
    const existing = await this.apiKeys.listForUser(input.userId);
    if (existing.length > 0) throw new ConflictError("The User already has an API key");
    return toCreatedApiKeyOutput(await this.apiKeys.create(input.userId));
  }
}
