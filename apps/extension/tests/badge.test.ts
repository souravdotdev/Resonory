import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { action } = vi.hoisted(() => ({
  action: {
    setBadgeBackgroundColor: vi.fn().mockResolvedValue(undefined),
    setBadgeText: vi.fn().mockResolvedValue(undefined),
    setTitle: vi.fn().mockResolvedValue(undefined),
  },
}));

vi.mock("wxt/browser", () => ({
  browser: { action },
}));

import {
  clearBadge,
  KEY_FAILURE_MESSAGE,
  showFailureBadge,
  showKeyFailureBadge,
  showSuccessBadge,
} from "../lib/badge";

describe("badge", () => {
  beforeEach(() => {
    action.setBadgeBackgroundColor.mockClear();
    action.setBadgeText.mockClear();
    action.setTitle.mockClear();
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("shows a red badge on failure", async () => {
    await showFailureBadge();

    expect(action.setBadgeBackgroundColor).toHaveBeenCalledWith({ color: "#dc2626" });
    expect(action.setBadgeText).toHaveBeenCalledWith({ text: "!" });
  });

  it("shows a green badge on success, then clears it", async () => {
    await showSuccessBadge();

    expect(action.setBadgeBackgroundColor).toHaveBeenCalledWith({ color: "#16a34a" });
    expect(action.setBadgeText).toHaveBeenCalledWith({ text: "✓" });

    action.setBadgeText.mockClear();
    await vi.runAllTimersAsync();

    expect(action.setBadgeText).toHaveBeenCalledWith({ text: "" });
  });

  it("says the key no longer works, and where to fix it, when the key failed", async () => {
    await showKeyFailureBadge();

    expect(KEY_FAILURE_MESSAGE).toBe("Key no longer works, make a new one in Settings");
    expect(action.setBadgeBackgroundColor).toHaveBeenCalledWith({ color: "#dc2626" });
    expect(action.setBadgeText).toHaveBeenCalledWith({ text: "!" });
    expect(action.setTitle).toHaveBeenCalledWith({ title: KEY_FAILURE_MESSAGE });
  });

  it("drops the key message from the icon's tooltip on the next failure or success", async () => {
    await showFailureBadge();
    expect(action.setTitle).toHaveBeenLastCalledWith({ title: "" });

    action.setTitle.mockClear();
    await showSuccessBadge();
    expect(action.setTitle).toHaveBeenLastCalledWith({ title: "" });
  });

  it("clears the badge", async () => {
    await clearBadge();

    expect(action.setBadgeText).toHaveBeenCalledWith({ text: "" });
  });
});
