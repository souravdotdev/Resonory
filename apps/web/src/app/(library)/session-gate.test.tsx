import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MeResponseSchema } from "@resonory/shared/schemas/auth";
import { Toaster, errorToastTexts, toastTexts, toastsGone } from "@/test/toasts";

const replace = vi.fn();
const push = vi.fn();
// Next's router is one stable object, so the mock hands out the same one on every render.
const router = { replace, push };
vi.mock("next/navigation", () => ({
  useRouter: () => router,
}));

// The API client is the boundary: the gate only asks it who is signed in.
const fetchCurrentUser = vi.fn();
vi.mock("@/lib/api", () => ({
  fetchCurrentUser: () => fetchCurrentUser(),
}));

const { SessionGate } = await import("./session-gate");

const user = MeResponseSchema.parse({
  id: "7f1c2b9e-1a2b-4c3d-8e9f-0a1b2c3d4e5f",
  displayName: "Sourav Sanjay",
  email: "sourav@example.com",
  avatarUrl: "https://lh3.googleusercontent.com/a/avatar",
  createdAt: "2026-04-01T00:00:00.000Z",
});

function openPage(path: string) {
  window.history.replaceState(null, "", path);
}

function renderGate() {
  return render(
    <>
      <SessionGate>
        <p>Your Library</p>
      </SessionGate>
      <Toaster />
    </>,
  );
}

describe("SessionGate", () => {
  beforeEach(() => {
    replace.mockClear();
    push.mockClear();
    fetchCurrentUser.mockReset();
    openPage("/");
  });

  it("shows a loading state while the Session is checked, then the page, never the page early", async () => {
    let resolve: (value: typeof user) => void = () => {};
    fetchCurrentUser.mockReturnValue(new Promise((r) => (resolve = r)));
    renderGate();

    expect(screen.getByRole("status").textContent).toMatch(/checking you're signed in/i);
    expect(screen.queryByText("Your Library")).toBeNull();
    expect(replace).not.toHaveBeenCalled();

    resolve(user);

    expect(await screen.findByText("Your Library")).toBeTruthy();
    expect(screen.queryByText(/checking you're signed in/i)).toBeNull();
  });

  it("shows the signed-in User's avatar in a profile button, with no visible name and no Save button", async () => {
    fetchCurrentUser.mockResolvedValue(user);
    renderGate();

    const profile = await screen.findByRole("button", { name: /profile menu.*Sourav Sanjay/i });
    expect(profile.querySelector("img")).toBeTruthy();
    expect(screen.queryByText("Sourav Sanjay")).toBeNull();
    expect(screen.queryByRole("button", { name: "Save" })).toBeNull();
    const avatar = document.querySelector("img");
    expect(avatar?.getAttribute("src")).toBe("https://lh3.googleusercontent.com/a/avatar");
  });

  it("falls back to the User's initial when there is no avatar", async () => {
    fetchCurrentUser.mockResolvedValue({ ...user, avatarUrl: null });
    renderGate();

    expect(await screen.findByRole("button", { name: /profile menu/i })).toBeTruthy();
    expect(document.querySelector("img")).toBeNull();
    expect(screen.getByText("S")).toBeTruthy();
  });

  it("falls back to the initial when the avatar can't be loaded", async () => {
    fetchCurrentUser.mockResolvedValue(user);
    renderGate();

    await screen.findByRole("button", { name: /profile menu/i });
    document.querySelector("img")?.dispatchEvent(new Event("error"));

    await waitFor(() => expect(document.querySelector("img")).toBeNull());
    expect(screen.getByText("S")).toBeTruthy();
  });

  it("sends a signed-out visitor to sign-in, remembering the page they asked for", async () => {
    openPage("/settings?from=extension");
    fetchCurrentUser.mockResolvedValue(null);
    renderGate();

    await waitFor(() =>
      expect(replace).toHaveBeenCalledWith("/sign-in?next=%2Fsettings%3Ffrom%3Dextension"),
    );
    expect(screen.queryByText("Your Library")).toBeNull();
  });

  it("sends a signed-out visitor at the dashboard, the Library's own address, to plain sign-in", async () => {
    openPage("/dashboard");
    fetchCurrentUser.mockResolvedValue(null);
    renderGate();

    await waitFor(() => expect(replace).toHaveBeenCalledWith("/sign-in"));
  });

  it("raises an error toast, not sign-in, when the Session can't be checked, leaving the page area empty", async () => {
    fetchCurrentUser.mockRejectedValueOnce(new Error("Failed to load the current User"));
    renderGate();

    await waitFor(() =>
      expect(errorToastTexts()).toEqual([expect.stringMatching(/couldn't check/i)]),
    );
    expect(replace).not.toHaveBeenCalled();
    expect(screen.queryByText("Your Library")).toBeNull();
    // Nothing in the page: no error text, no loading state that would be misleading.
    expect(screen.queryByRole("main")).toBeNull();
    expect(screen.queryByText(/checking you.re signed in/i)).toBeNull();
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("checks again from the toast's Try again action, and the toast goes once the check works", async () => {
    fetchCurrentUser.mockRejectedValueOnce(new Error("Failed to load the current User"));
    renderGate();
    await waitFor(() => expect(errorToastTexts()).toHaveLength(1));

    fetchCurrentUser.mockResolvedValue(user);
    await userEvent.setup().click(screen.getByRole("button", { name: "Try again" }));

    expect(await screen.findByText("Your Library")).toBeTruthy();
    await toastsGone();
  });

  it("raises one toast per failure: a retry that fails again replaces it rather than stacking", async () => {
    fetchCurrentUser.mockRejectedValue(new Error("Failed to load the current User"));
    renderGate();
    await waitFor(() => expect(errorToastTexts()).toHaveLength(1));

    await userEvent.setup().click(screen.getByRole("button", { name: "Try again" }));
    await waitFor(() => expect(fetchCurrentUser).toHaveBeenCalledTimes(2));

    await waitFor(() => expect(errorToastTexts()).toHaveLength(1));
    expect(toastTexts()).toHaveLength(1);
  });
});
