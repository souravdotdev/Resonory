/** A User's API key as the domain knows it: never the secret, which only exists at creation. */
export interface ApiKey {
  id: string;
  /** The key's first characters, prefix included (`resk_ab12`), safe to show; null if not stored. */
  start: string | null;
  createdAt: Date;
  /** When the key last authenticated a request; null until it has been used. */
  lastRequest: Date | null;
  /** When the key stops working; null only for a key made before keys expired. */
  expiresAt: Date | null;
}

/** A key just made: the only time its full secret `key` exists. */
export interface CreatedApiKey extends ApiKey {
  key: string;
}
