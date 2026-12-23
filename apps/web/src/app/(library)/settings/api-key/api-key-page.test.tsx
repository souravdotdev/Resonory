import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MeResponseSchema } from "@resonory/shared/schemas/auth";
import { Toaster, errorToastTexts, toastsGone, toastsSettleTo } from "@/test/toasts";

// The Session check is the gate's job (its own tests); here the page only needs the signed-in User and a way
// to tell the gate the API says the Session has ended.
const endSession = vi.fn();
const user = MeResponseSchema.parse({
  id: "7f1c2b9e-1a2b-4c3d-8e9f-0a1b2c3d4e5f",
  displayName: "Sourav Sanjay",
  email: "sourav@example.com",
  avatarUrl: null,
  createdAt: "2026-04-01T00:00:00.000Z",
});
vi.mock("../../session-gate", () => ({ useSession: () => ({ endSession, user }) }));

const { ApiKeyPage } = await import("./api-key-page");

// The HTTP boundary: the page's requests leave through `fetch`, which each test answers.
const fetchMock = vi.fn<typeof fetch>();

// A key as the API lists it (`GET /api-keys`), with extra plugin fields the page must not depend on left in.
const wireKey = (over: Record<string, unknown> = {}) => ({
  id: "key-1",
  configId: "default",
  name: null,
  start: "resk_ab12",
  prefix: "resk_",
  referenceId: user.id,
  enabled: true,
  rateLimitEnabled: true,
  rateLimitTimeWindow: 86_400_000,
  rateLimitMax: 10,
  requestCount: 0,
  remaining: null,
  lastRequest: null,
  expiresAt: "2027-03-05T12:00:00.000Z",
  createdAt: "2026-03-05T12:00:00.000Z",
  updatedAt: "2026-03-05T12:00:00.000Z",
  permissions: null,
  metadata: null,
  ...over,
});

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });

const listing = (...keys: Record<string, unknown>[]) => json(200, { apiKeys: keys });

function renderPage() {
  return render(
    <>
      <ApiKeyPage />
      <Toaster />
    </>,
  );
}

