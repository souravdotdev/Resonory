import "reflect-metadata";
import { describe, expect, it } from "vitest";
import { CreateApiKeyUseCase } from "@/application/use-cases/auth/CreateApiKeyUseCase";
import { ListApiKeysUseCase } from "@/application/use-cases/auth/ListApiKeysUseCase";
import { RevokeApiKeyUseCase } from "@/application/use-cases/auth/RevokeApiKeyUseCase";
import { ConflictError, NotFoundError } from "@/domain/errors";
import { anApiKey, apiKeysInMemory } from "../../../fakes/apiKeys";

const USER_ID = "7f1c2b9e-1a2b-4c3d-8e9f-0a1b2c3d4e5f";
const OTHER_USER_ID = "2b8d4f60-5c1e-4a7b-9d3f-6e0a1c2b3d4e";

describe("ListApiKeysUseCase", () => {
  it("lists the User's key with ISO times, and never anyone else's", async () => {
    const { provider } = apiKeysInMemory([
      { userId: USER_ID, key: anApiKey({ id: "mine" }) },
      { userId: OTHER_USER_ID, key: anApiKey({ id: "theirs" }) },
    ]);

    const output = await new ListApiKeysUseCase(provider).execute({ userId: USER_ID });

    expect(output).toEqual({
      apiKeys: [
        {
          id: "mine",
          start: "resk_ab12",
          createdAt: "2026-04-01T09:30:00.000Z",
          lastRequest: null,
          expiresAt: "2027-04-01T09:30:00.000Z",
        },
      ],
    });
  });

  it("lists nothing for a User with no key", async () => {
    const { provider } = apiKeysInMemory();

    await expect(new ListApiKeysUseCase(provider).execute({ userId: USER_ID })).resolves.toEqual({
      apiKeys: [],
    });
  });

  it("keeps a missing expiry and last use as null", async () => {
    const { provider } = apiKeysInMemory([
      { userId: USER_ID, key: anApiKey({ expiresAt: null, lastRequest: new Date("2026-05-01Z") }) },
    ]);

    const { apiKeys } = await new ListApiKeysUseCase(provider).execute({ userId: USER_ID });

    expect(apiKeys[0]).toMatchObject({
      expiresAt: null,
      lastRequest: "2026-05-01T00:00:00.000Z",
    });
  });
});

describe("CreateApiKeyUseCase", () => {
  it("makes the User's key and returns the full key with the key's public fields", async () => {
    const { provider, rows } = apiKeysInMemory();

    const output = await new CreateApiKeyUseCase(provider).execute({ userId: USER_ID });

    expect(output).toMatchObject({
      id: "new-key-1",
      start: "resk_new1",
      key: "resk_new1_full_secret_1",
      expiresAt: "2027-04-01T09:30:00.000Z",
    });
    expect(rows).toHaveLength(1);
  });

  it("is refused with a ConflictError when the User already has a key, leaving it alone", async () => {
    const { provider, rows } = apiKeysInMemory([{ userId: USER_ID, key: anApiKey() }]);

    await expect(new CreateApiKeyUseCase(provider).execute({ userId: USER_ID })).rejects.toThrow(
      ConflictError,
    );
    expect(rows.map((r) => r.key.id)).toEqual(["key-1"]);
  });

  it("is refused even when the User's key has expired, until they revoke it", async () => {
    const expired = anApiKey({ expiresAt: new Date("2020-01-01T00:00:00.000Z") });
    const { provider } = apiKeysInMemory([{ userId: USER_ID, key: expired }]);

    await expect(new CreateApiKeyUseCase(provider).execute({ userId: USER_ID })).rejects.toThrow(
      ConflictError,
    );
  });

  it("lets a User make a key when only someone else has one", async () => {
    const { provider } = apiKeysInMemory([{ userId: OTHER_USER_ID, key: anApiKey() }]);

    await expect(
      new CreateApiKeyUseCase(provider).execute({ userId: USER_ID }),
    ).resolves.toMatchObject({ id: "new-key-1" });
  });
});

describe("RevokeApiKeyUseCase", () => {
  it("deletes the User's key, after which they may make a new one", async () => {
    const { provider, rows } = apiKeysInMemory([{ userId: USER_ID, key: anApiKey() }]);

    await new RevokeApiKeyUseCase(provider).execute({ userId: USER_ID, keyId: "key-1" });

    expect(rows).toHaveLength(0);
  });

  it("is a NotFoundError for a key that is not the User's, leaving it in place", async () => {
    const { provider, rows } = apiKeysInMemory([{ userId: OTHER_USER_ID, key: anApiKey() }]);

    await expect(
      new RevokeApiKeyUseCase(provider).execute({ userId: USER_ID, keyId: "key-1" }),
    ).rejects.toThrow(NotFoundError);
    expect(rows).toHaveLength(1);
  });

  it("is a NotFoundError for a key that was already revoked", async () => {
    const { provider } = apiKeysInMemory();

    await expect(
      new RevokeApiKeyUseCase(provider).execute({ userId: USER_ID, keyId: "key-1" }),
    ).rejects.toThrow(NotFoundError);
  });
});
