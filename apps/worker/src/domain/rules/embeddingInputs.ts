import { type EmbeddingInput, TITLE_AND_DESCRIPTION_POSITION } from "@/domain/entities/Embedding";
import type { EmbeddableItem } from "@/domain/entities/Item";
import { passagesOf } from "@/domain/rules/passages";

/**
 * What to embed for an Item, and the position each Embedding takes: its title
 * and description together, whichever it has, then its Text's passages, each
 * under the title so it says what it's from. An Item with no words at all has
 * nothing to embed.
 */
export function embeddingInputs({ title, description, text }: EmbeddableItem): EmbeddingInput[] {
  const about = paragraphs(title, description);
  const passages = passagesOf(text ?? "").map((passage, index) => ({
    position: TITLE_AND_DESCRIPTION_POSITION + 1 + index,
    text: paragraphs(title, passage),
  }));
  return about
    ? [{ position: TITLE_AND_DESCRIPTION_POSITION, text: about }, ...passages]
    : passages;
}

/** The words that aren't blank, a blank line apart. */
function paragraphs(...words: (string | null)[]): string {
  return words
    .map((some) => some?.trim())
    .filter(Boolean)
    .join("\n\n");
}
