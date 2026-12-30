import type { Redis } from "ioredis";
import { redisConnection } from "@resonory/db/redis";

/**
 * A Redis connection for a command that runs once and ends. The shared one waits
 * for Redis for ever, as a worker should; a command would hang. This one gives up
 * after a few tries, and on a command Redis doesn't answer, so the error reaches
 * the operator.
 */
export const failFastRedis: Redis = redisConnection.duplicate({
  maxRetriesPerRequest: 3,
  connectTimeout: 5_000,
  commandTimeout: 5_000,
  retryStrategy: (attempt: number) => (attempt > 3 ? null : attempt * 200),
});

// The shared connection opened when it was imported. Nothing in such a command
// uses it, and it would keep the process from ending.
redisConnection.disconnect();
