import { ErrorResponseSchema } from "@resonory/shared/schemas/common";

/**
 * Whether the API refused a save because the API key is revoked, unknown or
 * expired (`api_key_invalid` / `api_key_expired`), so the User should make a
 * new one. Any other refusal, or a body that isn't the error envelope, is not.
 */
export async function isKeyFailure(response: Pick<Response, "json">): Promise<boolean> {
  try {
    const parsed = ErrorResponseSchema.safeParse(await response.json());
    if (!parsed.success) return false;
    const { code } = parsed.data.error;
    return code === "api_key_invalid" || code === "api_key_expired";
  } catch {
    return false;
  }
}
