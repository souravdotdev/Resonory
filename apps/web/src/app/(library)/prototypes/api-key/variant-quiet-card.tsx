"use client";

import { useState } from "react";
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

/**
 * Quiet card. Axis: how much the page explains. One card and one line of copy; the key is revealed in
 * place, inside the same card, and the card keeps its shape as it moves from no key to key.
 */
export function QuietCardVariant() {
  const { phase, create, revoke, dismissReveal } = useApiKey();
  const [confirming, setConfirming] = useState(false);

  const info = "info" in phase ? phase.info : null;
  const revoking = phase.name === "revoking";

  return (
    <div className="mx-auto w-full max-w-[640px] px-4 pt-10 pb-32 sm:px-6">
      <h1 className="text-xl/[26px] font-[525] text-text-heading">API key</h1>

      <Card className="proto-rise mt-6 p-6!" aria-busy={phase.name === "loading"}>
        {(phase.name === "none" || phase.name === "creating") && (
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-[15px]/6 text-text-body">For saving from the Resonory extension.</p>
            <Button onClick={create} disabled={phase.name === "creating"} className="shrink-0">
              {phase.name === "creating" ? "Creating…" : "Create API key"}
            </Button>
          </div>
        )}

        {info && (
          <div className="flex flex-col gap-5">
            {phase.name === "revealed" && (
              <div className="proto-rise flex flex-col gap-3">
                <div className="flex flex-col gap-2 sm:flex-row">
                  <KeyField value={phase.key} highlighted />
                  <CopyButton value={phase.key} />
                </div>
                <p className="text-[13px]/5 text-text-secondary">
                  Copy it now. It won&apos;t be shown again.
                </p>
              </div>
            )}

            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <p className="text-sm/5 font-[550] text-text-heading">{keyStart(info)}</p>
                <p className="mt-1 text-[13px]/5 text-text-secondary">
                  Created {formatDay(info.createdAt)} · Last used {formatLastUsed(info.lastUsedAt)}
                </p>
              </div>
              <div className="flex shrink-0 gap-2">
                {phase.name === "revealed" && (
                  <Button variant="secondary" onClick={dismissReveal}>
                    Done
                  </Button>
                )}
                <Button variant="quiet" onClick={() => setConfirming(true)} disabled={revoking}>
                  Revoke
                </Button>
              </div>
            </div>
          </div>
        )}
      </Card>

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
