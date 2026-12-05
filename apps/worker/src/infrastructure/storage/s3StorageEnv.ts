import { z } from "zod";

/** The S3-compatible bucket Thumbnails are kept in, and how to reach it. */
export interface S3StorageEnv {
  endpoint: string;
  region: string;
  accessKeyId: string;
  secretAccessKey: string;
  bucket: string;
  forcePathStyle: boolean;
}

/** Any region works for SeaweedFS; providers that ignore it (Railway, R2) accept this one. */
export const DEFAULT_S3_REGION = "us-east-1";

// An optional setting whose empty value (`S3_BUCKET=` in a .env file) counts as unset.
const unsetWhenEmpty = <T extends z.ZodType>(value: T) =>
  z.preprocess((raw) => (raw === "" ? undefined : raw), value.optional());

// The same rules as the API's env.ts. zod's plain url() also accepts "localhost:8334".
const schema = z.object({
  S3_ENDPOINT: unsetWhenEmpty(z.url({ protocol: /^https?$/ })),
  S3_REGION: unsetWhenEmpty(z.string()),
  S3_ACCESS_KEY_ID: unsetWhenEmpty(z.string()),
  S3_SECRET_ACCESS_KEY: unsetWhenEmpty(z.string()),
  S3_BUCKET: unsetWhenEmpty(z.string()),
  S3_FORCE_PATH_STYLE: unsetWhenEmpty(z.enum(["true", "false"])),
});

// The settings with no default: once any S3_* setting is given, each of these must be too.
const REQUIRED = ["S3_ENDPOINT", "S3_ACCESS_KEY_ID", "S3_SECRET_ACCESS_KEY", "S3_BUCKET"] as const;

/**
 * The Thumbnail bucket's settings from the environment, or null when every
 * `S3_*` setting is unset (or empty): the worker then runs without Thumbnails.
 * They are all-or-none, so some set without the rest, or an endpoint that
 * isn't an http(s) URL, is a mistake that throws at startup. The region
 * defaults to us-east-1 and path-style addressing to off.
 */
export function s3StorageEnv(env: NodeJS.ProcessEnv): S3StorageEnv | null {
  const parsed = schema.safeParse(env);
  if (!parsed.success) {
    throw invalid(parsed.error.issues.map((issue) => `${issue.path.join(".")}: ${issue.message}`));
  }
  const settings = parsed.data;
  if (Object.values(settings).every((value) => value === undefined)) return null;

  const missing = REQUIRED.filter((name) => settings[name] === undefined);
  if (missing.length > 0) {
    throw invalid(missing.map((name) => `${name}: required once any S3_* setting is set`));
  }
  return {
    endpoint: settings.S3_ENDPOINT!,
    region: settings.S3_REGION ?? DEFAULT_S3_REGION,
    accessKeyId: settings.S3_ACCESS_KEY_ID!,
    secretAccessKey: settings.S3_SECRET_ACCESS_KEY!,
    bucket: settings.S3_BUCKET!,
    forcePathStyle: settings.S3_FORCE_PATH_STYLE === "true",
  };
}

const invalid = (issues: string[]) =>
  new Error(
    `Invalid environment variables in the worker:\n${issues.map((issue) => `  - ${issue}`).join("\n")}`,
  );
