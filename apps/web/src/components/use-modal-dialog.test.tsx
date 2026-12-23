import { useRef, useState } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { clearFailure, showFailure } from "@/lib/notify";
import { Toaster, toastTexts, toastsGone } from "@/test/toasts";
import { DeleteConfirmDialog } from "./delete-confirm-dialog";
import { useModalDialog } from "./use-modal-dialog";

/** A screen in a dialog of its own, with the delete-confirm dialog opening on top of it. */
function View({
  returnFocusRef,
  onClose,
  onKeyDown,
}: {
  returnFocusRef: React.RefObject<HTMLElement | null>;
  onClose: () => void;
  onKeyDown?: (event: KeyboardEvent) => void;
}) {
  const { panelRef, onScrimMouseDown } = useModalDialog({
    returnFocus: returnFocusRef,
    onDismiss: onClose,
    onKeyDown,
  });
  const deleteButton = useRef<HTMLButtonElement>(null);
  const [asking, setAsking] = useState(false);
  return (
    <div data-testid="view-scrim" onMouseDown={onScrimMouseDown}>
      <div ref={panelRef} role="dialog" aria-label="View" tabIndex={-1}>
        <button>First</button>
        <button ref={deleteButton} onClick={() => setAsking(true)}>
          Delete
        </button>
        {asking && (
          <DeleteConfirmDialog
            returnFocusRef={deleteButton}
            title="Delete this?"
            confirmLabel="Confirm"
            busyLabel="Deleting…"
            busy={false}
            onConfirm={onClose}
            onCancel={() => setAsking(false)}
          >
            It goes for good.
          </DeleteConfirmDialog>
        )}
      </div>
    </div>
  );
}

function Page({ onKeyDown }: { onKeyDown?: (event: KeyboardEvent) => void }) {
  const opener = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  return (
    <>
      <button ref={opener} onClick={() => setOpen(true)}>
        Open
      </button>
      {open && (
        <View returnFocusRef={opener} onClose={() => setOpen(false)} onKeyDown={onKeyDown} />
      )}
    </>
  );
}

const button = (name: string) => screen.getByRole("button", { name });
const confirmation = () => screen.queryByRole("alertdialog");
const view = () => screen.queryByRole("dialog", { name: "View" });

async function openView() {
  render(<Page />);
  const person = userEvent.setup();
  await person.click(button("Open"));
  return person;
}

async function openBoth() {
  const person = await openView();
  await person.click(button("Delete"));
  return person;
}

/** Focus falls to the page, as when the focused button is disabled or taken away. */
const loseFocus = () => act(() => (document.activeElement as HTMLElement).blur());

