import { cn } from "@/lib/utils";

/**
 * A window's close, minimise and zoom controls: with photographs, the only
 * colours the No Hue Rule allows in the feature illustrations.
 *
 * The illustrations draw their windows in a few steps of their own between
 * Card and Raised, used only there: the window body #232120, its toolbar and
 * active tab #262422, chips and the extension button #33302D, the tab strip
 * #1A1918.
 */
export function WindowDots({ className }: { className?: string }) {
  return (
    <span className={cn("flex flex-none gap-1.5", className)}>
      <span className="size-2.5 rounded-full bg-[#ff5f57]" />
      <span className="size-2.5 rounded-full bg-[#febc2e]" />
      <span className="size-2.5 rounded-full bg-[#28c840]" />
    </span>
  );
}
