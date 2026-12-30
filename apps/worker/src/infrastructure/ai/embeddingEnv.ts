import { z } from "zod";
import { parseWorkerEnv, unsetWhenEmpty } from "@/infrastructure/queue/envSettings";

export interface EmbeddingEnv {
  apiKey: string;
  baseUrl: string;
}

const schema = z
  .object({
    EMBEDDING_API_KEY: unsetWhenEmpty(z.string()),
    // zod's plain url() also accepts "api.cloudflare.com/client/v4".
    EMBEDDING_BASE_URL: unsetWhenEmpty(z.url({ protocol: /^https?$/ })),
  })
  .superRefine((value, ctx) => {
    // Half a configuration would silently leave embedding off, so name the half that's missing.
    const [set, missing] =
      value.EMBEDDING_API_KEY === undefined
        ? (["EMBEDDING_BASE_URL", "EMBEDDING_API_KEY"] as const)
        : (["EMBEDDING_API_KEY", "EMBEDDING_BASE_URL"] as const);
    if (value[set] !== undefined && value[missing] === undefined) {
      ctx.addIssue({
        code: "custom",
        path: [missing],
        message: `must be set together with ${set}`,
      });
    }
  });

/**
 * The embedding provider's settings from the environment, or null when neither
 * is set (or both are empty): the worker then runs without embedding. One
 * without the other, or a base URL that isn't an http(s) one, is a mistake that
 * throws at startup. The model isn't a setting: `EMBEDDING_MODEL` is shared code,
 * so the API and the worker can't use different ones.
 */
export function embeddingEnv(env: NodeJS.ProcessEnv): EmbeddingEnv | null {
  const { EMBEDDING_API_KEY: apiKey, EMBEDDING_BASE_URL: baseUrl } = parseWorkerEnv(schema, env);
  return apiKey !== undefined && baseUrl !== undefined ? { apiKey, baseUrl } : null;
}
