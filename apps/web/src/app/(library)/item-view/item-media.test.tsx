import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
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
  // The Text has tests of its own (item-text.test.tsx); here it never arrives.
  fetchItem: () => new Promise(() => {}),
}));

// Limeplay needs a browser that plays media, so a stand-in takes its place: what it is asked to play, and a way
// to say it can't. The real one is checked in a browser.
vi.mock("./file-player", () => ({
  FilePlayer: ({ media, src, onFail }: { media: string; src: string; onFail: () => void }) => (
    <button onClick={onFail}>{`Playing ${media} ${src}`}</button>
  ),
}));

const { LibraryItems } = await import("../library-items");
const { Toaster } = await import("@/components/toaster");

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
  render(
    <>
      <LibraryItems />
      <Toaster />
    </>,
  );
  const person = userEvent.setup();
  await person.click(await screen.findByRole("link", { name: items[0]!.title }));
  return person;
}

const view = () => screen.getByRole("dialog");
const play = () => screen.queryByRole("button", { name: "Play" });
const thumbnail = () => view().querySelector("img");
const filePlayer = () => screen.queryByRole("button", { name: /^Playing/ });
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

    await person.click(screen.getByRole("button", { name: "Next Item" }));

    expect(screen.getByRole("dialog", { name: "Next" })).toBeTruthy();
    expect(frames()).toHaveLength(0);
    expect(play()).toBeTruthy();
  });

  it.each([
    ["video", "https://cdn.example.com/film.mp4"],
    ["audio", "https://cdn.example.com/song.mp3?token=1"],
  ])("plays a saved %s file once Play is pressed", async (type, sourceUrl) => {
    const person = await openFirst(item({ type, sourceUrl }));
    expect(thumbnail()!.getAttribute("src")).toBe(THUMBNAIL);
    expect(filePlayer()).toBeNull();

    await person.click(play()!);

    expect(
      await screen.findByRole("button", { name: `Playing ${type} ${sourceUrl}` }),
    ).toBeTruthy();
    expect(play()).toBeNull();
    expect(view().contains(document.activeElement)).toBe(true);
  });

  it("shows the Thumbnail and Open source for a file that won't play, with focus kept in the view", async () => {
    const sourceUrl = "https://cdn.example.com/film.mp4";
    const person = await openFirst(item({ sourceUrl }));
    await person.click(play()!);

    await person.click(await screen.findByRole("button", { name: /^Playing/ }));

    expect(filePlayer()).toBeNull();
    expect(play()).toBeNull();
    expect(thumbnail()!.getAttribute("src")).toBe(THUMBNAIL);
    expect(screen.getByRole("link", { name: "Open source" }).getAttribute("href")).toBe(sourceUrl);
    expect(view().contains(document.activeElement)).toBe(true);
    expect(await screen.findByText(/This file won't play here/)).toBeTruthy();
  });

  it("leaves focus where the User has moved it when a file won't play", async () => {
    const person = await openFirst(item({ sourceUrl: "https://cdn.example.com/film.mp4" }));
    await person.click(play()!);
    const player = await screen.findByRole("button", { name: /^Playing/ });
    const close = screen.getByRole("button", { name: "Close" });
    close.focus();

    fireEvent.click(player);

    expect(document.activeElement).toBe(close);
  });

  it("stops a file when the view closes or moves to another Item", async () => {
    const files = [
      item({ title: "One", sourceUrl: "https://cdn.example.com/1.mp4" }),
      item({ title: "Two", sourceUrl: "https://cdn.example.com/2.mp4" }),
    ];
    const person = await openFirst(...files);
    await person.click(play()!);
    await screen.findByRole("button", { name: /^Playing/ });

    await person.click(screen.getByRole("button", { name: "Next Item" }));
    expect(filePlayer()).toBeNull();

    await person.click(play()!);
    expect((await screen.findByRole("button", { name: /^Playing/ })).textContent).toContain(
      "2.mp4",
    );
    await person.keyboard("{Escape}");
    expect(filePlayer()).toBeNull();
  });
});
