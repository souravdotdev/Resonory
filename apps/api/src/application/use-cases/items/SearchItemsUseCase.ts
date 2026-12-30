import { inject, injectable, optional } from "inversify";
import type { SearchItemsOutput } from "@/application/dto/items/SearchItemsOutput";
import { TOKENS } from "@/di/tokens";
import type { IEmbedder } from "@/domain/providers/IEmbedder";
import type { IEmbeddingRepository } from "@/domain/repositories/IEmbeddingRepository";
import { MAX_SEARCH_RESULTS, MIN_SEARCH_SCORE } from "@/domain/rules/searchByMeaning";

export interface SearchItemsInput {
  userId: string;
  /** What the User searched for. Never logged. */
  query: string;
}

/**
 * Search by meaning: the User's Items closest to what they searched for,
 * closest first. With no embedder (the embedding settings are unset) search by
 * meaning is off, and nothing is found.
 */
@injectable()
export class SearchItemsUseCase {
  constructor(
    @inject(TOKENS.EmbeddingRepository) private readonly embeddings: IEmbeddingRepository,
    @inject(TOKENS.Embedder)
    @optional()
    private readonly embedder?: IEmbedder,
  ) {}

  async execute({ userId, query }: SearchItemsInput): Promise<SearchItemsOutput> {
    if (!this.embedder) return { itemIds: [] };
    const vector = await this.embedder.embed(query);
    const itemIds = await this.embeddings.findClosestItemIds({
      userId,
      vector,
      minScore: MIN_SEARCH_SCORE,
      limit: MAX_SEARCH_RESULTS,
    });
    return { itemIds };
  }
}
