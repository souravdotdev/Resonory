import { useEffect, useRef, useState } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useModalDialog } from "@/components/use-modal-dialog";
import { Toaster, errorToastTexts, toastTexts, toastsSettleTo } from "@/test/toasts";

const endSession = vi.fn();
vi.mock("./session-gate", () => ({ useSession: () => ({ endSession }) }));

// The API client is the boundary. `ApiError` stays real so the code reads the same errors as the app.
const deleteItem = vi.fn<(itemId: string) => Promise<void>>();
vi.mock("@/lib/api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/api")>()),
  deleteItem: (itemId: string) => deleteItem(itemId),
}));

const { ApiError } = await import("@/lib/api");
const { useItemDeletion } = await import("./use-item-deletion");

/** A second place to delete from, with no card or menu: a dialog that stays open whatever happens. */
function View({ onDeleted }: { onDeleted: (itemId: string) => void }) {
  const { panelRef } = useModalDialog({ returnFocus: useRef(null), onDismiss: () => {} });
  const { askToDelete, confirmation, clearFailure } = useItemDeletion({
    itemId: "item-1",
    onDeleted,
  });
  useEffect(() => clearFailure, [clearFailure]);
  return (
    <div ref={panelRef} role="dialog" aria-label="View" tabIndex={-1}>
      <button onClick={(event) => askToDelete(event.currentTarget)}>Delete</button>
      {confirmation}
    </div>
  );
}

function Page({ onDeleted }: { onDeleted: (itemId: string) => void }) {
  const [open, setOpen] = useState(true);
  return (
    <>
      {open && <View onDeleted={onDeleted} />}
      <button onClick={() => setOpen(false)}>Leave</button>
      <Toaster />
    </>
  );
}

const button = (name: string) => screen.getByRole("button", { name });
const confirmation = () => screen.queryByRole("alertdialog");

async function ask(onDeleted = vi.fn<(itemId: string) => void>()) {
  render(<Page onDeleted={onDeleted} />);
  const person = userEvent.setup();
  await person.click(button("Delete"));
  return { person, onDeleted };
}

describe("useItemDeletion, away from the card menu", () => {
  beforeEach(() => {
    endSession.mockReset();
    deleteItem.mockReset();
  });

  it("asks the same question, and cancelling returns to where it was asked", async () => {
    const { person, onDeleted } = await ask();
    expect(screen.getByRole("alertdialog", { name: "Delete this Item?" }).textContent).toContain(
      "This Item, its Thumbnail and its Tags go for good. This can’t be undone.",
    );

    await person.keyboard("{Escape}");

    expect(confirmation()).toBeNull();
    expect(document.activeElement).toBe(button("Delete"));
    expect(deleteItem).not.toHaveBeenCalled();
    expect(onDeleted).not.toHaveBeenCalled();
  });

  it("closes the confirmation before saying the Item is deleted, so the caller has the last word on focus", async () => {
    deleteItem.mockResolvedValue();
    const onDeleted = vi.fn(() => {
      expect(confirmation()).toBeNull();
      button("Leave").focus();
    });
    const { person } = await ask(onDeleted);

    await person.click(button("Delete Item"));

    await waitFor(() => expect(onDeleted).toHaveBeenCalledExactlyOnceWith("item-1"));
    expect(deleteItem).toHaveBeenCalledExactlyOnceWith("item-1");
    expect(document.activeElement).toBe(button("Leave"));
  });

  it("counts an Item that is already gone as deleted, with nothing said", async () => {
    deleteItem.mockRejectedValue(new ApiError("Item not found", "not_found", 404));
    const { person, onDeleted } = await ask();

    await person.click(button("Delete Item"));

    await waitFor(() => expect(onDeleted).toHaveBeenCalledExactlyOnceWith("item-1"));
    expect(toastTexts()).toEqual([]);
  });

  it("reports a failure in a toast, keeps the confirmation for another try, and lets the screen take the toast with it", async () => {
    deleteItem.mockRejectedValue(new ApiError("Something broke on our side", "internal", 500));
    const { person, onDeleted } = await ask();

    await person.click(button("Delete Item"));

    await toastsSettleTo(["Something broke on our side"]);
    expect(errorToastTexts()).toEqual(["Something broke on our side"]);
    expect(button("Delete Item").hasAttribute("disabled")).toBe(false);
    expect(onDeleted).not.toHaveBeenCalled();

    await person.click(button("Leave"));
    await toastsSettleTo([]);
  });

  it("hands an ended Session to the gate, with no toast", async () => {
    deleteItem.mockRejectedValue(new ApiError("Not signed in", "unauthorized", 401));
    const { person, onDeleted } = await ask();

    await person.click(button("Delete Item"));

    await waitFor(() => expect(endSession).toHaveBeenCalledTimes(1));
    expect(toastTexts()).toEqual([]);
    expect(onDeleted).not.toHaveBeenCalled();
  });
});
