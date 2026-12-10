"use client";

import { useSyncExternalStore } from "react";

const listeners = new Set<() => void>();
let interval: ReturnType<typeof setInterval> | undefined;
let current = 0;

function readNow(): number {
  return Math.floor(Date.now() / 1000);
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  if (interval === undefined) {
    current = readNow();
    interval = setInterval(() => {
      current = readNow();
      for (const notify of listeners) notify();
    }, 1000);
  }
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) {
      clearInterval(interval);
      interval = undefined;
    }
  };
}

function getSnapshot(): number {
  // Nothing is ticking yet, so the last reading may be old.
  if (interval === undefined) current = readNow();
  return current;
}

function getServerSnapshot(): null {
  return null;
}

/**
 * The current second, shared by every running clock on the page. Null while rendering on the
 * server, whose clock would not match the browser's by the time the page arrives.
 */
export function useNowSeconds(): number | null {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
