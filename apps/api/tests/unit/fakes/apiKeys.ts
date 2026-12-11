import type { ApiKey, CreatedApiKey } from "@/domain/entities/ApiKey";
import { CREATE_ITEMS, type ApiKeyScope } from "@/domain/rules/apiKeyScope";
import type { IApiKeyProvider } from "@/domain/providers/IApiKeyProvider";

/** A key as the provider lists it; each test overrides only what it is about. */
export const anApiKey = (overrides: Partial<ApiKey> = {}): ApiKey => ({
  id: "key-1",
  start: "resk_ab12",
  createdAt: new Date("2026-04-01T09:30:00.000Z"),
  lastRequest: null,
  expiresAt: new Date("2027-04-01T09:30:00.000Z"),
  ...overrides,
});

/**
 * An in-memory API-key provider holding (userId, key) pairs. It stores what it is given and
 * enforces nothing, so the rules a test sees are the use cases' own.
 */
export function apiKeysInMemory(
  held: Array<{ userId: string; key: ApiKey }> = [],
  /** What every key of this provider may do, as a real key made by `create` may only create Items. */
  keyScopes: ApiKeyScope[] = [CREATE_ITEMS],
) {
  const rows = [...held];
  /** The key ids a scope was asked for, in order. */
  const scopesAskedFor: string[] = [];
  let created = 0;
  const provider: IApiKeyProvider = {
    listForUser: async (userId) => rows.filter((r) => r.userId === userId).map((r) => r.key),
    create: async (userId): Promise<CreatedApiKey> => {
      created += 1;
      const key = anApiKey({ id: `new-key-${created}`, start: "resk_new1" });
      rows.push({ userId, key });
      return { ...key, key: `resk_new1_full_secret_${created}` };
    },
    scopesOfKey: async (keyId) => {
      scopesAskedFor.push(keyId);
      return keyScopes;
    },
    revoke: async (userId, keyId) => {
      const index = rows.findIndex((r) => r.userId === userId && r.key.id === keyId);
      if (index === -1) return false;
      rows.splice(index, 1);
      return true;
    },
  };
  return { provider, rows, scopesAskedFor };
}
