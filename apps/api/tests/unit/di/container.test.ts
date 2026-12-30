import "reflect-metadata";
import type { S3Client } from "@aws-sdk/client-s3";
import { afterEach, describe, expect, it, vi } from "vitest";
import { TOKENS } from "@/di/tokens";
import type { IEmbedder } from "@/domain/providers/IEmbedder";

// ioredis connects as soon as it's constructed, so the rate-limit Redis and the
// BullMQ Item processing queue (on the shared Redis connection) are stand-ins. The Postgres
// client connects lazily, on its first query, which no test here makes.
vi.mock("@/rate-limit-redis", () => ({ rateLimitRedis: { stub: "rate-limit redis" } }));
vi.mock("@/infrastructure/queue/itemProcessingQueue", () => ({
  itemProcessingQueue: { stub: "item processing queue" },
}));

// A complete, valid environment for the API and the database package, with
// Thumbnail storage in the local SeaweedFS (docker-compose.yml).
const validEnv = {
  BETTER_AUTH_SECRET: "a".repeat(32),
  BETTER_AUTH_URL: "http://localhost:4000",
  GOOGLE_CLIENT_ID: "google-client-id",
  GOOGLE_CLIENT_SECRET: "google-client-secret",
  WEB_ORIGIN: "http://localhost:3000",
  EXTENSION_ORIGIN: "chrome-extension://abcdefghijklmnopabcdefghijklmnop",
  DATABASE_URL: "postgres://postgres:postgres@localhost:5433/resonory",
  S3_ENDPOINT: "http://localhost:8334",
  S3_REGION: "us-east-1",
  S3_ACCESS_KEY_ID: "resonory-dev",
  S3_SECRET_ACCESS_KEY: "resonory-dev-secret",
  S3_BUCKET: "thumbnails",
  S3_FORCE_PATH_STYLE: "true",
  EMBEDDING_API_KEY: "cf-test",
  EMBEDDING_BASE_URL: "https://api.cloudflare.com/client/v4/accounts/0123abc/ai/v1",
};

// Every S3 setting unset: Thumbnail storage isn't configured.
const withoutStorage = {
  S3_ENDPOINT: undefined,
  S3_REGION: undefined,
  S3_ACCESS_KEY_ID: undefined,
  S3_SECRET_ACCESS_KEY: undefined,
  S3_BUCKET: undefined,
  S3_FORCE_PATH_STYLE: undefined,
};

// env.ts and the db client validate process.env at import time, so the
// environment is stubbed before a fresh copy of the container is imported.
async function productionContainer(overrides: Record<string, string | undefined> = {}) {
  for (const [name, value] of Object.entries({ ...validEnv, ...overrides })) {
    vi.stubEnv(name, value);
  }
  vi.resetModules();
  const { createContainer } = await import("@/di/container");
  // The fresh module graph has its own token Symbols.
  const { TOKENS: tokens } = await import("@/di/tokens");
  return { container: createContainer(), tokens };
}

afterEach(() => {
  vi.unstubAllEnvs();
});

// Every case below rebuilds the whole module graph (vi.resetModules),
// re-running every top-level side effect, including real (unreachable in CI
// and locally without the dev services) ioredis/Postgres client construction
// — slow and variable enough on a loaded or CI runner to occasionally miss
// the default 5s test timeout, confirmed on this repo's own CI run. An
// explicit, longer per-test timeout here, not a global bump that would also
// hide a genuine hang elsewhere in the suite.
const SLOW_CONTAINER_TEST_TIMEOUT = 15000;

