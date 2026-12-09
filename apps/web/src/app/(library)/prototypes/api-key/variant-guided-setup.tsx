"use client";

import { useState, type ReactNode } from "react";
import { Check } from "@phosphor-icons/react";
import { Button } from "@resonory/ui/button";
import { Card } from "@resonory/ui/card";
import { useApiKey } from "./use-api-key";
import {
  CopyButton,
  KeyField,
  RevokeDialog,
  formatDay,
  formatLastUsed,
  keyStart,
} from "./primitives";

function Step({
  n,
  done,
  title,
  children,
}: {
  n: number;
  done: boolean;
  title: string;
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
        {done ? <Check size={14} weight="bold" /> : n}
      </span>
      <div className="min-w-0 flex-1 pt-0.5">
        <p className="text-sm/5 font-[550] text-text-heading">
          {title}
          {done && <span className="sr-only"> (done)</span>}
        </p>
        {children && <div className="mt-2 text-[13px]/5 text-text-secondary">{children}</div>}
      </div>
    </li>
  );
}

/**
 * Guided setup. Axis: structure and teaching. A numbered path (create, copy, paste into the extension)
 * that tells a first-time User what to do next, with the key in a highlighted field; Revoke is set apart
 * under "Manage", away from the happy path.
 */
export function GuidedSetupVariant() {
  const { phase, create, revoke, dismissReveal } = useApiKey();
  const [confirming, setConfirming] = useState(false);

  const info = "info" in phase ? phase.info : null;
  const revealed = phase.name === "revealed";
  const revoking = phase.name === "revoking";
  const hasKey = info !== null;

  return (
    <div className="mx-auto w-full max-w-[640px] px-4 pt-10 pb-32 sm:px-6">
      <h1 className="text-xl/[26px] font-[525] text-text-heading">API key</h1>
      <p className="mt-2 text-[15px]/6 text-text-body">
        Your API key lets the Resonory extension save Items for you. Three steps connect it.
      </p>

      <Card className="proto-rise mt-6 p-6!" aria-busy={phase.name === "loading"}>
        <ol className="flex flex-col gap-6">
          <Step n={1} done={hasKey} title="Create an API key">
            {!hasKey && (
              <div className="flex flex-col gap-3">
                <p>You can have one at a time.</p>
                <div>
                  <Button
                    onClick={create}
                    disabled={phase.name === "creating" || phase.name === "loading"}
                  >
                    {phase.name === "creating" ? "Creating…" : "Create API key"}
                  </Button>
                </div>
              </div>
            )}
          </Step>

          <Step n={2} done={hasKey && !revealed} title="Copy it">
            {revealed ? (
              <div className="proto-rise flex flex-col gap-3">
                <div className="flex flex-col gap-2 sm:flex-row">
                  <KeyField value={phase.key} highlighted />
                  <CopyButton value={phase.key} />
                </div>
                <p>This is the only time it&apos;s shown. Copy it before you leave this page.</p>
              </div>
            ) : hasKey ? (
              <p>
                It was shown once, when you created it. Lost it? Revoke it below and make a new one.
              </p>
            ) : (
              <p>Your key appears here once, right after you create it.</p>
            )}
          </Step>

          <Step n={3} done={false} title="Paste it into the extension">
            <p>
              Open the Resonory extension, choose Options, and paste the key into the API key field.
            </p>
            {revealed && (
              <div className="mt-3">
                <Button variant="secondary" onClick={dismissReveal}>
                  I&apos;ve pasted it
                </Button>
              </div>
            )}
          </Step>
        </ol>
      </Card>

      {info && (
        <section aria-labelledby="manage-heading" className="proto-rise mt-10">
          <h2 id="manage-heading" className="text-sm/5 font-[550] text-text-heading">
            Manage
          </h2>
          <Card className="mt-3 p-6!">
            <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-[13px]/5">
              <dt className="text-text-secondary">Starts with</dt>
              <dd className="text-text-heading">{keyStart(info)}</dd>
              <dt className="text-text-secondary">Created</dt>
              <dd className="text-text-heading">{formatDay(info.createdAt)}</dd>
              <dt className="text-text-secondary">Last used</dt>
              <dd className="text-text-heading">{formatLastUsed(info.lastUsedAt)}</dd>
            </dl>
            <div className="mt-5 border-t border-hairline pt-5">
              <Button variant="quiet" onClick={() => setConfirming(true)} disabled={revoking}>
                Revoke API key
              </Button>
            </div>
          </Card>
        </section>
      )}

      <RevokeDialog
        open={confirming}
        busy={revoking}
        onCancel={() => setConfirming(false)}
        onConfirm={async () => {
          if (await revoke()) setConfirming(false);
        }}
      />
    </div>
  );
}
