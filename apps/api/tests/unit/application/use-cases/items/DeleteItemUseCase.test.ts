import "reflect-metadata";
import { describe, expect, it, vi } from "vitest";
import { DeleteItemUseCase } from "@/application/use-cases/items/DeleteItemUseCase";
import { NotFoundError } from "@/domain/errors";
import type { IThumbnailStore } from "@/domain/providers/IThumbnailStore";
import type { IItemRepository } from "@/domain/repositories/IItemRepository";

const USER_ID = "7f1c2b9e-1a2b-4c3d-8e9f-0a1b2c3d4e5f";
const OTHER_USER_ID = "2b8d4f60-5c1e-4a7b-9d3f-6e0a1c2b3d4e";
const ITEM_ID = "00000000-0000-4000-8000-000000000001";
const MISSING_ITEM_ID = "00000000-0000-4000-8000-0000000000ff";

// An in-memory Item repository holding (userId, itemId) pairs; `events` records the order of effects.
function itemsInMemory(events: string[], held: Array<[string, string]> = [[USER_ID, ITEM_ID]]) {
  const rows = [...held];
  const repository: IItemRepository = {
    create: async () => {
      throw new Error("Saving Items isn't part of deleting");
    },
    findById: async () => null,
    listForUser: async () => [],
    delete: vi.fn(async (userId: string, itemId: string) => {
      const index = rows.findIndex(([u, i]) => u === userId && i === itemId);
      if (index === -1) return false;
      rows.splice(index, 1);
      events.push("item deleted");
      return true;
    }),
  };
  return { repository, rows };
}

const thumbnailsRecording = (events: string[]): IThumbnailStore => ({
  delete: vi.fn(async () => {
    events.push("thumbnail deleted");
  }),
});

const loggerRecording = () => ({ warn: vi.fn() });

describe("DeleteItemUseCase", () => {
  it("deletes the User's own Item", async () => {
    const events: string[] = [];
    const { repository, rows } = itemsInMemory(events);
    const useCase = new DeleteItemUseCase(repository, thumbnailsRecording(events));

    await expect(
      useCase.execute({ userId: USER_ID, itemId: ITEM_ID }, loggerRecording()),
    ).resolves.toBeUndefined();

    expect(rows).toEqual([]);
  });

  it("reports an Item that doesn't exist as not found, and removes no Thumbnail", async () => {
    const events: string[] = [];
    const { repository } = itemsInMemory(events, []);
    const thumbnails = thumbnailsRecording(events);
    const useCase = new DeleteItemUseCase(repository, thumbnails);

    await expect(
      useCase.execute({ userId: USER_ID, itemId: ITEM_ID }, loggerRecording()),
    ).rejects.toBeInstanceOf(NotFoundError);

    expect(thumbnails.delete).not.toHaveBeenCalled();
  });

  it("reports another User's Item exactly like a missing one, and leaves it and its Thumbnail alone", async () => {
    const events: string[] = [];
    const { repository, rows } = itemsInMemory(events, [[OTHER_USER_ID, ITEM_ID]]);
    const thumbnails = thumbnailsRecording(events);
    const useCase = new DeleteItemUseCase(repository, thumbnails);

    const foreign = await useCase
      .execute({ userId: USER_ID, itemId: ITEM_ID }, loggerRecording())
      .catch((error: unknown) => error);
    const missing = await useCase
      .execute({ userId: USER_ID, itemId: MISSING_ITEM_ID }, loggerRecording())
      .catch((error: unknown) => error);

    expect(foreign).toBeInstanceOf(NotFoundError);
    expect(missing).toBeInstanceOf(NotFoundError);
    expect((foreign as Error).message.replace(ITEM_ID, "<id>")).toBe(
      (missing as Error).message.replace(MISSING_ITEM_ID, "<id>"),
    );
    expect(rows).toEqual([[OTHER_USER_ID, ITEM_ID]]);
    expect(thumbnails.delete).not.toHaveBeenCalled();
  });

  it("removes the Item's Thumbnail at its fixed key, after the Item", async () => {
    const events: string[] = [];
    const { repository } = itemsInMemory(events);
    const thumbnails = thumbnailsRecording(events);
    const useCase = new DeleteItemUseCase(repository, thumbnails);

    await useCase.execute({ userId: USER_ID, itemId: ITEM_ID }, loggerRecording());

    expect(thumbnails.delete).toHaveBeenCalledOnce();
    expect(thumbnails.delete).toHaveBeenCalledWith(`${USER_ID}/${ITEM_ID}.webp`);
    expect(events).toEqual(["item deleted", "thumbnail deleted"]);
  });

  it("still deletes the Item and logs a warning when Storage fails to delete the Thumbnail", async () => {
    const events: string[] = [];
    const { repository, rows } = itemsInMemory(events);
    const thumbnails: IThumbnailStore = {
      delete: vi.fn(async () => {
        throw new Error("Storage is down");
      }),
    };
    const logger = loggerRecording();
    const useCase = new DeleteItemUseCase(repository, thumbnails);

    await expect(
      useCase.execute({ userId: USER_ID, itemId: ITEM_ID }, logger),
    ).resolves.toBeUndefined();

    expect(rows).toEqual([]);
    expect(logger.warn).toHaveBeenCalledOnce();
    expect(logger.warn).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: USER_ID,
        itemId: ITEM_ID,
        thumbnailKey: `${USER_ID}/${ITEM_ID}.webp`,
      }),
      expect.any(String),
    );
  });

  it("deletes the Item when no Thumbnail storage is configured", async () => {
    const events: string[] = [];
    const { repository, rows } = itemsInMemory(events);
    const useCase = new DeleteItemUseCase(repository);

    await expect(
      useCase.execute({ userId: USER_ID, itemId: ITEM_ID }, loggerRecording()),
    ).resolves.toBeUndefined();

    expect(rows).toEqual([]);
  });
});
