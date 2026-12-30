import { type EmbeddingInput, TITLE_AND_DESCRIPTION_POSITION } from "@/domain/entities/Embedding";
import type { EmbeddableItem } from "@/domain/entities/Item";

/**
 * What to embed for an Item, and the position each Embedding takes: its title
 * and description together, whichever it has. An Item with neither has nothing
 * to embed.
 */
export function embeddingInputs({ title, description }: EmbeddableItem): EmbeddingInput[] {
  const text = [title, description]
    .map((words) => words?.trim())
    .filter(Boolean)
    .join("\n\n");
  return text ? [{ position: TITLE_AND_DESCRIPTION_POSITION, text }] : [];
}
