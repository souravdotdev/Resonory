import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// A complete, valid auth configuration; each test breaks only what it's about.
const validEnv = {
  BETTER_AUTH_SECRET: "a".repeat(32),
  BETTER_AUTH_URL: "http://localhost:4000",
  GOOGLE_CLIENT_ID: "google-client-id",
  GOOGLE_CLIENT_SECRET: "google-client-secret",
  WEB_ORIGIN: "http://localhost:3000",
  EXTENSION_ORIGIN: "chrome-extension://abcdefghijklmnopabcdefghijklmnop",
};

// Every Thumbnail storage setting, as the local SeaweedFS in docker-compose.yml takes them.
const s3Env = {
  S3_ENDPOINT: "http://localhost:8334",
  S3_REGION: "eu-west-1",
  S3_ACCESS_KEY_ID: "resonory-dev",
  S3_SECRET_ACCESS_KEY: "resonory-dev-secret",
  S3_BUCKET: "thumbnails",
  S3_FORCE_PATH_STYLE: "true",
};
// The embedding provider's settings, both of them.
const embeddingSettings = {
  EMBEDDING_API_KEY: "cf-test",
  EMBEDDING_BASE_URL: "https://api.cloudflare.com/client/v4/accounts/0123abc/ai/v1",
};
const S3_SETTINGS = [...Object.keys(s3Env), "S3_PUBLIC_ENDPOINT"];

// env.ts validates process.env once, at import time, so each test stubs the
// environment and then imports a fresh copy of the module.
function loadEnv(overrides: Record<string, string | undefined> = {}) {
  for (const [name, value] of Object.entries({ ...validEnv, ...overrides })) {
    vi.stubEnv(name, value);
  }
  vi.resetModules();
  return import("@/env").then((module) => module.env);
}

