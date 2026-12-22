import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ListItemsResponseSchema } from "@resonory/shared/schemas/items";

// One stable value, as the gate's context gives: the Library loads again when it changes.
const session = { endSession: vi.fn(), user: { id: "7f1c2b9e-1a2b-4c3d-8e9f-0a1b2c3d4e5f" } };
vi.mock("../session-gate", () => ({ useSession: () => session }));

// The API client is the boundary.
const fetchItems = vi.fn();
vi.mock("@/lib/api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/api")>()),
  fetchItems: () => fetchItems(),
}));

const { LibraryItems } = await import("../library-items");

const THUMBNAIL = "https://cdn.example.com/t.jpg";

// An Item as the API sends it, with what a test cares about overridden.
const item = (over: Record<string, unknown>) => ({
  id: crypto.randomUUID(),
  type: "video",
  status: "ready",
  sourceUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
  title: "A title",
  description: null,
  thumbnailUrl: THUMBNAIL,
  failureMessage: null,
  tags: [],
  createdAt: "2026-03-15T12:00:00.000Z",
  ...over,
});

/** The Library with these Items, and the view of the first one open. */
async function openFirst(...items: ReturnType<typeof item>[]) {
  fetchItems.mockResolvedValue(ListItemsResponseSchema.parse({ items, nextCursor: null }));
  render(<LibraryItems />);
  const person = userEvent.setup();
  await person.click(await screen.findByRole("link", { name: items[0]!.title }));
  return person;
}

const view = () => screen.getByRole("dialog");
const play = () => screen.queryByRole("button", { name: "Play" });
const thumbnail = () => view().querySelector("img");
const frames = () => [...document.querySelectorAll("iframe")];

describe("the Item view's players", () => {
  beforeEach(() => {
    fetchItems.mockReset();
    // An entry of the test's own, so Back never reaches the last test's.
    window.history.pushState(null, "", "/dashboard");
  });

  it.each([
    ["YouTube", "video", "https://youtu.be/dQw4w9WgXcQ", "www.youtube-nocookie.com"],
    [
      "Spotify",
      "audio",
      "https://open.spotify.com/track/4uLU6hMCjMI75M1A2tKUQC",
      "open.spotify.com",
    ],
    ["SoundCloud", "audio", "https://soundcloud.com/forss/flickermood", "w.soundcloud.com"],
  ])(
    "shows the Thumbnail with Play, and %s's own player only once it is pressed",
    async (provider, type, sourceUrl, host) => {
      const person = await openFirst(item({ type, sourceUrl }));
      expect(thumbnail()!.getAttribute("src")).toBe(THUMBNAIL);
      expect(frames()).toHaveLength(0);
      expect(document.documentElement.innerHTML).not.toContain(host + "/embed");
      expect(document.documentElement.innerHTML).not.toContain(host + "/player");

      await person.click(play()!);

      const player = screen.getByTitle<HTMLIFrameElement>(`${provider} player`);
      expect(new URL(player.src).hostname).toBe(host);
      expect(frames()).toEqual([player]);
      expect(thumbnail()).toBeNull();
      expect(play()).toBeNull();
    },
  );

  it("offers Play without a Thumbnail, or with one that won't load", async () => {
    const person = await openFirst(
      item({ title: "None", thumbnailUrl: null }),
      item({ title: "Broken" }),
    );
    expect(play()).toBeTruthy();
    await person.keyboard("{Escape}");
    await waitFor(() => expect(window.location.search).toBe(""));

    await person.click(screen.getByRole("link", { name: "Broken" }));
    fireEvent.error(thumbnail()!);

    expect(thumbnail()).toBeNull();
    expect(play()).toBeTruthy();
  });

  it.each([
    ["video", "https://vimeo.com/76979871"],
    ["video", "https://youtube.com.evil.example/watch?v=dQw4w9WgXcQ"],
    ["video", "https://www.youtube.com/watch?v=nope"],
    ["article", "https://www.youtube.com/watch?v=dQw4w9WgXcQ"],
  ])("shows a %s Item from %s as its Thumbnail and Open source", async (type, sourceUrl) => {
    await openFirst(item({ type, sourceUrl }));

    expect(play()).toBeNull();
    expect(thumbnail()).toBeTruthy();
    expect(screen.getByRole("link", { name: "Open source" }).getAttribute("href")).toBe(sourceUrl);
  });

  it("keeps focus in the view on Play, so Escape still closes it and stops the player", async () => {
    const person = await openFirst(item({}));
    play()!.focus();
    await person.keyboard("{Enter}");
    expect(frames()).toHaveLength(1);
    expect(view().contains(document.activeElement)).toBe(true);

    await person.keyboard("{Escape}");

    expect(screen.queryByRole("dialog")).toBeNull();
    expect(frames()).toHaveLength(0);
  });

  it("stops the player when the view moves to another Item, which waits for its own Play", async () => {
    const next = item({ title: "Next", sourceUrl: "https://youtu.be/aaaaaaaaaaa" });
    const person = await openFirst(item({}), next);
    await person.click(play()!);

    // The address changes under the open view, as it does when the User steps through the Library.
    act(() => {
      window.history.replaceState(null, "", `/dashboard?item=${next.id}`);
      window.dispatchEvent(new PopStateEvent("popstate"));
    });

    expect(screen.getByRole("dialog", { name: "Next" })).toBeTruthy();
    expect(frames()).toHaveLength(0);
    expect(play()).toBeTruthy();
  });
});
