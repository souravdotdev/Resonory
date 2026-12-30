import "reflect-metadata";
import { randomUUID } from "node:crypto";
import { asc, eq, sql } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  EMBEDDING_DIMENSIONS,
  EMBEDDING_MODEL,
  itemEmbeddings,
  items,
  users,
} from "@resonory/db/schema";
import type { ItemRef } from "@/domain/entities/Item";
import { embeddingInputs } from "@/domain/rules/embeddingInputs";
import type { Database } from "@/infrastructure/database/Database";
import { DrizzleEmbeddingRepository } from "@/infrastructure/repositories/DrizzleEmbeddingRepository";
import { createTestDatabase, postgresErrorOf, type TestDatabase } from "../../support/testDatabase";

let testDatabase: TestDatabase;
let db: Database;
let repository: DrizzleEmbeddingRepository;

beforeAll(async () => {
  testDatabase = await createTestDatabase();
  db = testDatabase.db;
  repository = new DrizzleEmbeddingRepository(db);
});

afterAll(async () => {
  await testDatabase?.drop();
});

// Every test seeds its own Users, so tests sharing the database never see each other's rows.
async function aUser(): Promise<string> {
  const id = randomUUID();
  await db.insert(users).values({ id, name: "A User", email: `${id}@example.com` });
  return id;
}

async function anItem(userId: string): Promise<{ itemId: string; userId: string }> {
  const [item] = await db
    .insert(items)
    .values({ userId, sourceUrl: "https://example.com/post", status: "ready", type: "article" })
    .returning({ id: items.id });
  return { itemId: item!.id, userId };
}

// A vector as long as the model's, every number the same. Halves survive Postgres's float4 exactly.
const vectorOf = (value: number) => Array.from({ length: EMBEDDING_DIMENSIONS }, () => value);

// The Item's Embeddings by position, each vector as its first number.
async function embeddingsOf(itemId: string) {
  const rows = await db
    .select()
    .from(itemEmbeddings)
    .where(eq(itemEmbeddings.itemId, itemId))
    .orderBy(asc(itemEmbeddings.position));
  return rows.map(({ position, embedding }) => ({ position, first: embedding[0] }));
}

