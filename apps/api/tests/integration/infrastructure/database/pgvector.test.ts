import { afterAll, beforeAll, expect, it } from "vitest";
import { sql } from "drizzle-orm";
import { createTestDatabase, type TestDatabase } from "../../support/testDatabase";

let testDatabase: TestDatabase;

beforeAll(async () => {
  testDatabase = await createTestDatabase();
});

afterAll(async () => {
  await testDatabase?.drop();
});

it("stores vectors and orders them by cosine distance", async () => {
  const { db } = testDatabase;
  await db.execute(sql`CREATE EXTENSION IF NOT EXISTS vector`);
  await db.execute(sql`CREATE TABLE points (name text, embedding vector(3))`);
  await db.execute(sql`
    INSERT INTO points VALUES
      ('opposite', '[-1,0,0]'),
      ('same direction', '[2,0,0]'),
      ('right angle', '[0,1,0]')
  `);

  const rows = await db.execute(sql`
    SELECT name, embedding <=> '[1,0,0]' AS distance FROM points ORDER BY distance
  `);

  expect([...rows]).toEqual([
    { name: "same direction", distance: 0 },
    { name: "right angle", distance: 1 },
    { name: "opposite", distance: 2 },
  ]);
});
