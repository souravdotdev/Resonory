import { describe, expect, it } from "vitest";
import { ApiKeySchema, CreateApiKeyResponseSchema, ListApiKeysResponseSchema } from "./index";

// What Better Auth's api-key plugin sends for a key in `GET /api/auth/api-key/list`
// (read from @better-auth/api-key 1.7.15), including the fields the contract must drop.
const wire = {
  id: "key-1",
  configId: "default",
  name: null,
  start: "resk_a",
  prefix: "resk_",
  referenceId: "7f1c2b9e-1a2b-4c3d-8e9f-0a1b2c3d4e5f",
  refillInterval: null,
  refillAmount: null,
  lastRefillAt: null,
  enabled: true,
  rateLimitEnabled: true,
  rateLimitTimeWindow: 86400000,
  rateLimitMax: 10,
  requestCount: 0,
  remaining: null,
  lastRequest: null,
  expiresAt: "2027-04-01T09:30:00.000Z",
  createdAt: "2026-04-01T09:30:00.000Z",
  updatedAt: "2026-04-01T09:30:00.000Z",
  permissions: null,
  metadata: null,
};

describe("ApiKeySchema", () => {
  it("accepts a key that has never been used", () => {
    expect(ApiKeySchema.parse(wire)).toEqual({
      id: "key-1",
      start: "resk_a",
      createdAt: "2026-04-01T09:30:00.000Z",
      lastRequest: null,
      expiresAt: "2027-04-01T09:30:00.000Z",
    });
  });

  it("accepts a key's last-used time", () => {
    const used = { ...wire, lastRequest: "2026-04-02T10:00:00.000Z" };

    expect(ApiKeySchema.parse(used).lastRequest).toBe("2026-04-02T10:00:00.000Z");
  });

  it("strips everything but what the User may see", () => {
    expect(Object.keys(ApiKeySchema.parse(wire)).sort()).toEqual([
      "createdAt",
      "expiresAt",
      "id",
      "lastRequest",
      "start",
    ]);
  });

  it("accepts a key whose start was not stored", () => {
    expect(ApiKeySchema.parse({ ...wire, start: null }).start).toBeNull();
  });

  it("accepts a key with no expiry (one made before keys expired)", () => {
    expect(ApiKeySchema.parse({ ...wire, expiresAt: null }).expiresAt).toBeNull();
  });

  it("rejects a key with no expiry field, or one that isn't an ISO timestamp", () => {
    const { expiresAt: _omitted, ...withoutExpiry } = wire;

    expect(ApiKeySchema.safeParse(withoutExpiry).success).toBe(false);
    expect(ApiKeySchema.safeParse({ ...wire, expiresAt: "next year" }).success).toBe(false);
  });

  it("rejects a created time that isn't an ISO timestamp", () => {
    expect(ApiKeySchema.safeParse({ ...wire, createdAt: "1 April 2026" }).success).toBe(false);
  });
});

describe("ListApiKeysResponseSchema", () => {
  it("accepts the User's keys and drops the paging fields", () => {
    const parsed = ListApiKeysResponseSchema.parse({ apiKeys: [wire], total: 1 });

    expect(parsed.apiKeys).toHaveLength(1);
    expect(parsed).not.toHaveProperty("total");
  });
});

describe("CreateApiKeyResponseSchema", () => {
  // The create endpoint's answer: the stored key's fields plus the raw `key`, which exists only here.
  const created = { ...wire, key: "resk_example_key" };

  it("carries the full key beside the key's public fields", () => {
    expect(CreateApiKeyResponseSchema.parse(created)).toEqual({
      id: "key-1",
      start: "resk_a",
      createdAt: "2026-04-01T09:30:00.000Z",
      lastRequest: null,
      expiresAt: "2027-04-01T09:30:00.000Z",
      key: "resk_example_key",
    });
  });

  it("rejects an answer with no key, or an empty one", () => {
    expect(CreateApiKeyResponseSchema.safeParse(wire).success).toBe(false);
    expect(CreateApiKeyResponseSchema.safeParse({ ...wire, key: "" }).success).toBe(false);
  });
});
