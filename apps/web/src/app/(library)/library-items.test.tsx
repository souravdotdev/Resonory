import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { ListItemsResponseSchema } from "@resonory/shared/schemas/items";

// The Session check is the gate's job; here the page only needs to tell it when the API says it has ended.
const endSession = vi.fn();
vi.mock("./session-gate", () => ({ useSession: () => ({ endSession }) }));

// The API client is the boundary. `ApiError` stays real so the page reads the same error codes as the app.
const fetchItems = vi.fn();
vi.mock("@/lib/api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/api")>()),
  fetchItems: () => fetchItems(),
}));

const { ApiError } = await import("@/lib/api");
const { LibraryItems } = await import("./library-items");

const list = ListItemsResponseSchema.parse({
  items: [
    {
      id: "0f8fad5b-d9cb-469f-a165-70867728950e",
      type: "article",
      status: "ready",
      sourceUrl: "https://example.com/forgetting",
      title: "Why we forget what we read",
      description: null,
      thumbnailUrl: null,
      failureMessage: null,
      tags: [],
      createdAt: "2026-04-01T00:00:00.000Z",
    },
  ],
  nextCursor: null,
});

describe("LibraryItems", () => {
  beforeEach(() => {
    endSession.mockClear();
    fetchItems.mockReset();
  });

  it("shows the User's Items once they load", async () => {
    fetchItems.mockResolvedValue(list);
    render(<LibraryItems />);

    expect(await screen.findByText("Why we forget what we read")).toBeTruthy();
  });

  it("sends a User whose Session has ended to sign-in instead of showing an error", async () => {
    fetchItems.mockRejectedValue(new ApiError("Not signed in", "unauthorized"));
    render(<LibraryItems />);

    await waitFor(() => expect(endSession).toHaveBeenCalled());
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("shows an error, and does not end the Session, for any other failure", async () => {
    fetchItems.mockRejectedValue(new ApiError("Something broke", "internal"));
    render(<LibraryItems />);

    expect((await screen.findByRole("alert")).textContent).toMatch(/couldn't load/i);
    expect(endSession).not.toHaveBeenCalled();
  });
});
