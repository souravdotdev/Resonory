import { describe, expect, it } from "vitest";
import { embeddingEnv } from "@/infrastructure/ai/embeddingEnv";

const BASE_URL = "https://api.cloudflare.com/client/v4/accounts/0123abc/ai/v1";

describe("embeddingEnv", () => {
  it("reads the API key and base URL", () => {
    expect(embeddingEnv({ EMBEDDING_API_KEY: "cf-test", EMBEDDING_BASE_URL: BASE_URL })).toEqual({
      apiKey: "cf-test",
      baseUrl: BASE_URL,
    });
  });

  it.each([{}, { EMBEDDING_API_KEY: "", EMBEDDING_BASE_URL: "" }])(
    "is null, so embedding is off, with neither: %j",
    (env) => {
      expect(embeddingEnv(env)).toBeNull();
    },
  );

  // Half a configuration must not quietly turn embedding off.
  it.each([
    ["EMBEDDING_BASE_URL", { EMBEDDING_API_KEY: "cf-test", EMBEDDING_BASE_URL: "" }],
    ["EMBEDDING_API_KEY", { EMBEDDING_BASE_URL: BASE_URL }],
  ])("refuses to start when only %s is missing, naming it", (missing, env) => {
    expect(() => embeddingEnv(env)).toThrow(`- ${missing}: must be set together with`);
  });

  it.each(["api.cloudflare.com/client/v4", "ftp://api.cloudflare.com"])(
    "refuses to start when EMBEDDING_BASE_URL is %s",
    (url) => {
      expect(() => embeddingEnv({ EMBEDDING_API_KEY: "cf-test", EMBEDDING_BASE_URL: url })).toThrow(
        "EMBEDDING_BASE_URL",
      );
    },
  );
});
