import { inject, injectable } from "inversify";
import { toApiKeyOutput, type ListApiKeysOutput } from "@/application/dto/auth/ApiKeyOutput";
import { TOKENS } from "@/di/tokens";
import type { IApiKeyProvider } from "@/domain/providers/IApiKeyProvider";

export interface ListApiKeysInput {
  userId: string;
}

/** The User's API key (they hold at most one), for the Settings page. */
@injectable()
export class ListApiKeysUseCase {
  constructor(@inject(TOKENS.ApiKeyProvider) private readonly apiKeys: IApiKeyProvider) {}

  async execute(input: ListApiKeysInput): Promise<ListApiKeysOutput> {
    const keys = await this.apiKeys.listForUser(input.userId);
    return { apiKeys: keys.map(toApiKeyOutput) };
  }
}
