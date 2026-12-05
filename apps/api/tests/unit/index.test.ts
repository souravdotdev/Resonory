import "reflect-metadata";
import { afterEach, describe, expect, it, vi } from "vitest";

// ioredis connects as soon as it's constructed, so the rate-limit Redis and the
// BullMQ Item processing queue (on the shared Redis connection) are stand-ins, as in
// di/container.test.ts. The Postgres client connects lazily, on its first
// query, which no test here makes.
vi.mock("@/rate-limit-redis", () => ({ rateLimitRedis: { stub: "rate-limit redis" } }));
vi.mock("@/infrastructure/queue/itemProcessingQueue", () => ({
  itemProcessingQueue: { stub: "item processing queue" },
}));

// A complete, valid environment for the API and the database package.
const validEnv = {
  BETTER_AUTH_SECRET: "a".repeat(32),
  BETTER_AUTH_URL: "http://localhost:4000",
  GOOGLE_CLIENT_ID: "google-client-id",
  GOOGLE_CLIENT_SECRET: "google-client-secret",
  WEB_ORIGIN: "http://localhost:3000",
  EXTENSION_ORIGIN: "chrome-extension://abcdefghijklmnopabcdefghijklmnop",
  DATABASE_URL: "postgres://postgres:postgres@localhost:5433/resonory",
  S3_ENDPOINT: "http://localhost:8334",
  S3_ACCESS_KEY_ID: "resonory-dev",
  S3_SECRET_ACCESS_KEY: "resonory-dev-secret",
  S3_BUCKET: "thumbnails",
};

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
  vi.doUnmock("@/app");
});

describe("the API entrypoint", () => {
  // Imports the real @/index, which builds the full production container
  // (real ioredis/Postgres client construction against unreachable
  // services) — slow and variable enough on CI's runner to occasionally
  // miss the default 5s timeout; see di/container.test.ts for the same.
  const SLOW_ENTRYPOINT_TEST_TIMEOUT = 15000;

  it(
    "hands Fastify a pre-built logger instance, not its own default",
    async () => {
      for (const [name, value] of Object.entries(validEnv)) {
        vi.stubEnv(name, value);
      }

      const buildApp = vi.fn(async (_container: unknown, _options?: Record<string, unknown>) => ({
        listen: vi.fn(async () => {}),
        log: { error: vi.fn() },
      }));
      vi.doMock("@/app", () => ({ buildApp }));

      await import("@/index");

      expect(buildApp).toHaveBeenCalledTimes(1);
      const [, options] = buildApp.mock.calls[0]!;
      expect(options).toHaveProperty("loggerInstance");
      expect(options).not.toHaveProperty("logger");
    },
    SLOW_ENTRYPOINT_TEST_TIMEOUT,
  );
});
