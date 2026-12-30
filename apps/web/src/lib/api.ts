import {
  CreateApiKeyResponseSchema,
  ListApiKeysResponseSchema,
  MeResponseSchema,
  type ApiKey,
  type CreateApiKeyResponse,
  type MeResponse,
} from "@resonory/shared/schemas/auth";
import { ErrorResponseSchema, type ErrorCode } from "@resonory/shared/schemas/common";
import {
  ItemDetailSchema,
  ItemTagsResponseSchema,
  ListItemsResponseSchema,
  ListTagsResponseSchema,
  SearchItemsResponseSchema,
  type ItemDetail,
  type ItemTagsResponse,
  type ListItemsResponse,
  type ListTagsResponse,
  type SearchItemsInput,
  type SearchItemsResponse,
} from "@resonory/shared/schemas/items";
import { z } from "zod";
import { env } from "../env";

const API_URL = env.NEXT_PUBLIC_API_URL;

/**
 * A failed API call. `code` is the error envelope's code, or null when the body wasn't an envelope; `status`
 * is the HTTP status, so a caller can act on it whatever the body said.
 */
export class ApiError extends Error {
  readonly code: ErrorCode | null;
  readonly status: number;

  constructor(message: string, code: ErrorCode | null, status: number) {
    super(message);
    this.name = "ApiError";
    this.code = code;
    this.status = status;
  }
}

// Every non-2xx response should carry the common error envelope; surface its message and code. Better Auth's
// own endpoints (`/api/auth/*`, sign-in and sign-out) answer in a different shape, so a bare 401 from one still
// means `unauthorized`.
async function toApiError(res: Response, fallback: string): Promise<ApiError> {
  const body: unknown = await res.json().catch(() => null);
  const parsed = ErrorResponseSchema.safeParse(body);
  if (parsed.success)
    return new ApiError(parsed.data.error.message, parsed.data.error.code, res.status);
  return new ApiError(fallback, res.status === 401 ? "unauthorized" : null, res.status);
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

/**
 * The ids of the User's Items closest in meaning to a search, closest first: `POST /items/search`. The search
 * goes in the body, so what a User looks for stays out of addresses. `signal` cancels the request, which then
 * throws. Throws if the response breaks the contract; an `unauthorized` error means the Session has ended.
 */
export async function searchItems(
  query: string,
  signal: AbortSignal,
): Promise<SearchItemsResponse> {
  const res = await fetch(`${API_URL}/items/search`, {
    method: "POST",
    // The API knows the User from the Session cookie (ADR 0003).
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ query } satisfies SearchItemsInput),
    signal,
  });

  if (!res.ok) throw await toApiError(res, "Failed to search the Library by meaning");
  return SearchItemsResponseSchema.parse(await res.json());
}

/** One of the User's Items with its Text, which no card carries. Throws if the response breaks the contract. */
export async function fetchItem(itemId: string): Promise<ItemDetail> {
  const res = await fetch(`${API_URL}/items/${encodeURIComponent(itemId)}`, {
    // The API knows the User from the Session cookie (ADR 0003).
    credentials: "include",
    cache: "no-store",
  });

  if (!res.ok) throw await toApiError(res, "Failed to load the Item");
  return ItemDetailSchema.parse(await res.json());
}

/**
 * Deletes one of the User's Items for good: `DELETE /items/:id`, which answers 204 with no body. The request
 * has no body and so no `Content-Type` header: the API rejects a JSON content type with an empty body. Any
 * failure throws; an `unauthorized` error means the Session has ended.
 */
export async function deleteItem(itemId: string): Promise<void> {
  const res = await fetch(`${API_URL}/items/${encodeURIComponent(itemId)}`, {
    method: "DELETE",
    // The API knows the User from the Session cookie (ADR 0003).
    credentials: "include",
  });

  if (!res.ok) throw await toApiError(res, "Failed to delete the Item");
}

/** Every one of the User's Tags, most recently used first. Throws if the response breaks the contract. */
export async function fetchTags(): Promise<ListTagsResponse> {
  const res = await fetch(`${API_URL}/tags`, {
    // The API knows the User from the Session cookie (ADR 0003).
    credentials: "include",
    cache: "no-store",
  });

  if (!res.ok) throw await toApiError(res, "Failed to load Tags");
  return ListTagsResponseSchema.parse(await res.json());
}

