import "reflect-metadata";
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  EMBEDDING_DIMENSIONS,
  EMBEDDING_MODEL,
  itemEmbeddings,
  items,
  users,
} from "@resonory/db/schema";
import { RepositoryError } from "@/domain/errors";
import type { Database } from "@/infrastructure/database/Database";
import { DrizzleEmbeddingRepository } from "@/infrastructure/repositories/DrizzleEmbeddingRepository";
import { createTestDatabase, type TestDatabase } from "../../support/testDatabase";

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

// A vector as long as the model's, starting with these numbers, the rest zero.
const vectorOf = (...numbers: number[]) => [
  ...numbers,
  ...Array.from({ length: EMBEDDING_DIMENSIONS - numbers.length }, () => 0),
];

// What every test searches for. Against it, a vector's score is its first number over its length.
const SEARCH = vectorOf(1);
const SAME = vectorOf(2); // 1
const CLOSE = vectorOf(4, 3); // 0.8
const NEAR = vectorOf(3, 4); // 0.6
const HALF = vectorOf(1, 1, 1, 1); // exactly 0.5
const BELOW_HALF = vectorOf(1, 1, 1, 1, 1); // about 0.447
const OPPOSITE = vectorOf(-1); // -1

// A Ready Item with an Embedding for each vector, by position.
async function anItem(
  userId: string,
  vectors: number[][],
  { id, model = EMBEDDING_MODEL }: { id?: string; model?: string } = {},
): Promise<string> {
  const [item] = await db
    .insert(items)
    .values({ id, userId, sourceUrl: "https://example.com/post", status: "ready", type: "article" })
    .returning({ id: items.id });
  const itemId = item!.id;
  if (vectors.length > 0) {
    await db
      .insert(itemEmbeddings)
      .values(
        vectors.map((embedding, position) => ({ itemId, userId, position, model, embedding })),
      );
  }
  return itemId;
}

const closestTo = (userId: string, overrides: { minScore?: number; limit?: number } = {}) =>
  repository.findClosestItemIds({
    userId,
    vector: SEARCH,
    minScore: 0.5,
    limit: 20,
    ...overrides,
  });

describe("DrizzleEmbeddingRepository.findClosestItemIds", () => {
  it("finds the User's Items closest first, whatever order they were saved in", async () => {
    const userId = await aUser();
    const near = await anItem(userId, [NEAR]);
    const same = await anItem(userId, [SAME]);
    const close = await anItem(userId, [CLOSE]);

    expect(await closestTo(userId)).toEqual([same, close, near]);
  });

  it("returns an Item with several Embeddings once, scored by its closest", async () => {
    const userId = await aUser();
    const close = await anItem(userId, [CLOSE]);
    const several = await anItem(userId, [OPPOSITE, NEAR, SAME, CLOSE]);
    const near = await anItem(userId, [NEAR, NEAR]);

    expect(await closestTo(userId)).toEqual([several, close, near]);
  });

  it("includes an Item exactly at the minimum score and leaves out those below it", async () => {
    const userId = await aUser();
    const half = await anItem(userId, [HALF]);
    await anItem(userId, [BELOW_HALF]);
    await anItem(userId, [OPPOSITE]);

    expect(await closestTo(userId, { minScore: 0.5 })).toEqual([half]);
    expect(await closestTo(userId, { minScore: 0.51 })).toEqual([]);
  });

  it("returns at most `limit` Items, the closest ones, counting Items and not Embeddings", async () => {
    const userId = await aUser();
    await anItem(userId, [NEAR]);
    const close = await anItem(userId, [CLOSE]);
    const same = await anItem(userId, [SAME, SAME, SAME]);

    expect(await closestTo(userId, { limit: 2 })).toEqual([same, close]);
  });

  it("orders Items with the same score by id, so a search always answers the same", async () => {
    const userId = await aUser();
    const [first, second, third] = [randomUUID(), randomUUID(), randomUUID()].sort();
    await anItem(userId, [CLOSE], { id: third });
    await anItem(userId, [CLOSE], { id: first });
    await anItem(userId, [CLOSE], { id: second });

    expect(await closestTo(userId)).toEqual([first, second, third]);
  });

  it("never finds another User's Items", async () => {
    const userId = await aUser();
    const own = await anItem(userId, [NEAR]);
    await anItem(await aUser(), [SAME]);

    expect(await closestTo(userId)).toEqual([own]);
  });

  it("ignores Embeddings from another model", async () => {
    const userId = await aUser();
    await anItem(userId, [SAME], { model: "another-model" });

    expect(await closestTo(userId)).toEqual([]);
  });

  it("finds nothing for an Item with no Embeddings", async () => {
    const userId = await aUser();
    await anItem(userId, []);

    expect(await closestTo(userId)).toEqual([]);
  });

  // An all-zero vector points nowhere: its score is NaN, which Postgres sorts above every number.
  it("leaves out an Item whose vector has no direction", async () => {
    const userId = await aUser();
    await anItem(userId, [vectorOf(0)]);

    expect(await closestTo(userId)).toEqual([]);
  });

  it("fails without the search's vector in the error, which ends up in the logs", async () => {
    const userId = await aUser();
    await anItem(userId, [SAME]);

    // Too short to compare with a stored vector, so the query fails.
    const error = await repository
      .findClosestItemIds({ userId, vector: [0.123456], minScore: 0.5, limit: 20 })
      .catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(RepositoryError);
    expect((error as Error).cause).toBeUndefined();
    expect(`${(error as Error).message}${(error as Error).stack}`).not.toContain("0.123456");
  });
});
