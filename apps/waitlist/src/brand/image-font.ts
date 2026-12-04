import { readFile } from "node:fs/promises";
import { join } from "node:path";

/**
 * Resonory Primary for generated images (the OG image). `ImageResponse` reads
 * neither woff2 nor variable fonts, so `fonts/` holds a static TTF instance of
 * `packages/ui/fonts/Resonory-primary.woff2` at DESIGN.md's headline setting
 * (opsz 48, weight 525). These images are rendered at build time, from the
 * app's folder.
 */
export async function loadResonoryPrimaryDisplay() {
  const data = await readFile(
    join(process.cwd(), "src/brand/fonts/resonory-primary-display-525.ttf"),
  );
  return { name: "Resonory Primary", data, weight: 500 as const, style: "normal" as const };
}
