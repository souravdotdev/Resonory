import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MeResponseSchema } from "@resonory/shared/schemas/auth";
import { ListItemsResponseSchema } from "@resonory/shared/schemas/items";
import { Toaster, errorToastTexts, toastTexts } from "@/test/toasts";

// The Session check is the gate's job; here the page only needs the signed-in User and a way to tell the
// gate the API says the Session has ended.
const endSession = vi.fn();
const userOf = (id: string) =>
  MeResponseSchema.parse({
    id,
    displayName: "Sourav Sanjay",
    email: "sourav@example.com",
    avatarUrl: null,
    createdAt: "2026-04-01T00:00:00.000Z",
  });
let signedIn = userOf("7f1c2b9e-1a2b-4c3d-8e9f-0a1b2c3d4e5f");
vi.mock("./session-gate", () => ({ useSession: () => ({ endSession, user: signedIn }) }));

// There is no Chrome Web Store address yet; a test sets one to see the action open it.
let storeUrl: string | null = null;
vi.mock("./extension-link", () => ({
  get CHROME_WEB_STORE_URL() {
    return storeUrl;
  },
}));

// The API client is the boundary. `ApiError` stays real so the page reads the same error codes as the app.
const fetchItems = vi.fn();
vi.mock("@/lib/api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/api")>()),
  fetchItems: () => fetchItems(),
}));

const { ApiError } = await import("@/lib/api");
const { LibraryItems } = await import("./library-items");

const empty = ListItemsResponseSchema.parse({ items: [], nextCursor: null });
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

/** The page with the app's one Toaster, as the root layout mounts it. */
function renderPage() {
  return render(
    <>
      <LibraryItems />
      <Toaster />
    </>,
  );
}