beforeEach(() => {
  vi.stubEnv("AUTH_COOKIE_DOMAIN", undefined);
  for (const name of S3_SETTINGS) vi.stubEnv(name, undefined);
  for (const name of Object.keys(embeddingSettings)) vi.stubEnv(name, undefined);
  vi.stubEnv("TRUST_PROXY", undefined);
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("api env", () => {
  it("accepts a complete auth configuration, with no cookie domain by default", async () => {
    const env = await loadEnv();

    expect(env).toMatchObject(validEnv);
    expect(env.AUTH_COOKIE_DOMAIN).toBeUndefined();
  });

  it("accepts an optional cookie domain", async () => {
    const env = await loadEnv({ AUTH_COOKIE_DOMAIN: "resonory.com" });

    expect(env.AUTH_COOKIE_DOMAIN).toBe("resonory.com");
  });

  it.each(Object.keys(validEnv))("refuses to load when %s is missing", async (name) => {
    await expect(loadEnv({ [name]: undefined })).rejects.toThrow(name);
  });

  it("refuses an auth secret shorter than 32 characters", async () => {
    await expect(loadEnv({ BETTER_AUTH_SECRET: "a".repeat(31) })).rejects.toThrow(
      "BETTER_AUTH_SECRET",
    );
  });

  it("refuses an auth base URL that isn't a URL", async () => {
    await expect(loadEnv({ BETTER_AUTH_URL: "localhost:4000" })).rejects.toThrow("BETTER_AUTH_URL");
  });

  it.each(["not a url", "http://localhost:3000/", "http://localhost:3000/app"])(
    "refuses a web origin that isn't a bare origin (%s)",
    async (origin) => {
      await expect(loadEnv({ WEB_ORIGIN: origin })).rejects.toThrow("WEB_ORIGIN");
    },
  );

  it.each([
    "not a url",
    "https://allowed.example.com", // the wrong scheme for an extension origin
    "chrome-extension://abc/",
    "chrome-extension://abc/path",
  ])(
    "refuses an extension origin that isn't a bare chrome-extension:// origin (%s)",
    async (origin) => {
      await expect(loadEnv({ EXTENSION_ORIGIN: origin })).rejects.toThrow("EXTENSION_ORIGIN");
    },
  );

  it("trusts no proxy by default, or when TRUST_PROXY is empty", async () => {
    expect((await loadEnv()).TRUST_PROXY).toBeUndefined();
    expect((await loadEnv({ TRUST_PROXY: "" })).TRUST_PROXY).toBeUndefined();
  });

  it("reads TRUST_PROXY as proxy addresses and CIDR ranges", async () => {
    const value = "10.0.0.1, 172.16.0.0/12,::1";

    expect((await loadEnv({ TRUST_PROXY: value })).TRUST_PROXY).toBe(value);
  });

  // "1": a hop count, which Fastify 5 ignores, so it would silently trust no one.
  it.each(["true", "1", "load-balancer", "10.0.0.1/8/8", "10.0.0.0/x"])(
    "refuses TRUST_PROXY=%s",
    async (value) => {
      await expect(loadEnv({ TRUST_PROXY: value })).rejects.toThrow("TRUST_PROXY");
    },
  );

  it("leaves Thumbnail storage unconfigured by default", async () => {
    const env = await loadEnv();

    expect(env.s3Storage).toBeNull();
  });

  it("accepts a complete S3 configuration", async () => {
    const env = await loadEnv(s3Env);

    expect(env.s3Storage).toEqual({
      endpoint: "http://localhost:8334",
      region: "eu-west-1",
      accessKeyId: "resonory-dev",
      secretAccessKey: "resonory-dev-secret",
      bucket: "thumbnails",
      forcePathStyle: true,
      publicEndpoint: "http://localhost:8334",
    });
  });

  // Thumbnail links are signed for the browser, which may not reach the endpoint the
  // api talks to (a private network address, say).
  it("signs Thumbnail links at S3_PUBLIC_ENDPOINT when it's set", async () => {
    const env = await loadEnv({ ...s3Env, S3_PUBLIC_ENDPOINT: "https://bucket.example.com" });

    expect(env.s3Storage?.endpoint).toBe("http://localhost:8334");
    expect(env.s3Storage?.publicEndpoint).toBe("https://bucket.example.com");
  });

  it.each(["bucket.example.com", "ftp://bucket.example.com"])(
    "refuses a public S3 endpoint that isn't an http(s) URL (%s)",
    async (endpoint) => {
      await expect(loadEnv({ ...s3Env, S3_PUBLIC_ENDPOINT: endpoint })).rejects.toThrow(
        "S3_PUBLIC_ENDPOINT",
      );
    },
  );

  it("defaults the S3 region to us-east-1 and path-style addressing to off", async () => {
    const env = await loadEnv({ ...s3Env, S3_REGION: undefined, S3_FORCE_PATH_STYLE: undefined });

    expect(env.s3Storage?.region).toBe("us-east-1");
    expect(env.s3Storage?.forcePathStyle).toBe(false);
  });

  it("reads S3_FORCE_PATH_STYLE=false as off", async () => {
    const env = await loadEnv({ ...s3Env, S3_FORCE_PATH_STYLE: "false" });

    expect(env.s3Storage?.forcePathStyle).toBe(false);
  });

  it.each(["yes", "1", "TRUE"])("refuses S3_FORCE_PATH_STYLE=%s", async (value) => {
    await expect(loadEnv({ ...s3Env, S3_FORCE_PATH_STYLE: value })).rejects.toThrow(
      "S3_FORCE_PATH_STYLE",
    );
  });

  it.each(["localhost:8334", "ftp://localhost:8334", "not a url"])(
    "refuses an S3 endpoint that isn't an http(s) URL (%s)",
    async (endpoint) => {
      await expect(loadEnv({ ...s3Env, S3_ENDPOINT: endpoint })).rejects.toThrow("S3_ENDPOINT");
    },
  );

  // An empty value (`S3_BUCKET=` in a .env file) is unset, like every optional setting.
  it("treats empty S3 settings as unset", async () => {
    const empty = Object.fromEntries(S3_SETTINGS.map((name) => [name, ""]));

    const env = await loadEnv(empty);

    expect(env.s3Storage).toBeNull();
  });

  // Half a configuration is a typo or a missing variable, not a wish to run without
  // Thumbnails, so it refuses to start rather than silently turning them off.
  it.each(["S3_ENDPOINT", "S3_ACCESS_KEY_ID", "S3_SECRET_ACCESS_KEY", "S3_BUCKET"])(
    "refuses to start with an S3 configuration missing %s",
    async (name) => {
      await expect(loadEnv({ ...s3Env, [name]: undefined })).rejects.toThrow(name);
    },
  );

  it("refuses to start with an S3 configuration whose bucket is empty", async () => {
    await expect(loadEnv({ ...s3Env, S3_BUCKET: "" })).rejects.toThrow("S3_BUCKET");
  });

  it.each([
    ["S3_REGION", s3Env.S3_REGION],
    ["S3_FORCE_PATH_STYLE", s3Env.S3_FORCE_PATH_STYLE],
    ["S3_PUBLIC_ENDPOINT", "https://bucket.example.com"],
  ])("refuses to start with only %s set", async (name, value) => {
    await expect(loadEnv({ [name]: value })).rejects.toThrow("S3_ENDPOINT");
  });

  it("reads the embedding provider's API key and base URL", async () => {
    const env = await loadEnv(embeddingSettings);

    expect(env.embedding).toEqual({
      apiKey: "cf-test",
      baseUrl: "https://api.cloudflare.com/client/v4/accounts/0123abc/ai/v1",
    });
  });

  it.each([{}, { EMBEDDING_API_KEY: "", EMBEDDING_BASE_URL: "" }])(
    "starts without an embedding provider, given neither setting: %j",
    async (overrides) => {
      expect((await loadEnv(overrides)).embedding).toBeNull();
    },
  );

  // Half a configuration must not quietly turn search by meaning off.
  it.each([
    ["EMBEDDING_BASE_URL", { ...embeddingSettings, EMBEDDING_BASE_URL: "" }],
    ["EMBEDDING_API_KEY", { ...embeddingSettings, EMBEDDING_API_KEY: undefined }],
  ])("refuses to start when only %s is missing, naming it", async (missing, overrides) => {
    await expect(loadEnv(overrides)).rejects.toThrow(`- ${missing}: must be set together with`);
  });

  it.each(["api.cloudflare.com/client/v4", "ftp://api.cloudflare.com"])(
    "refuses an embedding base URL that isn't an http(s) URL (%s)",
    async (url) => {
      await expect(loadEnv({ ...embeddingSettings, EMBEDDING_BASE_URL: url })).rejects.toThrow(
        "EMBEDDING_BASE_URL",
      );
    },
  );
});
