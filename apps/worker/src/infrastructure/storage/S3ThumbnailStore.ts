import { DeleteObjectCommand, PutObjectCommand, type S3Client } from "@aws-sdk/client-s3";
import { inject, injectable } from "inversify";
import { WORKER_TOKENS } from "@/di/tokens";
import type { IThumbnailStore } from "@/domain/providers/IThumbnailStore";

/**
 * Keeps card Thumbnails in a private S3-compatible bucket (SeaweedFS locally,
 * a Railway Bucket in production), named by `S3_BUCKET`. The bucket is
 * created once outside the worker, never by it. Each put writes its fixed key
 * as `image/webp`, and S3 overwrites an existing object, so a retry or a
 * reprocess replaces the Thumbnail instead of failing. S3 answers deleting a
 * missing object with success, so that is a no-op. Any other failure is
 * rethrown with the bucket and key, the SDK's error as its cause, so
 * Processing sees it.
 */
@injectable()
export class S3ThumbnailStore implements IThumbnailStore {
  constructor(
    @inject(WORKER_TOKENS.ThumbnailS3Client) private readonly client: S3Client,
    @inject(WORKER_TOKENS.ThumbnailBucket) private readonly bucket: string,
  ) {}

  async put(key: string, thumbnail: Uint8Array): Promise<void> {
    try {
      await this.client.send(
        new PutObjectCommand({
          Bucket: this.bucket,
          Key: key,
          Body: thumbnail,
          ContentType: "image/webp",
        }),
      );
    } catch (error) {
      throw failed("Uploading", this.bucket, key, error);
    }
  }

  async delete(thumbnailKey: string): Promise<void> {
    try {
      await this.client.send(new DeleteObjectCommand({ Bucket: this.bucket, Key: thumbnailKey }));
    } catch (error) {
      throw failed("Deleting", this.bucket, thumbnailKey, error);
    }
  }
}

const failed = (action: string, bucket: string, key: string, cause: unknown) =>
  new Error(
    `${action} ${bucket}/${key} failed: ${cause instanceof Error ? cause.message : String(cause)}`,
    { cause },
  );
