import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MeResponseSchema } from "@resonory/shared/schemas/auth";

const replace = vi.fn();
// Next's router is one stable object, so the mock hands out the same one on every render.
const router = { replace };
vi.mock("next/navigation", () => ({
  useRouter: () => router,
}));

// The faux app picture beside the form is decoration; its animation is not what these tests are about.
vi.mock("./sign-in-demo", () => ({ SignInDemo: () => null }));

// The API client is the boundary: everything the screen asks of the API goes through these two.
const fetchCurrentUser = vi.fn();
const startGoogleSignIn = vi.fn();
vi.mock("@/lib/api", () => ({
  fetchCurrentUser: () => fetchCurrentUser(),
  startGoogleSignIn: (input: unknown) => startGoogleSignIn(input),
}));

// The browser leaving for Google is the other boundary: jsdom can't navigate, so the test only sees where to.
const navigateTo = vi.fn();
vi.mock("@/lib/navigate", () => ({ navigateTo: (url: string) => navigateTo(url) }));

const { SignInScreen } = await import("./sign-in-screen");

const user = MeResponseSchema.parse({
  id: "7f1c2b9e-1a2b-4c3d-8e9f-0a1b2c3d4e5f",
  displayName: "Sourav Sanjay",
  email: "sourav@example.com",
  avatarUrl: null,
  createdAt: "2026-04-01T00:00:00.000Z",
});

function arriveAt(search: string) {
  window.history.replaceState(null, "", `/sign-in${search}`);
}

