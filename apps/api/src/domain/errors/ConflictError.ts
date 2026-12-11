import { AppError } from "./AppError";

/** The action clashes with what already exists: a second API key for a User who has one. */
export class ConflictError extends AppError {
  constructor(message: string) {
    super(message, "CONFLICT");
  }
}
