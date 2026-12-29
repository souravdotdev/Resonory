import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MeResponseSchema } from "@resonory/shared/schemas/auth";
import { Toaster, errorToastTexts, toastTexts, toastsGone, toastsSettleTo } from "@/test/toasts";

const replace = vi.fn();
// Next's router is one stable object, so the mock hands out the same one on every render.
const router = { replace };
vi.mock("next/navigation", () => ({
  useRouter: () => router,
}));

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

/** The screen with the app's one Toaster, as the root layout mounts it. */
function renderScreen() {
  return render(
    <>
      <SignInScreen />
      <Toaster />
    </>,
  );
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
    renderScreen();

    expect(await screen.findByRole("heading", { level: 1 })).toBeTruthy();
    expect(
      screen.getByText(
        "Sign in or create your Library. The things you saved online start finding their way back to you.",
      ),
    ).toBeTruthy();
    const action = screen.getByRole("button", { name: "Continue with Google" });
    expect((action as HTMLButtonElement).disabled).toBe(false);
    expect(replace).not.toHaveBeenCalled();
  });

  it("shows one centred stack, with no looping demo beside it", async () => {
    fetchCurrentUser.mockResolvedValue(null);
    renderScreen();

    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: "You saved it. Resonory brings it back.",
      }),
    ).toBeTruthy();
    expect(screen.getAllByRole("main")).toHaveLength(1);
    expect(screen.getAllByRole("button")).toHaveLength(1);
    expect(screen.getByRole("button", { name: "Continue with Google" })).toBeTruthy();
    expect(
      screen.getByText(
        "Everything in your Library is private to you. Google shares only your name, email and photo.",
      ),
    ).toBeTruthy();
    const main = screen.getByRole("main");
    expect(main.textContent).not.toContain("Why we forget almost everything we read");
    expect(main.textContent).not.toContain("How spaced repetition works");
  });

  it("shows a decorative back-now Item, hidden from assistive technology", async () => {
    fetchCurrentUser.mockResolvedValue(null);
    renderScreen();

    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: "You saved it. Resonory brings it back.",
      }),
    ).toBeTruthy();
    const backNow = screen.getByText("Saved 8 months ago · back now");
    expect(backNow.closest("[aria-hidden='true']")).toBeTruthy();
    expect(screen.queryByRole("img", { name: /guide to deep/i })).toBeNull();
  });

  it("shows three decorative never-opened Items, hidden from assistive technology", async () => {
    fetchCurrentUser.mockResolvedValue(null);
    renderScreen();

    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: "You saved it. Resonory brings it back.",
      }),
    ).toBeTruthy();
    for (const meta of [
      "Saved 11 months ago · never opened",
      "Saved 6 months ago · never opened",
      "Saved 3 months ago · never opened",
    ]) {
      expect(screen.getByText(meta).closest("[aria-hidden='true']")).toBeTruthy();
    }
  });

  it("shows only the loading state, not the screen, while the Session check is pending", () => {
    fetchCurrentUser.mockReturnValue(new Promise(() => {}));
    renderScreen();

    expect(screen.getByRole("status").textContent).toContain("Checking you're signed in");
    expect(screen.queryByRole("heading", { level: 1 })).toBeNull();
    expect(screen.queryByRole("button", { name: /Google/ })).toBeNull();
  });

  it("sends a signed-in User to their dashboard and never shows them the screen", async () => {
    fetchCurrentUser.mockResolvedValue(user);
    renderScreen();

    await waitFor(() => expect(replace).toHaveBeenCalledWith("/dashboard"));
    expect(screen.queryByRole("heading", { level: 1 })).toBeNull();
    expect(screen.queryByRole("button", { name: /Google/ })).toBeNull();
  });

  it("starts Google sign-in and leaves for Google, returning to the Library on success", async () => {
    fetchCurrentUser.mockResolvedValue(null);
    startGoogleSignIn.mockResolvedValue("https://accounts.google.com/o/oauth2/v2/auth?state=abc");
    const person = userEvent.setup();
    renderScreen();

    const action = await screen.findByRole("button", { name: "Continue with Google" });
    await waitFor(() => expect((action as HTMLButtonElement).disabled).toBe(false));
    await person.click(action);

    expect(startGoogleSignIn).toHaveBeenCalledWith({
      callbackURL: `${window.location.origin}/dashboard`,
      errorCallbackURL: `${window.location.origin}/sign-in`,
    });
    await waitFor(() =>
      expect(navigateTo).toHaveBeenCalledWith(
        "https://accounts.google.com/o/oauth2/v2/auth?state=abc",
      ),
    );
  });

  it("carries the page the visitor was after through Google and back", async () => {
    arriveAt("?next=%2Fsettings%3Ffrom%3Dextension");
    fetchCurrentUser.mockResolvedValue(null);
    startGoogleSignIn.mockResolvedValue("https://accounts.google.com/o/oauth2/v2/auth?state=abc");
    const person = userEvent.setup();
    renderScreen();

    const action = await screen.findByRole("button", { name: "Continue with Google" });
    await waitFor(() => expect((action as HTMLButtonElement).disabled).toBe(false));
    await person.click(action);

    // Signed in: back on the page. Refused or cancelled: back here, still remembering the page.
    expect(startGoogleSignIn).toHaveBeenCalledWith({
      callbackURL: `${window.location.origin}/settings?from=extension`,
      errorCallbackURL: `${window.location.origin}/sign-in?next=%2Fsettings%3Ffrom%3Dextension`,
    });
  });

  it("sends a signed-in visitor straight to the page they were after", async () => {
    arriveAt("?next=%2Fsettings");
    fetchCurrentUser.mockResolvedValue(user);
    renderScreen();

    await waitFor(() => expect(replace).toHaveBeenCalledWith("/settings"));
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
    renderScreen();

    const action = await screen.findByRole("button", { name: "Continue with Google" });
    await waitFor(() => expect((action as HTMLButtonElement).disabled).toBe(false));
    await person.click(action);

    const input = startGoogleSignIn.mock.calls[0]?.[0] as {
      callbackURL: string;
      errorCallbackURL: string;
    };
    expect(input.callbackURL).toBe(`${window.location.origin}/dashboard`);
    expect(new URL(input.errorCallbackURL).origin).toBe(window.location.origin);
    expect(input.errorCallbackURL).not.toContain("evil");
  });

  it("sends an already signed-in visitor with an unsafe return path to the dashboard", async () => {
    arriveAt("?next=%2F%2Fevil.example");
    fetchCurrentUser.mockResolvedValue(user);
    renderScreen();

    await waitFor(() => expect(replace).toHaveBeenCalledWith("/dashboard"));
  });

  it("reports that it is opening Google, and can't be clicked again, while it waits", async () => {
    fetchCurrentUser.mockResolvedValue(null);
    startGoogleSignIn.mockReturnValue(new Promise(() => {}));
    const person = userEvent.setup();
    renderScreen();

    const action = await screen.findByRole("button", { name: "Continue with Google" });
    await waitFor(() => expect((action as HTMLButtonElement).disabled).toBe(false));
    await person.click(action);

    const busy = await screen.findByRole("button", { name: "Opening Google" });
    expect((busy as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getByRole("status").textContent).toContain("Opening Google");
  });

  it("explains a cancelled sign-in calmly in an error toast, with the same button to try again", async () => {
    arriveAt("?error=access_denied");
    fetchCurrentUser.mockResolvedValue(null);
    startGoogleSignIn.mockResolvedValue("https://accounts.google.com/o/oauth2/v2/auth?state=retry");
    const person = userEvent.setup();
    renderScreen();

    await waitFor(() => expect(errorToastTexts()).toEqual([expect.stringMatching(/cancelled/i)]));
    // Nothing of the message is in the page itself.
    expect(screen.queryByRole("alert")).toBeNull();
    expect(screen.getByRole("main").textContent).not.toMatch(/cancelled/i);
    // The error is not left in the address, so a reload starts fresh.
    expect(window.location.search).toBe("");

    await person.click(screen.getByRole("button", { name: "Try again" }));
    await waitFor(() =>
      expect(navigateTo).toHaveBeenCalledWith(expect.stringContaining("state=retry")),
    );
    // Trying again takes the stale error away.
    await toastsGone();
  });

  it("explains a failed sign-in calmly in an error toast and offers to try again", async () => {
    arriveAt("?error=unable_to_create_user");
    fetchCurrentUser.mockResolvedValue(null);
    renderScreen();

    await waitFor(() =>
      expect(errorToastTexts()).toEqual([expect.stringMatching(/didn't finish/i)]),
    );
    expect(screen.getByRole("button", { name: "Try again" })).toBeTruthy();
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("explains when Resonory can't be reached in an error toast, and keeps the button to retry", async () => {
    fetchCurrentUser.mockRejectedValue(new Error("Failed to load the current User"));
    renderScreen();

    await waitFor(() =>
      expect(errorToastTexts()).toEqual([expect.stringMatching(/couldn't reach Resonory/i)]),
    );
    expect(screen.getByRole("button", { name: "Try again" })).toBeTruthy();
    expect(screen.queryByRole("alert")).toBeNull();
  });

  describe("Try again after the Session check couldn't reach the API", () => {
    const unreachable = () => new Error("Failed to load the current User");

    it("checks the Session again rather than starting Google sign-in, and shows the screen if nobody is signed in", async () => {
      fetchCurrentUser.mockRejectedValueOnce(unreachable()).mockResolvedValue(null);
      const person = userEvent.setup();
      renderScreen();
      await waitFor(() => expect(errorToastTexts()).toHaveLength(1));

      await person.click(screen.getByRole("button", { name: "Try again" }));

      const action = await screen.findByRole("button", { name: "Continue with Google" });
      expect((action as HTMLButtonElement).disabled).toBe(false);
      expect(fetchCurrentUser).toHaveBeenCalledTimes(2);
      expect(startGoogleSignIn).not.toHaveBeenCalled();
      await toastsGone();
    });

    it("sends the User on, without Google, when the new check finds them signed in", async () => {
      fetchCurrentUser.mockRejectedValueOnce(unreachable()).mockResolvedValue(user);
      const person = userEvent.setup();
      renderScreen();
      await waitFor(() => expect(errorToastTexts()).toHaveLength(1));

      await person.click(screen.getByRole("button", { name: "Try again" }));

      await waitFor(() => expect(replace).toHaveBeenCalledWith("/dashboard"));
      expect(startGoogleSignIn).not.toHaveBeenCalled();
      expect(screen.queryByRole("button", { name: /Google/ })).toBeNull();
    });

    it("shows the checking state, with the old error toast gone, while it asks again", async () => {
      fetchCurrentUser.mockRejectedValueOnce(unreachable());
      fetchCurrentUser.mockReturnValueOnce(new Promise(() => {}));
      const person = userEvent.setup();
      renderScreen();
      await waitFor(() => expect(errorToastTexts()).toHaveLength(1));

      await person.click(screen.getByRole("button", { name: "Try again" }));

      expect(screen.getByRole("status").textContent).toContain("Checking you're signed in");
      expect(screen.queryByRole("button", { name: /Google|Try again/ })).toBeNull();
      await toastsGone();
    });

    it("still shows the error toast, once, when the new check fails as fast as a local API answers", async () => {
      fetchCurrentUser.mockRejectedValueOnce(unreachable());
      // Built when the screen asks, so its 20ms start then. A promise built here would start counting while
      // the first failure is still being awaited, and on a slow machine reject before anything listens to it,
      // which Vitest reports as an unhandled error.
      fetchCurrentUser.mockImplementationOnce(
        () => new Promise((_, reject) => setTimeout(() => reject(unreachable()), 20)),
      );
      const person = userEvent.setup();
      renderScreen();
      await waitFor(() => expect(errorToastTexts()).toHaveLength(1));

      await person.click(screen.getByRole("button", { name: "Try again" }));
      await waitFor(() => expect(fetchCurrentUser).toHaveBeenCalledTimes(2));

      // The last try's toast goes and this try's shows, one at a time.
      await toastsSettleTo([
        "We couldn't reach Resonory just now. Check your connection and try again.",
      ]);
      expect(screen.getByRole("button", { name: "Try again" })).toBeTruthy();
      expect(startGoogleSignIn).not.toHaveBeenCalled();
    });

    it("goes back to starting Google sign-in on Try again once the check has worked", async () => {
      fetchCurrentUser.mockRejectedValueOnce(unreachable()).mockResolvedValue(null);
      startGoogleSignIn.mockRejectedValue(new Error("Failed to start sign-in"));
      const person = userEvent.setup();
      renderScreen();
      await waitFor(() => expect(errorToastTexts()).toHaveLength(1));
      await person.click(screen.getByRole("button", { name: "Try again" }));
      const action = await screen.findByRole("button", { name: "Continue with Google" });
      await waitFor(() => expect((action as HTMLButtonElement).disabled).toBe(false));
      await person.click(action);
      await waitFor(() =>
        expect(errorToastTexts()).toEqual([expect.stringMatching(/didn't finish/i)]),
      );

      // A failed Google start retries Google, not the check.
      await person.click(screen.getByRole("button", { name: "Try again" }));

      await waitFor(() => expect(startGoogleSignIn).toHaveBeenCalledTimes(2));
      expect(fetchCurrentUser).toHaveBeenCalledTimes(2);
    });
  });

  it("shows the same calm error toast when Google sign-in can't be started, once per failure", async () => {
    fetchCurrentUser.mockResolvedValue(null);
    startGoogleSignIn.mockRejectedValue(new Error("Failed to start sign-in"));
    const person = userEvent.setup();
    renderScreen();

    const action = await screen.findByRole("button", { name: "Continue with Google" });
    await waitFor(() => expect((action as HTMLButtonElement).disabled).toBe(false));
    await person.click(action);

    await waitFor(() =>
      expect(errorToastTexts()).toEqual([expect.stringMatching(/didn't finish/i)]),
    );
    expect(navigateTo).not.toHaveBeenCalled();

    // Failing again does not stack a second toast.
    await person.click(screen.getByRole("button", { name: "Try again" }));
    await waitFor(() => expect(startGoogleSignIn).toHaveBeenCalledTimes(2));
    await waitFor(() =>
      expect(errorToastTexts()).toEqual([expect.stringMatching(/didn't finish/i)]),
    );
    expect(toastTexts()).toHaveLength(1);
  });
});