describe("the production container", () => {
  it.each(Object.keys(TOKENS) as (keyof typeof TOKENS)[])(
    "resolves TOKENS.%s",
    async (name) => {
      const { container, tokens } = await productionContainer();

      expect(container.get(tokens[name])).toBeDefined();
    },
    SLOW_CONTAINER_TEST_TIMEOUT,
  );

  it(
    "signs Thumbnail links with S3 when it's configured",
    async () => {
      const { container, tokens } = await productionContainer();
      const { S3ThumbnailUrlProvider } =
        await import("@/infrastructure/storage/S3ThumbnailUrlProvider");

      expect(container.get(tokens.ThumbnailUrlProvider)).toBeInstanceOf(S3ThumbnailUrlProvider);
    },
    SLOW_CONTAINER_TEST_TIMEOUT,
  );

  // Signing is local, so the link shows how the S3 client was set up without a server.
  it.each([
    ["a path-style link to the bucket", {}, "http://localhost:8334/thumbnails/user-1/item-1.webp?"],
    [
      "a virtual-hosted link without path-style addressing",
      { S3_ENDPOINT: "https://storage.example.com", S3_FORCE_PATH_STYLE: undefined },
      "https://thumbnails.storage.example.com/user-1/item-1.webp?",
    ],
  ])(
    "signs %s at the configured endpoint",
    async (_case, overrides, expectedStart) => {
      const { container, tokens } = await productionContainer(overrides);
      const provider = container.get<{ resolve(key: string): Promise<string | null> }>(
        tokens.ThumbnailUrlProvider,
      );

      const url = await provider.resolve("user-1/item-1.webp");

      expect(url?.startsWith(expectedStart)).toBe(true);
      expect(new URL(url!).searchParams.get("X-Amz-Expires")).toBe("7200");
    },
    SLOW_CONTAINER_TEST_TIMEOUT,
  );

  // The api may reach the bucket at an address browsers can't (a private network one);
  // links are signed for the public address, while deletion stays on the api's own.
  it(
    "signs Thumbnail links at the public endpoint and deletes through the api's own",
    async () => {
      const { container, tokens } = await productionContainer({
        S3_ENDPOINT: "http://bucket.internal:8333",
        S3_PUBLIC_ENDPOINT: "https://bucket.example.com",
      });
      const provider = container.get<{ resolve(key: string): Promise<string | null> }>(
        tokens.ThumbnailUrlProvider,
      );
      const storeClient = container.get<S3Client>(tokens.ThumbnailS3Client);

      const url = await provider.resolve("user-1/item-1.webp");

      expect(url?.startsWith("https://bucket.example.com/thumbnails/user-1/item-1.webp?")).toBe(
        true,
      );
      expect((await storeClient.config.endpoint?.())?.hostname).toBe("bucket.internal");
    },
    SLOW_CONTAINER_TEST_TIMEOUT,
  );

  it(
    "deletes Thumbnail objects with S3 when it's configured",
    async () => {
      const { container, tokens } = await productionContainer();
      const { S3ThumbnailStore } = await import("@/infrastructure/storage/S3ThumbnailStore");

      expect(container.get(tokens.ThumbnailStore)).toBeInstanceOf(S3ThumbnailStore);
    },
    SLOW_CONTAINER_TEST_TIMEOUT,
  );

  it(
    "keeps Thumbnails in the configured bucket",
    async () => {
      const { container, tokens } = await productionContainer({ S3_BUCKET: "card-thumbnails" });

      expect(container.get(tokens.ThumbnailBucket)).toBe("card-thumbnails");
    },
    SLOW_CONTAINER_TEST_TIMEOUT,
  );

  it(
    "signs Thumbnail links for the configured region and access key",
    async () => {
      const { container, tokens } = await productionContainer({ S3_REGION: "eu-west-1" });
      const provider = container.get<{ resolve(key: string): Promise<string | null> }>(
        tokens.ThumbnailUrlProvider,
      );

      const url = await provider.resolve("user-1/item-1.webp");

      const credential = new URL(url!).searchParams.get("X-Amz-Credential");
      expect(credential).toMatch(/^resonory-dev\/\d{8}\/eu-west-1\/s3\/aws4_request$/);
    },
    SLOW_CONTAINER_TEST_TIMEOUT,
  );

  // The AWS SDK's default sends CRC32 checksums on every request, which not every
  // S3-compatible store accepts; WHEN_REQUIRED sends them only where S3 demands one.
  it(
    "computes and checks S3 checksums only when an operation requires one",
    async () => {
      const { container, tokens } = await productionContainer();
      const client = container.get<S3Client>(tokens.ThumbnailS3Client);

      expect(await client.config.requestChecksumCalculation()).toBe("WHEN_REQUIRED");
      expect(await client.config.responseChecksumValidation()).toBe("WHEN_REQUIRED");
    },
    SLOW_CONTAINER_TEST_TIMEOUT,
  );

  // Item cards then carry no Thumbnail (toItemCardOutput with no provider), and
  // Item deletion skips the Thumbnail object.
  it(
    "binds no Thumbnail ports without S3 configured",
    async () => {
      const { container, tokens } = await productionContainer(withoutStorage);

      expect(container.isBound(tokens.ThumbnailUrlProvider)).toBe(false);
      expect(container.isBound(tokens.ThumbnailStore)).toBe(false);
      expect(container.isBound(tokens.ThumbnailS3Client)).toBe(false);
      expect(container.isBound(tokens.ThumbnailSigningS3Client)).toBe(false);
      expect(container.isBound(tokens.ThumbnailBucket)).toBe(false);
    },
    SLOW_CONTAINER_TEST_TIMEOUT,
  );

  it(
    "refuses to build with only some S3 settings",
    async () => {
      await expect(productionContainer({ S3_BUCKET: undefined })).rejects.toThrow("S3_BUCKET");
    },
    SLOW_CONTAINER_TEST_TIMEOUT,
  );

  // The Library serves cards with or without Thumbnails.
  it.each([
    ["with S3 configured", {}],
    ["without S3 configured", withoutStorage],
  ])(
    "resolves the Library's use case %s",
    async (_case, overrides) => {
      const { container, tokens } = await productionContainer(overrides);
      const { ListItemsUseCase } = await import("@/application/use-cases/items/ListItemsUseCase");

      expect(container.get(tokens.ListItemsUseCase)).toBeInstanceOf(ListItemsUseCase);
    },
    SLOW_CONTAINER_TEST_TIMEOUT,
  );

  it(
    "wires the API key controller down to the Better Auth adapter",
    async () => {
      const { container, tokens } = await productionContainer(withoutStorage);
      const { ApiKeysController } = await import("@/interface/controllers/ApiKeysController");
      const { BetterAuthApiKeyProvider } =
        await import("@/infrastructure/auth/BetterAuthApiKeyProvider");

      expect(container.get(tokens.ApiKeysController)).toBeInstanceOf(ApiKeysController);
      expect(container.get(tokens.ApiKeyProvider)).toBeInstanceOf(BetterAuthApiKeyProvider);
    },
    SLOW_CONTAINER_TEST_TIMEOUT,
  );

  // Item deletion works with or without a Thumbnail store.
  it.each([
    ["with S3 configured", {}],
    ["without S3 configured", withoutStorage],
  ])(
    "resolves the Item deletion use case %s",
    async (_case, overrides) => {
      const { container, tokens } = await productionContainer(overrides);
      const { DeleteItemUseCase } = await import("@/application/use-cases/items/DeleteItemUseCase");

      expect(container.get(tokens.DeleteItemUseCase)).toBeInstanceOf(DeleteItemUseCase);
    },
    SLOW_CONTAINER_TEST_TIMEOUT,
  );
});

