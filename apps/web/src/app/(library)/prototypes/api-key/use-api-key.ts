"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { clearFailure, showFailure, tryFailure } from "@/lib/notify";
import { fakeKeyStore, type ApiKeyInfo } from "./fake-key-store";

export type KeyPhase =
  | { name: "loading" }
  /** The load failed: a toast offers the retry, the page area stays empty. */
  | { name: "failed" }
  | { name: "none" }
  | { name: "creating" }
  /** Just created: the full key is held here, in memory only, until the User leaves or dismisses it. */
  | { name: "revealed"; info: ApiKeyInfo; key: string }
  | { name: "key"; info: ApiKeyInfo }
  | { name: "revoking"; info: ApiKeyInfo; key?: string };

const loadFailure = tryFailure("api-key-load-failed");

/**
 * What every variant shares: the key's lifecycle against the fake store (loading, none, creating, revealed,
 * key, revoking), with failures as toasts and the page left as it was. The variants differ only in how they
 * draw it. The full key lives in this hook's state alone: leaving the page (or a variant) drops it.
 */
export function useApiKey() {
  const [phase, setPhaseState] = useState<KeyPhase>({ name: "loading" });
  const [attempt, setAttempt] = useState(0);
  const phaseRef = useRef(phase);
  const busy = useRef(false);

  const setPhase = useCallback((next: KeyPhase) => {
    phaseRef.current = next;
    setPhaseState(next);
  }, []);

  useEffect(() => {
    let stale = false;
    fakeKeyStore.get().then(
      (info) => {
        if (stale) return;
        loadFailure.clear();
        setPhase(info ? { name: "key", info } : { name: "none" });
      },
      () => {
        if (stale) return;
        setPhase({ name: "failed" });
        loadFailure.fail("We couldn't load your API key just now. Nothing is lost. Try again.", {
          label: "Try again",
          onClick: () => {
            loadFailure.begin();
            setPhase({ name: "loading" });
            setAttempt((n) => n + 1);
          },
        });
      },
    );
    return () => {
      stale = true;
    };
  }, [attempt, setPhase]);

  useEffect(
    () => () => {
      loadFailure.clear();
      clearFailure("api-key-create-failed");
      clearFailure("api-key-revoke-failed");
    },
    [],
  );

  const create = useCallback(async () => {
    if (busy.current) return;
    busy.current = true;
    clearFailure("api-key-create-failed");
    setPhase({ name: "creating" });
    try {
      const { key, ...info } = await fakeKeyStore.create();
      setPhase({ name: "revealed", info, key });
    } catch {
      setPhase({ name: "none" });
      showFailure("api-key-create-failed", "We couldn't create your API key just now. Try again.");
    } finally {
      busy.current = false;
    }
  }, [setPhase]);

  /** Leaves the reveal: the full key is gone, only its start remains. */
  const dismissReveal = useCallback(() => {
    const p = phaseRef.current;
    if (p.name === "revealed") setPhase({ name: "key", info: p.info });
  }, [setPhase]);

  /** Resolves true when the key was revoked, so a dialog can close; on failure the key stays shown. */
  const revoke = useCallback(async (): Promise<boolean> => {
    const before = phaseRef.current;
    if (busy.current || (before.name !== "key" && before.name !== "revealed")) return false;
    busy.current = true;
    clearFailure("api-key-revoke-failed");
    setPhase({
      name: "revoking",
      info: before.info,
      key: before.name === "revealed" ? before.key : undefined,
    });
    try {
      await fakeKeyStore.revoke();
      setPhase({ name: "none" });
      return true;
    } catch {
      setPhase(before.name === "revealed" ? before : { name: "key", info: before.info });
      showFailure(
        "api-key-revoke-failed",
        "We couldn't revoke your API key just now. It is still active. Try again.",
      );
      return false;
    } finally {
      busy.current = false;
    }
  }, [setPhase]);

  return { phase, create, revoke, dismissReveal };
}
