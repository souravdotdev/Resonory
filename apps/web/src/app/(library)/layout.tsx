import Link from "next/link";

/**
 * The signed-in pages' shell: a single 720px column under a plain nav, until the Library shell replaces it.
 * The sign-in screen sits outside this group, so it has the whole viewport.
 */
export default function LibraryLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto max-w-[720px] px-4 py-8">
      <nav>
        <Link href="/">Feed</Link>
        <Link href="/save">Save</Link>
      </nav>
      <main>{children}</main>
    </div>
  );
}
