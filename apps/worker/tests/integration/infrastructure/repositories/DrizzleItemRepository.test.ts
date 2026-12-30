import "reflect-metadata";
import { randomUUID } from "node:crypto";
import { eq, sql } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { items, users } from "@resonory/db/schema";
import { TAGGING_TEXT_LENGTH } from "@/domain/entities/Item";
import type { Database } from "@/infrastructure/database/Database";
import { DrizzleItemRepository } from "@/infrastructure/repositories/DrizzleItemRepository";
import { createTestDatabase, type TestDatabase } from "../../support/testDatabase";

let testDatabase: TestDatabase;
let db: Database;
let repository: DrizzleItemRepository;

beforeAll(async () => {
  testDatabase = await createTestDatabase();
  db = testDatabase.db;
  repository = new DrizzleItemRepository(db);
});

afterAll(async () => {
  await testDatabase?.drop();
});

async function aUser(): Promise<string> {
  const id = randomUUID();
  await db.insert(users).values({ id, name: "A User", email: `${id}@example.com` });
  return id;
}

async function anItem(userId: string, fields: Partial<typeof items.$inferInsert> = {}) {
  const [item] = await db
    .insert(items)
    .values({
      userId,
      sourceUrl: "https://example.com/post",
      status: "ready",
      type: "link",
      ...fields,
    })
    .returning({ id: items.id });
  return item!.id;
}

