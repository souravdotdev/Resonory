import type { ApiKey, CreatedApiKey } from "@/domain/entities/ApiKey";
import type { ApiKeyScope } from "@/domain/rules/apiKeyScope";

/**
 * Makes, lists and deletes the keys the extension saves Items with. The auth library
 * implements it; the rules about them (one per User, revoke only your own) live in the use cases.
 */
export interface IApiKeyProvider {
  /** The User's keys, which the rules keep to at most one. */
  listForUser(userId: string): Promise<ApiKey[]>;
  /** Makes a key for the User that expires after a year and can only create Items. */
  create(userId: string): Promise<CreatedApiKey>;
  /**
   * What the API key with this id may do, as scopes. The id
   * is one the auth library has already verified for the request, so nothing is verified here.
   * Empty when the key has no permissions or is gone.
   */
  scopesOfKey(keyId: string): Promise<ApiKeyScope[]>;
  /** Deletes the User's key with this id; false when they have no such key. */
  revoke(userId: string, keyId: string): Promise<boolean>;
}
