import { MeResponseSchema, type MeResponse } from "@resonory/shared/schemas/auth";
import { ErrorResponseSchema, type ErrorCode } from "@resonory/shared/schemas/common";
import {
  CreateItemResponseSchema,
  ListItemsResponseSchema,
  type CreateItemResponse,
  type ListItemsResponse,
} from "@resonory/shared/schemas/items";
import { z } from "zod";
import { env } from "../env";

const API_URL = env.NEXT_PUBLIC_API_URL;

/** A failed API call. `code` is the error envelope's code, or null when the body wasn't an envelope. */
export class ApiError extends Error {
  readonly code: ErrorCode | null;

  constructor(message: string, code: ErrorCode | null) {
    super(message);
    this.name = "ApiError";
    this.code = code;
  }
}

// Every non-2xx response should carry the common error envelope; surface its message and code.
async function toApiError(res: Response, fallback: string): Promise<ApiError> {
  const body: unknown = await res.json().catch(() => null);
  const parsed = ErrorResponseSchema.safeParse(body);
  return parsed.success
    ? new ApiError(parsed.data.error.message, parsed.data.error.code)
    : new ApiError(fallback, null);
}

/** The newest page of the User's Item cards. Throws if the response breaks the contract. */
export async function fetchItems(): Promise<ListItemsResponse> {
  const res = await fetch(`${API_URL}/items`, {
    // The API knows the User from the Session cookie (ADR 0003).
    credentials: "include",
    cache: "no-store",
  });

  if (!res.ok) throw await toApiError(res, "Failed to load items");
  return ListItemsResponseSchema.parse(await res.json());
}

/** Saves a link and returns the new Item's card. Throws if the response breaks the contract. */
export async function createItem(url: string): Promise<CreateItemResponse> {
  const res = await fetch(`${API_URL}/items`, {
    method: "POST",
    // The API knows the User from the Session cookie (ADR 0003).
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ url }),
  });

  if (!res.ok) throw await toApiError(res, "Failed to save item");
  return CreateItemResponseSchema.parse(await res.json());
}

// What Better Auth's social sign-in answers with: Google's authorization address (it also says `redirect`).
const GoogleSignInResponseSchema = z.object({ url: z.string().url() });

/**
 * Asks the API to start Google sign-in and returns Google's authorization address to send the browser to.
 * `callbackURL` is where the browser lands once signed in; `errorCallbackURL` is where it lands, with an
 * `error` query parameter, when Google or the API refuses. The API sets its state cookie on this response
 * (so `credentials: "include"`); no token ever reaches the web app (ADR 0003).
 */
export async function startGoogleSignIn(input: {
  callbackURL: string;
  errorCallbackURL: string;
}): Promise<string> {
  const res = await fetch(`${API_URL}/api/auth/sign-in/social`, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ provider: "google", ...input }),
  });

  if (!res.ok) throw await toApiError(res, "Failed to start sign-in");
  return GoogleSignInResponseSchema.parse(await res.json()).url;
}

/**
 * The signed-in User, or null when the API says there is no valid Session (`unauthorized`).
 * Any other failure throws, so an outage is never mistaken for being signed out.
 */
export async function fetchCurrentUser(): Promise<MeResponse | null> {
  const res = await fetch(`${API_URL}/me`, {
    // The API knows the User from the Session cookie (ADR 0003).
    credentials: "include",
    cache: "no-store",
  });

  if (!res.ok) {
    const error = await toApiError(res, "Failed to load the current User");
    if (error.code === "unauthorized") return null;
    throw error;
  }
  return MeResponseSchema.parse(await res.json());
}

/**
 * Ends the current Session. The API clears the Session cookie in its answer, so the call carries it
 * (`credentials: "include"`). Throws if the API can't end it, so the caller never takes a failed
 * sign-out for a finished one.
 */
export async function signOut(): Promise<void> {
  const res = await fetch(`${API_URL}/api/auth/sign-out`, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: "{}",
  });

  if (!res.ok) throw await toApiError(res, "Failed to sign out");
}
