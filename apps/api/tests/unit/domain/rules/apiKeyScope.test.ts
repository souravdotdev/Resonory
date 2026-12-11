import { describe, expect, it } from "vitest";
import { CREATE_ITEMS, hasScope } from "@/domain/rules/apiKeyScope";

describe("hasScope", () => {
  it("is true when the held scopes include the needed one", () => {
    expect(
      hasScope(
        [
          { resource: "tags", action: "read" },
          { resource: "items", action: "create" },
        ],
        CREATE_ITEMS,
      ),
    ).toBe(true);
  });

  it("is false for the same resource with another action, or another resource with the same action", () => {
    expect(hasScope([{ resource: "items", action: "delete" }], CREATE_ITEMS)).toBe(false);
    expect(hasScope([{ resource: "tags", action: "create" }], CREATE_ITEMS)).toBe(false);
  });

  it("is false when nothing is held", () => {
    expect(hasScope([], CREATE_ITEMS)).toBe(false);
  });
});
