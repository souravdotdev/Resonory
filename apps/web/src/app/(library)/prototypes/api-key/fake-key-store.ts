/**
 * The prototype's stand-in for the API: one User's one API key, held in module memory (so it survives
 * flipping between variants, and is gone on a full reload, like a fresh server). Calls take a beat, like a
 * network. `?seed=key` starts with a key already made; `?fail=load|create|revoke` makes that call fail
 * once per page load, to see the error toasts.
 */

export interface ApiKeyInfo {
  /** The safe prefix: what the API still has once only a hash is stored. */
  start: string;
  createdAt: Date;
  lastUsedAt: Date | null;
}

export interface CreatedApiKey extends ApiKeyInfo {
  /** The full key. Returned once, by create, and never again. */
  key: string;
}

type Call = "load" | "create" | "revoke";

const LATENCY_MS = 700;
const ALPHABET = "abcdefghijklmnopqrstuvwxyz0123456789";

let current: ApiKeyInfo | null = null;
let seeded = false;
const failedAt = new Map<Call, number>();
// A failing call keeps failing for this long, so React's dev double effect (two loads in a row) fails both.
const FAIL_WINDOW_MS = 300;

function params(): URLSearchParams {
  return typeof window === "undefined"
    ? new URLSearchParams()
    : new URLSearchParams(window.location.search);
}

function wait(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, LATENCY_MS));
}

function maybeFail(call: Call) {
  if (params().get("fail") !== call) return;
  const first = failedAt.get(call);
  if (first === undefined || Date.now() - first < FAIL_WINDOW_MS) {
    failedAt.set(call, first ?? Date.now());
    throw new Error(`fake ${call} failed`);
  }
}

function randomKey(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(40));
  return "resk_" + Array.from(bytes, (b) => ALPHABET[b % ALPHABET.length]).join("");
}

function seedOnce() {
  if (seeded) return;
  seeded = true;
  if (params().get("seed") === "key") {
    current = {
      start: "resk_ab12",
      createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 12),
      lastUsedAt: new Date(Date.now() - 1000 * 60 * 42),
    };
  }
}

export const fakeKeyStore = {
  async get(): Promise<ApiKeyInfo | null> {
    seedOnce();
    await wait();
    maybeFail("load");
    return current;
  },
  async create(): Promise<CreatedApiKey> {
    seedOnce();
    await wait();
    maybeFail("create");
    const key = randomKey();
    current = { start: key.slice(0, 9), createdAt: new Date(), lastUsedAt: null };
    return { ...current, key };
  },
  async revoke(): Promise<void> {
    await wait();
    maybeFail("revoke");
    current = null;
  },
};
