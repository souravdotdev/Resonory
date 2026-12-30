import "reflect-metadata";
import { UnrecoverableError } from "bullmq";
import { Container } from "inversify";
import { describe, expect, it, vi } from "vitest";
import type { EmbedItemResult } from "@/application/dto/items/EmbedItemResult";
import type { EmbedItemUseCase } from "@/application/use-cases/items/EmbedItemUseCase";
import { WORKER_TOKENS } from "@/di/tokens";
import { embedItem } from "@/interface/processors/embedItem.processor";
import { createRecordingLogger } from "../../testLogger";

const ITEM_ID = "00000000-0000-4000-8000-000000000001";
const USER_ID = "7f1c2b9e-1a2b-4c3d-8e9f-0a1b2c3d4e5f";

function testContainer(execute: () => Promise<EmbedItemResult>) {
  const logger = createRecordingLogger();
  const useCase = { execute: vi.fn(execute) };
  const container = new Container();
  container
    .bind<Pick<EmbedItemUseCase, "execute">>(WORKER_TOKENS.EmbedItemUseCase)
    .toConstantValue(useCase);
  container.bind(WORKER_TOKENS.Logger).toConstantValue(logger);
  return { container, logger, useCase };
}

describe("an Embed Item job", () => {
  it("embeds the Item named by the job, scoped to its User", async () => {
    const { container, useCase } = testContainer(async () => ({ outcome: "missing" }));

    await embedItem(container, { itemId: ITEM_ID, userId: USER_ID });

    expect(useCase.execute).toHaveBeenCalledExactlyOnceWith({ itemId: ITEM_ID, userId: USER_ID });
  });

  it("logs how many Embeddings the Item has, and how many are passages", async () => {
    const { container, logger } = testContainer(async () => ({
      outcome: "embedded",
      embeddings: 4,
      passages: 3,
    }));

    await embedItem(container, { itemId: ITEM_ID, userId: USER_ID });

    expect(logger.logs).toEqual([
      {
        level: "info",
        bindings: { itemId: ITEM_ID },
        fields: { embeddings: 4, passages: 3 },
        msg: "Item is embedded",
      },
    ]);
  });

  it("logs that an Item with no words has nothing to embed", async () => {
    const { container, logger } = testContainer(async () => ({ outcome: "empty" }));

    await embedItem(container, { itemId: ITEM_ID, userId: USER_ID });

    expect(logger.logs).toEqual([
      {
        level: "info",
        bindings: { itemId: ITEM_ID },
        fields: {},
        msg: "Item has no words to embed",
      },
    ]);
  });

  it("logs at info that embedding is skipped when no provider is configured", async () => {
    const { container, logger } = testContainer(async () => ({ outcome: "unconfigured" }));

    await embedItem(container, { itemId: ITEM_ID, userId: USER_ID });

    expect(logger.logs).toEqual([
      {
        level: "info",
        bindings: { itemId: ITEM_ID },
        fields: {},
        msg: "Embedding isn't configured; the Item gets no Embeddings",
      },
    ]);
  });

  it("logs that a missing Item has nothing to embed", async () => {
    const { container, logger } = testContainer(async () => ({ outcome: "missing" }));

    await embedItem(container, { itemId: ITEM_ID, userId: USER_ID });

    expect(logger.logs).toEqual([
      {
        level: "info",
        bindings: { itemId: ITEM_ID },
        fields: {},
        msg: "Item no longer exists; nothing to embed",
      },
    ]);
  });

  it("lets a provider error through, so BullMQ retries the job", async () => {
    const { container } = testContainer(async () => {
      throw new Error("429 Too many requests");
    });

    await expect(embedItem(container, { itemId: ITEM_ID, userId: USER_ID })).rejects.toThrow(
      "429 Too many requests",
    );
  });

  it("fails a payload that names no Item without a retry", async () => {
    const { container, useCase } = testContainer(async () => ({ outcome: "missing" }));

    await expect(embedItem(container, { itemId: "not-a-uuid" })).rejects.toBeInstanceOf(
      UnrecoverableError,
    );
    expect(useCase.execute).not.toHaveBeenCalled();
  });
});
