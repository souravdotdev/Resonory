import { eq } from "drizzle-orm";
import { inject, injectable } from "inversify";
import { EMBEDDING_MODEL, itemEmbeddings, items } from "@resonory/db/schema";
import { WORKER_TOKENS } from "@/di/tokens";
import type { Embedding } from "@/domain/entities/Embedding";
import type { ItemRef } from "@/domain/entities/Item";
import type { IEmbeddingRepository } from "@/domain/repositories/IEmbeddingRepository";
import type { Database } from "@/infrastructure/database/Database";
import { ownedBy } from "@/infrastructure/repositories/ownedBy";

/** Items' Embeddings in the `item_embeddings` table, through Drizzle, each recording the model it came from. */
@injectable()
export class DrizzleEmbeddingRepository implements IEmbeddingRepository {
  constructor(@inject(WORKER_TOKENS.Database) private readonly db: Database) {}

  async replaceForItem(ref: ItemRef, embeddings: Embedding[]): Promise<boolean> {
    const { itemId, userId } = ref;
    return this.db.transaction(async (tx) => {
      // Once locked the Item can't be deleted until commit, so the insert can't
      // fail its foreign key, and two runs for one Item take turns.
      const [item] = await tx
        .select({ id: items.id })
        .from(items)
        .where(ownedBy(ref))
        .for("no key update");
      if (item === undefined) return false;

      await tx.delete(itemEmbeddings).where(eq(itemEmbeddings.itemId, itemId));
      if (embeddings.length > 0) {
        await tx.insert(itemEmbeddings).values(
          embeddings.map(({ position, vector }) => ({
            itemId,
            userId,
            position,
            model: EMBEDDING_MODEL,
            embedding: vector,
          })),
        );
      }
      return true;
    });
  }
}
