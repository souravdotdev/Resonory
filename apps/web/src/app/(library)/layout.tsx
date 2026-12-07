import { SessionGate } from "./session-gate";

/**
 * The signed-in pages' layout: every page in this group sits behind the Session check and inside the
 * signed-in shell. The sign-in screen sits outside the group, so it has the whole viewport and no check.
 */
export default function LibraryLayout({ children }: { children: React.ReactNode }) {
  return <SessionGate>{children}</SessionGate>;
}
