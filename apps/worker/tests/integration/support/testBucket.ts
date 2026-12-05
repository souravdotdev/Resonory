import { randomBytes } from "node:crypto";
import {
  DeleteObjectsCommand,
  GetObjectCommand,
  ListObjectsV2Command,
  NoSuchKey,
  S3Client,
} from "@aws-sdk/client-s3";

/** A client on the test bucket, the bucket's name, and a key prefix of this run's own. */
export interface TestBucket {
  client: S3Client;
  bucket: string;
  /** A key under this run's prefix, so concurrent runs and leftovers never collide. */
  keyOf(name: string): string;
  /** The object at a key, or null when there is none: read straight from S3, around the port. */
  read(key: string): Promise<{ bytes: Uint8Array; contentType: string | undefined } | null>;
  /** Removes every object under this run's prefix and closes the client. */
  cleanUp(): Promise<void>;
}

/**
 * Opens the bucket the `TEST_S3_*` variables name, defaulting to the Compose
 * SeaweedFS and its `thumbnails` bucket (docker-compose.yml, infra/seaweedfs/).
 * Each call gets a unique key prefix; call `cleanUp()` in `afterAll`. A
 * `secretAccessKey` override opens it with keys S3 will refuse.
 */
export function openTestBucket(override: { secretAccessKey?: string } = {}): TestBucket {
  const env = process.env;
  const client = new S3Client({
    endpoint: env.TEST_S3_ENDPOINT ?? "http://localhost:8334",
    region: env.TEST_S3_REGION ?? "us-east-1",
    credentials: {
      accessKeyId: env.TEST_S3_ACCESS_KEY_ID ?? "resonory-dev",
      secretAccessKey:
        override.secretAccessKey ?? env.TEST_S3_SECRET_ACCESS_KEY ?? "resonory-dev-secret",
    },
    forcePathStyle: (env.TEST_S3_FORCE_PATH_STYLE ?? "true") === "true",
  });
  const bucket = env.TEST_S3_BUCKET ?? "thumbnails";
  const prefix = `test-${randomBytes(6).toString("hex")}/`;

  return {
    client,
    bucket,
    keyOf: (name) => `${prefix}${name}`,
    async read(key) {
      try {
        const object = await client.send(new GetObjectCommand({ Bucket: bucket, Key: key }));
        return {
          bytes: await object.Body!.transformToByteArray(),
          contentType: object.ContentType,
        };
      } catch (error) {
        if (error instanceof NoSuchKey) return null;
        throw error;
      }
    },
    async cleanUp() {
      try {
        const listed = await client.send(
          new ListObjectsV2Command({ Bucket: bucket, Prefix: prefix }),
        );
        const keys = (listed.Contents ?? []).map(({ Key }) => ({ Key }));
        if (keys.length > 0) {
          await client.send(
            new DeleteObjectsCommand({ Bucket: bucket, Delete: { Objects: keys } }),
          );
        }
      } finally {
        client.destroy();
      }
    },
  };
}
