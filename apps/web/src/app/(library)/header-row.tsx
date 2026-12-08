"use client";

import { createContext, useContext, useMemo, useState } from "react";
import { createPortal } from "react-dom";

interface HeaderRowValue {
  /** The row's element once the top bar has mounted it; null until then. */
  element: HTMLElement | null;
  /** Callback ref for the top bar's row element. */
  setElement: (element: HTMLElement | null) => void;
}

const HeaderRowContext = createContext<HeaderRowValue | null>(null);

/**
 * Gives the signed-in shell's top bar a second row that a page can fill from outside the shell's component
 * tree (a portal into the row's element). The shell wraps its top bar and its pages in this.
 */
export function HeaderRowProvider({ children }: { children: React.ReactNode }) {
  const [element, setElement] = useState<HTMLElement | null>(null);
  const value = useMemo(() => ({ element, setElement }), [element]);
  return <HeaderRowContext.Provider value={value}>{children}</HeaderRowContext.Provider>;
}

/** For the top bar: the callback ref of the row's element, or undefined when there is no provider. */
export function useHeaderRowSlot(): HeaderRowValue["setElement"] | undefined {
  return useContext(HeaderRowContext)?.setElement;
}

/** Whether a shell provides a header row (a page that gets none renders its controls inline). */
export function useHasHeaderRow(): boolean {
  return useContext(HeaderRowContext) !== null;
}

/**
 * A page's controls for the top bar's second row. Under the shell they are drawn into the header (pinned with
 * the bar, sharing its hairline); with no shell to provide a row they render in place.
 */
export function HeaderRowContent({ children }: { children: React.ReactNode }) {
  const row = useContext(HeaderRowContext);
  if (!row) return children;
  // The row's element mounts with the top bar; until then there is nowhere to draw.
  return row.element ? createPortal(children, row.element) : null;
}