describe("the worker's DrizzleItemRepository against Postgres", () => {
  describe("findTaggable", () => {
    it("reads the Item's title, description, Source URL, Item type and Text", async () => {
      const userId = await aUser();
      const itemId = await anItem(userId, {
        type: "article",
        title: "How Postgres row locks work",
        description: "A tour of FOR UPDATE.",
        extractedText: "Row-level locks come in four strengths.",
      });

      expect(await repository.findTaggable({ itemId, userId })).toEqual({
        title: "How Postgres row locks work",
        description: "A tour of FOR UPDATE.",
        sourceUrl: "https://example.com/post",
        type: "article",
        text: "Row-level locks come in four strengths.",
      });
    });

    it("reads only the start of a long Text", async () => {
      const userId = await aUser();
      const start = "é".repeat(TAGGING_TEXT_LENGTH);
      const itemId = await anItem(userId, { extractedText: `${start}and the rest` });

      expect((await repository.findTaggable({ itemId, userId }))?.text).toBe(start);
    });

    it("reads an Item without Text, title or description as nulls", async () => {
      const userId = await aUser();
      const itemId = await anItem(userId, { type: "image" });

      expect(await repository.findTaggable({ itemId, userId })).toMatchObject({
        title: null,
        description: null,
        text: null,
      });
    });

    it("finds nothing for another User's Item, or one that doesn't exist", async () => {
      const userId = await aUser();
      const itemId = await anItem(userId);

      expect(await repository.findTaggable({ itemId, userId: await aUser() })).toBeNull();
      expect(await repository.findTaggable({ itemId: randomUUID(), userId })).toBeNull();
    });
  });

  describe("findEmbeddable", () => {
    it("reads the Item's title, description and Text, and nothing else", async () => {
      const userId = await aUser();
      const itemId = await anItem(userId, {
        title: "How Postgres row locks work",
        description: "A tour of FOR UPDATE.",
        extractedText: "Row-level locks come in four strengths.",
      });

      expect(await repository.findEmbeddable({ itemId, userId })).toEqual({
        title: "How Postgres row locks work",
        description: "A tour of FOR UPDATE.",
        text: "Row-level locks come in four strengths.",
      });
    });

    it("reads an Item without title, description or Text as nulls", async () => {
      const userId = await aUser();
      const itemId = await anItem(userId, { type: "image" });

      expect(await repository.findEmbeddable({ itemId, userId })).toEqual({
        title: null,
        description: null,
        text: null,
      });
    });

    // Postgres counts whole characters where JavaScript counts an emoji as two.
    it.each([
      ["letters", "é"],
      ["emoji", "😀"],
    ])("reads only the first 100,000 characters of a longer Text, in %s", async (_case, char) => {
      const userId = await aUser();
      const start = char.repeat(100_000);
      const exact = await anItem(userId, { extractedText: start });
      const longer = await anItem(userId, { extractedText: `${start}${char}and the rest` });

      // Compared outside `expect`, which would print 100,000 characters on a failure.
      const texts = await Promise.all(
        [exact, longer].map(
          async (itemId) => (await repository.findEmbeddable({ itemId, userId }))?.text,
        ),
      );
      expect(texts.map((text) => text === start)).toEqual([true, true]);
    });

    it("finds nothing for another User's Item, or one that doesn't exist", async () => {
      const userId = await aUser();
      const itemId = await anItem(userId);

      expect(await repository.findEmbeddable({ itemId, userId: await aUser() })).toBeNull();
      expect(await repository.findEmbeddable({ itemId: randomUUID(), userId })).toBeNull();
    });
  });

  describe("findProcessingBefore", () => {
    const MINUTE = 60_000;
    const minutesAgo = (minutes: number) => new Date(Date.now() - minutes * MINUTE);

    it("finds every User's Items still Processing that were saved before the cutoff, oldest first", async () => {
      const [first, second] = [await aUser(), await aUser()];
      const newest = await anItem(first, {
        status: "processing",
        type: null,
        createdAt: minutesAgo(21),
      });
      const oldest = await anItem(second, {
        status: "processing",
        type: null,
        createdAt: minutesAgo(40),
      });
      // Not stuck: too recent, or already finished.
      await anItem(first, { status: "processing", type: null, createdAt: minutesAgo(2) });
      await anItem(first, { status: "ready", type: "article", createdAt: minutesAgo(30) });
      await anItem(first, { status: "failed", type: "link", createdAt: minutesAgo(30) });

      const found = (await repository.findProcessingBefore(minutesAgo(20), 500)).filter(
        (item) => item.userId === first || item.userId === second,
      );

      expect(found.map((item) => item.id)).toEqual([oldest, newest]);
      expect(found[0]).toEqual({
        id: oldest,
        userId: second,
        sourceUrl: "https://example.com/post",
        type: null,
        status: "processing",
      });
    });

    it("finds at most `limit` Items, the oldest first, so the rest wait for the next sweep", async () => {
      // Older than anything another test saves, so these are the oldest in the table.
      const userId = await aUser();
      const [oldest, older, old] = [
        await anItem(userId, { status: "processing", type: null, createdAt: minutesAgo(9000) }),
        await anItem(userId, { status: "processing", type: null, createdAt: minutesAgo(8000) }),
        await anItem(userId, { status: "processing", type: null, createdAt: minutesAgo(7000) }),
      ];

      const found = await repository.findProcessingBefore(minutesAgo(6000), 2);

      expect(found.map((item) => item.id)).toEqual([oldest, older]);
      expect(found.map((item) => item.id)).not.toContain(old);
    });
  });

  describe("the sweep's index", () => {
    it("is a partial index on created_at, holding only Items still Processing", async () => {
      const rows = await db.execute<{ indexdef: string }>(
        sql`SELECT indexdef FROM pg_indexes WHERE tablename = 'items' AND indexname = 'items_processing_created_at_idx'`,
      );

      expect(rows).toHaveLength(1);
      expect(rows[0]?.indexdef).toMatch(/\(created_at\) WHERE \(status = 'processing'/);
    });
  });

  describe("markFailedIfProcessing", () => {
    it("marks a Processing Item Failed with the given Item type", async () => {
      const userId = await aUser();
      const itemId = await anItem(userId, { status: "processing", type: null });

      const changed = await repository.markFailedIfProcessing({ itemId, userId }, "link");

      expect(changed).toBe(true);
      const [row] = await db.select().from(items).where(eq(items.id, itemId));
      expect(row).toMatchObject({ status: "failed", type: "link" });
    });

    it("keeps an Item type the Item already has", async () => {
      const userId = await aUser();
      const itemId = await anItem(userId, { status: "processing", type: "video" });

      await repository.markFailedIfProcessing({ itemId, userId }, "video");

      const [row] = await db.select().from(items).where(eq(items.id, itemId));
      expect(row).toMatchObject({ status: "failed", type: "video" });
    });

    it.each(["ready", "failed"] as const)(
      "leaves a %s Item untouched and says so",
      async (status) => {
        const userId = await aUser();
        const itemId = await anItem(userId, {
          status,
          type: "article",
          title: "Already finished",
        });

        const changed = await repository.markFailedIfProcessing({ itemId, userId }, "link");

        expect(changed).toBe(false);
        const [row] = await db.select().from(items).where(eq(items.id, itemId));
        expect(row).toMatchObject({ status, type: "article", title: "Already finished" });
      },
    );

    it("never touches another User's Item, or one that doesn't exist", async () => {
      const userId = await aUser();
      const itemId = await anItem(userId, { status: "processing", type: null });

      expect(
        await repository.markFailedIfProcessing({ itemId, userId: await aUser() }, "link"),
      ).toBe(false);
      expect(
        await repository.markFailedIfProcessing({ itemId: randomUUID(), userId }, "link"),
      ).toBe(false);
      const [row] = await db.select().from(items).where(eq(items.id, itemId));
      expect(row).toMatchObject({ status: "processing", type: null });
    });
  });

  describe("markReady", () => {
    const ready = {
      type: "article",
      metadata: { title: "A title", description: "A description" },
      thumbnailKey: "user/item.webp",
      text: "Some Text",
    } as const;

    it("marks an existing Item Ready and says it did", async () => {
      const userId = await aUser();
      const itemId = await anItem(userId, { status: "processing", type: null });

      const updated = await repository.markReady({ itemId, userId }, ready);

      expect(updated).toBe(true);
      const [row] = await db.select().from(items).where(eq(items.id, itemId));
      expect(row).toMatchObject({
        status: "ready",
        type: "article",
        title: "A title",
        description: "A description",
        thumbnailKey: "user/item.webp",
        extractedText: "Some Text",
      });
    });

    // The Item was deleted mid-Processing, so Processing can clean up what it uploaded.
    it("says it updated nothing for an Item that doesn't exist, or isn't the User's", async () => {
      const userId = await aUser();
      const itemId = await anItem(userId, { status: "processing", type: null });

      expect(await repository.markReady({ itemId: randomUUID(), userId }, ready)).toBe(false);
      expect(await repository.markReady({ itemId, userId: await aUser() }, ready)).toBe(false);
      const [row] = await db.select().from(items).where(eq(items.id, itemId));
      expect(row).toMatchObject({ status: "processing", type: null });
    });
  });
});
