import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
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

// A key as Better Auth's api-key plugin lists it (`GET /api/auth/api-key/list`), with the fields the page
// must not depend on left in.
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
  expiresAt: null,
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

const listing = (...keys: Record<string, unknown>[]) =>
  json(200, { apiKeys: keys, total: keys.length });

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
    expect(new URL(String(url)).pathname).toBe("/api/auth/api-key/list");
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
    const created = () => json(200, { ...wireKey({ start: "resk_exam" }), key: FULL_KEY });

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
      expect(new URL(String(url)).pathname).toBe("/api/auth/api-key/create");
      expect(init?.method).toBe("POST");
      expect(init?.credentials).toBe("include");
      expect(new Headers(init?.headers).has("x-api-key")).toBe(false);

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
      renderPage();

      fireEvent.click(await createButton());

      await waitFor(() => expect(errorToastTexts()).toHaveLength(1));
      expect(errorToastTexts()[0]).toMatch(/couldn't create your api key/i);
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

    it("treats an answer that breaks the contract as a failed create, not as a key", async () => {
      answerCreate(json(200, { id: "key-1" }));
      renderPage();

      fireEvent.click(await createButton());

      await waitFor(() => expect(errorToastTexts()).toHaveLength(1));
      expect(screen.queryByRole("textbox")).toBeNull();
      expect(screen.queryByRole("region", { name: "Manage" })).toBeNull();
    });

    it("tells the gate the Session has ended, with no toast, when the create is unauthorized", async () => {
      answerCreate(json(401, { message: "Unauthorized" }));
      renderPage();

      fireEvent.click(await createButton());

      await waitFor(() => expect(endSession).toHaveBeenCalledTimes(1));
      expect(errorToastTexts()).toEqual([]);
      expect(screen.queryByRole("textbox")).toBeNull();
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
});
