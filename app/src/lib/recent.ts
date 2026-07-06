import { useSyncExternalStore } from "react";

/**
 * A local "recently accessed" list of proposal ids (most-recent first). It keeps
 * proposals reachable from the home page — including pre-vote ones that the
 * on-chain registry doesn't track yet — without standing up an indexer.
 */
const KEY = "voting:recent";
const MAX = 24;
const EMPTY: string[] = [];

const listeners = new Set<() => void>();

function read(): string[] {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as string[]) : [];
  } catch {
    return [];
  }
}

// Cached snapshot for `useSyncExternalStore`: only build a new array when the
// stored string changes, otherwise the stable reference loops forever.
let cachedRaw: string | null = null;
let cachedList: string[] = EMPTY;

function getSnapshot(): string[] {
  let raw: string | null;
  try {
    raw = localStorage.getItem(KEY);
  } catch {
    return EMPTY;
  }
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    cachedList = raw ? (JSON.parse(raw) as string[]) : EMPTY;
  }
  return cachedList;
}

/** Record (or bump to the front) a proposal the user has opened. */
export function recordAccess(id: string) {
  const next = [id, ...read().filter((x) => x !== id)].slice(0, MAX);
  localStorage.setItem(KEY, JSON.stringify(next));
  listeners.forEach((l) => l());
}

export function useRecentProposals(): string[] {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      window.addEventListener("storage", cb);
      return () => {
        listeners.delete(cb);
        window.removeEventListener("storage", cb);
      };
    },
    getSnapshot,
    () => EMPTY,
  );
}
