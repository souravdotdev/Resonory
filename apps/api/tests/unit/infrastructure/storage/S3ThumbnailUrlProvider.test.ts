import "reflect-metadata";
import { S3Client } from "@aws-sdk/client-s3";
import { describe, expect, it } from "vitest";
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
