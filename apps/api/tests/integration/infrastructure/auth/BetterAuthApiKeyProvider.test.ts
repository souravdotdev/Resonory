import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import * as schema from "@resonory/db/schema";
import { ConflictError } from "@/domain/errors";
import { BetterAuthApiKeyProvider } from "@/infrastructure/auth/BetterAuthApiKeyProvider";
import { BetterAuthSessionProvider } from "@/infrastructure/auth/BetterAuthSessionProvider";
import { createAuth, type AuthConfig, type AuthDeps } from "@/infrastructure/auth/createAuth";
import type { Database } from "@/infrastructure/database/Database";
import { createTestDatabase, type TestDatabase } from "../../support/testDatabase";

const config: AuthConfig = {
  secret: "a-test-secret-that-is-at-least-32-chars",
  baseURL: "http://localhost:4000",
  webOrigin: "http://localhost:3000",
  google: { clientId: "google-client-id", clientSecret: "google-client-secret" },
};
const deps: AuthDeps = { admitSignIn: { execute: async () => {} } };

// The adapter creates keys through the real api-key plugin with no request (a body only), which is
// what lets the server set fields a browser may not, and reads and deletes the plugin's own rows.
// Fakes can't show either, so this runs against a throwaway database with every migration applied.
describe("BetterAuthApiKeyProvider, with a real database", () => {
  let testDatabase: TestDatabase;
  let db: Database;
  let auth: ReturnType<typeof createAuth>;
  let provider: BetterAuthApiKeyProvider;

  beforeAll(async () => {
    testDatabase = await createTestDatabase();
    db = testDatabase.db;
    auth = createAuth(db, config, deps);
    provider = new BetterAuthApiKeyProvider(auth, db);
  });

  afterAll(async () => {
    await testDatabase.drop();
  });

  async function seedUser() {
    const [user] = await db
      .insert(schema.users)
      .values({ name: "Sourav Sanjay", email: `${crypto.randomUUID()}@example.com` })
      .returning();
    if (user === undefined) throw new Error("insert returned no row");
    return user;
  }

  it("creates a key that expires a year on and works as that User's key", async () => {
    const user = await seedUser();
    const before = Date.now();

    const created = await provider.create(user.id);

    const year = 365 * 24 * 60 * 60 * 1000;
    expect(created.key.startsWith("resk_")).toBe(true);
    expect(created.expiresAt?.getTime()).toBeGreaterThanOrEqual(before + year);
    expect(created.expiresAt?.getTime()).toBeLessThanOrEqual(Date.now() + year);
    const resolved = await new BetterAuthSessionProvider(auth).resolve(
      new Headers({ "x-api-key": created.key }),
    );
    expect(resolved).toMatchObject({ id: user.id });
  });

  it("leaves one key when two creates for the same User race, the loser a ConflictError", async () => {
    const user = await seedUser();

    const results = await Promise.allSettled([provider.create(user.id), provider.create(user.id)]);

    const rejected = results.filter((r): r is PromiseRejectedResult => r.status === "rejected");
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    expect(rejected).toHaveLength(1);
    expect(rejected[0]?.reason).toBeInstanceOf(ConflictError);
    expect(await provider.listForUser(user.id)).toHaveLength(1);
  });

  it("gives the key only the create-Items permission", async () => {
    const user = await seedUser();

    const created = await provider.create(user.id);

    const [stored] = await db
      .select()
      .from(schema.apiKeys)
      .where(eq(schema.apiKeys.id, created.id));
    expect(JSON.parse(stored?.permissions ?? "null")).toEqual({ items: ["create"] });
  });

  it("reports the scopes of the key a request carries, as the one it was made with", async () => {
    const user = await seedUser();
    const created = await provider.create(user.id);

    const scopes = await provider.scopesOfRequestKey(new Headers({ "x-api-key": created.key }));

    expect(scopes).toEqual(["items:create"]);
  });

  it("reports the scopes a key was narrowed to, none when it has no permissions", async () => {
    const user = await seedUser();
    const created = await provider.create(user.id);
    await db
      .update(schema.apiKeys)
      .set({ permissions: JSON.stringify({ items: ["create", "delete"], tags: ["read"] }) })
      .where(eq(schema.apiKeys.id, created.id));
    const headers = new Headers({ "x-api-key": created.key });

    await expect(provider.scopesOfRequestKey(headers)).resolves.toEqual([
      "items:create",
      "items:delete",
      "tags:read",
    ]);

    await db
      .update(schema.apiKeys)
      .set({ permissions: null })
      .where(eq(schema.apiKeys.id, created.id));
    await expect(provider.scopesOfRequestKey(headers)).resolves.toEqual([]);
  });

  it("reports no scopes for a request without a usable key", async () => {
    await expect(provider.scopesOfRequestKey(new Headers())).resolves.toEqual([]);
    await expect(
      provider.scopesOfRequestKey(new Headers({ "x-api-key": "resk_made_up" })),
    ).resolves.toEqual([]);
  });

  it("lists only the User's own key, without the secret", async () => {
    const user = await seedUser();
    const other = await seedUser();
    const created = await provider.create(user.id);
    await provider.create(other.id);

    const listed = await provider.listForUser(user.id);

    expect(listed).toHaveLength(1);
    expect(listed[0]).toMatchObject({ id: created.id, start: created.start });
    expect(listed[0]?.expiresAt).toEqual(created.expiresAt);
    expect(listed[0]).not.toHaveProperty("key");
  });

  it("lists nothing for a User with no key", async () => {
    const user = await seedUser();

    await expect(provider.listForUser(user.id)).resolves.toEqual([]);
  });

  it("revokes by deleting the key, so it stops resolving at once", async () => {
    const user = await seedUser();
    const created = await provider.create(user.id);

    await expect(provider.revoke(user.id, created.id)).resolves.toBe(true);

    await expect(provider.listForUser(user.id)).resolves.toEqual([]);
    const resolved = await new BetterAuthSessionProvider(auth).resolve(
      new Headers({ "x-api-key": created.key }),
    );
    // A deleted key is unknown to the library, so it is refused as invalid, never as expired.
    expect(resolved).toEqual({ keyFailure: "invalid" });
  });

  it("will not revoke another User's key", async () => {
    const owner = await seedUser();
    const intruder = await seedUser();
    const created = await provider.create(owner.id);

    await expect(provider.revoke(intruder.id, created.id)).resolves.toBe(false);

    expect(await provider.listForUser(owner.id)).toHaveLength(1);
  });

  it("is false for a key id that does not exist or is not a UUID", async () => {
    const user = await seedUser();

    await expect(provider.revoke(user.id, crypto.randomUUID())).resolves.toBe(false);
    await expect(provider.revoke(user.id, "not-a-uuid")).resolves.toBe(false);
  });
});
