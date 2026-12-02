import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { SignupProvider } from "./signup";
import { WaitlistForm } from "./waitlist-form";

const JOINED =
  "You’re on the list. Check your inbox. We’ll email you once more when early access opens.";

const fetchMock = vi.fn<typeof fetch>();

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

function renderForm() {
  render(
    <SignupProvider>
      <WaitlistForm />
    </SignupProvider>,
  );
}

describe("WaitlistForm", () => {
  it("clears the inline error once the visitor types again", async () => {
    const user = userEvent.setup();
    renderForm();
    const field = screen.getByLabelText("Email address");

    await user.type(field, "ada@");
    await user.click(screen.getByRole("button", { name: "Join the waitlist" }));
    expect(await screen.findByRole("alert")).toBeTruthy();
    expect(field.getAttribute("aria-invalid")).toBe("true");

    await user.type(field, "e");

    expect(screen.queryByRole("alert")).toBeNull();
    expect(field.getAttribute("aria-invalid")).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("posts the email as JSON with its source, shows the joining state, then the joined line", async () => {
    let answer!: (response: Response) => void;
    fetchMock.mockReturnValue(new Promise((resolve) => (answer = resolve)));
    window.history.replaceState(null, "", "/?utm_source=hn");
    const user = userEvent.setup();
    renderForm();

    await user.type(screen.getByLabelText("Email address"), "  Ada@Example.com ");
    await user.click(screen.getByRole("button", { name: "Join the waitlist" }));

    const button = screen.getByRole("button", { name: "Joining…" });
    expect((button as HTMLButtonElement).disabled).toBe(true);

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

    expect((await screen.findByRole("status")).textContent).toBe(JOINED);
    expect(screen.queryByLabelText("Email address")).toBeNull();
    window.history.replaceState(null, "", "/");
  });

  it("stays usable after a server error", async () => {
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

    expect(
      await screen.findByText("We could not add you right now. Please try again."),
    ).toBeTruthy();
    const button = screen.getByRole("button", { name: "Join the waitlist" });
    expect((button as HTMLButtonElement).disabled).toBe(false);

    fetchMock.mockResolvedValue(Response.json({ ok: true }));
    await user.click(button);

    expect((await screen.findByRole("status")).textContent).toBe(JOINED);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});
