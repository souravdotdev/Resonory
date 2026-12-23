import { inject, injectable, optional } from "inversify";
import { toItemCardOutput } from "@/application/dto/items/ItemCardOutput";
import {
  toItemDetailOutput,
  type ItemDetailOutput,
} from "@/application/dto/items/ItemDetailOutput";
import { TOKENS } from "@/di/tokens";
import type { ItemRef } from "@/domain/entities/Item";
import { NotFoundError } from "@/domain/errors";
import type { IThumbnailUrlProvider } from "@/domain/providers/IThumbnailUrlProvider";
import type { IItemRepository } from "@/domain/repositories/IItemRepository";
import type { ITagRepository } from "@/domain/repositories/ITagRepository";

export type GetItemInput = ItemRef;

/**
 * One of the User's Items in full: its card plus its Text, which the Library
 * leaves out. An Item that isn't the User's, or doesn't exist, is a
 * `NotFoundError`, so nothing reveals whose an Item is.
 */
@injectable()
export class GetItemUseCase {
  constructor(
    @inject(TOKENS.ItemRepository) private readonly items: IItemRepository,
    @inject(TOKENS.TagRepository) private readonly tags: ITagRepository,
    @inject(TOKENS.ThumbnailUrlProvider)
    @optional()
    private readonly thumbnails?: IThumbnailUrlProvider,
  ) {}

  async execute(input: GetItemInput): Promise<ItemDetailOutput> {
    const item = await this.items.findById(input.userId, input.itemId);
    if (!item) throw new NotFoundError(`Item ${input.itemId} not found`);
    const tags = await this.tags.listOnItem(input.userId, input.itemId);
    return toItemDetailOutput(item, await toItemCardOutput(item, tags, this.thumbnails));
  }
}
