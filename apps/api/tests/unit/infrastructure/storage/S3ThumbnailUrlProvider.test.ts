import "reflect-metadata";
import { S3Client } from "@aws-sdk/client-s3";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { S3ThumbnailUrlProvider } from "@/infrastructure/storage/S3ThumbnailUrlProvider";

// Signed links, missing objects and duplicate keys are covered against SeaweedFS in
// tests/integration/. What's awkward there is a key that can't be signed at all; a
// client whose credentials can't be loaded refuses every signature, with no network.
const unsignable = new S3Client({
  region: "us-east-1",
  endpoint: "http://storage.invalid",
  credentials: async () => {
    throw new Error("no credentials");
  },
});

const provider = new S3ThumbnailUrlProvider(unsignable, "thumbnails");

describe("S3ThumbnailUrlProvider when signing fails", () => {
  it("gives the key no link", async () => {
    await expect(provider.resolve("user-1/item-1.webp")).resolves.toBeNull();
  });

  // One Thumbnail that can't be signed mustn't break the Library.
  it("gives every key null, never an error, when signing many", async () => {
    const urls = await provider.resolveMany(["user-1/item-1.webp", "user-1/item-2.webp"]);

    expect(urls).toEqual(
      new Map([
        ["user-1/item-1.webp", null],
        ["user-1/item-2.webp", null],
      ]),
    );
  });
});

// Signing is local, so a client with fixed credentials signs without a server.
const signer = new S3ThumbnailUrlProvider(
  new S3Client({
    region: "us-east-1",
    endpoint: "http://localhost:8334",
    forcePathStyle: true,
    credentials: { accessKeyId: "resonory-dev", secretAccessKey: "resonory-dev-secret" },
  }),
  "thumbnails",
);

const signedAt = async (isoTime: string) => {
  vi.setSystemTime(new Date(isoTime));
  return new URL((await signer.resolve("user-1/item-1.webp"))!);
};

// A link that changes on every GET /items is never cached by the browser, so links are
// signed for the hour they fall in: the same within the hour, and still valid for at
// least an hour whenever in that hour they were signed.
describe("S3ThumbnailUrlProvider's links", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"] });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("are the same for every signing within the same hour", async () => {
    const early = await signedAt("2026-12-05T10:00:05Z");
    const late = await signedAt("2026-12-05T10:59:55Z");

    expect(late.href).toBe(early.href);
  });

  it("change in the next hour", async () => {
    const before = await signedAt("2026-12-05T10:59:55Z");
    const after = await signedAt("2026-12-05T11:00:05Z");

    expect(after.href).not.toBe(before.href);
  });

  it("are signed at the start of the hour and last two hours, so at least one from now", async () => {
    const url = await signedAt("2026-12-05T10:59:55Z");

    expect(url.searchParams.get("X-Amz-Date")).toBe("20261205T100000Z");
    expect(url.searchParams.get("X-Amz-Expires")).toBe("7200");
  });
});
