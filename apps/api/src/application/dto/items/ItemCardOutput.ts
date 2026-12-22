import type {
  ItemCard,
  ItemStatus as SharedItemStatus,
  ItemType as SharedItemType,
  TagSource as SharedTagSource,
} from "@resonory/shared/schemas/items";
import { toItemTagsOutput } from "@/application/dto/tags/ItemTagsOutput";
import type { ItemStatus, ItemSummary, ItemType } from "@/domain/entities/Item";
import type { AppliedTag, TagSource } from "@/domain/entities/Tag";
import type { IThumbnailUrlProvider } from "@/domain/providers/IThumbnailUrlProvider";

/** The Item card: an Item as the Library shows it. `ItemDetailOutput` adds the Text. */
export type ItemCardOutput = ItemCard;

// The shared schema can't import the domain, so both keep their own Item type, status and
// Tag source lists. These fail the build if either side gains or loses a value the other lacks.
type Equals<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false) : false;
const itemTypesMatch: Equals<ItemType, SharedItemType> = true;
const itemStatusesMatch: Equals<ItemStatus, SharedItemStatus> = true;
const tagSourcesMatch: Equals<TagSource, SharedTagSource> = true;
void itemTypesMatch;
void itemStatusesMatch;
void tagSourcesMatch;

// Why an Item failed isn't stored; the worker logs it. Every Failed card gets the same message.
const FAILURE_MESSAGE = "We couldn't process this link. Try again.";

/**
 * Builds the Item card for an Item and its applied Tags, signing the Thumbnail URL.
 * With no Thumbnail provider (Thumbnail storage isn't configured), the card shows no Thumbnail.
 * A card never shows an Item's Text, so an Item without it (an `ItemSummary`) is enough.
 */
export async function toItemCardOutput(
  item: ItemSummary,
  tags: readonly AppliedTag[],
  thumbnails?: IThumbnailUrlProvider,
): Promise<ItemCardOutput> {
  const thumbnailUrl =
    item.thumbnailKey && thumbnails ? await thumbnails.resolve(item.thumbnailKey) : null;
  return toItemCardOutputWithThumbnailUrl(item, tags, thumbnailUrl);
}

/**
 * Builds the Item card for an Item and its applied Tags, with a Thumbnail URL
 * that's already been signed (or null for no Thumbnail). The Library signs all
 * its Thumbnails in one go, then builds each card with this.
 */
export function toItemCardOutputWithThumbnailUrl(
  item: ItemSummary,
  tags: readonly AppliedTag[],
  thumbnailUrl: string | null,
): ItemCardOutput {
  return {
    id: item.id,
    sourceUrl: item.sourceUrl,
    type: item.type,
    status: item.status,
    title: item.title,
    description: item.description,
    thumbnailUrl,
    failureMessage: item.status === "failed" ? FAILURE_MESSAGE : null,
    createdAt: item.createdAt.toISOString(),
    tags: toItemTagsOutput(tags),
  };
}