describe("DrizzleEmbeddingRepository.replaceForItem", () => {
  it("stores each Embedding at its position, with its owner and the model it came from", async () => {
    const ref = await anItem(await aUser());

    const stored = await repository.replaceForItem(ref, [
      { position: 0, vector: vectorOf(0.5) },
      { position: 1, vector: vectorOf(0.25) },
    ]);

    expect(stored).toBe(true);
    const rows = await db
      .select()
      .from(itemEmbeddings)
      .where(eq(itemEmbeddings.itemId, ref.itemId))
      .orderBy(asc(itemEmbeddings.position));
    expect(rows).toEqual([
      {
        itemId: ref.itemId,
        userId: ref.userId,
        position: 0,
        model: "@cf/baai/bge-m3",
        embedding: vectorOf(0.5),
        createdAt: expect.any(Date),
      },
      {
        itemId: ref.itemId,
        userId: ref.userId,
        position: 1,
        model: "@cf/baai/bge-m3",
        embedding: vectorOf(0.25),
        createdAt: expect.any(Date),
      },
    ]);
  });

  it("replaces every Embedding the Item had, leaving no old position behind", async () => {
    const userId = await aUser();
    const ref = await anItem(userId);
    const other = await anItem(userId);
    await repository.replaceForItem(other, [{ position: 0, vector: vectorOf(2) }]);
    await repository.replaceForItem(ref, [
      { position: 0, vector: vectorOf(0.5) },
      { position: 1, vector: vectorOf(0.5) },
      { position: 2, vector: vectorOf(0.5) },
    ]);

    await repository.replaceForItem(ref, [{ position: 0, vector: vectorOf(1) }]);

    expect(await embeddingsOf(ref.itemId)).toEqual([{ position: 0, first: 1 }]);
    expect(await embeddingsOf(other.itemId)).toEqual([{ position: 0, first: 2 }]);
  });

  it("stores a longest Item's Embeddings whole, and leaves no old passage when it runs again with fewer", async () => {
    const ref = await anItem(await aUser());
    // Position 0 for the title and description, then the passages.
    const run = (value: number, passages: number) =>
      repository.replaceForItem(
        ref,
        Array.from({ length: 1 + passages }, (_, position) => ({
          position,
          vector: vectorOf(value),
        })),
      );

    await run(1, 57);
    const first = await embeddingsOf(ref.itemId);
    await run(2, 3);

    expect(first).toHaveLength(58);
    expect(first.at(-1)).toEqual({ position: 57, first: 1 });
    expect(await embeddingsOf(ref.itemId)).toEqual([
      { position: 0, first: 2 },
      { position: 1, first: 2 },
      { position: 2, first: 2 },
      { position: 3, first: 2 },
    ]);
  });

  it("clears the Item's Embeddings when given none", async () => {
    const ref = await anItem(await aUser());
    await repository.replaceForItem(ref, [{ position: 0, vector: vectorOf(1) }]);

    expect(await repository.replaceForItem(ref, [])).toBe(true);

    expect(await embeddingsOf(ref.itemId)).toEqual([]);
  });

  it("keeps the old Embeddings when the new ones can't all be stored", async () => {
    const ref = await anItem(await aUser());
    await repository.replaceForItem(ref, [{ position: 0, vector: vectorOf(1) }]);

    // A vector too short for the column.
    await postgresErrorOf(
      repository.replaceForItem(ref, [
        { position: 0, vector: vectorOf(0.5) },
        { position: 1, vector: [0.5] },
      ]),
    );

    expect(await embeddingsOf(ref.itemId)).toEqual([{ position: 0, first: 1 }]);
  });

  it("stores nothing, and says so, for an Item that's gone or another User's", async () => {
    const userId = await aUser();
    const ref = await anItem(userId);
    const embeddings = [{ position: 0, vector: vectorOf(1) }];

    expect(await repository.replaceForItem({ itemId: randomUUID(), userId }, embeddings)).toBe(
      false,
    );
    expect(
      await repository.replaceForItem({ itemId: ref.itemId, userId: await aUser() }, embeddings),
    ).toBe(false);
    expect(await embeddingsOf(ref.itemId)).toEqual([]);
  });

  it("lets two runs for one Item take turns, ending with one run's Embeddings whole", async () => {
    const ref = await anItem(await aUser());
    const run = (value: number, howMany: number) =>
      repository.replaceForItem(
        ref,
        Array.from({ length: howMany }, (_, position) => ({ position, vector: vectorOf(value) })),
      );

    await Promise.all([run(1, 3), run(2, 2), run(1, 3), run(2, 2)]);

    const left = await embeddingsOf(ref.itemId);
    expect(left).toHaveLength(left[0]!.first === 1 ? 3 : 2);
    expect(new Set(left.map(({ first }) => first)).size).toBe(1);
  });
});

