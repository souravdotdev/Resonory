import type { EmbeddingCreateParams } from "openai/resources/embeddings";
import { EMBEDDING_DIMENSIONS, EMBEDDING_MODEL } from "@resonory/db/schema";
import type { IEmbedder } from "@/domain/providers/IEmbedder";

/**
 * How long each call may take, start to finish. It holds one of the worker's job
 * slots, so a hung model is cut off fast and BullMQ's retries (30 s, then 60 s
 * later) cover the rest. A long Item takes a few calls, each with its own 10 s;
 * the job renews its lock meanwhile.
 */
const CALL_TIMEOUT_MS = 10_000;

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
 * The most texts sent in one call. Cloudflare's schema allows 100, but the model
 * reads 60,000 tokens at once and its docs don't say whether that's for each
 * text or the whole call (Items ADR 0009). 25 passages of 2,000 characters, each
 * with its title, stay under that even at a token a character, as in Chinese.
 */
const MAX_TEXTS_PER_CALL = 25;

/**
 * Embeds texts through an OpenAI-compatible endpoint (Cloudflare Workers AI),
 * with the shared model, in as many calls as `MAX_TEXTS_PER_CALL` needs, one
 * after another. Any failure throws, so the whole job is retried: a call itself,
 * or an answer that isn't one vector of the right length per text. No error here
 * carries a text or a vector.
 */
export class OpenAiCompatibleEmbedder implements IEmbedder {
  constructor(
    private readonly client: EmbeddingsClient,
    private readonly timeoutMs = CALL_TIMEOUT_MS,
  ) {}

  async embed(texts: string[]): Promise<number[][]> {
    const vectors: number[][] = [];
    for (let sent = 0; sent < texts.length; sent += MAX_TEXTS_PER_CALL) {
      vectors.push(...(await this.call(texts.slice(sent, sent + MAX_TEXTS_PER_CALL))));
    }
    return vectors;
  }

  /** One call, its vectors in the order of its texts. */
  private async call(texts: string[]): Promise<number[][]> {
    const { data } = await this.client.embeddings.create(
      {
        model: EMBEDDING_MODEL,
        input: texts,
        // Unset, the client asks for base64, which not every compatible endpoint answers.
        encoding_format: "float",
      },
      // One signal over the whole call: the client's own timeout doesn't cover
      // reading an error's body, so a provider stalling there would hold the job.
      { signal: AbortSignal.timeout(this.timeoutMs) },
    );
    if (data.length !== texts.length) {
      throw new Error(
        `The embedding model answered ${data.length} vectors for ${texts.length} texts`,
      );
    }
    const vectors = new Map(data.map(({ index, embedding }) => [index, embedding]));
    return texts.map((_text, index) => {
      const vector = vectors.get(index);
      if (vector === undefined) {
        throw new Error(`The embedding model answered no vector for text ${index}`);
      }
      if (!Array.isArray(vector) || vector.length !== EMBEDDING_DIMENSIONS) {
        throw new Error(
          `The embedding model answered something other than ${EMBEDDING_DIMENSIONS} numbers for text ${index}`,
        );
      }
      return vector;
    });
  }
}
