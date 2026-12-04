import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Toaster } from "@/components/ui/sonner";
import { toast } from "sonner";
import { SignupProvider } from "./signup";
import { JOINED_TOAST, JOINING_TOAST, WaitlistForm } from "./waitlist-form";

const fetchMock = vi.fn<typeof fetch>();

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
  // sonner keeps its toasts in module state, and a new Toaster replays the
  // active ones: dismiss them so no toast leaks into the next test.
  toast.dismiss();
});

/** The text a screen reader hears describing the field, or null. */
function descriptionOf(field: HTMLElement): string | null {
  const id = field.getAttribute("aria-describedby");
  return id ? (document.getElementById(id)?.textContent ?? null) : null;
}

/** The toasts on screen, by their text. */
function toastTexts(): string[] {
  return [...document.querySelectorAll("[data-sonner-toast]")].map((t) => t.textContent ?? "");
}

function renderForm() {
  render(
    <SignupProvider>
      <WaitlistForm />
      <Toaster />
    </SignupProvider>,
  );
}

describe("WaitlistForm", () => {
  it("shows an invalid email as an error toast and as the field's description, and clears both once the visitor types again", async () => {
    const user = userEvent.setup();
    renderForm();
    const field = screen.getByLabelText("Email address");

    await user.type(field, "ada@");
    await user.click(screen.getByRole("button", { name: "Join the waitlist" }));
    await waitFor(() => expect(toastTexts()).toContain("Enter a valid email address"));
    expect(field.getAttribute("aria-invalid")).toBe("true");
    expect(descriptionOf(field)).toBe("Enter a valid email address");

    await user.type(field, "e");

    await waitFor(() => expect(toastTexts()).toEqual([]));
    expect(field.getAttribute("aria-invalid")).toBeNull();
    expect(descriptionOf(field)).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("posts the email as JSON with its source, shows a joining toast, then the joined toast", async () => {
    let answer!: (response: Response) => void;
    fetchMock.mockReturnValue(new Promise((resolve) => (answer = resolve)));
    window.history.replaceState(null, "", "/?utm_source=hn");
    const user = userEvent.setup();
    renderForm();

    await user.type(screen.getByLabelText("Email address"), "  Ada@Example.com ");
    await user.click(screen.getByRole("button", { name: "Join the waitlist" }));

    const button = screen.getByRole("button", { name: "Joining…" });
    expect((button as HTMLButtonElement).disabled).toBe(true);
    expect(await screen.findByText(JOINING_TOAST)).toBeTruthy();

    const [url, init] = fetchMock.mock.calls[0]!;
    expect(url).toBe("/api/waitlist");
    expect(init?.method).toBe("POST");
    expect(new Headers(init?.headers).get("content-type")).toBe("application/json");
    expect(JSON.parse(String(init?.body))).toEqual({
      email: "ada@example.com",
      source: "hn",
      company: "",
    });

    answer(Response.json({ ok: true }));

    expect(await screen.findByText(JOINED_TOAST)).toBeTruthy();
    expect(screen.queryByText(JOINING_TOAST)).toBeNull();
    // The form stays, emptied, ready for another address.
    expect((screen.getByLabelText("Email address") as HTMLInputElement).value).toBe("");
    window.history.replaceState(null, "", "/");
  });

  it("stays usable after a server error, shown as an error toast", async () => {
    fetchMock.mockResolvedValue(
      Response.json(
        {
          error: { code: "internal", message: "We could not add you right now. Please try again." },
        },
        { status: 500 },
      ),
    );
    const user = userEvent.setup();
    renderForm();

    await user.type(screen.getByLabelText("Email address"), "ada@example.com");
    await user.click(screen.getByRole("button", { name: "Join the waitlist" }));

    const message = "We could not add you right now. Please try again.";
    await waitFor(() => expect(toastTexts()).toContain(message));
    expect(descriptionOf(screen.getByLabelText("Email address"))).toBe(message);
    expect(screen.queryByText(JOINING_TOAST)).toBeNull();
    const button = screen.getByRole("button", { name: "Join the waitlist" });
    expect((button as HTMLButtonElement).disabled).toBe(false);

    fetchMock.mockResolvedValue(Response.json({ ok: true }));
    await user.click(button);

    expect(await screen.findByText(JOINED_TOAST)).toBeTruthy();
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});
