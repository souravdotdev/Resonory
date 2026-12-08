/** What the harness forces. "live" asks the API; the rest are fixed so every state can be looked at. */
export type Forced = "live" | "first-run" | "emptied" | "with-items";

export const FORCED: { id: Forced; label: string }[] = [
  { id: "live", label: "Live API" },
  { id: "first-run", label: "First-run" },
  { id: "emptied", label: "Emptied" },
  { id: "with-items", label: "With Items" },
];
