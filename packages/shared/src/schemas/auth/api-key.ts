import { z } from "zod";

/**
 * A User's API key as the web app may show it, from the API's own `GET /api-keys` and `POST /api-keys`
 * (the field names are Better Auth's api-key plugin's, which parse as-is). It carries no secret: the API
 * stores only a hash, so the full key exists once, in the create response, and never again.
 */
export const ApiKeySchema = z.object({
  id: z.string(),
  // The key's first characters, prefix included (`resk_ab12`); null if the plugin did not store them.
  start: z.string().nullable(),
  createdAt: z.iso.datetime(),
  // When the key stops working; null only for a key made before keys expired.
  expiresAt: z.iso.datetime().nullable(),
  // When the key last authenticated a request; null until it has been used.
  lastRequest: z.iso.datetime().nullable(),
});

export type ApiKey = z.infer<typeof ApiKeySchema>;

/** The User's API keys, as `GET /api-keys` returns them (a User holds at most one). */
export const ListApiKeysResponseSchema = z.object({
  apiKeys: z.array(ApiKeySchema),
});

export type ListApiKeysResponse = z.infer<typeof ListApiKeysResponseSchema>;

/**
 * `POST /api-keys`' answer: the new key's public fields plus `key`, the full raw key. That is the only
 * time it exists (the API stores a hash), so the web app holds it in page memory only.
 */
export const CreateApiKeyResponseSchema = ApiKeySchema.extend({
  key: z.string().min(1),
});

export type CreateApiKeyResponse = z.infer<typeof CreateApiKeyResponseSchema>;

/** `DELETE /api-keys/:keyId`'s path: which of the User's keys to revoke. */
export const RevokeApiKeyParamsSchema = z.object({
  keyId: z.string().min(1).max(128),
});

export type RevokeApiKeyParams = z.infer<typeof RevokeApiKeyParamsSchema>;
