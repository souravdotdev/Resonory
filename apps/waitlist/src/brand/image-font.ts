import { readFile } from "node:fs/promises";
import { join } from "node:path";

/** The family the display cut is registered under: the hero headline. */
export const IMAGE_DISPLAY_FONT = "Resonory Primary";
/** The family the text cuts are registered under: everything set below 20px. */
export const IMAGE_TEXT_FONT = "Resonory Primary Text";

/**
 * Resonory Primary for generated images (the OG image). `ImageResponse` reads
 * neither woff2 nor variable fonts, so `fonts/` holds static TTF instances of
 * `packages/ui/fonts/Resonory-primary.woff2`, each at the optical size and
 * weight the page renders it at:
 *
 * - display, opsz 48 / weight 525: the headline (registered as 500)
 * - text, opsz 15 / weight 400: the paragraph, meta lines and fine print
 * - text, opsz 14 / weight 550: the Item title, the button and emphasis
 *   (registered as 600)
 *
 * These images are rendered at build time, from the app's folder.
 */
export async function loadResonoryImageFonts() {
  const read = (file: string) => readFile(join(process.cwd(), "src/brand/fonts", file));
  const [display, text, textStrong] = await Promise.all([
    read("resonory-primary-display-525.ttf"),
    read("resonory-primary-text-400.ttf"),
    read("resonory-primary-text-550.ttf"),
  ]);
  return [
    { name: IMAGE_DISPLAY_FONT, data: display, weight: 500 as const, style: "normal" as const },
    { name: IMAGE_TEXT_FONT, data: text, weight: 400 as const, style: "normal" as const },
    { name: IMAGE_TEXT_FONT, data: textStrong, weight: 600 as const, style: "normal" as const },
  ];
}
