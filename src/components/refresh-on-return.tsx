"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

/** How long the tab has to be in the background before coming back fetches the page again. */
const AWAY_MS = 30_000;

/** Fired on `window` just before that fetch, for a page that keeps unsaved state of its own. */
export const BEFORE_REFRESH_EVENT = "app:before-refresh";

/**
 * Pages already opened are kept for a few minutes and shown again without asking the server
 * (`staleTimes` in next.config.ts). Every change made in the app refreshes the router, which
 * drops those copies, so a kept page never misses something done here.
 *
 * What the app cannot see is what happened while its tab was in the background: another tab or
 * device may have changed things. So coming back after a while fetches the page on screen again,
 * which drops the kept copies of the others too.
 */
export function RefreshOnReturn() {
  const router = useRouter();

  useEffect(() => {
    let hiddenAt: number | null = null;
    const onVisibilityChange = () => {
      if (document.visibilityState === "hidden") {
        hiddenAt = Date.now();
      } else if (hiddenAt !== null && Date.now() - hiddenAt > AWAY_MS) {
        window.dispatchEvent(new Event(BEFORE_REFRESH_EVENT));
        router.refresh();
      }
    };
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => document.removeEventListener("visibilitychange", onVisibilityChange);
  }, [router]);

  return null;
}
