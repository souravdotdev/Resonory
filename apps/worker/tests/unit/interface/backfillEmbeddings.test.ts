import "reflect-metadata";
import { Container } from "inversify";
import { describe, expect, it, vi } from "vitest";
import type { BackfillEmbeddingsResult } from "@/application/dto/items/BackfillEmbeddingsResult";
import { WORKER_TOKENS } from "@/di/tokens";
import { backfillEmbeddings, backfillOptions } from "@/interface/backfillEmbeddings";
import { createRecordingLogger } from "../testLogger";

// Runs the command over a use case ending this way: whether it succeeded, and what it logged.
async function run(result: BackfillEmbeddingsResult, limit?: number) {
  const logger = createRecordingLogger();
  const container = new Container();
  container.bind(WORKER_TOKENS.Logger).toConstantValue(logger);
  const execute = vi.fn(async (_options: { limit?: number }) => result);
  container.bind(WORKER_TOKENS.BackfillEmbeddingsUseCase).toConstantValue({ execute });
  const succeeded = await backfillEmbeddings(container, { limit });
  expect(execute).toHaveBeenCalledExactlyOnceWith({ limit });
  return { succeeded, logs: logger.logs.map(({ level, fields, msg }) => ({ level, fields, msg })) };
}

describe("backfillEmbeddings", () => {
  it("reports how many Items it queued, and how many already were", async () => {
    expect(await run({ outcome: "finished", queued: 12, alreadyQueued: 3 })).toEqual({
      succeeded: true,
      logs: [
        {
          level: "info",
          fields: { queued: 12, alreadyQueued: 3 },
          msg: "the backfill is done; the embedding worker does the rest",
        },
      ],
    });
  });

  it("says that it stopped at its limit, which isn't a failure", async () => {
    expect(await run({ outcome: "limited", queued: 500, alreadyQueued: 3 }, 500)).toEqual({
      succeeded: true,
      logs: [
        {
          level: "info",
          fields: { queued: 500, alreadyQueued: 3 },
          msg: "the backfill reached its limit; run it again later for any Items left",
        },
      ],
    });
  });

  it("says that embedding isn't configured, which isn't a failure", async () => {
    expect(await run({ outcome: "unconfigured" })).toEqual({
      succeeded: true,
      logs: [
        { level: "warn", fields: {}, msg: "embedding isn't configured; no Items were queued" },
      ],
    });
  });

  it("fails on an error, with what it had queued and the error's name, never its message", async () => {
    const error = Object.assign(new Error("Failed query: select title 'My diary'"), {
      code: "ECONNREFUSED",
    });

    const { succeeded, logs } = await run({
      outcome: "stopped",
      queued: 7,
      alreadyQueued: 1,
      error,
    });

    expect(succeeded).toBe(false);
    expect(logs).toEqual([
      {
        level: "error",
        fields: { queued: 7, alreadyQueued: 1, err: "Error (ECONNREFUSED)" },
        msg: "the backfill stopped early; run it again to queue the rest",
      },
    ]);
  });
});

describe("backfillOptions", () => {
  it("has no limit by default", () => {
    expect(backfillOptions([])).toEqual({ limit: undefined });
  });

  it.each([[["--limit", "500"]], [["--limit=500"]]])("reads the limit from %j", (args) => {
    expect(backfillOptions(args)).toEqual({ limit: 500 });
  });

  // A mistyped limit that was ignored would queue every Item.
  it.each([
    [["--limit"]],
    [["--limit", "0"]],
    [["--limit", "-5"]],
    [["--limit", "1.5"]],
    [["--limit", "lots"]],
    [["--limit="]],
    [["--limt", "500"]],
    [["500"]],
  ])("refuses %j", (args) => {
    expect(() => backfillOptions(args)).toThrow();
  });
});
