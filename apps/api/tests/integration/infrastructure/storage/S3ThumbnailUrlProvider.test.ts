import "reflect-metadata";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { S3ThumbnailUrlProvider } from "@/infrastructure/storage/S3ThumbnailUrlProvider";
import { connectTestBucket, type TestBucket } from "../../support/testBucket";

let bucket: TestBucket;
let provider: S3ThumbnailUrlProvider;

beforeAll(() => {
  bucket = connectTestBucket();
  provider = new S3ThumbnailUrlProvider(bucket.client, bucket.bucket);
});

afterAll(async () => {
  await bucket.cleanUp();
});

// What a browser gets for a signed link: its status, and the bytes when it loads.
async function load(url: string | null | undefined) {
  if (!url) throw new Error(`Expected a signed link, got ${String(url)}`);
  const response = await fetch(url);
  return { status: response.status, bytes: new Uint8Array(await response.arrayBuffer()) };
}

const bytesOf = (text: string) => new TextEncoder().encode(text);

describe("S3ThumbnailUrlProvider", () => {
  it("signs a link that loads the stored Thumbnail", async () => {
    const key = bucket.keyFor("user-1/item-1.webp");
    await bucket.put(key, bytesOf("thumbnail one"));

    const loaded = await load(await provider.resolve(key));

    expect(loaded).toEqual({ status: 200, bytes: bytesOf("thumbnail one") });
  });

  // The object isn't there, so the card's picture fails to load and it shows none.
  it("signs a link to a missing Thumbnail that doesn't load", async () => {
    const loaded = await load(await provider.resolve(bucket.keyFor("user-1/missing.webp")));

    expect(loaded.status).toBeGreaterThanOrEqual(400);
  });

  describe("signing many keys", () => {
    it("signs a link per key, each loading its own Thumbnail", async () => {
      const first = bucket.keyFor("user-2/item-1.webp");
      const second = bucket.keyFor("user-2/item-2.webp");
      await bucket.put(first, bytesOf("first"));
      await bucket.put(second, bytesOf("second"));

      const urls = await provider.resolveMany([first, second]);

      expect([...urls.keys()]).toEqual([first, second]);
      expect(await load(urls.get(first))).toEqual({ status: 200, bytes: bytesOf("first") });
      expect(await load(urls.get(second))).toEqual({ status: 200, bytes: bytesOf("second") });
    });

    it("gives a key asked for twice one entry", async () => {
      const key = bucket.keyFor("user-3/item-1.webp");
      await bucket.put(key, bytesOf("repeated"));

      const urls = await provider.resolveMany([key, key]);

      expect(urls.size).toBe(1);
      expect(await load(urls.get(key))).toEqual({ status: 200, bytes: bytesOf("repeated") });
    });

    it("gives no keys no entries", async () => {
      expect(await provider.resolveMany([])).toEqual(new Map());
    });
  });
});
