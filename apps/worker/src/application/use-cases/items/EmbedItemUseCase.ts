import { inject, injectable, optional } from "inversify";
import type { EmbedItemResult } from "@/application/dto/items/EmbedItemResult";
import { WORKER_TOKENS } from "@/di/tokens";
import { TITLE_AND_DESCRIPTION_POSITION } from "@/domain/entities/Embedding";
import type { ItemRef } from "@/domain/entities/Item";
import type { IEmbedder } from "@/domain/providers/IEmbedder";
import type { IEmbeddingRepository } from "@/domain/repositories/IEmbeddingRepository";
import type { IItemRepository } from "@/domain/repositories/IItemRepository";
import { embeddingInputs } from "@/domain/rules/embeddingInputs";

/**
 * Embeds an Item: asks the provider for a vector for each of its
 * `embeddingInputs` and makes them the Item's only Embeddings, all at once, so
 * running it again replaces what was there.
 *
 * Without a provider configured it reads nothing and returns `unconfigured`. An
 * Item with no words to embed is `empty`, and keeps no Embeddings from before.
 * A deleted Item, before the provider is asked or while it answers, is
 * `missing`. A provider error propagates, so the job is retried; it never
 * touches the Item's status, which stays Ready whatever happens here.
 */
@injectable()
export class EmbedItemUseCase {
  constructor(
    @inject(WORKER_TOKENS.ItemRepository) private readonly items: IItemRepository,
    @inject(WORKER_TOKENS.EmbeddingRepository) private readonly embeddings: IEmbeddingRepository,
    // Unbound without the EMBEDDING_* settings: then no Item is embedded.
    @inject(WORKER_TOKENS.Embedder)
    @optional()
    private readonly embedder: IEmbedder | null = null,
  ) {}

  async execute(ref: ItemRef): Promise<EmbedItemResult> {
    if (!this.embedder) return { outcome: "unconfigured" };

    const item = await this.items.findEmbeddable(ref);
    if (!item) return { outcome: "missing" };

    const inputs = embeddingInputs(item);
    const vectors =
      inputs.length > 0 ? await this.embedder.embed(inputs.map(({ text }) => text)) : [];
    const stored = await this.embeddings.replaceForItem(
      ref,
      // The embedder answers one vector per text, in order.
      inputs.map(({ position }, index) => ({ position, vector: vectors[index]! })),
    );
    if (!stored) return { outcome: "missing" };
    if (inputs.length === 0) return { outcome: "empty" };
    return {
      outcome: "embedded",
      embeddings: inputs.length,
      passages: inputs.filter(({ position }) => position !== TITLE_AND_DESCRIPTION_POSITION).length,
    };
  }
}
