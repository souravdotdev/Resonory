import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MeResponseSchema } from "@resonory/shared/schemas/auth";
import { Toaster, errorToastTexts, toastsGone, toastsSettleTo } from "@/test/toasts";

// Radix sizes, positions and focuses its menu with browser APIs jsdom does not have.
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
};
Element.prototype.hasPointerCapture ??= () => false;
Element.prototype.scrollIntoView ??= () => {};

const replace = vi.fn();
const push = vi.fn();
// Next's router is one stable object, so the mock hands out the same one on every render.
const router = { replace, push };
vi.mock("next/navigation", () => ({
  useRouter: () => router,
}));

// The API client is the boundary: the menu only asks it to end the Session.
const signOut = vi.fn();
vi.mock("@/lib/api", () => ({
  signOut: () => signOut(),
}));

const { AppTopBar } = await import("./app-top-bar");

const user = MeResponseSchema.parse({
  id: "7f1c2b9e-1a2b-4c3d-8e9f-0a1b2c3d4e5f",
  displayName: "Sourav Sanjay",
  email: "sourav@example.com",
  avatarUrl: "https://lh3.googleusercontent.com/a/avatar",
  createdAt: "2026-04-01T00:00:00.000Z",
});

function renderBar() {
  return render(
    <>
      <AppTopBar user={user} />
      <Toaster />
    </>,
  );
}

async function openMenu() {
  const person = userEvent.setup();
  await person.click(screen.getByRole("button", { name: /profile menu/i }));
  return { person, menu: await screen.findByRole("menu") };
}

describe("AppTopBar", () => {
  beforeEach(() => {
    replace.mockClear();
    push.mockClear();
    signOut.mockReset();
  });

  it("has no Save button, and no name beside the avatar", () => {
    renderBar();

    expect(screen.queryByRole("button", { name: "Save" })).toBeNull();
    expect(screen.queryByText("Sourav Sanjay")).toBeNull();
    expect(screen.getByRole("button", { name: /profile menu/i })).toBeTruthy();
  });

  it("links the logo to the dashboard", () => {
    renderBar();

    expect(screen.getByRole("link", { name: /your library/i }).getAttribute("href")).toBe(
      "/dashboard",
    );
  });

  it("shows the logo mark alone, with no Resonory wordmark beside it", () => {
    renderBar();

    const logo = screen.getByRole("link", { name: /your library/i });
    // The lockup is an image named "Resonory"; the mark alone is decorative inside the link.
    expect(within(logo).queryByRole("img", { name: "Resonory" })).toBeNull();
    expect(logo.querySelector("svg")).toBeTruthy();
  });

  it("opens a menu from the profile button, saying who is signed in and offering Sign out", async () => {
    renderBar();

    const { menu } = await openMenu();

    expect(within(menu).getByText("Sourav Sanjay")).toBeTruthy();
    expect(within(menu).getByText("sourav@example.com")).toBeTruthy();
    expect(within(menu).getByRole("menuitem", { name: "Sign out" })).toBeTruthy();
  });

  it("offers Settings above Sign out, linking to the API key page", async () => {
    renderBar();

    const { menu } = await openMenu();

    const items = within(menu).getAllByRole("menuitem");
    expect(items.map((item) => item.textContent)).toEqual(["Settings", "Sign out"]);
    expect(items[0]!.getAttribute("href")).toBe("/settings/api-key");
  });

  it("opens the menu from the keyboard", async () => {
    renderBar();
    const person = userEvent.setup();

    screen.getByRole("button", { name: /profile menu/i }).focus();
    await person.keyboard("{Enter}");

    expect(await screen.findByRole("menuitem", { name: "Sign out" })).toBeTruthy();
  });

  it("signs the User out and sends them to sign-in", async () => {
    signOut.mockResolvedValue(undefined);
    renderBar();
    const { person, menu } = await openMenu();

    await person.click(within(menu).getByRole("menuitem", { name: "Sign out" }));

    await waitFor(() => expect(replace).toHaveBeenCalledWith("/sign-in"));
    expect(signOut).toHaveBeenCalledTimes(1);
  });

  it("raises an error toast and keeps the User where they are when sign-out fails", async () => {
    signOut.mockRejectedValue(new Error("Failed to sign out"));
    renderBar();
    const { person, menu } = await openMenu();

    await person.click(within(menu).getByRole("menuitem", { name: "Sign out" }));

    await waitFor(() => expect(errorToastTexts().join(" ")).toMatch(/couldn't sign you out/i));
    expect(replace).not.toHaveBeenCalled();
  });

  it("clears the error toast when a retried sign-out works", async () => {
    signOut.mockRejectedValueOnce(new Error("Failed to sign out")).mockResolvedValue(undefined);
    renderBar();
    const first = await openMenu();
    await first.person.click(within(first.menu).getByRole("menuitem", { name: "Sign out" }));
    await waitFor(() => expect(errorToastTexts()).toHaveLength(1));

    const second = await openMenu();
    await second.person.click(within(second.menu).getByRole("menuitem", { name: "Sign out" }));

    await waitFor(() => expect(replace).toHaveBeenCalledWith("/sign-in"));
    await toastsGone();
  });

  it("still shows the error toast when a retried sign-out fails as fast as a local API answers", async () => {
    // Each try fails about 20ms after it starts: inside the window in which the last try's toast is being removed.
    signOut.mockImplementation(
      () =>
        new Promise((_, reject) => setTimeout(() => reject(new Error("Failed to sign out")), 20)),
    );
    renderBar();
    const first = await openMenu();
    await first.person.click(within(first.menu).getByRole("menuitem", { name: "Sign out" }));
    await waitFor(() => expect(errorToastTexts()).toHaveLength(1));

    const second = await openMenu();
    await second.person.click(within(second.menu).getByRole("menuitem", { name: "Sign out" }));

    // The last try's toast goes and the retry's shows, one at a time.
    await toastsSettleTo([
      "We couldn't sign you out just now. Check your connection and try again.",
    ]);
    expect(replace).not.toHaveBeenCalled();
  });

  it("closes on Escape and returns focus to the profile button", async () => {
    renderBar();
    const { person } = await openMenu();

    await person.keyboard("{Escape}");

    await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
    expect(document.activeElement).toBe(screen.getByRole("button", { name: /profile menu/i }));
  });
});
