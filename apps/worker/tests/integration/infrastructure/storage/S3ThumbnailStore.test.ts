import "reflect-metadata";
import { afterAll, describe, expect, it } from "vitest";
import { S3ThumbnailStore } from "@/infrastructure/storage/S3ThumbnailStore";
import { openTestBucket } from "../../support/testBucket";

const bucket = openTestBucket();
const store = new S3ThumbnailStore(bucket.client, bucket.bucket);

afterAll(() => bucket.cleanUp());

// Not real WebP: the store keeps whatever bytes it is given.
const thumbnail = new Uint8Array([0x52, 0x49, 0x46, 0x46, 1, 2, 3, 4]);

describe("S3ThumbnailStore, put", () => {
  it("stores the Thumbnail's bytes as image/webp", async () => {
    const key = bucket.keyOf("user-1/item-1.webp");

    await store.put(key, thumbnail);

    expect(await bucket.read(key)).toEqual({ bytes: thumbnail, contentType: "image/webp" });
  });

  it("overwrites a Thumbnail already at the key", async () => {
    const key = bucket.keyOf("user-1/item-2.webp");
    const fresher = new Uint8Array([0x52, 0x49, 0x46, 0x46, 9, 9]);

    await store.put(key, thumbnail);
    await store.put(key, fresher);

    expect(await bucket.read(key)).toEqual({ bytes: fresher, contentType: "image/webp" });
  });
});

describe("S3ThumbnailStore, delete", () => {
  it("removes the Thumbnail, and succeeds again once it is gone", async () => {
    const key = bucket.keyOf("user-1/item-3.webp");
    await store.put(key, thumbnail);

    await store.delete(key);
    expect(await bucket.read(key)).toBeNull();

    await expect(store.delete(key)).resolves.toBeUndefined();
  });

  it("succeeds when there never was a Thumbnail at the key", async () => {
    await expect(store.delete(bucket.keyOf("user-1/never.webp"))).resolves.toBeUndefined();
  });
});

// A wrong secret key makes S3 refuse every call, as a misconfigured store would.
// (SeaweedFS creates a missing bucket on demand, so a bad bucket name wouldn't fail.)
describe("S3ThumbnailStore, when S3 fails", () => {
  const refused = openTestBucket({ secretAccessKey: "not-the-secret" });
  const failing = new S3ThumbnailStore(refused.client, refused.bucket);
  afterAll(() => refused.client.destroy());
  const key = bucket.keyOf("user-1/item-4.webp");

  it("rejects a put naming the bucket and key, with S3's error as the cause", async () => {
    const error = await failing.put(key, thumbnail).catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(Error);
    expect((error as Error).message).toContain(`${refused.bucket}/${key}`);
    expect((error as Error).cause).toBeInstanceOf(Error);
  });

  it("rejects a delete naming the bucket and key, with S3's error as the cause", async () => {
    const error = await failing.delete(key).catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(Error);
    expect((error as Error).message).toContain(`${refused.bucket}/${key}`);
    expect((error as Error).cause).toBeInstanceOf(Error);
  });
});
