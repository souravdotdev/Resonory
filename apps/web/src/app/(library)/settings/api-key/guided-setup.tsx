import { useEffect, useRef } from "react";
import type { ReactNode, Ref } from "react";
import { Check } from "@phosphor-icons/react";
import type { ApiKey } from "@resonory/shared/schemas/auth";
import { Button } from "@resonory/ui/button";
import { Card } from "@resonory/ui/card";
import { formatDay, formatLastUsed } from "./format";
import { RevealedKey } from "./revealed-key";
import { RevokeKey } from "./revoke-key";

function Step({
  n,
  done,
  title,
  titleRef,
  children,
}: {
  n: number;
  done: boolean;
  title: string;
  /** Set on the step that takes focus programmatically. */
  titleRef?: Ref<HTMLParagraphElement>;
  children?: ReactNode;
}) {
  return (
    <li className="flex gap-4">
      <span
        aria-hidden
        className={[
          "grid size-7 shrink-0 place-items-center rounded-full text-[13px]/5 font-[550]",
          "[transition:background-color_300ms_var(--ease-spring),color_300ms_var(--ease-spring)]",
          done ? "bg-success/15 text-success" : "bg-surface-strong text-text-secondary",
        ].join(" ")}
      >
        {done ? <Check size={16} /> : n}
      </span>
      <div className="min-w-0 flex-1 pt-0.5">
        <p
          ref={titleRef}
          tabIndex={titleRef ? -1 : undefined}
          className="text-sm/5 font-[550] text-text-heading outline-none"
        >
          {title}
          {done && <span className="sr-only"> (done)</span>}
        </p>
        {children && <div className="mt-2 text-[13px]/5 text-text-secondary">{children}</div>}
      </div>
    </li>
  );
}

/**
 * The Guided setup layout (#295): a numbered path, create, copy, paste into the extension, that tells a
 * first-time User what to do next, with Revoke set apart under "Manage", away from the happy path. Step 1
 * holds Create, step 2 the one-time key (with Copy) and step 3 is plain guidance. `apiKey` is null while
 * the User has none. The Manage section appears only for a key that exists.
 */
export function GuidedSetup({
  apiKey,
  revealedKey,
  valueLost,
  creating,
  onCreate,
  onRevoked,
}: {
  apiKey: ApiKey | null;
  /** The full key, only on the page that just created it; null once the User has left or reloaded. */
  revealedKey: string | null;
  /** The key was made but its answer never arrived, so its value is gone and only a new key will do. */
  valueLost: boolean;
  creating: boolean;
  onCreate: () => void;
  onRevoked: () => void;
}) {
  const hasKey = apiKey !== null;
  // An expired key holds the User's one slot until a request carrying it makes the API delete it,
  // so until then the page says so and offers Revoke, not Create.
  const expired = apiKey?.expiresAt != null && new Date(apiKey.expiresAt).getTime() <= Date.now();
  const createTitle = useRef<HTMLParagraphElement>(null);
  const hadKey = useRef(hasKey);

  // A revoke takes Revoke off the page, and focus with it: move it to the Create step, the way on.
  useEffect(() => {
    if (hadKey.current && !hasKey) createTitle.current?.focus();
    hadKey.current = hasKey;
  }, [hasKey]);

  return (
    <>
      <Card className="mt-6 p-6!">
        <ol className="flex flex-col gap-6">
          <Step n={1} done={hasKey} title="Create an API key" titleRef={createTitle}>
            {!hasKey && (
              <>
                <p>You can have one at a time. It works for a year and can only save Items.</p>
                <Button className="mt-3" disabled={creating} onClick={onCreate}>
                  {creating ? "Creating…" : "Create API key"}
                </Button>
              </>
            )}
          </Step>

          <Step n={2} done={revealedKey === null && hasKey} title="Copy it">
            {revealedKey !== null ? (
              <RevealedKey value={revealedKey} />
            ) : valueLost ? (
              <p>
                We couldn&apos;t confirm your API key reached you, so its value is lost. Revoke it
                under Manage, then create a new one.
              </p>
            ) : hasKey ? (
              <p>It was shown once, when you created it.</p>
            ) : (
              <p>Your key appears here once, right after you create it.</p>
            )}
          </Step>

          <Step n={3} done={false} title="Paste it into the extension">
            <p>
              Open the Resonory extension and paste the key into the API key field. If it already
              holds a key, choose Options from the extension&apos;s menu to replace it.
            </p>
          </Step>
        </ol>
      </Card>

      {apiKey && (
        <section aria-labelledby="manage-heading" className="mt-10">
          <h2 id="manage-heading" className="text-sm/5 font-[550] text-text-heading">
            Manage
          </h2>
          <Card className="mt-3 p-6!">
            <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-[13px]/5">
              {apiKey.start && (
                <>
                  <dt className="text-text-secondary">Starts with</dt>
                  <dd className="text-text-heading">{apiKey.start}…</dd>
                </>
              )}
              <dt className="text-text-secondary">Created</dt>
              <dd className="text-text-heading">{formatDay(apiKey.createdAt)}</dd>
              {apiKey.expiresAt && (
                <>
                  <dt className="text-text-secondary">{expired ? "Expired on" : "Expires on"}</dt>
                  <dd className="text-text-heading">{formatDay(apiKey.expiresAt)}</dd>
                </>
              )}
              <dt className="text-text-secondary">Last used</dt>
              <dd className="text-text-heading">{formatLastUsed(apiKey.lastRequest)}</dd>
            </dl>
            {expired && (
              <p className="mt-3 text-[13px]/5 text-text-secondary">
                This key no longer works. Revoke it, then create a new one.
              </p>
            )}
            <div className="mt-4">
              <RevokeKey apiKey={apiKey} onRevoked={onRevoked} />
            </div>
          </Card>
        </section>
      )}
    </>
  );
}
