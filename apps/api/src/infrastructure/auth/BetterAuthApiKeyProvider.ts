import { and, eq } from "drizzle-orm";
import { inject, injectable } from "inversify";
import { APIError } from "better-auth/api";
import { apiKeys } from "@resonory/db/schema";
import { TOKENS } from "@/di/tokens";
import { ConflictError } from "@/domain/errors";
import type { ApiKey, CreatedApiKey } from "@/domain/entities/ApiKey";
import type { IApiKeyProvider } from "@/domain/providers/IApiKeyProvider";
import type { Database } from "@/infrastructure/database/Database";

/** The pieces of Better Auth's server API this adapter uses. */
export interface ApiKeyApi {
  /** A request's Session; for one a key authenticated, `session.id` is that key's id. */
  getSession(context: { headers: Headers }): Promise<{ session: { id: string } } | null>;
  createApiKey(context: { body: { userId: string } }): Promise<{
    id: string;
    key: string;
    start: string | null;
    createdAt: Date;
    lastRequest: Date | null;
    expiresAt: Date | null;
  }>;
}

// A key id is a uuid column; anything else can't be a key, and Postgres would throw on it.
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const ONE_KEY_PER_USER_INDEX = "api_keys_reference_id_unique";

/** Whether a failed insert broke the one-key-per-User index (Drizzle wraps Postgres's error as `cause`). */
function isOneKeyPerUserViolation(error: unknown): boolean {
  const cause: unknown = error instanceof Error ? error.cause : undefined;
  return (
    typeof cause === "object" &&
    cause !== null &&
    "code" in cause &&
    cause.code === "23505" &&
    "constraint_name" in cause &&
    cause.constraint_name === ONE_KEY_PER_USER_INDEX
  );
}

/** The plugin stores permissions as JSON, `{ "items": ["create"] }`; as scopes that is `items:create`. */
function toScopes(stored: string | null): string[] {
  if (stored === null) return [];
  const parsed: unknown = JSON.parse(stored);
  if (typeof parsed !== "object" || parsed === null) return [];
  return Object.entries(parsed).flatMap(([resource, actions]) =>
    Array.isArray(actions) ? actions.map((action) => `${resource}:${String(action)}`) : [],
  );
}

/**
 * Better Auth's api-key plugin behind `IApiKeyProvider`. A key is created through the plugin
 * with a body and no headers, so a call with no request may set what a browser may not (the
 * User it belongs to); the plugin's configuration in `createAuth` gives it its one-year expiry
 * and create-Items permission. The plugin's own list and delete endpoints need a Session, which
 * a use case does not have, so those read and delete its `api_keys` rows directly (a revoked key
 * is a deleted row, which is how the plugin itself revokes).
 */
@injectable()
export class BetterAuthApiKeyProvider implements IApiKeyProvider {
  constructor(
    @inject(TOKENS.Auth) private readonly auth: { api: ApiKeyApi },
    @inject(TOKENS.Database) private readonly db: Database,
  ) {}

  async listForUser(userId: string): Promise<ApiKey[]> {
    const rows = await this.db.select().from(apiKeys).where(eq(apiKeys.referenceId, userId));
    return rows.map(({ id, start, createdAt, lastRequest, expiresAt }) => ({
      id,
      start,
      createdAt,
      lastRequest,
      expiresAt,
    }));
  }

  async create(userId: string): Promise<CreatedApiKey> {
    const created = await this.auth.api
      .createApiKey({ body: { userId } })
      .catch((error: unknown) => {
        // The unique index on reference_id lets one of two simultaneous creates win.
        if (isOneKeyPerUserViolation(error)) {
          throw new ConflictError("The User already has an API key");
        }
        throw error;
      });
    return {
      id: created.id,
      key: created.key,
      start: created.start,
      createdAt: created.createdAt,
      lastRequest: created.lastRequest,
      expiresAt: created.expiresAt,
    };
  }

  async scopesOfRequestKey(headers: Headers): Promise<string[]> {
    // `enableSessionForAPIKeys` makes the Session of a key request carry the key's id.
    const found = await this.auth.api.getSession({ headers }).catch((error: unknown) => {
      // A refused key (unknown, expired) has no scopes; anything else is a real failure.
      if (error instanceof APIError) return null;
      throw error;
    });
    if (found === null || !UUID.test(found.session.id)) return [];
    const [row] = await this.db
      .select({ permissions: apiKeys.permissions })
      .from(apiKeys)
      .where(eq(apiKeys.id, found.session.id));
    return toScopes(row?.permissions ?? null);
  }

  async revoke(userId: string, keyId: string): Promise<boolean> {
    if (!UUID.test(keyId)) return false;
    const deleted = await this.db
      .delete(apiKeys)
      .where(and(eq(apiKeys.id, keyId), eq(apiKeys.referenceId, userId)))
      .returning({ id: apiKeys.id });
    return deleted.length > 0;
  }
}
