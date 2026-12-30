import { AppError } from "./AppError";

/**
 * The embedding model failed, timed out or answered something unusable. It's
 * logged, and the provider's own error can repeat the User's search, so unlike
 * `RepositoryError` it takes no cause and its message says only what kind of failure it was.
 */
export class EmbedderError extends AppError {
  constructor(message: string) {
    super(message, "EMBEDDER_ERROR");
  }
}
