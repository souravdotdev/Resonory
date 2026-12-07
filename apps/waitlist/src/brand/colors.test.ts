// @vitest-environment node
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { brandColors } from "./colors";

// DESIGN.md's frontmatter is the source of truth for every colour.
const designMd = readFileSync(join(__dirname, "../../../../DESIGN.md"), "utf8");
// The theme is declared once, in the shared UI package, and the waitlist imports it.
const themeCss = readFileSync(join(__dirname, "../../../../packages/ui/src/theme.css"), "utf8");

function designColors(): Record<string, string> {
  const frontmatter = /^---\n([\s\S]*?)\n---\n/.exec(designMd)?.[1] ?? "";
  const block = /^colors:\n((?: {2}.+\n?)+)/m.exec(frontmatter)?.[1] ?? "";
  return Object.fromEntries(
    [...block.matchAll(/^ {2}([\w-]+): "(#[0-9A-Fa-f]{6,8})"/gm)].map((m) => [m[1], m[2]]),
  );
}

const camel = (name: string) => name.replace(/-(\w)/g, (_, c: string) => c.toUpperCase());

const colors = Object.entries(designColors());

describe("the shared theme, as the waitlist uses it", () => {
  it("reads DESIGN.md's colours", () => {
    expect(colors.length).toBeGreaterThanOrEqual(18);
  });

  it.each(colors)("declares %s in the shared CSS theme with DESIGN.md's value", (name, value) => {
    const declared = new RegExp(`--color-${name}:\\s*(#[0-9A-Fa-f]{6,8});`).exec(themeCss)?.[1];
    expect(declared?.toUpperCase()).toBe(value.toUpperCase());
  });

  it.each(colors)("mirrors %s in the brand colour module", (name, value) => {
    const mirrored = (brandColors as Record<string, string>)[camel(name)];
    expect(mirrored?.toUpperCase()).toBe(value.toUpperCase());
  });

  it("uses DESIGN.md's spring easing", () => {
    expect(themeCss).toMatch(/--ease-spring:\s*cubic-bezier\(0\.32, 0\.72, 0, 1\);/);
  });
});