describe("the production container's embedder", () => {
  // The real client is only given a stand-in `fetch`, so nothing leaves the test.
  it(
    "asks the configured endpoint once with the key, and doesn't try a refused call again",
    async () => {
      const fetch = vi.fn(async (_url: unknown, _init?: RequestInit) =>
        Response.json({ error: { message: "Too many requests" } }, { status: 429 }),
      );
      vi.stubGlobal("fetch", fetch);
      try {
        const { container, tokens } = await productionContainer();
        const embedder = container.get<IEmbedder>(tokens.Embedder);

        await expect(embedder.embed("agile")).rejects.toThrow("The embedding model answered 429");

        expect(fetch).toHaveBeenCalledOnce();
        const [url, init] = fetch.mock.calls[0]!;
        expect(String(url)).toBe(
          "https://api.cloudflare.com/client/v4/accounts/0123abc/ai/v1/embeddings",
        );
        expect(new Headers(init?.headers).get("authorization")).toBe("Bearer cf-test");
        expect(JSON.parse(String(init?.body))).toEqual({
          model: "@cf/baai/bge-m3",
          input: ["agile"],
          encoding_format: "float",
        });
      } finally {
        vi.unstubAllGlobals();
      }
    },
    SLOW_CONTAINER_TEST_TIMEOUT,
  );

  // At its "debug" level the client prints the provider's answers, past the api's own logger.
  it(
    "keeps the client from logging, even with OPENAI_LOG set",
    async () => {
      const printed = (["debug", "info", "warn", "error", "log"] as const).map((method) =>
        vi.spyOn(console, method).mockImplementation(() => {}),
      );
      vi.stubGlobal("fetch", async () => new Response("agile", { status: 400 }));
      try {
        const { container, tokens } = await productionContainer({ OPENAI_LOG: "debug" });

        await expect(container.get<IEmbedder>(tokens.Embedder).embed("agile")).rejects.toThrow();

        expect(printed.flatMap((spy) => spy.mock.calls)).toEqual([]);
      } finally {
        vi.unstubAllGlobals();
        printed.forEach((spy) => spy.mockRestore());
      }
    },
    SLOW_CONTAINER_TEST_TIMEOUT,
  );

  it(
    "is left out without the embedding settings, and search by meaning still resolves",
    async () => {
      const { container, tokens } = await productionContainer({
        EMBEDDING_API_KEY: undefined,
        EMBEDDING_BASE_URL: undefined,
      });

      expect(container.isBound(tokens.Embedder)).toBe(false);
      expect(container.get(tokens.SearchItemsUseCase)).toBeDefined();
    },
    SLOW_CONTAINER_TEST_TIMEOUT,
  );
});

describe("the production container's Storage warning", () => {
  // The container's logger, swapped for one that records its warnings.
  async function warningsFrom(overrides: Record<string, string | undefined>) {
    const warn = vi.fn();
    vi.doMock("@resonory/logger", async (importOriginal) => ({
      ...(await importOriginal<typeof import("@resonory/logger")>()),
      createLogger: () => ({ warn, info: vi.fn(), error: vi.fn(), child: vi.fn() }),
    }));
    try {
      await productionContainer(overrides);
    } finally {
      vi.doUnmock("@resonory/logger");
    }
    return warn.mock.calls.map(([message]) => message);
  }

  it(
    "warns once that Thumbnails are off when S3 isn't configured",
    async () => {
      const warnings = await warningsFrom(withoutStorage);

      expect(warnings).toEqual([
        "Thumbnail storage (S3_*) isn't configured; Item cards get no Thumbnails, and Item deletion leaves Thumbnail objects behind",
      ]);
    },
    SLOW_CONTAINER_TEST_TIMEOUT,
  );

  it(
    "warns about nothing when S3 is configured",
    async () => {
      expect(await warningsFrom({})).toEqual([]);
    },
    SLOW_CONTAINER_TEST_TIMEOUT,
  );
});
