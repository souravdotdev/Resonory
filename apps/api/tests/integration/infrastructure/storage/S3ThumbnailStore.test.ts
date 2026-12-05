import "reflect-metadata";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { S3ThumbnailStore } from "@/infrastructure/storage/S3ThumbnailStore";
import { connectTestBucket, type TestBucket } from "../../support/testBucket";

let bucket: TestBucket;
let store: S3ThumbnailStore;

beforeAll(() => {
  bucket = connectTestBucket();
  store = new S3ThumbnailStore(bucket.client, bucket.bucket);
});

afterAll(async () => {
  await bucket.cleanUp();
});

describe("S3ThumbnailStore", () => {
  it("deletes the Thumbnail at the key, and only it", async () => {
    const key = bucket.keyFor("user-1/item-1.webp");
    const other = bucket.keyFor("user-1/item-2.webp");
    await bucket.put(key, new Uint8Array([1, 2, 3]));
    await bucket.put(other, new Uint8Array([4, 5, 6]));

    await store.delete(key);

    expect(await bucket.exists(key)).toBe(false);
    expect(await bucket.exists(other)).toBe(true);
  });

  // Deletion never blocks on a Thumbnail that's already gone.
  it("succeeds when there's no Thumbnail at the key", async () => {
    const key = bucket.keyFor("user-1/item-3.webp");
    await bucket.put(key, new Uint8Array([7]));
    await store.delete(key);

    await expect(store.delete(key)).resolves.toBeUndefined();
    await expect(store.delete(bucket.keyFor("user-1/never-stored.webp"))).resolves.toBeUndefined();
  });
});
