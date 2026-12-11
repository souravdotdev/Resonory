import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import * as schema from "@resonory/db/schema";
import { createAuth, type AuthConfig, type AuthDeps } from "@/infrastructure/auth/createAuth";
import { BetterAuthSessionProvider } from "@/infrastructure/auth/BetterAuthSessionProvider";
import type { Database } from "@/infrastructure/database/Database";
import { createTestDatabase, type TestDatabase } from "../../support/testDatabase";

const config: AuthConfig = {
  secret: "a-test-secret-that-is-at-least-32-chars",
  baseURL: "http://localhost:4000",
  webOrigin: "http://localhost:3000",
  google: { clientId: "google-client-id", clientSecret: "google-client-secret" },
};

// Never reached: no test here gets as far as creating a Session.
const deps: AuthDeps = { admitSignIn: { execute: async () => {} } };

// API-key creation and resolution are the real `@better-auth/api-key` plugin reading and writing
// real rows, so they run against a throwaway database of their own (never the local dev one), with
// every migration applied. The property is also exercised at the unit level, with a fake Better
// Auth, by BetterAuthSessionProvider.test.ts. What createAuth answers before a table is touched is
// in tests/unit/infrastructure/auth/createAuth.test.ts.

// Signs a Session token exactly as Better Auth's cookie does: HMAC-SHA256 over the
// token with the auth secret, base64-encoded, appended as `<token>.<signature>`,
// then URI-encoded — so a directly-inserted `sessions` row can be presented as a
// real, valid Session cookie, the same as one a browser would hold after sign-in.
async function signedSessionCookie(token: string, secret: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signature = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(token));
  const base64Signature = btoa(String.fromCharCode(...new Uint8Array(signature)));
  return `better-auth.session_token=${encodeURIComponent(`${token}.${base64Signature}`)}`;
}

