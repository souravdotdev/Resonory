import "reflect-metadata";
import { describe, expect, it, vi } from "vitest";
import { ResolveSignedInUserUseCase } from "@/application/use-cases/auth/ResolveSignedInUserUseCase";
import type { User } from "@/domain/entities/User";
import { UnauthorizedError } from "@/domain/errors";
import type { ISessionProvider, SessionResolution } from "@/domain/providers/ISessionProvider";

// An active User; each test overrides only what it's about.
const user = (overrides: Partial<User> = {}): User => ({
  id: "user-1",
  name: "Sourav Sanjay",
  email: "sourav@example.com",
  profileImg: null,
  deletedAt: null,
  createdAt: new Date("2026-04-01T00:00:00.000Z"),
  ...overrides,
});

const signedIn = (found: User, apiKeyId: string | null = null): SessionResolution => ({
  kind: "signed-in",
  user: found,
  apiKeyId,
});
const none: SessionResolution = { kind: "none" };

const sessionsReturning = (found: SessionResolution): ISessionProvider => ({
  resolve: vi.fn(async () => found),
});

const headers = new Headers({ cookie: "better-auth.session_token=abc" });

describe("ResolveSignedInUserUseCase", () => {
  it("is the Session's User when they're active", async () => {
    const active = user();
    const sessions = sessionsReturning(signedIn(active));

    await expect(new ResolveSignedInUserUseCase(sessions).execute({ headers })).resolves.toEqual({
      user: active,
      apiKeyId: null,
    });
    expect(sessions.resolve).toHaveBeenCalledWith(headers);
  });

  it("says which API key signed the request in, when one did", async () => {
    const sessions = sessionsReturning(signedIn(user(), "key-1"));

    await expect(
      new ResolveSignedInUserUseCase(sessions).execute({ headers }),
    ).resolves.toMatchObject({ apiKeyId: "key-1" });
  });

  it("refuses a request that carries no valid Session", async () => {
    const useCase = new ResolveSignedInUserUseCase(sessionsReturning(none));

    await expect(useCase.execute({ headers })).rejects.toBeInstanceOf(UnauthorizedError);
  });

  it("refuses a Session that belongs to a deleted User", async () => {
    const deleted = user({ deletedAt: new Date("2026-05-01T00:00:00.000Z") });
    const useCase = new ResolveSignedInUserUseCase(sessionsReturning(signedIn(deleted)));

    await expect(useCase.execute({ headers })).rejects.toBeInstanceOf(UnauthorizedError);
  });

  it.each(["API_KEY_INVALID", "API_KEY_EXPIRED"] as const)(
    "refuses a request whose API key failed with %s, carrying that code",
    async (code) => {
      const useCase = new ResolveSignedInUserUseCase(
        sessionsReturning({ kind: "key-refused", code }),
      );

      await expect(useCase.execute({ headers })).rejects.toMatchObject({
        name: "UnauthorizedError",
        code,
      });
    },
  );

  it("keeps the plain UNAUTHORIZED code when there is no Session", async () => {
    const useCase = new ResolveSignedInUserUseCase(sessionsReturning(none));

    await expect(useCase.execute({ headers })).rejects.toMatchObject({ code: "UNAUTHORIZED" });
  });
});