describe("LibraryItems", () => {
  beforeEach(() => {
    endSession.mockClear();
    fetchItems.mockReset();
    storeUrl = null;
    signedIn = userOf("7f1c2b9e-1a2b-4c3d-8e9f-0a1b2c3d4e5f");
    window.localStorage.clear();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("shows the User's Items once they load", async () => {
    fetchItems.mockResolvedValue(list);
    renderPage();

    expect(await screen.findByText("Why we forget what we read")).toBeTruthy();
  });

  it("sends a User whose Session has ended to sign-in instead of showing an error", async () => {
    fetchItems.mockRejectedValue(new ApiError("Not signed in", "unauthorized"));
    renderPage();

    await waitFor(() => expect(endSession).toHaveBeenCalled());
    expect(errorToastTexts()).toEqual([]);
  });

  it("shows an error toast, and does not end the Session, for any other failure", async () => {
    fetchItems.mockRejectedValue(new ApiError("Something broke", "internal"));
    renderPage();

    await waitFor(() =>
      expect(errorToastTexts()).toEqual([expect.stringMatching(/couldn't load/i)]),
    );
    // Nothing of it is in the page itself, and it is one toast however often the page re-renders.
    expect(screen.queryByRole("alert")).toBeNull();
    expect(document.body.textContent).toContain("couldn't load");
    expect(toastTexts()).toHaveLength(1);
    expect(endSession).not.toHaveBeenCalled();
  });

  it("offers a Try again action on that toast, which loads the Library again and takes the toast away", async () => {
    fetchItems.mockRejectedValueOnce(new ApiError("Something broke", "internal"));
    fetchItems.mockResolvedValue(list);
    renderPage();
    await waitFor(() => expect(errorToastTexts()).toHaveLength(1));

    await userEvent.setup().click(screen.getByRole("button", { name: "Try again" }));

    expect(await screen.findByText("Why we forget what we read")).toBeTruthy();
    await waitFor(() => expect(toastTexts()).toEqual([]));
    expect(fetchItems).toHaveBeenCalledTimes(2);
  });

  it("shows the empty Library when the retry finds no Items", async () => {
    fetchItems.mockRejectedValueOnce(new ApiError("Something broke", "internal"));
    fetchItems.mockResolvedValue(empty);
    renderPage();
    await waitFor(() => expect(errorToastTexts()).toHaveLength(1));

    await userEvent.setup().click(screen.getByRole("button", { name: "Try again" }));

    expect(await screen.findByRole("heading", { name: /nothing saved yet/i })).toBeTruthy();
    await waitFor(() => expect(errorToastTexts()).toEqual([]));
  });

  it("still shows a toast when a retry fails as fast as a local API answers, one at a time", async () => {
    // Each try fails about 20ms after it starts: inside the window in which the last try's toast is removed.
    fetchItems.mockImplementation(
      () =>
        new Promise((_, reject) =>
          setTimeout(() => reject(new ApiError("Something broke", "internal")), 20),
        ),
    );
    renderPage();
    await waitFor(() => expect(errorToastTexts()).toHaveLength(1));

    await userEvent.setup().click(screen.getByRole("button", { name: "Try again" }));
    await waitFor(() => expect(fetchItems).toHaveBeenCalledTimes(2));
    // Long enough for the last try's toast to have been removed, and for the retry's to have shown.
    await new Promise((resolve) => setTimeout(resolve, 400));

    expect(errorToastTexts()).toEqual([expect.stringMatching(/couldn't load/i)]);
  });

  it("raises no error toast for a retry's first look, only if it fails", async () => {
    fetchItems.mockRejectedValueOnce(new ApiError("Something broke", "internal"));
    fetchItems.mockReturnValue(new Promise(() => {}));
    renderPage();
    await waitFor(() => expect(errorToastTexts()).toHaveLength(1));

    await userEvent.setup().click(screen.getByRole("button", { name: "Try again" }));

    // While the retry is in flight the old toast is gone and no new one has been raised.
    await waitFor(() => expect(toastTexts()).toEqual([]));
  });

  describe("an empty Library", () => {
    it("tells a new User the Library is empty and why, with the way to get the extension", async () => {
      fetchItems.mockResolvedValue(empty);
      renderPage();

      expect((await screen.findByRole("heading", { level: 1 })).textContent).toBe(
        "Nothing saved yet.",
      );
      expect(screen.getByText(/saved with the Resonory extension for Chrome/i)).toBeTruthy();
      expect(screen.getByText(/brings back the ones you forgot/i)).toBeTruthy();
      expect(screen.getByRole("button", { name: "Add to Chrome" })).toBeTruthy();
    });

    it("says in a plain toast that the extension isn't on the Chrome Web Store yet when there is no address to open", async () => {
      fetchItems.mockResolvedValue(empty);
      const open = vi.spyOn(window, "open").mockReturnValue(null);
      renderPage();

      await userEvent.click(await screen.findByRole("button", { name: "Add to Chrome" }));

      await waitFor(() =>
        expect(toastTexts()).toEqual([expect.stringMatching(/isn.t on the Chrome Web Store yet/i)]),
      );
      // A plain toast, not an error, and not a line in the page.
      expect(errorToastTexts()).toEqual([]);
      expect(screen.queryByRole("status")).toBeNull();
      expect(open).not.toHaveBeenCalled();

      // Pressing it again does not stack a second one.
      await userEvent.click(screen.getByRole("button", { name: "Add to Chrome" }));
      expect(toastTexts()).toHaveLength(1);
    });

    it("opens the Chrome Web Store address in a new tab once there is one", async () => {
      storeUrl = "https://chromewebstore.google.com/detail/resonory";
      fetchItems.mockResolvedValue(empty);
      const open = vi.spyOn(window, "open").mockReturnValue(null);
      renderPage();

      await userEvent.click(await screen.findByRole("button", { name: "Add to Chrome" }));

      expect(open).toHaveBeenCalledWith(storeUrl, "_blank", "noopener,noreferrer");
      expect(toastTexts()).toEqual([]);
    });

    it("shows the Items and not the empty state as soon as there are Items", async () => {
      fetchItems.mockResolvedValue(list);
      renderPage();

      expect(await screen.findByText("Why we forget what we read")).toBeTruthy();
      expect(screen.queryByText("Nothing saved yet.")).toBeNull();
      expect(screen.queryByRole("button", { name: "Add to Chrome" })).toBeNull();
    });

    it("shows the quieter version, without the tour, to a User who had Items on this device", async () => {
      fetchItems.mockResolvedValueOnce(list);
      const first = renderPage();
      await screen.findByText("Why we forget what we read");
      first.unmount();

      // Later, the User has deleted them all.
      fetchItems.mockResolvedValue(empty);
      renderPage();

      expect((await screen.findByRole("heading", { level: 1 })).textContent).toBe("Nothing here.");
      expect(screen.getByRole("button", { name: "Get the extension" })).toBeTruthy();
      expect(screen.queryByText("Nothing saved yet.")).toBeNull();
      expect(screen.queryByText(/brings back the ones you forgot/i)).toBeNull();
      expect(screen.queryByRole("button", { name: "Add to Chrome" })).toBeNull();
    });

    it("keeps what a User had to that User, so another User on the same browser gets the first run", async () => {
      fetchItems.mockResolvedValueOnce(list);
      const first = renderPage();
      await screen.findByText("Why we forget what we read");
      first.unmount();

      signedIn = userOf("11111111-2222-4333-8444-555555555555");
      fetchItems.mockResolvedValue(empty);
      renderPage();

      expect((await screen.findByRole("heading", { level: 1 })).textContent).toBe(
        "Nothing saved yet.",
      );
    });

    it("still works when the browser won't let the page use storage", async () => {
      vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
        throw new Error("blocked");
      });
      vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
        throw new Error("blocked");
      });

      fetchItems.mockResolvedValueOnce(list);
      const withItems = renderPage();
      expect(await screen.findByText("Why we forget what we read")).toBeTruthy();
      withItems.unmount();

      fetchItems.mockResolvedValue(empty);
      renderPage();
      expect((await screen.findByRole("heading", { level: 1 })).textContent).toBe(
        "Nothing saved yet.",
      );
    });

    it("replaces the empty state with the first Item when the window is focused again", async () => {
      fetchItems.mockResolvedValueOnce(empty).mockResolvedValue(list);
      renderPage();
      await screen.findByText("Nothing saved yet.");

      fireEvent.focus(window);

      expect(await screen.findByText("Why we forget what we read")).toBeTruthy();
      expect(screen.queryByText("Nothing saved yet.")).toBeNull();
    });

    it("looks again every ten seconds while it is empty, and stops once there are Items", async () => {
      vi.useFakeTimers();
      fetchItems.mockResolvedValueOnce(empty).mockResolvedValue(list);
      renderPage();
      await act(async () => {});
      expect(screen.getByText("Nothing saved yet.")).toBeTruthy();

      await act(async () => {
        await vi.advanceTimersByTimeAsync(10_000);
      });
      expect(screen.getByText("Why we forget what we read")).toBeTruthy();

      await act(async () => {
        await vi.advanceTimersByTimeAsync(30_000);
      });
      expect(fetchItems).toHaveBeenCalledTimes(2);
    });

    it("keeps the empty state, calmly, when a later look fails", async () => {
      vi.useFakeTimers();
      fetchItems.mockResolvedValueOnce(empty).mockRejectedValue(new ApiError("Down", "internal"));
      renderPage();
      await act(async () => {});

      await act(async () => {
        await vi.advanceTimersByTimeAsync(10_000);
      });

      expect(screen.getByText("Nothing saved yet.")).toBeTruthy();
      expect(toastTexts()).toEqual([]);
    });
  });
});
