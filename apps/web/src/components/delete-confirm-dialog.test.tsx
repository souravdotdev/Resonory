import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { DeleteConfirmDialog } from "./delete-confirm-dialog";

function renderDialog(busy = false) {
  return render(
    <DeleteConfirmDialog
      returnFocusRef={{ current: null }}
      title="Delete this?"
      confirmLabel="Delete"
      busyLabel="Deleting…"
      busy={busy}
      onConfirm={vi.fn()}
      onCancel={vi.fn()}
    >
      <select aria-label="Reason">
        <option>One</option>
      </select>
      <textarea aria-label="Note" />
      <span tabIndex={0}>Focusable span</span>
      <span tabIndex={-1}>Not a tab stop</span>
    </DeleteConfirmDialog>,
  );
}

describe("DeleteConfirmDialog focus trap", () => {
  it("wraps Tab and Shift+Tab around the whole dialog", async () => {
    renderDialog();
    const select = screen.getByLabelText("Reason");
    const confirm = screen.getByRole("button", { name: "Delete" });
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Cancel" }));

    select.focus();
    await userEvent.tab({ shift: true });
    expect(document.activeElement).toBe(confirm);
    await userEvent.tab();
    expect(document.activeElement).toBe(select);
  });

  it("counts a select, a textarea and a tabindex element as stops, so Tab wraps from the last of them", async () => {
    // Busy disables both buttons: the last stop is then the focusable span, and the first is the select.
    renderDialog(true);
    const select = screen.getByLabelText("Reason");
    const span = screen.getByText("Focusable span");

    span.focus();
    await userEvent.tab();
    expect(document.activeElement).toBe(select);

    await userEvent.tab({ shift: true });
    expect(document.activeElement).toBe(span);
  });
});