describe("DrizzleEmbeddingRepository.findUnembedded", () => {
  // Everything it picks, `limit` at a time, in the order it comes. The database is shared with
  // the other tests' Items, so each test looks only for its own.
  async function pickedInBatchesOf(limit: number): Promise<ItemRef[]> {
    const picked: ItemRef[] = [];
    for (;;) {
      const batch = await repository.findUnembedded({ after: picked.at(-1)?.itemId, limit });
      expect(batch.length).toBeLessThanOrEqual(limit);
      if (batch.length === 0) return picked;
      picked.push(...batch);
    }
  }

  async function itemWith(fields: Partial<typeof items.$inferInsert>): Promise<ItemRef> {
    const ref = await anItem(fields.userId ?? (await aUser()));
    await db.update(items).set(fields).where(eq(items.id, ref.itemId));
    return ref;
  }

  // Which of these Items it picks.
  async function pickedOf(refs: ItemRef[]): Promise<ItemRef[]> {
    const picked = new Set((await pickedInBatchesOf(100)).map(({ itemId }) => itemId));
    return refs.filter(({ itemId }) => picked.has(itemId));
  }

  it("picks every User's Ready Items that have a title, a description or Text, with their owner", async () => {
    const refs = [
      await itemWith({ title: "Agile" }),
      await itemWith({ description: "Two-week plans." }),
      await itemWith({ extractedText: "A sprint ends with a retrospective." }),
    ];

    const picked = await pickedInBatchesOf(100);

    expect(picked).toEqual(expect.arrayContaining(refs));
  });

  it("skips Processing and Failed Items", async () => {
    const refs = [
      await itemWith({ title: "Agile", status: "processing" }),
      await itemWith({ title: "Agile", status: "failed" }),
    ];

    expect(await pickedOf(refs)).toEqual([]);
  });

  it("skips an Item embedded with the current model, and picks one embedded only with another", async () => {
    const current = await itemWith({ title: "Agile" });
    await repository.replaceForItem(current, [{ position: 0, vector: vectorOf(1) }]);
    const passagesOnly = await itemWith({ extractedText: "A sprint." });
    await repository.replaceForItem(passagesOnly, [{ position: 1, vector: vectorOf(1) }]);
    const old = await itemWith({ title: "Agile" });
    await db.insert(itemEmbeddings).values({
      ...old,
      position: 0,
      model: "an-older-model",
      embedding: vectorOf(1),
    });

    expect(await pickedOf([current, passagesOnly, old])).toEqual([old]);
  });

  // JavaScript's whitespace, then characters that look blank but that it counts as words.
  it.each([
    ["no words", null],
    ["empty words", ""],
    ["spaces and line breaks", " \t\n\v\f\r "],
    ["Unicode spaces", "\u00a0\u1680\u2000\u2005\u200a\u2028\u2029\u202f\u205f\u3000\ufeff"],
    ["a zero-width space", "\u200b"],
    ["a next-line character", "\u0085"],
    ["a backslash", "\\"],
    ["a word between spaces", "\u00a0 agile \u3000"],
  ])("agrees with embeddingInputs on whether %s can be embedded", async (_case, words) => {
    const refs: ItemRef[] = [];
    const embeddable: ItemRef[] = [];
    for (const field of ["title", "description", "extractedText"] as const) {
      const ref = await itemWith({ [field]: words });
      refs.push(ref);
      const item = { title: null, description: null, text: null };
      const inputs = embeddingInputs({
        ...item,
        [field === "extractedText" ? "text" : field]: words,
      });
      if (inputs.length > 0) embeddable.push(ref);
    }

    expect(await pickedOf(refs)).toEqual(embeddable);
  });

  it("skips an Item whose Text has words only past the part that is embedded", async () => {
    const beyond = await itemWith({ extractedText: `${" ".repeat(100_000)}agile` });
    const within = await itemWith({ extractedText: `${" ".repeat(99_999)}agile` });

    expect(await pickedOf([beyond, within])).toEqual([within]);
  });

  it("gives each Item once, whatever the size of the batches", async () => {
    const userId = await aUser();
    const refs: ItemRef[] = [];
    for (let n = 0; n < 7; n += 1) refs.push(await itemWith({ userId, title: `Item ${n}` }));

    const picked = await pickedInBatchesOf(2);

    expect(picked).toEqual(expect.arrayContaining(refs));
    expect(new Set(picked.map(({ itemId }) => itemId)).size).toBe(picked.length);
  });
});

describe("the item_embeddings table", () => {
  it("deletes an Item's Embeddings with it", async () => {
    const ref = await anItem(await aUser());
    await repository.replaceForItem(ref, [{ position: 0, vector: vectorOf(1) }]);

    await db.delete(items).where(eq(items.id, ref.itemId));

    expect(await embeddingsOf(ref.itemId)).toEqual([]);
  });

  it("refuses an Embedding whose User isn't the Item's", async () => {
    const { itemId } = await anItem(await aUser());

    const error = await postgresErrorOf(
      db.insert(itemEmbeddings).values({
        itemId,
        userId: await aUser(),
        position: 0,
        model: EMBEDDING_MODEL,
        embedding: vectorOf(1),
      }),
    );

    expect(error).toMatchObject({
      code: "23503",
      constraint_name: "item_embeddings_item_id_user_id_items_fk",
    });
  });

  it("is indexed by User for exact comparison, with no approximate index", async () => {
    const rows = await db.execute<{ indexname: string; indexdef: string }>(
      sql`select indexname, indexdef from pg_indexes where tablename = 'item_embeddings' order by indexname`,
    );

    expect(rows.map((row) => row.indexname)).toEqual([
      "item_embeddings_item_id_position_pk",
      "item_embeddings_user_id_idx",
    ]);
    expect(rows.every((row) => row.indexdef.includes("USING btree"))).toBe(true);
  });
});
