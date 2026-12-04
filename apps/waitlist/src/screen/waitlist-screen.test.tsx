import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderToString } from "react-dom/server";
import { toast } from "sonner";
import { JOINED_TOAST } from "@/waitlist/waitlist-form";
import { WaitlistScreen } from "./waitlist-screen";

class StubResizeObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
}

/** Nothing ever scrolls into view in jsdom: the sections stay unrevealed. */
class StubIntersectionObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
  takeRecords() {
    return [];
  }
}

function stubMatchMedia(reducedMotion: boolean) {
  vi.stubGlobal(
    "matchMedia",
    (query: string) =>
      ({
        matches: reducedMotion && query === "(prefers-reduced-motion: reduce)",
        media: query,
        addEventListener() {},
        removeEventListener() {},
      }) as unknown as MediaQueryList,
  );
}

const fetchMock = vi.fn<typeof fetch>();

beforeEach(() => {
  vi.stubGlobal("ResizeObserver", StubResizeObserver);
  vi.stubGlobal("IntersectionObserver", StubIntersectionObserver);
  stubMatchMedia(false);
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
  // sonner keeps its toasts in module state, and a new Toaster replays the
  // active ones: dismiss them so no toast leaks into the next test.
  toast.dismiss();
});

/** The toasts on screen, by their text. */
function toastTexts(): string[] {
  return [...document.querySelectorAll("[data-sonner-toast]")].map((t) => t.textContent ?? "");
}

/** The hero's form and the closing call to action's form, in page order. */
function forms() {
  return screen.getAllByRole("form", { name: "Join the waitlist" });
}