/**
 * Puts a Tag on one of the User's Items by name, creating the Tag when they have none by it, and returns all
 * of the Item's Tags. `name` goes as the User typed it: the API makes the Tag name of it, or refuses it. Any
 * failure throws; an `unauthorized` error means the Session has ended.
 */
export async function tagItem(itemId: string, name: string): Promise<ItemTagsResponse> {
  const res = await fetch(`${API_URL}/items/${encodeURIComponent(itemId)}/tags`, {
    method: "POST",
    // The API knows the User from the Session cookie (ADR 0003).
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name }),
  });

  if (!res.ok) throw await toApiError(res, "Failed to add the Tag to the Item");
  return ItemTagsResponseSchema.parse(await res.json());
}

/**
 * Takes a Tag off one of the User's Items, whoever put it there, and returns the Tags left on the Item. Like
 * `deleteItem` it has no body and so no `Content-Type` header. Any failure throws; an `unauthorized` error
 * means the Session has ended.
 */
export async function untagItem(itemId: string, tagId: string): Promise<ItemTagsResponse> {
  const res = await fetch(
    `${API_URL}/items/${encodeURIComponent(itemId)}/tags/${encodeURIComponent(tagId)}`,
    {
      method: "DELETE",
      // The API knows the User from the Session cookie (ADR 0003).
      credentials: "include",
    },
  );

  if (!res.ok) throw await toApiError(res, "Failed to take the Tag off the Item");
  return ItemTagsResponseSchema.parse(await res.json());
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

/**
 * The User's API key, or null when they have none: `GET /api-keys`, which lists only the signed-in User's
 * keys. The API lets a User hold one, so the newest is shown should a leftover ever turn up. The list never
 * carries the key itself, only its start. Throws if the response breaks the contract; an `unauthorized`
 * error means the Session has ended.
 */
export async function fetchApiKey(): Promise<ApiKey | null> {
  const res = await fetch(`${API_URL}/api-keys`, {
    // The Session cookie, not an API key: only a web Session may manage keys (ADR 0003).
    credentials: "include",
    cache: "no-store",
  });

  if (!res.ok) throw await toApiError(res, "Failed to load the API key");
  const { apiKeys } = ListApiKeysResponseSchema.parse(await res.json());
  const newestFirst = [...apiKeys].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return newestFirst[0] ?? null;
}

/**
 * Creates the User's API key: `POST /api-keys`. The answer holds the full key (`key`), the only time it
 * exists: the caller keeps it in memory and shows it once, and must never store, log or send it anywhere.
 * The request has no body and so no `Content-Type` header, on purpose: the API alone decides the key's
 * expiry and scope, and rejects a JSON content type with an empty body. Sent with the Session cookie, like
 * the list. Throws if the response breaks the contract; an `unauthorized` error means the Session has
 * ended, and a `conflict` one that the User already has a key.
 */
export async function createApiKey(): Promise<CreateApiKeyResponse> {
  const res = await fetch(`${API_URL}/api-keys`, {
    method: "POST",
    credentials: "include",
  });

  if (!res.ok) throw await toApiError(res, "Failed to create the API key");
  return CreateApiKeyResponseSchema.parse(await res.json());
}

/**
 * Revokes (deletes) the User's API key: `DELETE /api-keys/:keyId`, which answers 204 with no body (so the
 * request has no `Content-Type` either). The API answers its own 404 `not_found` for a key that does not
 * exist or is not the User's; the id comes from the User's own list, so that means the key is already gone
 * (revoked in another browser) and counts as revoked. Any other failure throws, including a 404 that is not
 * the API's own; an `unauthorized` error means the Session has ended.
 */
export async function revokeApiKey(keyId: string): Promise<void> {
  const res = await fetch(`${API_URL}/api-keys/${encodeURIComponent(keyId)}`, {
    method: "DELETE",
    // The Session cookie, not an API key (ADR 0003).
    credentials: "include",
  });

  if (res.ok) return;
  const error = await toApiError(res, "Failed to revoke the API key");
  if (error.status === 404 && error.code === "not_found") return;
  throw error;
}
