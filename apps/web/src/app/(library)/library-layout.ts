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

// The card's parts, in px. Each mirrors the classes in `item-card-view.tsx`; change them together.
/** The text block's padding: `p-3` is 12px each side. */
const CARD_PADDING_X = 24;
const CARD_PADDING_Y = 24;
/** The gap between rows: `gap-2`. */
const ROW_GAP = 8;
/** Each row's height: the line height of its text (`leading-4` is 16, `leading-5` is 20). */
const BADGE_ROW_HEIGHT = 20;
const TITLE_LINE_HEIGHT = 20;
const BODY_LINE_HEIGHT = 20;
const TAG_ROW_HEIGHT = 20;
const META_LINE_HEIGHT = 16;
/** An untitled Item shows its Source URL in its place, on one truncated line (`leading-4`). */
const UNTITLED_LINE_HEIGHT = 16;
/** The picture's `aspect-video` ratio, height over width. */
const PICTURE_RATIO = 9 / 16;
/** The most lines the title and the description clamp to (`line-clamp-3`, `line-clamp-2`). */
const TITLE_MAX_LINES = 3;
const BODY_MAX_LINES = 2;
// A rough width of one character at each text size (14px title, 13px body, 12px meta), for how many lines a text takes.
const TITLE_CHAR_WIDTH = 7.4;
const BODY_CHAR_WIDTH = 6.6;
const META_CHAR_WIDTH = 6.6;

/** Characters drawn about twice as wide as a Latin letter: CJK, Hangul, full-width forms and emoji. */
const WIDE_CHARACTER =
  /[\u1100-\u115F\u2E80-\uA4CF\uAC00-\uD7A3\uF900-\uFAFF\uFE30-\uFE4F\uFF00-\uFF60\uFFE0-\uFFE6\u{20000}-\u{3FFFD}]|\p{Emoji_Presentation}/u;

/** A text's length in Latin letters, a wide character counting as two. */
function textUnits(text: string): number {
  let units = 0;
  for (const character of text) units += WIDE_CHARACTER.test(character) ? 2 : 1;
  return units;
}

/** How many lines a text takes in a card this wide, at least one and at most `max`. */
function lineCount(text: string, charWidth: number, cardWidth: number, max: number): number {
  const perLine = Math.max(1, Math.floor((cardWidth - CARD_PADDING_X) / charWidth));
  return Math.min(max, Math.max(1, Math.ceil(textUnits(text) / perLine)));
}

/** A card's height in a column this wide, estimated from its parts: picture at 16:9, rows, clamped text. */
export function estimateHeight(item: ItemCard, columnWidth: number): number {
  const picture = item.thumbnailUrl ? columnWidth * PICTURE_RATIO : 0;
  const rows = [BADGE_ROW_HEIGHT];
  rows.push(
    item.title
      ? lineCount(item.title, TITLE_CHAR_WIDTH, columnWidth, TITLE_MAX_LINES) * TITLE_LINE_HEIGHT
      : UNTITLED_LINE_HEIGHT,
  );
  if (item.description) {
    rows.push(
      lineCount(item.description, BODY_CHAR_WIDTH, columnWidth, BODY_MAX_LINES) * BODY_LINE_HEIGHT,
    );
  }
  if (item.tags.length > 0) rows.push(TAG_ROW_HEIGHT);
  // The meta line isn't clamped: a long failure message wraps.
  rows.push(
    lineCount(cardMeta(item).text, META_CHAR_WIDTH, columnWidth, Infinity) * META_LINE_HEIGHT,
  );
  const rowsHeight = rows.reduce((sum, height) => sum + height, 0);
  return picture + CARD_PADDING_Y + rowsHeight + ROW_GAP * (rows.length - 1);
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
    for (let column = 1; column < columns; column++) {
      if (heights[column]! < heights[shortest]!) shortest = column;
    }
    stacks[shortest]!.push(item);
    heights[shortest]! += estimateHeight(item, columnWidth) + GAP;
  }
  return stacks;
}
