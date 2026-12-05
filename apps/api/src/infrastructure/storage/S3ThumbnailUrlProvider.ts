import { GetObjectCommand, type S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { inject, injectable } from "inversify";
import { TOKENS } from "@/di/tokens";
import type {
  IThumbnailUrlProvider,
  SignedThumbnailUrls,
} from "@/domain/providers/IThumbnailUrlProvider";

// In seconds. Long enough to keep a page of cards loaded, short enough that a leaked link dies.
const SIGNED_URL_EXPIRY = 60 * 60;

/**
 * Signs short-lived links to Thumbnails in the private S3 bucket. Thumbnails are
 * stored card-sized, so a link loads the object as it is. Signing is local (no
 * request to the bucket), so a link to a missing object is still signed; the
 * browser's load of it fails and the card shows no picture. A key that can't be
 * signed at all gets no link, so one bad row never breaks the Library.
 */
@injectable()
export class S3ThumbnailUrlProvider implements IThumbnailUrlProvider {
  constructor(
    @inject(TOKENS.ThumbnailSigningS3Client) private readonly client: S3Client,
    @inject(TOKENS.ThumbnailBucket) private readonly bucket: string,
  ) {}

  async resolve(thumbnailKey: string): Promise<string | null> {
    try {
      return await getSignedUrl(
        this.client,
        new GetObjectCommand({ Bucket: this.bucket, Key: thumbnailKey }),
        { expiresIn: SIGNED_URL_EXPIRY },
      );
    } catch {
      return null;
    }
  }

  /** Each distinct key signed once; one that can't be signed leaves only its card without a picture. */
  async resolveMany(thumbnailKeys: readonly string[]): Promise<SignedThumbnailUrls> {
    const keys = [...new Set(thumbnailKeys)];
    const urls = await Promise.all(keys.map((key) => this.resolve(key)));
    return new Map(keys.map((key, index) => [key, urls[index] ?? null]));
  }
}