describe("ApiKeyPage", () => {
  beforeEach(() => {
    fetchMock.mockReset();
    endSession.mockClear();
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("shows a loading state while it asks for the User's key, and neither key state yet", async () => {
    let answer: (res: Response) => void = () => {};
    fetchMock.mockReturnValue(new Promise((resolve) => (answer = resolve)));
    renderPage();

    expect(screen.getByRole("heading", { name: "API key", level: 1 })).toBeTruthy();
    expect(screen.getByRole("status").textContent).toMatch(/checking for your api key/i);
    expect(screen.queryByText(/starts with/i)).toBeNull();

    answer(listing());

    await waitFor(() => expect(screen.queryByText(/checking for your api key/i)).toBeNull());
  });

  it("asks the API for the keys with the Session cookie, never an API key", async () => {
    fetchMock.mockResolvedValue(listing());
    renderPage();

    await screen.findByText(/you can have one at a time/i);

    const [url, init] = fetchMock.mock.calls[0]!;
    expect(new URL(String(url)).pathname).toBe("/api-keys");
    expect(init?.credentials).toBe("include");
    expect(new Headers(init?.headers).has("x-api-key")).toBe(false);
  });

  it("says what an API key is for when the User has none, with no key details", async () => {
    fetchMock.mockResolvedValue(listing());
    renderPage();

    expect(await screen.findByText(/you can have one at a time/i)).toBeTruthy();
    expect(screen.queryByText(/starts with/i)).toBeNull();
    expect(screen.queryByRole("region", { name: "Manage" })).toBeNull();
  });

  it("shows an existing key's start, created day and last-used time, not the key", async () => {
    // Only the clock is faked: timers stay real, so Testing Library's waits and sonner keep working.
    vi.useFakeTimers({ toFake: ["Date"], now: new Date("2026-03-20T12:00:00.000Z") });
    fetchMock.mockResolvedValue(listing(wireKey({ lastRequest: "2026-03-20T11:18:00.000Z" })));
    renderPage();

    const manage = await screen.findByRole("region", { name: "Manage" });

    expect(within(manage).getByText("resk_ab12…")).toBeTruthy();
    expect(within(manage).getByText("March 5 2026")).toBeTruthy();
    expect(within(manage).getByText("42 minutes ago")).toBeTruthy();
    expect(screen.queryByRole("textbox")).toBeNull();
  });

  it("shows when the key expires", async () => {
    vi.useFakeTimers({ toFake: ["Date"], now: new Date("2026-03-20T12:00:00.000Z") });
    fetchMock.mockResolvedValue(listing(wireKey({ expiresAt: "2027-03-05T12:00:00.000Z" })));
    renderPage();

    const manage = await screen.findByRole("region", { name: "Manage" });

    expect(within(manage).getByText("Expires on")).toBeTruthy();
    expect(within(manage).getByText("March 5 2027")).toBeTruthy();
    expect(within(manage).queryByText(/expired/i)).toBeNull();
  });

  it("says a key has expired, and that revoking it makes room for a new one", async () => {
    vi.useFakeTimers({ toFake: ["Date"], now: new Date("2027-04-01T12:00:00.000Z") });
    fetchMock.mockResolvedValue(listing(wireKey({ expiresAt: "2027-03-05T12:00:00.000Z" })));
    renderPage();

    const manage = await screen.findByRole("region", { name: "Manage" });

    expect(within(manage).getByText("Expired on")).toBeTruthy();
    expect(within(manage).getByText("March 5 2027")).toBeTruthy();
    expect(within(manage).getByText(/revoke it, then create a new one/i)).toBeTruthy();
    expect(screen.queryByRole("button", { name: /create api key/i })).toBeNull();
  });

  it("shows no expiry row for a key that has none", async () => {
    fetchMock.mockResolvedValue(listing(wireKey({ expiresAt: null })));
    renderPage();

    const manage = await screen.findByRole("region", { name: "Manage" });

    expect(within(manage).queryByText(/expires on|expired on/i)).toBeNull();
  });

  it("says a key that was never used is not used yet", async () => {
    fetchMock.mockResolvedValue(listing(wireKey({ lastRequest: null })));
    renderPage();

    const manage = await screen.findByRole("region", { name: "Manage" });

    expect(within(manage).getByText("Not used yet")).toBeTruthy();
  });

  it("does not offer a second key while one exists", async () => {
    fetchMock.mockResolvedValue(listing(wireKey()));
    renderPage();

    await screen.findByRole("region", { name: "Manage" });

    expect(screen.queryByRole("button", { name: /create api key/i })).toBeNull();
  });

  it("shows the newest key when a User already holds several", async () => {
    fetchMock.mockResolvedValue(
      listing(
        wireKey({ id: "old", start: "resk_old1", createdAt: "2026-01-01T12:00:00.000Z" }),
        wireKey({ id: "new", start: "resk_new1", createdAt: "2026-03-05T12:00:00.000Z" }),
      ),
    );
    renderPage();

    const manage = await screen.findByRole("region", { name: "Manage" });

    expect(within(manage).getByText("resk_new1…")).toBeTruthy();
    expect(within(manage).queryByText("resk_old1…")).toBeNull();
  });

  it("raises an error toast with a way to try again when the key can't be loaded, leaving the page without key details", async () => {
    fetchMock.mockResolvedValue(json(500, { message: "Internal" }));
    renderPage();

    await waitFor(() => expect(errorToastTexts()).toHaveLength(1));
    expect(errorToastTexts()[0]).toMatch(/couldn't load your api key/i);
    expect(endSession).not.toHaveBeenCalled();
    expect(screen.queryByRole("alert")).toBeNull();
    expect(screen.queryByText(/checking for your api key/i)).toBeNull();
    expect(screen.queryByRole("region", { name: "Manage" })).toBeNull();
  });

  it("loads again from the toast's Try again action, and the toast goes once it works", async () => {
    fetchMock.mockResolvedValueOnce(json(500, { message: "Internal" }));
    renderPage();
    await waitFor(() => expect(errorToastTexts()).toHaveLength(1));

    fetchMock.mockResolvedValue(listing(wireKey()));
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));

    expect(await screen.findByRole("region", { name: "Manage" })).toBeTruthy();
    await toastsGone();
  });

  it("raises one toast per failure: a retry that fails again replaces it", async () => {
    fetchMock.mockResolvedValue(json(500, { message: "Internal" }));
    renderPage();
    await waitFor(() => expect(errorToastTexts()).toHaveLength(1));

    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));

    await toastsSettleTo([/couldn't load your api key/i]);
  });

  it("treats a body that breaks the contract as a failed load, not as no key", async () => {
    fetchMock.mockResolvedValue(json(200, { apiKeys: [{ id: "key-1" }] }));
    renderPage();

    await waitFor(() => expect(errorToastTexts()).toHaveLength(1));
    expect(screen.queryByText(/you can have one at a time/i)).toBeNull();
    expect(screen.queryByRole("region", { name: "Manage" })).toBeNull();
  });

  it("tells the gate the Session has ended, with no toast, when the API says unauthorized", async () => {
    fetchMock.mockResolvedValue(json(401, { message: "Unauthorized" }));
    renderPage();

    await waitFor(() => expect(endSession).toHaveBeenCalledTimes(1));
    expect(errorToastTexts()).toEqual([]);
    expect(screen.queryByRole("region", { name: "Manage" })).toBeNull();
  });

  it("also reads the API's own error envelope's unauthorized code as an ended Session", async () => {
    fetchMock.mockResolvedValue(
      json(401, { error: { code: "unauthorized", message: "Sign in to continue" } }),
    );
    renderPage();

    await waitFor(() => expect(endSession).toHaveBeenCalledTimes(1));
  });

  describe("creating a key", () => {
    // The full key as the create endpoint returns it, once: a fake, short enough to stay clear of secret scanners.
    const FULL_KEY = "resk_example_key";
    const created = () => json(201, { ...wireKey({ start: "resk_exam" }), key: FULL_KEY });

    // Answers the list with no keys first, then whatever the test gives for the create call.
    function answerCreate(response: Response | Promise<Response>) {
      fetchMock.mockResolvedValueOnce(listing());
      fetchMock.mockResolvedValueOnce(response as Response);
    }

    const createButton = () => screen.findByRole("button", { name: "Create API key" });

    it("offers Create API key, in step 1, when the User has no key", async () => {
      fetchMock.mockResolvedValue(listing());
      renderPage();

      expect(await createButton()).toBeTruthy();
    });

    it("creates the key with the Session cookie, never an API key, and shows it busy while it runs", async () => {
      let answer: (res: Response) => void = () => {};
      answerCreate(new Promise((resolve) => (answer = resolve)));
      renderPage();

      fireEvent.click(await createButton());

      const busy = await screen.findByRole("button", { name: "Creating…" });
      expect(busy.hasAttribute("disabled")).toBe(true);
      const [url, init] = fetchMock.mock.calls[1]!;
      expect(new URL(String(url)).pathname).toBe("/api-keys");
      expect(init?.method).toBe("POST");
      expect(init?.credentials).toBe("include");
      expect(new Headers(init?.headers).has("x-api-key")).toBe(false);
      // The server decides everything about the key, so the request carries nothing (and no JSON
      // content type, which the API rejects with an empty body).
      expect(init?.body).toBeUndefined();
      expect(new Headers(init?.headers).has("content-type")).toBe(false);

      fireEvent.click(busy);
      expect(fetchMock).toHaveBeenCalledTimes(2);

      await act(async () => answer(created()));
    });

    it("reveals the full key once, with a note that it won't be shown again", async () => {
      answerCreate(created());
      renderPage();

      fireEvent.click(await createButton());

      const field = await screen.findByRole<HTMLInputElement>("textbox", { name: "Your API key" });
      expect(field.value).toBe(FULL_KEY);
      expect(field.readOnly).toBe(true);
      expect(screen.getByText(/won't be shown again/i)).toBeTruthy();
    });

    it("tells the User to copy it before leaving, and what to do if they lose it", async () => {
      answerCreate(created());
      renderPage();

      fireEvent.click(await createButton());

      await screen.findByRole("textbox", { name: "Your API key" });
      expect(screen.getByText(/copy it before you leave this page/i)).toBeTruthy();
      expect(screen.getByText(/lose it.*revoke it.*create a new one/i)).toBeTruthy();
    });

    it("announces the reveal to a screen reader", async () => {
      answerCreate(created());
      renderPage();

      fireEvent.click(await createButton());

      await screen.findByRole("textbox", { name: "Your API key" });
      const announcement = screen.getByText(/your api key is ready/i);
      expect(announcement.closest("[aria-live]")?.getAttribute("aria-live")).toBe("polite");
    });

    it("moves to the has-key state: the key's details show and Create goes", async () => {
      answerCreate(created());
      renderPage();

      fireEvent.click(await createButton());

      const manage = await screen.findByRole("region", { name: "Manage" });
      expect(within(manage).getByText("resk_exam…")).toBeTruthy();
      expect(screen.queryByRole("button", { name: /create api key/i })).toBeNull();
    });

    it("never shows the full key again after the page is left and returned to", async () => {
      answerCreate(created());
      const first = renderPage();
      fireEvent.click(await createButton());
      await screen.findByRole("textbox", { name: "Your API key" });
      first.unmount();

      fetchMock.mockResolvedValue(listing(wireKey({ start: "resk_exam" })));
      renderPage();

      const manage = await screen.findByRole("region", { name: "Manage" });
      expect(within(manage).getByText("resk_exam…")).toBeTruthy();
      expect(screen.queryByRole("textbox")).toBeNull();
      expect(document.body.textContent).not.toContain(FULL_KEY);
    });

    it("keeps the full key out of storage and the address", async () => {
      answerCreate(created());
      renderPage();

      fireEvent.click(await createButton());
      await screen.findByRole("textbox", { name: "Your API key" });

      expect(JSON.stringify({ ...localStorage })).not.toContain(FULL_KEY);
      expect(JSON.stringify({ ...sessionStorage })).not.toContain(FULL_KEY);
      expect(window.location.href).not.toContain(FULL_KEY);
    });

    it("raises a toast and leaves the page as it was when the create fails, so the User can try again", async () => {
      answerCreate(json(500, { message: "Internal" }));
      fetchMock.mockResolvedValueOnce(listing()); // the look for a key made after all: none
      renderPage();

      fireEvent.click(await createButton());

      await waitFor(() => expect(errorToastTexts()).toHaveLength(1));
      expect(errorToastTexts()[0]).toMatch(/couldn't create your api key/i);
      await screen.findByRole("button", { name: "Create API key" });
      expect(endSession).not.toHaveBeenCalled();
      expect(screen.queryByRole("textbox")).toBeNull();
      expect(screen.queryByRole("region", { name: "Manage" })).toBeNull();
      const again = screen.getByRole("button", { name: "Create API key" });
      expect(again.hasAttribute("disabled")).toBe(false);

      fetchMock.mockResolvedValueOnce(created());
      fireEvent.click(again);
      expect(await screen.findByRole("textbox", { name: "Your API key" })).toBeTruthy();
      await toastsGone();
    });

    it("answers a 409 (the User already has a key) with that message, and shows the key they have", async () => {
      fetchMock.mockResolvedValueOnce(listing()); // another tab made a key since this page loaded
      fetchMock.mockResolvedValueOnce(
        json(409, {
          error: { code: "conflict", message: "That clashes with what already exists" },
        }),
      );
      fetchMock.mockResolvedValueOnce(listing(wireKey({ start: "resk_othr" })));
      renderPage();

      fireEvent.click(await createButton());

      const manage = await screen.findByRole("region", { name: "Manage" });
      expect(within(manage).getByText("resk_othr…")).toBeTruthy();
      await waitFor(() => expect(errorToastTexts()).toHaveLength(1));
      expect(errorToastTexts()[0]).toMatch(/already have an api key/i);
      expect(errorToastTexts()[0]).not.toMatch(/couldn't create/i);
      expect(screen.queryByText(/value is lost/i)).toBeNull();
      expect(screen.queryByRole("textbox")).toBeNull();
      expect(screen.queryByRole("button", { name: "Create API key" })).toBeNull();
      expect(endSession).not.toHaveBeenCalled();
    });

    it("treats an answer that breaks the contract as a failed create, not as a key", async () => {
      answerCreate(json(200, { id: "key-1" }));
      fetchMock.mockResolvedValueOnce(listing());
      renderPage();

      fireEvent.click(await createButton());

      await waitFor(() => expect(errorToastTexts()).toHaveLength(1));
      expect(screen.queryByRole("textbox")).toBeNull();
      expect(screen.queryByRole("region", { name: "Manage" })).toBeNull();
    });

    describe("when the create's answer is lost", () => {
      // The create may have worked on the server even though the browser never got the key back.
      const droppedCreate = () => fetchMock.mockRejectedValueOnce(new TypeError("Failed to fetch"));

      it("looks again, and shows a key that was made after all, saying its value is lost", async () => {
        fetchMock.mockResolvedValueOnce(listing());
        droppedCreate();
        fetchMock.mockResolvedValueOnce(listing(wireKey({ start: "resk_exam" })));
        renderPage();

        fireEvent.click(await createButton());

        expect(await screen.findByRole("region", { name: "Manage" })).toBeTruthy();
        expect(screen.getByText(/resk_exam/)).toBeTruthy();
        expect(screen.getByText(/couldn't confirm.*value is lost/i)).toBeTruthy();
        expect(screen.queryByRole("textbox")).toBeNull();
        expect(screen.queryByRole("button", { name: "Create API key" })).toBeNull();
        expect(errorToastTexts()).toHaveLength(1);
        const [url, init] = fetchMock.mock.calls[2]!;
        expect(new URL(String(url)).pathname).toBe("/api-keys");
        expect(init?.credentials).toBe("include");
      });

      it("keeps Create busy until the look is over, so a second create can't slip in", async () => {
        let look: (res: Response) => void = () => {};
        fetchMock.mockResolvedValueOnce(listing());
        droppedCreate();
        fetchMock.mockReturnValueOnce(new Promise((resolve) => (look = resolve)));
        renderPage();

        fireEvent.click(await createButton());

        const busy = await screen.findByRole("button", { name: "Creating…" });
        await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(3));
        expect(busy.hasAttribute("disabled")).toBe(true);

        await act(async () => look(listing()));
        const again = await screen.findByRole("button", { name: "Create API key" });
        expect(again.hasAttribute("disabled")).toBe(false);
      });

      it("offers Create again when the look finds no key", async () => {
        fetchMock.mockResolvedValueOnce(listing());
        droppedCreate();
        fetchMock.mockResolvedValueOnce(listing());
        renderPage();

        fireEvent.click(await createButton());

        expect(await screen.findByRole("button", { name: "Create API key" })).toBeTruthy();
        expect(screen.queryByText(/value is lost/i)).toBeNull();
        expect(errorToastTexts()).toHaveLength(1);
      });

      it("leaves the page as it was, with only the create's toast, when the look fails too", async () => {
        fetchMock.mockResolvedValueOnce(listing());
        droppedCreate();
        fetchMock.mockRejectedValueOnce(new TypeError("Failed to fetch"));
        renderPage();

        fireEvent.click(await createButton());

        expect(await screen.findByRole("button", { name: "Create API key" })).toBeTruthy();
        expect(errorToastTexts()).toHaveLength(1);
        expect(endSession).not.toHaveBeenCalled();
      });

      it("shows nothing from a look that finishes after the page is left", async () => {
        let look: (res: Response) => void = () => {};
        fetchMock.mockResolvedValueOnce(listing());
        droppedCreate();
        fetchMock.mockReturnValueOnce(new Promise((resolve) => (look = resolve)));
        const view = renderPage();
        fireEvent.click(await createButton());
        await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(3));

        view.unmount();
        await act(async () => look(listing(wireKey())));

        expect(screen.queryByText(/value is lost/i)).toBeNull();
      });

      it("does not look again when the Session has ended", async () => {
        answerCreate(json(401, { message: "Unauthorized" }));
        renderPage();

        fireEvent.click(await createButton());

        await waitFor(() => expect(endSession).toHaveBeenCalledTimes(1));
        expect(fetchMock).toHaveBeenCalledTimes(2);
      });
    });

    it("tells the gate the Session has ended, with no toast, when the create is unauthorized", async () => {
      answerCreate(json(401, { message: "Unauthorized" }));
      renderPage();

      fireEvent.click(await createButton());

      await waitFor(() => expect(endSession).toHaveBeenCalledTimes(1));
      expect(errorToastTexts()).toEqual([]);
      expect(screen.queryByRole("textbox")).toBeNull();
    });

    it("raises no toast when the create fails after the page is left", async () => {
      let answer: (res: Response) => void = () => {};
      answerCreate(new Promise((resolve) => (answer = resolve)));
      const view = renderPage();
      fireEvent.click(await createButton());
      await screen.findByRole("button", { name: "Creating…" });

      view.unmount();
      await act(async () => answer(json(500, { message: "Internal" })));

      expect(errorToastTexts()).toEqual([]);
    });

    it("does not end the Session for an unauthorized create that resolves after the page is left", async () => {
      let answer: (res: Response) => void = () => {};
      answerCreate(new Promise((resolve) => (answer = resolve)));
      const view = renderPage();
      fireEvent.click(await createButton());
      await screen.findByRole("button", { name: "Creating…" });

      view.unmount();
      await act(async () => answer(json(401, { message: "Unauthorized" })));

      expect(endSession).not.toHaveBeenCalled();
    });

    it("drops the revealed key when that key is revoked, so a revoked key is never left on screen", async () => {
      answerCreate(created());
      renderPage();
      fireEvent.click(await createButton());
      const manage = await screen.findByRole("region", { name: "Manage" });
      await screen.findByRole("textbox", { name: "Your API key" });

      fetchMock.mockResolvedValueOnce(json(200, { success: true }));
      await userEvent.click(within(manage).getByRole("button", { name: "Revoke" }));
      const dialog = await screen.findByRole("alertdialog");
      await userEvent.click(within(dialog).getByRole("button", { name: "Revoke" }));

      expect(await screen.findByRole("button", { name: "Create API key" })).toBeTruthy();
      expect(screen.queryByRole("textbox")).toBeNull();
      expect(document.body.textContent).not.toContain(FULL_KEY);
    });

    describe("copying the key", () => {
      const writeText = vi.fn<(text: string) => Promise<void>>();

      async function revealKey() {
        answerCreate(created());
        renderPage();
        fireEvent.click(await createButton());
        await screen.findByRole("textbox", { name: "Your API key" });
      }

      beforeEach(() => {
        writeText.mockReset();
        writeText.mockResolvedValue();
        vi.stubGlobal("navigator", { ...navigator, clipboard: { writeText } });
      });

      it("copies the full key to the clipboard from a Copy button beside it", async () => {
        await revealKey();

        fireEvent.click(screen.getByRole("button", { name: "Copy API key" }));

        await waitFor(() => expect(writeText).toHaveBeenCalledWith(FULL_KEY));
      });

      it("confirms the copy, to the eye and to a screen reader, then goes back to Copy", async () => {
        await revealKey();

        fireEvent.click(screen.getByRole("button", { name: "Copy API key" }));

        expect(await screen.findByText("Copied")).toBeTruthy();
        expect(screen.getByText("Copied").closest("[aria-live]")?.getAttribute("aria-live")).toBe(
          "polite",
        );
        await waitFor(() => expect(screen.queryByText("Copied")).toBeNull(), { timeout: 4000 });
        expect(screen.getByRole("button", { name: "Copy API key" })).toBeTruthy();
      });

      it("does not say copied when the clipboard refuses, and raises a toast to copy by hand", async () => {
        writeText.mockRejectedValue(new Error("denied"));
        await revealKey();

        fireEvent.click(screen.getByRole("button", { name: "Copy API key" }));

        await waitFor(() => expect(errorToastTexts()).toHaveLength(1));
        expect(errorToastTexts()[0]).toMatch(/couldn't copy/i);
        expect(screen.queryByText("Copied")).toBeNull();
        expect(
          (screen.getByRole("textbox", { name: "Your API key" }) as HTMLInputElement).value,
        ).toBe(FULL_KEY);
      });
    });
  });

  describe("revoking the key", () => {
    async function openRevoke() {
      fetchMock.mockResolvedValue(listing(wireKey()));
      renderPage();
      const manage = await screen.findByRole("region", { name: "Manage" });
      const revoke = within(manage).getByRole("button", { name: "Revoke" });
      await userEvent.click(revoke);
      return { revoke, dialog: await screen.findByRole("alertdialog") };
    }

    it("opens a confirm dialog that says the extension stops saving, with Cancel focused first", async () => {
      const { dialog } = await openRevoke();

      expect(within(dialog).getByRole("heading", { name: "Revoke this API key?" })).toBeTruthy();
      expect(dialog.textContent).toMatch(/extension will stop saving until you add a new key/i);
      expect(screen.getByRole("button", { name: "Cancel" })).toBe(document.activeElement);
      expect(fetchMock).toHaveBeenCalledTimes(1);
    });

    it("leaves the key untouched and returns focus to Revoke when Cancel is pressed", async () => {
      const { revoke } = await openRevoke();

      fireEvent.click(screen.getByRole("button", { name: "Cancel" }));

      expect(screen.queryByRole("alertdialog")).toBeNull();
      expect(document.activeElement).toBe(revoke);
      expect(screen.getByRole("region", { name: "Manage" })).toBeTruthy();
      expect(fetchMock).toHaveBeenCalledTimes(1);
    });

    it("cancels on Escape, returning focus to Revoke", async () => {
      const { revoke } = await openRevoke();

      await userEvent.keyboard("{Escape}");

      expect(screen.queryByRole("alertdialog")).toBeNull();
      expect(document.activeElement).toBe(revoke);
      expect(fetchMock).toHaveBeenCalledTimes(1);
    });

    it("cancels on a click on the scrim but not on a click inside the dialog", async () => {
      const { dialog } = await openRevoke();

      fireEvent.mouseDown(within(dialog).getByRole("heading"));
      expect(screen.getByRole("alertdialog")).toBeTruthy();

      fireEvent.mouseDown(dialog.parentElement!);
      expect(screen.queryByRole("alertdialog")).toBeNull();
      expect(fetchMock).toHaveBeenCalledTimes(1);
    });

    it("keeps keyboard focus inside the dialog, wrapping in both directions", async () => {
      const { dialog } = await openRevoke();
      const cancel = screen.getByRole("button", { name: "Cancel" });
      const confirm = within(dialog).getByRole("button", { name: "Revoke" });

      await userEvent.tab();
      expect(document.activeElement).toBe(confirm);
      await userEvent.tab();
      expect(document.activeElement).toBe(cancel);
      await userEvent.tab({ shift: true });
      expect(document.activeElement).toBe(confirm);
    });

    it("revokes the key on confirm, busy as 'Revoking…' meanwhile, then returns to the no-key state with focus on the Create step", async () => {
      const { dialog } = await openRevoke();
      let answer: (res: Response) => void = () => {};
      fetchMock.mockReturnValueOnce(new Promise((resolve) => (answer = resolve)));

      await userEvent.click(within(dialog).getByRole("button", { name: "Revoke" }));

      const busy = within(dialog).getByRole("button", { name: "Revoking…" });
      expect(busy).toHaveProperty("disabled", true);
      const [url, init] = fetchMock.mock.calls[1]!;
      expect(new URL(String(url)).pathname).toBe("/api-keys/key-1");
      expect(init?.method).toBe("DELETE");
      expect(init?.credentials).toBe("include");
      // No body, so no JSON content type: the API rejects one with an empty body.
      expect(init?.body).toBeUndefined();
      expect(new Headers(init?.headers).has("content-type")).toBe(false);

      // Nothing can cancel a revoke that is running.
      await userEvent.keyboard("{Escape}");
      expect(screen.getByRole("alertdialog")).toBeTruthy();

      answer(new Response(null, { status: 204 }));

      expect(await screen.findByText(/you can have one at a time/i)).toBeTruthy();
      expect(screen.queryByRole("alertdialog")).toBeNull();
      expect(screen.queryByRole("region", { name: "Manage" })).toBeNull();
      // React moves focus in an effect it runs just after the new state is on the page, which on a loaded
      // machine can be after the wait above has ended.
      await waitFor(() =>
        expect(document.activeElement).toBe(screen.getByText("Create an API key")),
      );
      expect(errorToastTexts()).toEqual([]);
    });

    it("returns focus to Revoke even when the click left focus on the body, as Safari does", async () => {
      fetchMock.mockResolvedValue(listing(wireKey()));
      renderPage();
      const manage = await screen.findByRole("region", { name: "Manage" });
      const revoke = within(manage).getByRole("button", { name: "Revoke" });

      // fireEvent does not focus the button, as a click on a button in Safari does not.
      fireEvent.click(revoke);
      await screen.findByRole("alertdialog");
      await userEvent.keyboard("{Escape}");

      expect(document.activeElement).toBe(revoke);
    });

    it("treats a key that is already gone (the API's 404 not_found) as revoked: no-key state, no toast", async () => {
      const { dialog } = await openRevoke();
      fetchMock.mockResolvedValueOnce(
        json(404, { error: { code: "not_found", message: "That resource doesn't exist" } }),
      );

      await userEvent.click(within(dialog).getByRole("button", { name: "Revoke" }));

      expect(await screen.findByText(/you can have one at a time/i)).toBeTruthy();
      expect(screen.queryByRole("alertdialog")).toBeNull();
      expect(screen.queryByRole("region", { name: "Manage" })).toBeNull();
      expect(document.activeElement).toBe(screen.getByText("Create an API key"));
      expect(errorToastTexts()).toEqual([]);
      expect(endSession).not.toHaveBeenCalled();
    });

    it("keeps the key shown for a 404 that is not the API's own (no error envelope)", async () => {
      const { dialog } = await openRevoke();
      fetchMock.mockResolvedValueOnce(json(404, { message: "Not found" }));

      await userEvent.click(within(dialog).getByRole("button", { name: "Revoke" }));

      await waitFor(() => expect(errorToastTexts()).toHaveLength(1));
      expect(screen.getByRole("region", { name: "Manage" })).toBeTruthy();
    });

    it("shows a toast and keeps the key shown when the revoke fails, with focus back on Revoke", async () => {
      const { revoke, dialog } = await openRevoke();
      fetchMock.mockResolvedValueOnce(json(500, { message: "Internal" }));

      await userEvent.click(within(dialog).getByRole("button", { name: "Revoke" }));

      await waitFor(() => expect(errorToastTexts()).toHaveLength(1));
      expect(errorToastTexts()[0]).toMatch(/couldn't revoke your api key/i);
      expect(screen.queryByRole("alertdialog")).toBeNull();
      const manage = screen.getByRole("region", { name: "Manage" });
      expect(within(manage).getByText("resk_ab12…")).toBeTruthy();
      expect(document.activeElement).toBe(revoke);
      expect(endSession).not.toHaveBeenCalled();
    });

    it("can try again after a failed revoke, and the toast goes once it works", async () => {
      const { dialog } = await openRevoke();
      fetchMock.mockResolvedValueOnce(json(500, { message: "Internal" }));
      await userEvent.click(within(dialog).getByRole("button", { name: "Revoke" }));
      await waitFor(() => expect(errorToastTexts()).toHaveLength(1));

      await userEvent.click(screen.getByRole("button", { name: "Revoke" }));
      fetchMock.mockResolvedValueOnce(new Response(null, { status: 204 }));
      await userEvent.click(
        within(await screen.findByRole("alertdialog")).getByRole("button", { name: "Revoke" }),
      );

      expect(await screen.findByText(/you can have one at a time/i)).toBeTruthy();
      await toastsGone();
    });

    it("tells the gate the Session has ended, with no toast, when the revoke is unauthorized", async () => {
      const { dialog } = await openRevoke();
      fetchMock.mockResolvedValueOnce(json(401, { message: "Unauthorized" }));

      await userEvent.click(within(dialog).getByRole("button", { name: "Revoke" }));

      await waitFor(() => expect(endSession).toHaveBeenCalledTimes(1));
      expect(errorToastTexts()).toEqual([]);
    });
  });
});
