import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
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
      expect(new URL(String(url)).pathname).toBe("/api/auth/api-key/delete");
      expect(init?.method).toBe("POST");
      expect(init?.credentials).toBe("include");
      expect(JSON.parse(String(init?.body))).toEqual({ keyId: "key-1" });

      // Nothing can cancel a revoke that is running.
      await userEvent.keyboard("{Escape}");
      expect(screen.getByRole("alertdialog")).toBeTruthy();

      answer(json(200, { success: true }));

      expect(await screen.findByText(/you can have one at a time/i)).toBeTruthy();
      expect(screen.queryByRole("alertdialog")).toBeNull();
      expect(screen.queryByRole("region", { name: "Manage" })).toBeNull();
      expect(document.activeElement).toBe(screen.getByText("Create an API key"));
      expect(errorToastTexts()).toEqual([]);
    });

    it("shows a toast and keeps the key shown when the revoke fails, with focus back on Revoke", async () => {
      const { revoke, dialog } = await openRevoke();
      fetchMock.mockResolvedValueOnce(
        json(404, { code: "KEY_NOT_FOUND", message: "Key not found" }),
      );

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
      fetchMock.mockResolvedValueOnce(json(200, { success: true }));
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