describe("createAuth, with a real database (API key auth)", () => {
  let testDatabase: TestDatabase;
  let db: Database;
  let auth: ReturnType<typeof createAuth>;

  beforeAll(async () => {
    testDatabase = await createTestDatabase();
    db = testDatabase.db;
    auth = createAuth(db, config, deps);
  });

  afterAll(async () => {
    await testDatabase.drop();
  });

  // A real signed-in User and Session, inserted directly (as the rows a real
  // Google sign-in would leave behind), bypassing the sign-in hook itself — this
  // suite is about API-key resolution, not sign-in decisions (those are
  // `signInHook.test.ts`'s job).
  async function seedSignedInUser() {
    const [user] = await db
      .insert(schema.users)
      .values({ name: "Sourav Sanjay", email: `${crypto.randomUUID()}@example.com` })
      .returning();
    if (user === undefined) throw new Error("insert returned no row");
    const token = `session-token-${crypto.randomUUID()}`;
    await db
      .insert(schema.sessions)
      .values({ userId: user.id, token, expiresAt: new Date(Date.now() + 60 * 60 * 1000) });
    const cookie = await signedSessionCookie(token, config.secret);
    return { user, cookie };
  }

  it("creates no API key as a side effect of a Session existing (no auto-issuance)", async () => {
    const { user } = await seedSignedInUser();

    const keys = await db
      .select()
      .from(schema.apiKeys)
      .where(eq(schema.apiKeys.referenceId, user.id));

    expect(keys).toEqual([]);
  });

  it("resolves the same signed-in User from a created API key as it does from its own Session cookie", async () => {
    const { user, cookie } = await seedSignedInUser();

    const viaCookie = await auth.api.getSession({ headers: new Headers({ cookie }) });
    expect(viaCookie?.user.id).toBe(user.id);

    const created = await auth.api.createApiKey({ headers: new Headers({ cookie }), body: {} });

    const viaApiKey = await auth.api.getSession({
      headers: new Headers({ "x-api-key": created.key }),
    });
    expect(viaApiKey?.user.id).toBe(user.id);
    expect(viaApiKey?.user.email).toBe(user.email);
  });

  it("prefixes a created key's raw value with resk_", async () => {
    const { cookie } = await seedSignedInUser();
    const created = await auth.api.createApiKey({ headers: new Headers({ cookie }), body: {} });

    expect(created.key.startsWith("resk_")).toBe(true);
  });

  it("never re-exposes a created key's raw value from a later get or list call", async () => {
    const { cookie } = await seedSignedInUser();
    const created = await auth.api.createApiKey({ headers: new Headers({ cookie }), body: {} });
    expect(created.key).toEqual(expect.any(String));

    const fetched = await auth.api.getApiKey({
      headers: new Headers({ cookie }),
      query: { id: created.id },
    });
    const listed = await auth.api.listApiKeys({ headers: new Headers({ cookie }) });

    expect(fetched).not.toHaveProperty("key");
    expect(listed.apiKeys.length).toBeGreaterThan(0);
    for (const key of listed.apiKeys) expect(key).not.toHaveProperty("key");
  });

  it("resolves no User for a missing or empty API key header, and reports an unknown key as invalid", async () => {
    const provider = new BetterAuthSessionProvider(auth);

    await expect(provider.resolve(new Headers())).resolves.toEqual({ kind: "none" });
    await expect(provider.resolve(new Headers({ "x-api-key": "" }))).resolves.toEqual({
      kind: "none",
    });
    await expect(
      provider.resolve(new Headers({ "x-api-key": "not-a-real-key-at-all" })),
    ).resolves.toEqual({ kind: "key-refused", code: "API_KEY_INVALID" });
  });

  it("reports a deleted key as invalid", async () => {
    const { cookie } = await seedSignedInUser();
    const created = await auth.api.createApiKey({ headers: new Headers({ cookie }), body: {} });
    await db.delete(schema.apiKeys).where(eq(schema.apiKeys.id, created.id));

    const resolved = await new BetterAuthSessionProvider(auth).resolve(
      new Headers({ "x-api-key": created.key }),
    );

    expect(resolved).toEqual({ kind: "key-refused", code: "API_KEY_INVALID" });
  });

  it("does not cap a key at 10 requests a day", async () => {
    const { cookie } = await seedSignedInUser();
    const created = await auth.api.createApiKey({ headers: new Headers({ cookie }), body: {} });

    for (let request = 1; request <= 12; request++) {
      const session = await auth.api.getSession({
        headers: new Headers({ "x-api-key": created.key }),
      });
      expect(session, `request ${request}`).not.toBeNull();
    }
  });

  it("expires a created key a year after it was made", async () => {
    const { cookie } = await seedSignedInUser();
    const before = Date.now();
    const created = await auth.api.createApiKey({ headers: new Headers({ cookie }), body: {} });

    const year = 365 * 24 * 60 * 60 * 1000;
    const expiresAt = created.expiresAt?.getTime();
    expect(expiresAt).toBeGreaterThanOrEqual(before + year);
    expect(expiresAt).toBeLessThanOrEqual(Date.now() + year);
  });

  it("ignores an expiry the caller asks for", async () => {
    const { cookie } = await seedSignedInUser();

    await expect(
      auth.api.createApiKey({
        headers: new Headers({ cookie }),
        body: { expiresIn: 60 * 60 * 24 * 400 },
      }),
    ).rejects.toThrow();
  });

  it("reports a key as expired once it has expired", async () => {
    const { cookie } = await seedSignedInUser();
    const created = await auth.api.createApiKey({ headers: new Headers({ cookie }), body: {} });
    await db
      .update(schema.apiKeys)
      .set({ expiresAt: new Date(Date.now() - 1000) })
      .where(eq(schema.apiKeys.id, created.id));

    const resolved = await new BetterAuthSessionProvider(auth).resolve(
      new Headers({ "x-api-key": created.key }),
    );

    expect(resolved).toEqual({ kind: "key-refused", code: "API_KEY_EXPIRED" });
  });

  it("refuses an expired key as expired once, then deletes it: invalid after, and the slot is free", async () => {
    // The api-key plugin deletes an expired key on the first request that meets it (Auth ADR 0002).
    const { user, cookie } = await seedSignedInUser();
    const created = await auth.api.createApiKey({ headers: new Headers({ cookie }), body: {} });
    await db
      .update(schema.apiKeys)
      .set({ expiresAt: new Date(Date.now() - 1000) })
      .where(eq(schema.apiKeys.id, created.id));
    const headers = new Headers({ "x-api-key": created.key });
    const sessions = new BetterAuthSessionProvider(auth);

    expect(await sessions.resolve(headers)).toEqual({
      kind: "key-refused",
      code: "API_KEY_EXPIRED",
    });
    expect(await sessions.resolve(headers)).toEqual({
      kind: "key-refused",
      code: "API_KEY_INVALID",
    });
    const left = await db
      .select()
      .from(schema.apiKeys)
      .where(eq(schema.apiKeys.referenceId, user.id));
    expect(left).toEqual([]);
  });

  it("gives a created key only the create-Items permission", async () => {
    const { cookie } = await seedSignedInUser();
    const created = await auth.api.createApiKey({ headers: new Headers({ cookie }), body: {} });

    expect(created.permissions).toEqual({ items: ["create"] });
  });
});
