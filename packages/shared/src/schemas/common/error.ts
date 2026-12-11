import { z } from "zod";

export const ErrorCodeSchema = z.enum([
  "validation_failed",
  "not_found",
  "unauthorized",
  // 401s for an API key that is unknown, disabled or revoked, or past its expiry.
  "api_key_invalid",
  "api_key_expired",
  // Authenticated, but not in a way this route accepts (an API key on a web-Session-only route).
  "forbidden",
  // A 409 for what already exists, such as a second API key.
  "conflict",
  // 409s at the Tag limits, each with its own code so a client can tell the User which.
  "item_tag_limit",
  "user_tag_limit",
  "rate_limited",
  "internal",
]);

export type ErrorCode = z.infer<typeof ErrorCodeSchema>;

/** The 401 codes that say the API key itself no longer works, so the User should make a new one. */
export const API_KEY_FAILURE_CODES = [
  "api_key_invalid",
  "api_key_expired",
] as const satisfies ErrorCode[];

/** Whether an error code says the API key itself no longer works. */
export function isApiKeyFailureCode(code: string): boolean {
  return (API_KEY_FAILURE_CODES as readonly string[]).includes(code);
}

/** The one envelope every API error is sent in. */
export const ErrorResponseSchema = z.object({
  error: z.object({
    code: ErrorCodeSchema,
    message: z.string(),
    details: z.unknown().optional(),
  }),
});

export type ErrorResponse = z.infer<typeof ErrorResponseSchema>;
