import { z } from "zod";

/**
 * A User's API key as the web app may show it, read from Better Auth's `GET /api/auth/api-key/list`
 * (the api-key plugin's own response; the field names are the plugin's). It carries no secret: the API stores
 * only a hash, so the full key exists once, in the create response, and never again.
 */
export const ApiKeySchema = z.object({
  id: z.string(),
  // The key's first characters, prefix included (`resk_ab12`); null if the plugin did not store them.
  start: z.string().nullable(),
  createdAt: z.iso.datetime(),
  // When the key last authenticated a request; null until it has been used.
  lastRequest: z.iso.datetime().nullable(),
});

export type ApiKey = z.infer<typeof ApiKeySchema>;

/** The User's API keys, as the plugin's list endpoint returns them (its paging fields are dropped). */
export const ListApiKeysResponseSchema = z.object({
  apiKeys: z.array(ApiKeySchema),
});

export type ListApiKeysResponse = z.infer<typeof ListApiKeysResponseSchema>;

/**
 * Better Auth's `POST /api/auth/api-key/create` answer: the new key's public fields plus `key`, the full raw
 * key. That is the only time it exists (the API stores a hash), so the web app holds it in page memory only.
 */
export const CreateApiKeyResponseSchema = ApiKeySchema.extend({
  key: z.string().min(1),
});

export type CreateApiKeyResponse = z.infer<typeof CreateApiKeyResponseSchema>;