describe("waitlist screen", () => {
  it("shows only the logo in the header, linking home", () => {
    render(<WaitlistScreen />);

    const header = screen.getByRole("banner");
    const links = within(header).getAllByRole("link");
    expect(links).toHaveLength(1);
    expect(links[0]!.getAttribute("href")).toBe("/");
    expect(links[0]!.getAttribute("aria-label")).toBe("Resonory home");
  });

  it("leads with the forgotten save, the headline, the paragraph and the privacy line", () => {
    render(<WaitlistScreen />);

    expect(
      screen.getByRole("img", {
        name: "A forgotten save, A guide to deep, focused work, saved 8 months ago and never opened, comes back",
      }),
    ).toBeTruthy();
    expect(
      screen.getByRole("heading", {
        level: 1,
        name: "Everything you save online, back when you need it",
      }),
    ).toBeTruthy();
    expect(
      screen.getByText(
        "Resonory keeps the articles, posts and videos you save, then hands them back while you browse or work on something related. No folders, no searching.",
      ),
    ).toBeTruthy();
    // The Private card says it too, so look in the hero.
    expect(
      within(screen.getByRole("main")).getByText(
        (_, element) =>
          element?.tagName === "P" &&
          element.textContent ===
            "Your library is private to you. We never sell your saves or show them to anyone.",
      ),
    ).toBeTruthy();
    expect(screen.getByRole("main").id).toBe("main");
  });

  it("offers two email forms, each saying Join the waitlist, and no other fields", () => {
    render(<WaitlistScreen />);

    expect(forms()).toHaveLength(2);
    for (const form of forms()) {
      expect(within(form).getByLabelText("Email address")).toBeTruthy();
      expect(within(form).getByRole("button", { name: "Join the waitlist" })).toBeTruthy();
    }
    expect(screen.getAllByRole("textbox").map((field) => field.getAttribute("name"))).toEqual([
      "email",
      "email",
    ]);
  });

  it("keeps each form's honeypot out of the accessibility tree and the tab order", () => {
    render(<WaitlistScreen />);

    for (const form of forms()) {
      const honeypot = form.querySelector<HTMLInputElement>('input[name="company"]');
      expect(honeypot).toBeTruthy();
      expect(within(form).queryByRole("textbox", { name: "Company" })).toBeNull();
      expect(honeypot!.closest("[aria-hidden='true']")).toBeTruthy();
      expect(honeypot!.tabIndex).toBe(-1);
    }
  });

  it("introduces the features: what Resonory does with your saves", () => {
    render(<WaitlistScreen />);

    const features = screen.getByRole("region", { name: "What Resonory does with your saves" });
    expect(
      within(features).getByText(
        (_, element) =>
          element?.tagName === "P" &&
          element.textContent ===
            "You keep saving the way you do now. Resonory does the remembering.",
      ),
    ).toBeTruthy();
  });

  it.each([
    [
      "Your saves come back on their own",
      "When something you saved fits what you’re doing now, Resonory brings it back. You don’t have to remember it exists.",
    ],
    [
      "Save any page in one click",
      "The Chrome extension keeps the page you’re on, even ones behind a login.",
    ],
    [
      "Search by what it’s about",
      "Find a save by its subject, even when you can’t recall a single word from it.",
    ],
    [
      "A nudge while you browse",
      "Read or search about a topic, and Resonory notifies you about what you’ve already saved related to it.",
    ],
    ["Bring it back on a date", "Pick a moment, and a saved item returns when you said it should."],
    [
      "Private to you",
      "Your library is private to you. We never sell your saves or show them to anyone.",
    ],
  ])("shows the feature card %s with its description", (title, description) => {
    render(<WaitlistScreen />);

    const features = screen.getByRole("region", { name: "What Resonory does with your saves" });
    const card = within(features).getByRole("article", { name: title });
    expect(within(card).getByRole("heading", { level: 3, name: title })).toBeTruthy();
    expect(within(card).getByText(description)).toBeTruthy();
  });

  it("hides the feature illustrations from assistive tech", () => {
    render(<WaitlistScreen />);

    const features = screen.getByRole("region", { name: "What Resonory does with your saves" });
    // The illustrations' words are on the page, but outside the accessibility tree.
    for (const text of ["Fits your draft", "The tiny cues that run your day", "Saved"]) {
      expect(within(features).getByText(text).closest("[aria-hidden='true']")).toBeTruthy();
    }
    for (const card of within(features).getAllByRole("article")) {
      expect(within(card).queryByRole("img")).toBeNull();
    }
  });

  it("rests the Search card on the typed question and both results", () => {
    render(<WaitlistScreen />);

    const card = screen.getByRole("article", { name: "Search by what it’s about" });
    for (const text of [
      "why can’t I remember what I read",
      "The forgetting curve, revisited",
      "psyche.co · May",
      "How memory fades, explained",
      "youtube.com · Aug",
    ]) {
      expect(within(card).getByText(text).closest("[aria-hidden='true']")).toBeTruthy();
    }
  });

  it("rests the Cue card on the search, the article and the Cue", () => {
    render(<WaitlistScreen />);

    const card = screen.getByRole("article", { name: "A nudge while you browse" });
    for (const text of [
      "does sleep help memory",
      "Does sleep help you remember?",
      "You saved this 4 months ago",
      "Why we dream, and what it fixes",
    ]) {
      expect(within(card).getByText(text).closest("[aria-hidden='true']")).toBeTruthy();
    }
  });

  it("closes with the call to action and the browsers it works in", () => {
    render(<WaitlistScreen />);

    const cta = screen.getByRole("region", { name: "Stop losing the things you save" });
    expect(
      within(cta).getByText(
        "Join the waitlist for early access. Two emails, nothing else: a welcome now, and one when your invite is ready.",
      ),
    ).toBeTruthy();
    expect(within(cta).getByText("Works in all Chromium-based browsers.")).toBeTruthy();
    expect(within(cta).getByRole("form", { name: "Join the waitlist" })).toBeTruthy();
  });

  it("joining through either form shows one joined toast and keeps both forms", async () => {
    fetchMock.mockResolvedValue(Response.json({ ok: true }));
    const user = userEvent.setup();
    render(<WaitlistScreen />);

    const closing = forms()[1]!;
    await user.type(within(closing).getByLabelText("Email address"), "ada@example.com");
    await user.click(within(closing).getByRole("button", { name: "Join the waitlist" }));

    expect(await screen.findAllByText(JOINED_TOAST)).toHaveLength(1);
    expect(forms()).toHaveLength(2);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0]!;
    expect(url).toBe("/api/waitlist");
    expect(JSON.parse(String(init?.body))).toEqual({ email: "ada@example.com", company: "" });
  });

  it("shows an invalid email as an error toast and marks only that field", async () => {
    const user = userEvent.setup();
    render(<WaitlistScreen />);

    const [hero, closing] = forms() as [HTMLElement, HTMLElement];
    await user.type(within(hero).getByLabelText("Email address"), "ada@");
    await user.click(within(hero).getByRole("button", { name: "Join the waitlist" }));

    await waitFor(() => expect(toastTexts()).toContain("Enter a valid email address"));
    const heroField = within(hero).getByLabelText("Email address");
    const closingField = within(closing).getByLabelText("Email address");
    expect(heroField.getAttribute("aria-invalid")).toBe("true");
    expect(closingField.getAttribute("aria-invalid")).toBeNull();
    // The error shows in the toast; the field is only described by it, for screen readers.
    expect(document.getElementById(heroField.getAttribute("aria-describedby")!)?.className).toBe(
      "sr-only",
    );
    expect(closingField.getAttribute("aria-describedby")).toBeNull();
    expect(within(hero).queryByRole("alert")).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("shows the server's error as a toast and keeps the form", async () => {
    fetchMock.mockResolvedValue(
      Response.json(
        {
          error: { code: "internal", message: "We could not add you right now. Please try again." },
        },
        { status: 500 },
      ),
    );
    const user = userEvent.setup();
    render(<WaitlistScreen />);

    const hero = forms()[0]!;
    await user.type(within(hero).getByLabelText("Email address"), "ada@example.com");
    await user.click(within(hero).getByRole("button", { name: "Join the waitlist" }));

    await waitFor(() =>
      expect(toastTexts()).toContain("We could not add you right now. Please try again."),
    );
    expect(screen.queryByText(JOINED_TOAST)).toBeNull();
    expect(screen.getAllByLabelText("Email address")).toHaveLength(2);
  });

  it("shows no signup count anywhere", () => {
    render(<WaitlistScreen />);

    expect(document.body.textContent).not.toMatch(/waiting|people|\d+ (have )?joined/i);
  });

  it("ends with the footer: the copyright and the Privacy link, and nothing else", () => {
    render(<WaitlistScreen />);

    const footer = screen.getByRole("contentinfo");
    expect(within(footer).getByText(/^© \d{4} Resonory$/)).toBeTruthy();
    expect(within(footer).getByRole("link", { name: "Privacy" }).getAttribute("href")).toBe(
      "/privacy",
    );
    expect(footer.textContent).toBe(`© ${new Date().getFullYear()} ResonoryPrivacy`);
  });

  it("hides the sections below the hero until they scroll into view", () => {
    render(<WaitlistScreen />);

    expect(
      screen.getByRole("heading", { name: "What Resonory does with your saves" }).style.opacity,
    ).toBe("0");
    expect(screen.getByRole("article", { name: "Private to you" }).style.opacity).toBe("0");
    expect(
      screen.getByRole("heading", { name: "Stop losing the things you save" }).style.opacity,
    ).toBe("0");
  });

  it("server-renders the hero's words and form visible, so they show without JavaScript", () => {
    const html = renderToString(<WaitlistScreen />);
    const hero = new DOMParser()
      .parseFromString(html, "text/html")
      .querySelector("h1")!.parentElement!;

    expect(hero.querySelector("h1")?.textContent).toBe(
      "Everything you save online, back when you need it",
    );
    expect(hero.querySelector("form")).toBeTruthy();
    // Only the forgotten save (role="img") is drawn by motion; the words and
    // the form rise in CSS and carry no inline hidden state.
    for (const part of hero.children) {
      if (part.getAttribute("role") === "img") continue;
      expect(part.getAttribute("style") ?? "").not.toMatch(/opacity|transform/);
    }
  });

  it("brings the forgotten save back over time", () => {
    render(<WaitlistScreen />);

    expect(screen.getByText("Saved 8 months ago · never opened")).toBeTruthy();
    expect(screen.getByText("Saved 8 months ago · back now")).toBeTruthy();
  });

  describe("under reduced motion", () => {
    beforeEach(() => {
      stubMatchMedia(true);
    });

    it("shows the hero and every section in place, without waiting to load or scroll", () => {
      render(<WaitlistScreen />);

      for (const element of [
        screen.getByRole("heading", { level: 1 }),
        screen.getByRole("heading", { name: "What Resonory does with your saves" }),
        screen.getByRole("article", { name: "Private to you" }),
        screen.getByRole("heading", { name: "Stop losing the things you save" }),
      ]) {
        expect(element.style.opacity).not.toBe("0");
        expect(element.style.transform).toMatch(/^(none)?$/);
      }
    });

    it("shows the forgotten save already back", () => {
      render(<WaitlistScreen />);

      expect(screen.getByText("Saved 8 months ago · back now")).toBeTruthy();
      expect(screen.queryByText("Saved 8 months ago · never opened")).toBeNull();
    });

    it("shows the feature illustrations on their final frames", () => {
      render(<WaitlistScreen />);

      const features = screen.getByRole("region", { name: "What Resonory does with your saves" });
      // Resurfacing: the save is back, fitting the draft.
      expect(within(features).getByText("Fits your draft")).toBeTruthy();
      // One-click save: the popup says the page is saved.
      expect(within(features).getByText("Saved")).toBeTruthy();
    });

    it("shows the save due on the picked date already back", () => {
      render(<WaitlistScreen />);

      const reminder = screen.getByRole("article", { name: "Bring it back on a date" });
      expect(within(reminder).getByText("January")).toBeTruthy();
      expect(within(reminder).getByText("Thursday, January 14")).toBeTruthy();
      expect(within(reminder).getByText("A beginner’s guide to spring planting")).toBeTruthy();
      expect(within(reminder).getByText("Back today, as you asked")).toBeTruthy();
    });

    it("shows the private library behind its pill", () => {
      render(<WaitlistScreen />);

      const library = screen.getByRole("article", { name: "Private to you" });
      expect(within(library).getByText("Only you can see your library")).toBeTruthy();
      expect(within(library).getByText("A slow week in Lofoten")).toBeTruthy();
      expect(within(library).getByText("Driving the Faroe Islands")).toBeTruthy();
    });
  });
});
