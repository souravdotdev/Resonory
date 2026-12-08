import type { ItemCard } from "@resonory/shared/schemas/items";
import { cardMeta } from "./item-card-meta";

/** The narrowest a card may get, and the space between cards, in px (DESIGN.md "Item grid"). */
export const MIN_COLUMN_WIDTH = 280;
export const GAP = 16;

/** How many columns fit a grid this wide: as many as fit the minimum width with the gap, at least one. */
export function columnCountFor(width: number): number {
  if (!(width > 0)) return 1;
  return Math.max(1, Math.floor((width + GAP) / (MIN_COLUMN_WIDTH + GAP)));
}

/** The width of one column of a grid this wide. */
export function columnWidthFor(width: number, columns: number): number {
  return width > 0 ? (width - GAP * (columns - 1)) / columns : MIN_COLUMN_WIDTH;
}

// The card's parts, in px: padding top and bottom, the gap between rows, and each row's line height.
const PADDING = 24;
const ROW_GAP = 8;
const BADGE_ROW = 16;
const TITLE_LINE = 20;
const BODY_LINE = 20;
const TAG_ROW = 20;
const META_ROW = 16;
// Rough width of one character at each size, for how many lines a text takes.
const TITLE_CHAR = 7.4;
const BODY_CHAR = 6.6;
const META_CHAR = 6.6;

function lines(text: string, charWidth: number, width: number, max: number): number {
  const perLine = Math.max(1, Math.floor((width - 24) / charWidth));
  return Math.min(max, Math.max(1, Math.ceil(text.length / perLine)));
}

/** A card's height in a column this wide, estimated from its parts: picture at 16:9, rows, clamped text. */
export function estimateHeight(item: ItemCard, columnWidth: number): number {
  const picture = item.thumbnailUrl ? (columnWidth * 9) / 16 : 0;
  const rows = [BADGE_ROW];
  rows.push(lines(item.title ?? item.sourceUrl, TITLE_CHAR, columnWidth, 3) * TITLE_LINE);
  if (item.description) rows.push(lines(item.description, BODY_CHAR, columnWidth, 2) * BODY_LINE);
  if (item.tags.length > 0) rows.push(TAG_ROW);
  // The meta line isn't clamped: a long failure message wraps.
  rows.push(lines(cardMeta(item).text, META_CHAR, columnWidth, Infinity) * META_ROW);
  return picture + PADDING + rows.reduce((sum, h) => sum + h, 0) + ROW_GAP * (rows.length - 1);
}

/**
 * Deals the Items, in order, into columns so reading stays left to right, newest to oldest: each goes into
 * the column with the smallest running height, which then grows by the card's estimate plus the gap.
 */
export function placeInColumns(
  items: ItemCard[],
  columns: number,
  columnWidth: number,
): ItemCard[][] {
  const stacks: ItemCard[][] = Array.from({ length: columns }, () => []);
  const heights = new Array<number>(columns).fill(0);
  for (const item of items) {
    let shortest = 0;
    for (let c = 1; c < columns; c++) if (heights[c]! < heights[shortest]!) shortest = c;
    stacks[shortest]!.push(item);
    heights[shortest]! += estimateHeight(item, columnWidth) + GAP;
  }
  return stacks;
}
