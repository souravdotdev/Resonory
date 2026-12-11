import type { User } from "@/domain/entities/User";

/** Why an API key was refused: unknown or disabled (`invalid`), or past its expiry (`expired`). */
export type ApiKeyFailure = "invalid" | "expired";

/** What a request's credentials amount to. */
export type SessionResolution =
  /** The request carries no valid Session. */
  | { kind: "none" }
  /** The request presented an API key the auth library refused. */
  | { kind: "key-refused"; reason: ApiKeyFailure }
  /** The User of a valid Session; `apiKeyId` is the API key that signed the request in, if one did. */
  | { kind: "signed-in"; user: User; apiKeyId: string | null };

/** Finds the User whose Session a request carries. The auth library implements it. */
export interface ISessionProvider {
  /**
   * What the request's credentials amount to: the User of a valid Session (and the API key,
   * if one signed the request in), the reason an API key was refused, or no Session.
   */
  resolve(headers: Headers): Promise<SessionResolution>;
}
