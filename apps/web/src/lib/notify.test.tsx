import { describe, expect, it } from "vitest";
import { render, waitFor } from "@testing-library/react";
import { Toaster, errorToastTexts, toastTexts, toastsGone, toastsSettleTo } from "@/test/toasts";
import { tryFailure } from "./notify";

const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

describe("tryFailure", () => {
  it("shows a failure as an error toast", async () => {
    render(<Toaster />);
    const failure = tryFailure("shows");

    failure.begin();
    failure.fail("It failed");

    await waitFor(() => expect(errorToastTexts()).toEqual(["It failed"]));
  });

  it("takes the last try's toast away when a new try begins", async () => {
    render(<Toaster />);
    const failure = tryFailure("replaces");
    failure.begin();
    failure.fail("First try failed");
    await waitFor(() => expect(toastTexts()).toEqual(["First try failed"]));

    failure.begin();

    await toastsGone();
  });

  it("takes the current try's toast away on clear", async () => {
    render(<Toaster />);
    const failure = tryFailure("clears");
    failure.begin();
    failure.fail("It failed");
    await waitFor(() => expect(toastTexts()).toHaveLength(1));

    failure.clear();

    await toastsGone();
  });

  it("lets a second failure for the same base clear the toast the first one left on screen", async () => {
    render(<Toaster />);
    const first = tryFailure("same-base");
    first.begin();
    first.fail("It failed");
    await waitFor(() => expect(toastTexts()).toEqual(["It failed"]));

    tryFailure("same-base").clear();

    await toastsGone();
  });

  // The regression this exists for: a retry that fails about as fast as a local API answers (here 20ms,
  // inside the window in which sonner is still removing the last try's toast) must still show its toast.
  it.each([0, 8, 16, 20, 24, 28, 40])(
    "still shows a retry that fails %ims after it began, with the last try's toast on screen",
    async (delay) => {
      render(<Toaster />);
      const failure = tryFailure(`fast-retry-${delay}`);
      failure.begin();
      failure.fail("First try failed");
      await waitFor(() => expect(toastTexts()).toEqual(["First try failed"]));

      failure.begin();
      await pause(delay);
      failure.fail("Second try failed");

      await toastsSettleTo(["Second try failed"]);
    },
  );
});
