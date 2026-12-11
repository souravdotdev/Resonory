import { AppError, type ApiKeyFailureCode } from "./AppError";

/**
 * The request has no valid Session, or its Session belongs to a deleted User. Its
 * code says more when an API key was refused (`API_KEY_INVALID`, `API_KEY_EXPIRED`).
 */
export class UnauthorizedError extends AppError {
  constructor(
    message = "No valid Session",
    code: "UNAUTHORIZED" | ApiKeyFailureCode = "UNAUTHORIZED",
  ) {
    super(message, code);
  }
}
