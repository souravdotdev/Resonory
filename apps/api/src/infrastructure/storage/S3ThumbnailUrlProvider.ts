import { GetObjectCommand, type S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { inject, injectable } from "inversify";
import { TOKENS } from "@/di/tokens";
import type {
  IThumbnailUrlProvider,
  SignedThumbnailUrls,
} from "@/domain/providers/IThumbnailUrlProvider";

// Links are signed as of the start of the hour they fall in, so every GET /items within
// that hour gets the same link and the browser can cache the Thumbnail.
const SIGNING_WINDOW_MS = 60 * 60 * 1000;
// In seconds: two windows, so a link signed late in its hour still lasts at least an hour
// (long enough to keep a page of cards loaded), and a leaked one dies within two.
const SIGNED_URL_EXPIRY = (2 * SIGNING_WINDOW_MS) / 1000;

/** The start of the signing window `now` falls in. */
function signingWindowStart(now: number): Date {
  return new Date(Math.floor(now / SIGNING_WINDOW_MS) * SIGNING_WINDOW_MS);
}

/**
 * Signs short-lived links to Thumbnails in the private S3 bucket, stable within the hour. Thumbnails are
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
        { expiresIn: SIGNED_URL_EXPIRY, signingDate: signingWindowStart(Date.now()) },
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
