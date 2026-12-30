import { and, asc, eq, gt, notExists, or, type SQL, sql } from "drizzle-orm";
import { inject, injectable } from "inversify";
import { EMBEDDING_MODEL, itemEmbeddings, items } from "@resonory/db/schema";
import { WORKER_TOKENS } from "@/di/tokens";
import type { Embedding } from "@/domain/entities/Embedding";
import { EMBEDDING_TEXT_LENGTH, type ItemRef } from "@/domain/entities/Item";
import type {
  BatchOfItems,
  IEmbeddingRepository,
} from "@/domain/repositories/IEmbeddingRepository";
import type { Database } from "@/infrastructure/database/Database";
import { ownedBy } from "@/infrastructure/repositories/ownedBy";

/**
 * What JavaScript's `trim()` removes, which is how `embeddingInputs` tells blank
 * words. Postgres's own idea of whitespace is narrower, and an Item the two
 * disagreed on would be picked again on every backfill.
 */
const WHITESPACE =
  "\t\n\v\f\r \u00a0\u1680\u2000\u2001\u2002\u2003\u2004\u2005\u2006\u2007\u2008\u2009\u200a\u2028\u2029\u202f\u205f\u3000\ufeff";

/** Whether the words are there and not blank. */
const hasWords = (words: SQL | typeof items.title | typeof items.description): SQL =>
  sql`btrim(${words}, ${WHITESPACE}) <> ''`;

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

  async findUnembedded({ after, limit }: BatchOfItems): Promise<ItemRef[]> {
    return this.db
      .select({ itemId: items.id, userId: items.userId })
      .from(items)
      .where(
        and(
          eq(items.status, "ready"),
          after === undefined ? undefined : gt(items.id, after),
          notExists(
            this.db
              .select({ itemId: itemEmbeddings.itemId })
              .from(itemEmbeddings)
              .where(
                and(eq(itemEmbeddings.itemId, items.id), eq(itemEmbeddings.model, EMBEDDING_MODEL)),
              ),
          ),
          or(
            hasWords(items.title),
            hasWords(items.description),
            hasWords(sql`left(${items.extractedText}, ${EMBEDDING_TEXT_LENGTH})`),
          ),
        ),
      )
      .orderBy(asc(items.id))
      .limit(limit);
  }
}