describe("SignInScreen", () => {
  beforeEach(() => {
    replace.mockClear();
    navigateTo.mockClear();
    fetchCurrentUser.mockReset();
    startGoogleSignIn.mockReset();
    arriveAt("");
  });

  it("shows the screen and its Google action to a signed-out visitor once the check says so", async () => {
    fetchCurrentUser.mockResolvedValue(null);
    render(<SignInScreen />);

    expect(await screen.findByRole("heading", { level: 1 })).toBeTruthy();
    const action = screen.getByRole("button", { name: "Continue with Google" });
    expect((action as HTMLButtonElement).disabled).toBe(false);
    expect(replace).not.toHaveBeenCalled();
  });

  it("shows only the loading state, not the screen, while the Session check is pending", () => {
    fetchCurrentUser.mockReturnValue(new Promise(() => {}));
    render(<SignInScreen />);

    expect(screen.getByRole("status").textContent).toContain("Checking you're signed in");
    expect(screen.queryByRole("heading", { level: 1 })).toBeNull();
    expect(screen.queryByRole("button", { name: /Google/ })).toBeNull();
  });

  it("sends a signed-in User to their Library and never shows them the screen", async () => {
    fetchCurrentUser.mockResolvedValue(user);
    render(<SignInScreen />);

    await waitFor(() => expect(replace).toHaveBeenCalledWith("/"));
    expect(screen.queryByRole("heading", { level: 1 })).toBeNull();
    expect(screen.queryByRole("button", { name: /Google/ })).toBeNull();
  });

  it("starts Google sign-in and leaves for Google, returning to the Library on success", async () => {
    fetchCurrentUser.mockResolvedValue(null);
    startGoogleSignIn.mockResolvedValue("https://accounts.google.com/o/oauth2/v2/auth?state=abc");
    const person = userEvent.setup();
    render(<SignInScreen />);

    const action = await screen.findByRole("button", { name: "Continue with Google" });
    await waitFor(() => expect((action as HTMLButtonElement).disabled).toBe(false));
    await person.click(action);

    expect(startGoogleSignIn).toHaveBeenCalledWith({
      callbackURL: `${window.location.origin}/`,
      errorCallbackURL: `${window.location.origin}/sign-in`,
    });
    await waitFor(() =>
      expect(navigateTo).toHaveBeenCalledWith(
        "https://accounts.google.com/o/oauth2/v2/auth?state=abc",
      ),
    );
  });

  it("carries the page the visitor was after through Google and back", async () => {
    arriveAt("?next=%2Fsave%3Ffrom%3Dextension");
    fetchCurrentUser.mockResolvedValue(null);
    startGoogleSignIn.mockResolvedValue("https://accounts.google.com/o/oauth2/v2/auth?state=abc");
    const person = userEvent.setup();
    render(<SignInScreen />);

    const action = await screen.findByRole("button", { name: "Continue with Google" });
    await waitFor(() => expect((action as HTMLButtonElement).disabled).toBe(false));
    await person.click(action);

    // Signed in: back on the page. Refused or cancelled: back here, still remembering the page.
    expect(startGoogleSignIn).toHaveBeenCalledWith({
      callbackURL: `${window.location.origin}/save?from=extension`,
      errorCallbackURL: `${window.location.origin}/sign-in?next=%2Fsave%3Ffrom%3Dextension`,
    });
  });

  it("sends a signed-in visitor straight to the page they were after", async () => {
    arriveAt("?next=%2Fsave");
    fetchCurrentUser.mockResolvedValue(user);
    render(<SignInScreen />);

    await waitFor(() => expect(replace).toHaveBeenCalledWith("/save"));
  });

  it.each([
    "https://evil.example/steal",
    "//evil.example/steal",
    "/\\evil.example",
    "javascript:alert(1)",
    "evil.example",
    "/sign-in",
  ])("ignores the unsafe return path %s and lands on the Library", async (next) => {
    arriveAt(`?next=${encodeURIComponent(next)}`);
    fetchCurrentUser.mockResolvedValue(null);
    startGoogleSignIn.mockResolvedValue("https://accounts.google.com/o/oauth2/v2/auth?state=abc");
    const person = userEvent.setup();
    render(<SignInScreen />);

    const action = await screen.findByRole("button", { name: "Continue with Google" });
    await waitFor(() => expect((action as HTMLButtonElement).disabled).toBe(false));
    await person.click(action);

    const input = startGoogleSignIn.mock.calls[0]?.[0] as {
      callbackURL: string;
      errorCallbackURL: string;
    };
    expect(input.callbackURL).toBe(`${window.location.origin}/`);
    expect(new URL(input.errorCallbackURL).origin).toBe(window.location.origin);
    expect(input.errorCallbackURL).not.toContain("evil");
  });

  it("sends an already signed-in visitor with an unsafe return path to the Library", async () => {
    arriveAt("?next=%2F%2Fevil.example");
    fetchCurrentUser.mockResolvedValue(user);
    render(<SignInScreen />);

    await waitFor(() => expect(replace).toHaveBeenCalledWith("/"));
  });

  it("reports that it is opening Google, and can't be clicked again, while it waits", async () => {
    fetchCurrentUser.mockResolvedValue(null);
    startGoogleSignIn.mockReturnValue(new Promise(() => {}));
    const person = userEvent.setup();
    render(<SignInScreen />);

    const action = await screen.findByRole("button", { name: "Continue with Google" });
    await waitFor(() => expect((action as HTMLButtonElement).disabled).toBe(false));
    await person.click(action);

    const busy = await screen.findByRole("button", { name: "Opening Google" });
    expect((busy as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getByRole("status").textContent).toContain("Opening Google");
  });

  it("explains a cancelled sign-in calmly and offers to try again", async () => {
    arriveAt("?error=access_denied");
    fetchCurrentUser.mockResolvedValue(null);
    startGoogleSignIn.mockResolvedValue("https://accounts.google.com/o/oauth2/v2/auth?state=retry");
    const person = userEvent.setup();
    render(<SignInScreen />);

    expect((await screen.findByRole("alert")).textContent).toMatch(/cancelled/i);
    // The error is not left in the address, so a reload starts fresh.
    expect(window.location.search).toBe("");

    await person.click(screen.getByRole("button", { name: "Try again" }));
    await waitFor(() =>
      expect(navigateTo).toHaveBeenCalledWith(expect.stringContaining("state=retry")),
    );
  });

  it("explains a failed sign-in calmly and offers to try again", async () => {
    arriveAt("?error=unable_to_create_user");
    fetchCurrentUser.mockResolvedValue(null);
    render(<SignInScreen />);

    expect((await screen.findByRole("alert")).textContent).toMatch(/didn't finish/i);
    expect(screen.getByRole("button", { name: "Try again" })).toBeTruthy();
  });

  it("explains when Resonory can't be reached, and retries from the same button", async () => {
    fetchCurrentUser.mockRejectedValue(new Error("Failed to load the current User"));
    render(<SignInScreen />);

    expect((await screen.findByRole("alert")).textContent).toMatch(/couldn't reach Resonory/i);
    expect(screen.getByRole("button", { name: "Try again" })).toBeTruthy();
  });

  it("shows the same calm message when Google sign-in can't be started", async () => {
    fetchCurrentUser.mockResolvedValue(null);
    startGoogleSignIn.mockRejectedValue(new Error("Failed to start sign-in"));
    const person = userEvent.setup();
    render(<SignInScreen />);

    const action = await screen.findByRole("button", { name: "Continue with Google" });
    await waitFor(() => expect((action as HTMLButtonElement).disabled).toBe(false));
    await person.click(action);

    expect((await screen.findByRole("alert")).textContent).toMatch(/didn't finish/i);
    expect(navigateTo).not.toHaveBeenCalled();
  });
});
