import "reflect-metadata";
import { describe, expect, it, vi } from "vitest";
import { APIError } from "better-auth/api";
import {
  BetterAuthSessionProvider,
  type SessionApi,
  type SessionUser,
} from "@/infrastructure/auth/BetterAuthSessionProvider";

// The User as Better Auth's get-session returns them, read from the users row.
const sessionUser = (overrides: Partial<SessionUser> = {}): SessionUser => ({
  id: "user-1",
  name: "Sourav Sanjay",
  email: "sourav@example.com",
  emailVerified: true,
  image: "https://lh3.googleusercontent.com/a/avatar",
  createdAt: new Date("2026-04-01T00:00:00.000Z"),
  updatedAt: new Date("2026-04-02T00:00:00.000Z"),
  deletedAt: null,
  ...overrides,
});

// A fake Better Auth instance: only the server API's get-session.
const authReturning = (
  session: { user: SessionUser; session?: { id: string } } | null,
): { api: SessionApi } => ({
  api: {
    getSession: vi.fn(async () =>
      session === null ? null : { session: { id: "session-1" }, ...session },
    ),
  },
});

const headers = new Headers({ cookie: "better-auth.session_token=abc" });

describe("BetterAuthSessionProvider", () => {
  it("asks Better Auth for the Session of the request's headers", async () => {
    const auth = authReturning(null);

    await new BetterAuthSessionProvider(auth).resolve(headers);

    expect(auth.api.getSession).toHaveBeenCalledWith({ headers });
  });

  it("is null when Better Auth finds no valid Session", async () => {
    await expect(
      new BetterAuthSessionProvider(authReturning(null)).resolve(headers),
    ).resolves.toEqual({ kind: "none" });
  });

  it("is the Session's User as the domain User", async () => {
    const provider = new BetterAuthSessionProvider(authReturning({ user: sessionUser() }));

    await expect(provider.resolve(headers)).resolves.toEqual({
      kind: "signed-in",
      user: {
        id: "user-1",
        name: "Sourav Sanjay",
        email: "sourav@example.com",
        profileImg: "https://lh3.googleusercontent.com/a/avatar",
        deletedAt: null,
        createdAt: new Date("2026-04-01T00:00:00.000Z"),
      },
      apiKeyId: null,
    });
  });

  it("names the API key that authenticated the request, so a scope check need not verify again", async () => {
    const keyHeaders = new Headers({ "x-api-key": "resk_valid" });
    const provider = new BetterAuthSessionProvider(
      authReturning({
        user: sessionUser(),
        session: { id: "0d9f8a52-1b0e-4b5e-9a57-2f6a3a3f6c11" },
      }),
    );

    await expect(provider.resolve(keyHeaders)).resolves.toMatchObject({
      kind: "signed-in",
      apiKeyId: "0d9f8a52-1b0e-4b5e-9a57-2f6a3a3f6c11",
    });
  });

  // Unlike a missing/malformed Session cookie, a present-but-bad API key header makes Better
  // Auth's getSession *throw* an APIError (spec #144) rather than answer null. The provider
  // reports why the key failed (spec #303) so the API can tell the User, instead of a plain null.
  const authThrowing = (error: unknown): { api: SessionApi } => ({
    api: {
      getSession: vi.fn(async () => {
        throw error;
      }),
    },
  });

  it.each([
    ["an invalid key", "INVALID_API_KEY", "API_KEY_INVALID"],
    ["a disabled key", "KEY_DISABLED", "API_KEY_INVALID"],
    ["an expired key", "KEY_EXPIRED", "API_KEY_EXPIRED"],
  ] as const)("reports %s as the %s failure, not a throw", async (_name, code, failure) => {
    const auth = authThrowing(new APIError("UNAUTHORIZED", { message: "x", code }));

    await expect(new BetterAuthSessionProvider(auth).resolve(headers)).resolves.toEqual({
      kind: "key-refused",
      code: failure,
    });
  });

  it("is no Session, not a key failure, for another Better Auth error such as a rate limit", async () => {
    const auth = authThrowing(
      new APIError("TOO_MANY_REQUESTS", { message: "x", code: "RATE_LIMITED" }),
    );

    await expect(new BetterAuthSessionProvider(auth).resolve(headers)).resolves.toEqual({
      kind: "none",
    });
  });

  it("still throws an error that isn't Better Auth's own APIError", async () => {
    const auth: { api: SessionApi } = {
      api: {
        getSession: vi.fn(async () => {
          throw new Error("the database is unreachable");
        }),
      },
    };

    await expect(new BetterAuthSessionProvider(auth).resolve(headers)).rejects.toThrow(
      "the database is unreachable",
    );
  });

  it("carries a deleted User's deletion time, and a missing avatar as null", async () => {
    const deletedAt = new Date("2026-05-01T00:00:00.000Z");
    const provider = new BetterAuthSessionProvider(
      authReturning({ user: sessionUser({ image: undefined, deletedAt }) }),
    );

    await expect(provider.resolve(headers)).resolves.toMatchObject({
      user: { profileImg: null, deletedAt },
    });
  });
});
