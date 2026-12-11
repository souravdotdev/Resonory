import type { User } from "@/domain/entities/User";

/** Why an API key was refused: unknown or disabled (`invalid`), or past its expiry (`expired`). */
export type ApiKeyFailure = "invalid" | "expired";

/** A request that presented an API key the auth library refused. */
export interface SessionKeyFailure {
  keyFailure: ApiKeyFailure;
}

/** The User of the request's valid Session, a reasoned API key failure, or null for no Session. */
export type SessionResolution = User | SessionKeyFailure | null;

/** Finds the User whose Session a request carries. The auth library implements it. */
export interface ISessionProvider {
  /**
   * The User of the request's valid Session, or null when it carries none. When the
   * request presented an API key that was refused, says why instead (`keyFailure`).
   */
  resolve(headers: Headers): Promise<SessionResolution>;
}
