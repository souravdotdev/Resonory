import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MeResponseSchema } from "@resonory/shared/schemas/auth";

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
    <SessionGate>
      <p>Your Library</p>
    </SessionGate>,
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

  it("shows the signed-in User's Display name and avatar in the shell", async () => {
    fetchCurrentUser.mockResolvedValue(user);
    renderGate();

    expect(await screen.findByText("Sourav Sanjay")).toBeTruthy();
    const avatar = document.querySelector("img");
    expect(avatar?.getAttribute("src")).toBe("https://lh3.googleusercontent.com/a/avatar");
  });

  it("falls back to the User's initial when there is no avatar", async () => {
    fetchCurrentUser.mockResolvedValue({ ...user, avatarUrl: null });
    renderGate();

    expect(await screen.findByText("Sourav Sanjay")).toBeTruthy();
    expect(document.querySelector("img")).toBeNull();
    expect(screen.getByText("S")).toBeTruthy();
  });

  it("falls back to the initial when the avatar can't be loaded", async () => {
    fetchCurrentUser.mockResolvedValue(user);
    renderGate();

    await screen.findByText("Sourav Sanjay");
    document.querySelector("img")?.dispatchEvent(new Event("error"));

    await waitFor(() => expect(document.querySelector("img")).toBeNull());
    expect(screen.getByText("S")).toBeTruthy();
  });

  it("sends a signed-out visitor to sign-in, remembering the page they asked for", async () => {
    openPage("/save?from=extension");
    fetchCurrentUser.mockResolvedValue(null);
    renderGate();

    await waitFor(() =>
      expect(replace).toHaveBeenCalledWith("/sign-in?next=%2Fsave%3Ffrom%3Dextension"),
    );
    expect(screen.queryByText("Your Library")).toBeNull();
  });

  it("sends a signed-out visitor at the Library's own address to plain sign-in", async () => {
    fetchCurrentUser.mockResolvedValue(null);
    renderGate();

    await waitFor(() => expect(replace).toHaveBeenCalledWith("/sign-in"));
  });

  it("shows an error, not sign-in, when the Session can't be checked, and checks again on request", async () => {
    fetchCurrentUser.mockRejectedValueOnce(new Error("Failed to load the current User"));
    renderGate();

    expect((await screen.findByRole("alert")).textContent).toMatch(/couldn't check/i);
    expect(replace).not.toHaveBeenCalled();
    expect(screen.queryByText("Your Library")).toBeNull();

    fetchCurrentUser.mockResolvedValue(user);
    await userEvent.setup().click(screen.getByRole("button", { name: "Try again" }));

    expect(await screen.findByText("Your Library")).toBeTruthy();
  });
});
