import type { ApiKey, CreatedApiKey } from "@/domain/entities/ApiKey";

/** A User's API key as the API sends it: ISO times, never the secret. */
export interface ApiKeyOutput {
  id: string;
  start: string | null;
  createdAt: string;
  lastRequest: string | null;
  expiresAt: string | null;
}

/** A key just made: the output plus its full secret, shown once. */
export interface CreatedApiKeyOutput extends ApiKeyOutput {
  key: string;
}

export interface ListApiKeysOutput {
  apiKeys: ApiKeyOutput[];
}

export function toApiKeyOutput(apiKey: ApiKey): ApiKeyOutput {
  return {
    id: apiKey.id,
    start: apiKey.start,
    createdAt: apiKey.createdAt.toISOString(),
    lastRequest: apiKey.lastRequest?.toISOString() ?? null,
    expiresAt: apiKey.expiresAt?.toISOString() ?? null,
  };
}

export function toCreatedApiKeyOutput(apiKey: CreatedApiKey): CreatedApiKeyOutput {
  return { ...toApiKeyOutput(apiKey), key: apiKey.key };
}
