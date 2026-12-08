import { afterEach, describe, expect, it, vi } from "vitest";
import { savedOn } from "./item-card-meta";

describe("savedOn", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  // The API sends the moment it saved the Item in UTC; the card shows the User's own day of that moment.
  it.each([
    ["Asia/Kolkata", "December 6 2026"],
    ["UTC", "December 5 2026"],
    ["America/New_York", "December 5 2026"],
  ])("gives the day in %s for a save just before midnight UTC", (timeZone, day) => {
    vi.stubEnv("TZ", timeZone);

    expect(savedOn("2026-12-05T23:59:00.000Z")).toBe(day);
  });
});
