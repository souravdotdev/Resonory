import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// DESIGN.md's frontmatter is the source of truth for every colour; theme.css
// is the one place the apps' Tailwind theme declares them.
const designMd = readFileSync(new URL("../../../DESIGN.md", import.meta.url), "utf8");
const themeCss = readFileSync(new URL("./theme.css", import.meta.url), "utf8");
const baseCss = readFileSync(new URL("./base.css", import.meta.url), "utf8");

function designColors(): [string, string][] {
  const frontmatter = /^---\n([\s\S]*?)\n---\n/.exec(designMd)?.[1] ?? "";
  const block = /^colors:\n((?: {2}.+\n?)+)/m.exec(frontmatter)?.[1] ?? "";
  return [...block.matchAll(/^ {2}([\w-]+): "(#[0-9A-Fa-f]{6,8})"/gm)].map((m) => [
    m[1] ?? "",
    m[2] ?? "",
  ]);
}

const colors = designColors();

describe("the shared theme (theme.css)", () => {
  it("reads DESIGN.md's colours", () => {
    expect(colors.length).toBeGreaterThanOrEqual(18);
  });

  it.each(colors)("declares %s with DESIGN.md's value", (name, value) => {
    const declared = new RegExp(`--color-${name}:\\s*(#[0-9A-Fa-f]{6,8});`).exec(themeCss)?.[1];
    expect(declared?.toUpperCase()).toBe(value.toUpperCase());
  });

  it("uses DESIGN.md's spring easing", () => {
    expect(themeCss).toMatch(/--ease-spring:\s*cubic-bezier\(0\.32, 0\.72, 0, 1\);/);
  });

  it("sets text in Resonory Primary and recorded values in Geist Mono, with no script face", () => {
    expect(themeCss).toMatch(/--font-sans:\s*var\(--font-resonory-primary\)/);
    expect(themeCss).toMatch(/--font-mono:\s*var\(--font-geist-mono\)/);
    expect(themeCss.toLowerCase()).not.toContain("caveat");
  });
});

describe("the shared base styles (base.css)", () => {
  it("sets the dark canvas", () => {
    expect(baseCss).toMatch(/color-scheme:\s*dark/);
    expect(baseCss).toMatch(/background-color:\s*var\(--color-canvas\)/);
  });

  it("turns every animation and transition off under reduced motion", () => {
    expect(baseCss).toMatch(/prefers-reduced-motion:\s*reduce/);
    expect(baseCss).toMatch(/animation:\s*none !important/);
    expect(baseCss).toMatch(/transition:\s*none !important/);
  });
});
