import type { EmbeddingCreateParams } from "openai/resources/embeddings";
import { EMBEDDING_DIMENSIONS, EMBEDDING_MODEL } from "@resonory/db/schema";
import type { IEmbedder } from "@/domain/providers/IEmbedder";

/**
 * The part of the `openai` client this adapter uses. The container passes a
 * real `OpenAI` client pointed at the configured base URL, which checks it fits.
 */
export interface EmbeddingsClient {
  embeddings: {
    create(
      body: EmbeddingCreateParams,
    ): Promise<{ data: { index: number; embedding: number[] }[] }>;
  };
}

/**
 * Embeds texts through an OpenAI-compatible endpoint (Cloudflare Workers AI),
 * with the shared model. Any failure throws, so the job is retried: the call
 * itself, or an answer that isn't one vector of the right length per text. No
 * error here carries a text or a vector.
 */
export class OpenAiCompatibleEmbedder implements IEmbedder {
  constructor(private readonly client: EmbeddingsClient) {}

  async embed(texts: string[]): Promise<number[][]> {
    const { data } = await this.client.embeddings.create({
      model: EMBEDDING_MODEL,
      input: texts,
      // Unset, the client asks for base64, which not every compatible endpoint answers.
      encoding_format: "float",
    });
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
