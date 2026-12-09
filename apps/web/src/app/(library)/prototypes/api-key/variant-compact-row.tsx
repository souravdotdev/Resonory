"use client";

import { useState } from "react";
import { Button } from "@resonory/ui/button";
import { Card } from "@resonory/ui/card";
import { useApiKey } from "./use-api-key";
import {
  CopyButton,
  KeyField,
  Modal,
  RevokeDialog,
  formatDay,
  formatLastUsed,
  keyStart,
} from "./primitives";

/**
 * Compact row with dialog. Axis: interaction model. The page is one settings row and stays that size in
 * every state; the one-time reveal happens in a modal, so the key is the only thing on screen while it
 * is shown. Focus lands on Copy, so a stray Enter copies rather than dismisses.
 */
export function CompactRowVariant() {
  const { phase, create, revoke, dismissReveal } = useApiKey();
  const [confirming, setConfirming] = useState(false);

  const info = "info" in phase ? phase.info : null;
  const revoking = phase.name === "revoking";
  const creating = phase.name === "creating";
  const revealKey = phase.name === "revealed" ? phase.key : null;

  return (
    <div className="mx-auto w-full max-w-[640px] px-4 pt-10 pb-32 sm:px-6">
      <h1 className="text-xl/[26px] font-[525] text-text-heading">Settings</h1>

      <Card className="proto-rise mt-6 p-4!" aria-busy={phase.name === "loading"}>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <h2 className="text-sm/5 font-[550] text-text-heading">API key</h2>
            <p className="mt-0.5 text-[13px]/5 text-text-secondary">
              {info
                ? `${keyStart(info)} · Created ${formatDay(info.createdAt)} · Last used ${formatLastUsed(info.lastUsedAt)}`
                : "Lets the browser extension save Items for you."}
            </p>
          </div>
          {info ? (
            <Button
              variant="secondary"
              onClick={() => setConfirming(true)}
              disabled={revoking}
              className="shrink-0"
            >
              Revoke
            </Button>
          ) : (
            (phase.name === "none" || creating) && (
              <Button onClick={create} disabled={creating} className="shrink-0">
                {creating ? "Creating…" : "Create API key"}
              </Button>
            )
          )}
        </div>
      </Card>

      <Modal
        open={revealKey !== null}
        onClose={dismissReveal}
        role="dialog"
        labelledBy="reveal-title"
        describedBy="reveal-body"
      >
        <h2 id="reveal-title" className="text-xl/[26px] font-[525] text-text-heading">
          Your new API key
        </h2>
        <p id="reveal-body" className="mt-2 text-[15px]/6">
          Copy it now. It won&apos;t be shown again.
        </p>
        <div className="mt-4">
          <KeyField value={revealKey ?? ""} highlighted />
        </div>
        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="quiet" onClick={dismissReveal}>
            Done
          </Button>
          <CopyButton value={revealKey ?? ""} autoFocus />
        </div>
      </Modal>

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
