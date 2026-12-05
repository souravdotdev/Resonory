import { randomBytes } from "node:crypto";
import {
  DeleteObjectsCommand,
  HeadObjectCommand,
  ListObjectsV2Command,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";

/** The S3 bucket the tests run against, and a raw client to seed and inspect it with. */
export interface TestBucket {
  /** A client for the bucket's server, built from the same settings the adapters get. */
  client: S3Client;
  bucket: string;
  /** A key under this run's own prefix, so runs never see each other's objects. */
  keyFor(name: string): string;
  /** Stores bytes at a key, as the worker stores a Thumbnail. */
  put(key: string, body: Uint8Array): Promise<void>;
  /** Whether an object is stored at a key. */
  exists(key: string): Promise<boolean>;
  /** Deletes every object under this run's prefix and closes the client. */
  cleanUp(): Promise<void>;
}

/**
 * Connects to the bucket the `TEST_S3_*` variables name, by default the Compose
 * SeaweedFS from docker-compose.yml (`http://localhost:8334`, its dev-only keys,
 * the `thumbnails` bucket, path-style URLs). Each call picks a unique key prefix;
 * call `cleanUp()` in `afterAll`.
 */
export function connectTestBucket(): TestBucket {
  const env = process.env;
  const bucket = env.TEST_S3_BUCKET ?? "thumbnails";
  const client = new S3Client({
    endpoint: env.TEST_S3_ENDPOINT ?? "http://localhost:8334",
    region: env.TEST_S3_REGION ?? "us-east-1",
    credentials: {
      accessKeyId: env.TEST_S3_ACCESS_KEY_ID ?? "resonory-dev",
      secretAccessKey: env.TEST_S3_SECRET_ACCESS_KEY ?? "resonory-dev-secret",
    },
    forcePathStyle: (env.TEST_S3_FORCE_PATH_STYLE ?? "true") === "true",
  });
  const prefix = `resonory-test-${randomBytes(6).toString("hex")}/`;

  return {
    client,
    bucket,
    keyFor: (name) => `${prefix}${name}`,
    async put(key, body) {
      await client.send(
        new PutObjectCommand({ Bucket: bucket, Key: key, Body: body, ContentType: "image/webp" }),
      );
    },
    async exists(key) {
      try {
        await client.send(new HeadObjectCommand({ Bucket: bucket, Key: key }));
        return true;
      } catch (error) {
        if (error instanceof Error && error.name === "NotFound") return false;
        throw error;
      }
    },
    async cleanUp() {
      try {
        const { Contents = [] } = await client.send(
          new ListObjectsV2Command({ Bucket: bucket, Prefix: prefix }),
        );
        if (Contents.length > 0) {
          await client.send(
            new DeleteObjectsCommand({
              Bucket: bucket,
              Delete: { Objects: Contents.map(({ Key }) => ({ Key })) },
            }),
          );
        }
      } finally {
        client.destroy();
      }
    },
  };
}
