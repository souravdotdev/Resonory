import { DeleteObjectCommand, type S3Client } from "@aws-sdk/client-s3";
import { inject, injectable } from "inversify";
import { TOKENS } from "@/di/tokens";
import type { IThumbnailStore } from "@/domain/providers/IThumbnailStore";

/**
 * Deletes Thumbnail objects from the private S3 bucket. S3 answers a delete of a
 * missing object as a success, so deleting one succeeds.
 */
@injectable()
export class S3ThumbnailStore implements IThumbnailStore {
  constructor(
    @inject(TOKENS.ThumbnailS3Client) private readonly client: S3Client,
    @inject(TOKENS.ThumbnailBucket) private readonly bucket: string,
  ) {}

  async delete(thumbnailKey: string): Promise<void> {
    try {
      await this.client.send(new DeleteObjectCommand({ Bucket: this.bucket, Key: thumbnailKey }));
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error);
      throw new Error(`Deleting ${this.bucket}/${thumbnailKey} failed: ${reason}`, {
        cause: error,
      });
    }
  }
}
