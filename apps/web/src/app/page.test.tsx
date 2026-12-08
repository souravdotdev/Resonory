import { describe, expect, it, vi } from "vitest";

// Next's `redirect` throws to stop rendering; the mock records where it was sent.
const redirect = vi.fn();
vi.mock("next/navigation", () => ({ redirect: (to: string) => redirect(to) }));

const { default: RootPage } = await import("./page");

describe("the root address", () => {
  it("sends a visitor to the dashboard, the Library's home", () => {
    RootPage();

    expect(redirect).toHaveBeenCalledWith("/dashboard");
  });
});