describe("useModalDialog", () => {
  it("puts focus on the panel when nothing in it asks for focus", async () => {
    await openView();

    expect(document.activeElement).toBe(view());
  });

  it("keeps Escape and Tab working when focus has fallen out of the dialog", async () => {
    const person = await openView();

    loseFocus();
    await person.tab();
    expect(document.activeElement).toBe(button("First"));

    loseFocus();
    await person.keyboard("{Escape}");
    expect(view()).toBeNull();
    expect(document.activeElement).toBe(button("Open"));
  });

  it("passes other keys to the top dialog only, wherever focus is", async () => {
    const pressed: string[] = [];
    render(<Page onKeyDown={(event) => pressed.push(event.key)} />);
    const person = userEvent.setup();
    await person.click(button("Open"));

    await person.keyboard("a");
    loseFocus();
    await person.keyboard("b{Tab}");
    expect(pressed).toEqual(["a", "b"]);

    await person.click(button("Delete"));
    await person.keyboard("c");
    loseFocus();
    await person.keyboard("d");
    expect(pressed).toEqual(["a", "b"]);

    await person.keyboard("{Escape}e");
    expect(pressed).toEqual(["a", "b", "e"]);
  });

  it("closes on a press on its scrim, returning focus, but not on a press inside it", async () => {
    const person = await openView();

    await person.click(button("First"));
    expect(view()).toBeTruthy();

    await person.click(screen.getByTestId("view-scrim"));
    expect(view()).toBeNull();
    expect(document.activeElement).toBe(button("Open"));
  });

  it("stays open on the second press of the double click that opened it", async () => {
    render(<Page />);
    const person = userEvent.setup();
    await person.click(button("Open"));

    fireEvent.mouseDown(screen.getByTestId("view-scrim"), { detail: 2 });

    expect(view()).toBeTruthy();
  });

  it("looks up where focus returns only when it closes, when given a function", async () => {
    function Dialog({ onClose }: { onClose: () => void }) {
      const { panelRef } = useModalDialog({
        returnFocus: () => screen.queryByRole("button", { name: "Drawn later" }),
        onDismiss: onClose,
      });
      return <div ref={panelRef} role="dialog" aria-label="View" tabIndex={-1} />;
    }
    function LatePage() {
      const [open, setOpen] = useState(true);
      const [drawn, setDrawn] = useState(false);
      return (
        <>
          <button onClick={() => setDrawn(true)}>Draw</button>
          {drawn && <button>Drawn later</button>}
          {open && <Dialog onClose={() => setOpen(false)} />}
        </>
      );
    }
    render(<LatePage />);
    fireEvent.click(button("Draw"));

    await userEvent.keyboard("{Escape}");

    expect(view()).toBeNull();
    expect(document.activeElement).toBe(button("Drawn later"));
  });

  describe("with a provider's player in it", () => {
    async function openPlayer() {
      function PlayerView() {
        const opener = useRef<HTMLButtonElement>(null);
        const { panelRef } = useModalDialog({ returnFocus: opener, onDismiss: () => {} });
        return (
          <div>
            <div ref={panelRef} role="dialog" aria-label="View" tabIndex={-1}>
              <button>First</button>
              <iframe title="Player" />
            </div>
          </div>
        );
      }
      render(
        <>
          <button>Behind, before</button>
          <PlayerView />
          <button>Behind, after</button>
        </>,
      );
      return userEvent.setup();
    }
    const player = () => screen.getByTitle("Player");

    it("counts the player as a stop, so Tab goes round to it", async () => {
      const person = await openPlayer();
      act(() => button("First").focus());

      await person.tab({ shift: true });
      expect(document.activeElement).toBe(player());
    });

    // Keys pressed inside a player never reach this page: the browser itself moves focus on when the User
    // tabs out of it, to whatever comes next.
    it("brings focus round when the browser moves it out of the player", async () => {
      await openPlayer();
      const next = (from: Element, step: 1 | -1) => {
        const stops = [...document.querySelectorAll<HTMLElement>("button, iframe, [tabindex='0']")];
        act(() => stops[stops.indexOf(from as HTMLElement) + step]!.focus());
      };

      act(() => player().focus());
      next(player(), 1);
      expect(document.activeElement).toBe(button("First"));

      next(button("First"), -1);
      expect(document.activeElement).toBe(player());
    });
  });

  describe("with a failure's toast on screen", () => {
    const retry = vi.fn();
    const closeToast = () => button("Close toast");
    const inToast = () => document.activeElement!.closest("[data-sonner-toast]") !== null;

    /** The view, or the confirmation on top of it, with a toast that has "Try again" and a close button. */
    async function openWithToast(open: () => Promise<ReturnType<typeof userEvent.setup>>) {
      render(<Toaster />);
      const person = await open();
      act(() => showFailure("broke", "It broke", { label: "Try again", onClick: retry }));
      await screen.findByText("It broke");
      return person;
    }

    /** What Tab reaches, one press at a time, until it comes round to where it began. */
    async function tabRound(person: ReturnType<typeof userEvent.setup>, shift: boolean) {
      const from = document.activeElement;
      const seen: string[] = [];
      do {
        await person.tab({ shift });
        const { activeElement } = document;
        seen.push(activeElement!.getAttribute("aria-label") ?? activeElement!.textContent);
      } while (document.activeElement !== from && seen.length < 12);
      return seen;
    }

    beforeEach(() => retry.mockReset());

    it.each([
      [
        "the view",
        openView,
        "First",
        ["Delete", "It brokeTry again", "Close toast", "Try again", "First"],
      ],
      [
        "the confirmation",
        openBoth,
        "Cancel",
        ["Confirm", "It brokeTry again", "Close toast", "Try again", "Cancel"],
      ],
    ])("takes Tab from %s through the toast and back, both ways", async (_, open, first, stops) => {
      const person = await openWithToast(open);
      act(() => button(first).focus());

      expect(await tabRound(person, false)).toEqual(stops);
      expect(await tabRound(person, true)).toEqual([...stops.slice(0, -1).reverse(), first]);
    });

    it.each([
      ["the view", openView, view],
      ["the confirmation", openBoth, confirmation],
    ])("gives focus to %s when the toast it is in goes", async (_, open, dialog) => {
      const person = await openWithToast(open);
      act(() => button("Try again").focus());

      await person.keyboard("{Enter}");

      expect(retry).toHaveBeenCalledTimes(1);
      await waitFor(() => expect(document.activeElement).toBe(dialog()));
      await toastsGone();
      expect(document.activeElement).toBe(dialog());
    });

    it("gives focus back when the toast is closed, or goes by itself", async () => {
      const person = await openWithToast(openView);
      act(() => closeToast().focus());
      await person.keyboard("{Enter}");
      await toastsGone();
      expect(document.activeElement).toBe(view());

      act(() => showFailure("again", "It broke again"));
      await screen.findByText("It broke again");
      act(() => closeToast().focus());
      act(() => clearFailure("again"));
      await toastsGone();
      expect(document.activeElement).toBe(view());
    });

    it("gives focus back at once when it lands in a toast already on its way out", async () => {
      await openWithToast(openView);
      act(() => clearFailure("broke"));
      await waitFor(() =>
        expect(document.querySelector('[data-sonner-toast][data-removed="true"]')).not.toBeNull(),
      );

      act(() => closeToast().focus());

      expect(document.activeElement).toBe(view());
      await toastsGone();
      expect(document.activeElement).toBe(view());
    });

    it("leaves focus alone when a toast it is not in goes", async () => {
      await openWithToast(openView);
      act(() => button("Delete").focus());

      act(() => clearFailure("broke"));
      await toastsGone();

      expect(document.activeElement).toBe(button("Delete"));
    });

    it.each([
      ["the view", openView, view],
      ["the confirmation", openBoth, confirmation],
    ])("steps back to %s on Escape in the toast, closing neither", async (_, open, dialog) => {
      const person = await openWithToast(open);
      act(() => closeToast().focus());

      await person.keyboard("{Escape}");

      expect(document.activeElement).toBe(dialog());
      expect(toastTexts()).toHaveLength(1);

      await person.keyboard("{Escape}");
      expect(dialog()).toBeNull();
      expect(inToast()).toBe(false);
    });
  });

  describe("with the delete-confirm dialog on top", () => {
    it("closes only the top dialog on a press on its scrim, returning focus", async () => {
      const person = await openBoth();

      await person.click(confirmation()!.parentElement!);

      expect(confirmation()).toBeNull();
      expect(view()).toBeTruthy();
      expect(document.activeElement).toBe(button("Delete"));
    });

    it("closes only the top dialog on Escape, one press at a time, returning focus each time", async () => {
      const person = await openBoth();
      expect(document.activeElement).toBe(button("Cancel"));

      await person.keyboard("{Escape}");
      expect(confirmation()).toBeNull();
      expect(view()).toBeTruthy();
      expect(document.activeElement).toBe(button("Delete"));

      await person.keyboard("{Escape}");
      expect(view()).toBeNull();
      expect(document.activeElement).toBe(button("Open"));
    });

    it("closes only the top dialog on Escape when focus has fallen out of both", async () => {
      const person = await openBoth();

      loseFocus();
      await person.keyboard("{Escape}");

      expect(confirmation()).toBeNull();
      expect(view()).toBeTruthy();
    });

    it("keeps Tab inside the top dialog", async () => {
      const person = await openBoth();

      await person.tab();
      expect(document.activeElement).toBe(button("Confirm"));
      await person.tab();
      expect(document.activeElement).toBe(button("Cancel"));
    });

    it("keeps the page from scrolling until the last dialog closes", async () => {
      const person = await openBoth();
      expect(document.body.style.overflow).toBe("hidden");

      await person.keyboard("{Escape}");
      expect(document.body.style.overflow).toBe("hidden");

      await person.keyboard("{Escape}");
      expect(document.body.style.overflow).toBe("");
    });

    it("lets the page scroll again, with focus back on the opener, when both close at once", async () => {
      const person = await openBoth();

      await person.click(button("Confirm"));

      expect(view()).toBeNull();
      expect(document.body.style.overflow).toBe("");
      expect(document.activeElement).toBe(button("Open"));
    });
  });
});
