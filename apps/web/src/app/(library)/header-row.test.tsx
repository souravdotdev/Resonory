import { describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import { MeResponseSchema } from "@resonory/shared/schemas/auth";

vi.mock("next/navigation", () => ({ useRouter: () => ({ replace: vi.fn(), push: vi.fn() }) }));
vi.mock("@/lib/api", () => ({ signOut: vi.fn() }));

const { AppTopBar } = await import("./app-top-bar");
const { HeaderRowProvider, HeaderRowContent, useHasHeaderRow } = await import("./header-row");

const user = MeResponseSchema.parse({
  id: "7f1c2b9e-1a2b-4c3d-8e9f-0a1b2c3d4e5f",
  displayName: "Sourav Sanjay",
  email: "sourav@example.com",
  avatarUrl: null,
  createdAt: "2026-04-01T00:00:00.000Z",
});

describe("the top bar's header row", () => {
  it("shows a page's controls inside the header when the page is under the shell", () => {
    render(
      <HeaderRowProvider>
        <AppTopBar user={user} />
        <main>
          <HeaderRowContent>
            <input aria-label="Search" />
          </HeaderRowContent>
        </main>
      </HeaderRowProvider>,
    );

    const header = screen.getByRole("banner");
    expect(within(header).getByRole("textbox", { name: "Search" })).toBeTruthy();
    expect(within(screen.getByRole("main")).queryByRole("textbox")).toBeNull();
  });

  it("takes no room in the header while no page fills it", () => {
    render(
      <HeaderRowProvider>
        <AppTopBar user={user} />
      </HeaderRowProvider>,
    );

    const row = screen.getByRole("banner").querySelector("[data-header-row]");
    expect(row).toBeTruthy();
    expect(row?.childNodes.length).toBe(0);
  });

  it("renders in place when there is no shell to provide a row", () => {
    render(
      <main>
        <HeaderRowContent>
          <input aria-label="Search" />
        </HeaderRowContent>
      </main>,
    );

    expect(within(screen.getByRole("main")).getByRole("textbox", { name: "Search" })).toBeTruthy();
  });

  it("tells a page whether a row is provided", () => {
    function Probe() {
      return <p>{useHasHeaderRow() ? "row" : "no row"}</p>;
    }
    const { unmount } = render(<Probe />);
    expect(screen.getByText("no row")).toBeTruthy();
    unmount();

    render(
      <HeaderRowProvider>
        <Probe />
      </HeaderRowProvider>,
    );
    expect(screen.getByText("row")).toBeTruthy();
  });
});
