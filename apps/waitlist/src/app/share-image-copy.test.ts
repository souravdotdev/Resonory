import { describe, expect, it } from "vitest";
import { HERO_HEADLINE } from "@/screen/hero-copy";
import { SHARE_HEADLINE_LINES } from "./share-image-copy";

describe("share image copy", () => {
  it("sets the hero headline word for word, only broken into lines", () => {
    expect(SHARE_HEADLINE_LINES.join(" ")).toBe(HERO_HEADLINE);
  });
});
