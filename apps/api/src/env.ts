import { isIP } from "node:net";
import { z } from "zod";

// zod's plain url() also accepts "localhost:4000" (as a "localhost:" scheme).
const httpUrl = z.url({ protocol: /^https?$/ });

// CORS and Better Auth compare origins exactly, so a trailing slash or a path
// would silently lock the web app out.
const origin = httpUrl.refine((value) => URL.canParse(value) && new URL(value).origin === value, {
  message: "Must be a bare origin, such as https://app.example.com (no path or trailing slash)",
});

// The extension's origin: `chrome-extension://<extension-id>`, a scheme `z.url()`'s
// http(s)-only protocol check (used for `origin` above) would reject outright. Node's
// URL parser also doesn't know `chrome-extension:` is a "special" scheme the way a
// browser does, so it can't compute a `.origin` to compare against (unlike `origin`
// above) — this is a plain shape check instead: the scheme, then a non-empty id,
// with no path, query, fragment, or trailing slash.
const extensionOrigin = z
  .string()
  .regex(
    /^chrome-extension:\/\/[^/?#]+$/,
    "Must be a bare chrome-extension:// origin, such as chrome-extension://<extension-id> (no path or trailing slash)",
  );

// An optional setting whose empty value (`S3_BUCKET=` in a .env file) counts as unset.
const unsetWhenEmpty = <T extends z.ZodType>(value: T) =>
  z.preprocess((raw) => (raw === "" ? undefined : raw), value.optional());

// Which proxies in front of the API Fastify trusts to say who the client is
// (`X-Forwarded-For`), so `request.ip`, and every per-IP rate limit, is the
// client's rather than the load balancer's: a comma-separated list of proxy
// addresses or CIDR ranges (e.g. the platform's private network, `10.0.0.0/8`).
// Never "trust everyone", which directly exposed would let any client pick its
// own IP, and no hop count: Fastify 5 ignores one (it can't tell the immediate
// peer is a proxy), so it would silently trust no one.
const trustProxy = unsetWhenEmpty(
  z.string().refine(
    (value) =>
      value.split(",").every((entry) => {
        const [address = "", prefix, ...rest] = entry.trim().split("/");
        return (
          isIP(address) !== 0 &&
          rest.length === 0 &&
          (prefix === undefined || /^\d{1,3}$/.test(prefix))
        );
      }),
    { message: "Must be comma-separated proxy addresses or CIDR ranges, such as 10.0.0.0/8" },
  ),
);

const fields = z.object({
  PORT: z.coerce.number().int().positive().default(4000),
  // The interface the server binds to. 0.0.0.0 (every interface) suits containers and hosts;
  // set 127.0.0.1 locally so only this machine can reach the dev server.
  HOST: z.string().min(1).default("0.0.0.0"),
  // Signs and encrypts Sessions and OAuth tokens. Generate with `openssl rand -base64 32`.
  BETTER_AUTH_SECRET: z.string().min(32),
  // The API's own public URL; Google redirects back to `${BETTER_AUTH_URL}/api/auth/callback/google`.
  BETTER_AUTH_URL: httpUrl,
  GOOGLE_CLIENT_ID: z.string().min(1),
  GOOGLE_CLIENT_SECRET: z.string().min(1),
  // The web app's origin: the only one CORS and Better Auth trust.
  WEB_ORIGIN: origin,
  // The extension's origin, the other one CORS trusts (alongside WEB_ORIGIN,
  // never instead of it). Required like WEB_ORIGIN, with no default: the
  // extension's id isn't knowable ahead of time (random per unpacked dev
  // install, fixed once published or given a declared manifest `key`), so
  // every deploy — local dev included — configures its own.
  EXTENSION_ORIGIN: extensionOrigin,
  // The parent domain web and API share in production (e.g. `resonory.com`); unset locally.
  AUTH_COOKIE_DOMAIN: z.string().min(1).optional(),
  // The S3-compatible bucket the worker keeps Thumbnails in (SeaweedFS locally, a Railway
  // Bucket in production). All or none: with every one unset (or empty), Item cards carry no
  // Thumbnail; with only some set, the api refuses to start. The keys sign Thumbnail links and
  // delete Thumbnails; server only.
  S3_ENDPOINT: unsetWhenEmpty(httpUrl),
  S3_REGION: unsetWhenEmpty(z.string()),
  S3_ACCESS_KEY_ID: unsetWhenEmpty(z.string()),
  S3_SECRET_ACCESS_KEY: unsetWhenEmpty(z.string()),
  S3_BUCKET: unsetWhenEmpty(z.string()),
  // Path-style URLs (`<endpoint>/<bucket>/<key>`), which local servers like SeaweedFS need;
  // off, the bucket goes in the host name (`<bucket>.<endpoint host>`).
  S3_FORCE_PATH_STYLE: unsetWhenEmpty(
    z.enum(["true", "false"]).transform((value) => value === "true"),
  ),
  // Where browsers reach the bucket, for signing Thumbnail links, when that isn't S3_ENDPOINT
  // (e.g. the api talks to the bucket over a private network address). Defaults to S3_ENDPOINT.
  S3_PUBLIC_ENDPOINT: unsetWhenEmpty(httpUrl),
  // The OpenAI-compatible endpoint searches are embedded with, and its key (Cloudflare
  // Workers AI). Both or neither: with neither, search by meaning finds nothing; with only
  // one, the api refuses to start. The model is shared code (EMBEDDING_MODEL), not a setting.
  EMBEDDING_API_KEY: unsetWhenEmpty(z.string()),
  EMBEDDING_BASE_URL: unsetWhenEmpty(httpUrl),
  // Unset (the default) trusts no proxy: right when clients reach the API directly.
  // Set it behind a load balancer, or every client shares the proxy's IP (and its rate limits).
  TRUST_PROXY: trustProxy,
});

/** The S3-compatible bucket Thumbnails are kept in, and how to reach it. */
export interface S3StorageEnv {
  endpoint: string;
  region: string;
  accessKeyId: string;
  secretAccessKey: string;
  bucket: string;
  forcePathStyle: boolean;
  /** Where browsers reach the bucket: signed Thumbnail links point here. */
  publicEndpoint: string;
}

/** The provider a User's search is embedded with, and how to reach it. */
export interface EmbeddingEnv {
  apiKey: string;
  baseUrl: string;
}

// The S3 settings Thumbnail storage can't work without; S3_REGION,
// S3_FORCE_PATH_STYLE and S3_PUBLIC_ENDPOINT have defaults.
const REQUIRED_S3_SETTINGS = [
  "S3_ENDPOINT",
  "S3_ACCESS_KEY_ID",
  "S3_SECRET_ACCESS_KEY",
  "S3_BUCKET",
] as const;
const S3_SETTINGS = [
  ...REQUIRED_S3_SETTINGS,
  "S3_REGION",
  "S3_FORCE_PATH_STYLE",
  "S3_PUBLIC_ENDPOINT",
] as const;

const schema = fields
  .superRefine((value, context) => {
    const [set, missing] =
      value.EMBEDDING_API_KEY === undefined
        ? (["EMBEDDING_BASE_URL", "EMBEDDING_API_KEY"] as const)
        : (["EMBEDDING_API_KEY", "EMBEDDING_BASE_URL"] as const);
    if (value[set] !== undefined && value[missing] === undefined) {
      context.addIssue({
        code: "custom",
        path: [missing],
        message: `must be set together with ${set}`,
      });
    }
  })
  .superRefine((value, context) => {
    if (S3_SETTINGS.every((name) => value[name] === undefined)) return;
    for (const name of REQUIRED_S3_SETTINGS) {
      if (value[name] === undefined) {
        context.addIssue({
          code: "custom",
          path: [name],
          message: "Thumbnail storage needs every S3_* setting, or none of them",
        });
      }
    }
  })
  .transform(
    ({
      S3_ENDPOINT,
      S3_REGION,
      S3_ACCESS_KEY_ID,
      S3_SECRET_ACCESS_KEY,
      S3_BUCKET,
      S3_FORCE_PATH_STYLE,
      S3_PUBLIC_ENDPOINT,
      EMBEDDING_API_KEY,
      EMBEDDING_BASE_URL,
      ...rest
    }) => {
      // The refinement above has refused a partial configuration, so with the
      // endpoint given, every required setting is too.
      const s3Storage: S3StorageEnv | null =
        S3_ENDPOINT && S3_ACCESS_KEY_ID && S3_SECRET_ACCESS_KEY && S3_BUCKET
          ? {
              endpoint: S3_ENDPOINT,
              region: S3_REGION ?? "us-east-1",
              accessKeyId: S3_ACCESS_KEY_ID,
              secretAccessKey: S3_SECRET_ACCESS_KEY,
              bucket: S3_BUCKET,
              forcePathStyle: S3_FORCE_PATH_STYLE ?? false,
              publicEndpoint: S3_PUBLIC_ENDPOINT ?? S3_ENDPOINT,
            }
          : null;
      const embedding: EmbeddingEnv | null =
        EMBEDDING_API_KEY && EMBEDDING_BASE_URL
          ? { apiKey: EMBEDDING_API_KEY, baseUrl: EMBEDDING_BASE_URL }
          : null;
      return { ...rest, s3Storage, embedding };
    },
  );

export type Env = z.infer<typeof schema>;

const parsed = schema.safeParse(process.env);

if (!parsed.success) {
  const issues = parsed.error.issues
    .map((issue) => `  - ${issue.path.join(".")}: ${issue.message}`)
    .join("\n");
  throw new Error(`Invalid environment variables in api:\n${issues}`);
}

export const env = parsed.data;
