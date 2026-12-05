import "reflect-metadata";
import { S3Client } from "@aws-sdk/client-s3";
import { describe, expect, it } from "vitest";
import { S3ThumbnailStore } from "@/infrastructure/storage/S3ThumbnailStore";

// Deleting, and deleting what's already gone, is covered against SeaweedFS in
// tests/integration/. What's awkward there is a delete S3 fails; a client whose
// credentials can't be loaded fails every request, with no network.
const credentialsError = new Error("no credentials");
const failing = new S3Client({
  region: "us-east-1",
  endpoint: "http://storage.invalid",
  credentials: async () => {
    throw credentialsError;
  },
});

describe("S3ThumbnailStore when S3 fails", () => {
  it("rejects naming the bucket and key, with S3's error as the cause", async () => {
    const rejection = new S3ThumbnailStore(failing, "thumbnails").delete("user-1/item-1.webp");

    await expect(rejection).rejects.toThrow(/thumbnails\/user-1\/item-1\.webp.*no credentials/);
    await expect(rejection).rejects.toMatchObject({ cause: credentialsError });
  });
});
