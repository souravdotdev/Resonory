import { and, asc, cosineDistance, eq, lte, sql } from "drizzle-orm";
import { inject, injectable } from "inversify";
import { EMBEDDING_MODEL, itemEmbeddings } from "@resonory/db/schema";
import { describeError } from "@resonory/logger";
import { TOKENS } from "@/di/tokens";
import { RepositoryError } from "@/domain/errors";
import type {
  ClosestItemsQuery,
  IEmbeddingRepository,
} from "@/domain/repositories/IEmbeddingRepository";
import type { Database } from "@/infrastructure/database/Database";

/** Items' Embeddings in the `item_embeddings` table, through Drizzle and pgvector. */
@injectable()
export class DrizzleEmbeddingRepository implements IEmbeddingRepository {
  constructor(@inject(TOKENS.Database) private readonly db: Database) {}

  async findClosestItemIds(query: ClosestItemsQuery): Promise<string[]> {
    const { userId, vector, minScore, limit } = query;
    // Compares every one of the User's Embeddings, exactly: item_embeddings_user_id_idx
    // narrows to them, and there's no approximate index that could miss a match.
    const closest = this.db
      .select({
        itemId: itemEmbeddings.itemId,
        distance: sql<number>`min(${cosineDistance(itemEmbeddings.embedding, vector)})`.as(
          "distance",
        ),
      })
      .from(itemEmbeddings)
      .where(and(eq(itemEmbeddings.userId, userId), eq(itemEmbeddings.model, EMBEDDING_MODEL)))
      .groupBy(itemEmbeddings.itemId)
      .as("closest");
    try {
      // Cosine distance is 1 - similarity. Compared as a distance because a vector with no
      // direction has a NaN one, which Postgres puts above every number, so it's left out.
      const rows = await this.db
        .select({ itemId: closest.itemId })
        .from(closest)
        .where(lte(closest.distance, 1 - minScore))
        .orderBy(asc(closest.distance), asc(closest.itemId))
        .limit(limit);
      return rows.map(({ itemId }) => itemId);
    } catch (error) {
      // Drizzle's error lists the query's parameters: the vector, which is what the User
      // searched for in another form. It would be logged, so only the error's name and code are kept.
      throw new RepositoryError(`Finding the closest Items failed: ${describeError(error)}`);
    }
  }
}
