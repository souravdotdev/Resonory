import { MeResponseSchema, type MeResponse } from "@resonory/shared/schemas/auth";
import { ErrorResponseSchema, type ErrorCode } from "@resonory/shared/schemas/common";
import {
  CreateItemResponseSchema,
  ListItemsResponseSchema,
  type CreateItemResponse,
  type ListItemsResponse,
} from "@resonory/shared/schemas/items";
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
