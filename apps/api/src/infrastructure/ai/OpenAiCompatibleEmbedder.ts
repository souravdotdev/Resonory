import { APIError } from "openai";
import type { EmbeddingCreateParams } from "openai/resources/embeddings";
import { EMBEDDING_DIMENSIONS, EMBEDDING_MODEL } from "@resonory/db/schema";
import { EmbedderError } from "@/domain/errors";
import type { IEmbedder } from "@/domain/providers/IEmbedder";

/** How long embedding a search may take, start to finish: the User is waiting for the answer. */
const EMBEDDING_TIMEOUT_MS = 3_000;

/**
 * The part of the `openai` client this adapter uses. The container passes a
 * real `OpenAI` client pointed at the configured base URL, which checks it fits.
 */
export interface EmbeddingsClient {
  embeddings: {
    create(
      body: EmbeddingCreateParams,
      options: { signal: AbortSignal },
    ): Promise<{ data: { index: number; embedding: number[] }[] }>;
  };
}

/**
 * Embeds a search through an OpenAI-compatible endpoint (Cloudflare Workers AI),
 * with the shared model. It asks and checks like the worker's own embedder, so
 * the search's vector can be compared with the ones the worker stores.
 *
 * The client's errors never leave here: they carry the provider's answer and
 * headers, which can repeat the search, and the error middleware logs what it's given.
 */
export class OpenAiCompatibleEmbedder implements IEmbedder {
  constructor(
    private readonly client: EmbeddingsClient,
    private readonly timeoutMs = EMBEDDING_TIMEOUT_MS,
  ) {}

  async embed(text: string): Promise<number[]> {
    // One signal over the whole call: the client's own timeout doesn't cover
    // reading an error's body, so a provider stalling there would hang the search.
    const signal = AbortSignal.timeout(this.timeoutMs);
    try {
      const { data } = await this.client.embeddings.create(
        {
          model: EMBEDDING_MODEL,
          input: [text],
          // Unset, the client asks for base64, which not every compatible endpoint answers.
          encoding_format: "float",
        },
        { signal },
      );
      return onlyVector(data);
    } catch (error) {
      if (error instanceof EmbedderError) throw error;
      throw new EmbedderError(this.reason(error, signal));
    }
  }

  private reason(error: unknown, signal: AbortSignal): string {
    if (signal.aborted) return `The embedding model took longer than ${this.timeoutMs} ms`;
    if (error instanceof APIError && error.status !== undefined) {
      return `The embedding model answered ${error.status}`;
    }
    return "The embedding model couldn't be reached or its answer couldn't be read";
  }
}

/** The one vector asked for, or an `EmbedderError` when the answer is anything else. */
function onlyVector(data: { index: number; embedding: number[] }[]): number[] {
  const [first] = data;
  if (data.length !== 1 || first?.index !== 0) {
    throw new EmbedderError(
      "The embedding model answered something other than one vector for the search",
    );
  }
  if (!Array.isArray(first.embedding) || first.embedding.length !== EMBEDDING_DIMENSIONS) {
    throw new EmbedderError(
      `The embedding model answered something other than ${EMBEDDING_DIMENSIONS} numbers`,
    );
  }
  return first.embedding;
}
