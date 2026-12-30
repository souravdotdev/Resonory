import {
  foreignKey,
  index,
  integer,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uuid,
  vector,
} from "drizzle-orm/pg-core";
import { items } from "./items";

/**
 * The model every Embedding comes from, an Item's and a search query's alike, and
 * how long its vectors are. The one place either is written: the API and the worker
 * both read it here, so they can't disagree. Vectors from different models can't be
 * compared, so each row records its model.
 */
export const EMBEDDING_MODEL = "@cf/baai/bge-m3";
export const EMBEDDING_DIMENSIONS = 1024;

// Several Embeddings per Item: position 0 is its title and description, 1 onwards its
// Text's passages. The words themselves aren't stored again. No updated_at: an Item's
// Embeddings are replaced, never edited.
export const itemEmbeddings = pgTable(
  "item_embeddings",
  {
    itemId: uuid("item_id").notNull(),
    position: integer("position").notNull(),
    // Denormalized so the foreign key can require the Item's owner, like item_tags.
    userId: uuid("user_id").notNull(),
    model: text("model").notNull(),
    embedding: vector("embedding", { dimensions: EMBEDDING_DIMENSIONS }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    primaryKey({ columns: [table.itemId, table.position] }),
    // Deleting an Item removes its Embeddings.
    foreignKey({
      name: "item_embeddings_item_id_user_id_items_fk",
      columns: [table.itemId, table.userId],
      foreignColumns: [items.id, items.userId],
    }).onDelete("cascade"),
    // Serves the exact comparison inside one User's Items. Deliberately no HNSW index:
    // filtering an approximate index by User can miss matches.
    index("item_embeddings_user_id_idx").on(table.userId),
  ],
);
