"use client";

import { useEffect, useState } from "react";
import { toLocalDateTime, type LocalDateTime } from "@/features/habits/rules/clock";

const TICK_MS = 20_000;

/**
 * The user's wall clock, kept current while the page is open so cells turn due, late or
 * missed on time. Starts from the server's reading so the first render matches the HTML.
 */
export function useTickingNow(initial: LocalDateTime, timeZone: string): LocalDateTime {
  const [now, setNow] = useState(initial);

  useEffect(() => {
    const tick = () => {
      const next = toLocalDateTime(new Date(), timeZone);
      setNow((current) =>
        current.date === next.date && current.minutes === next.minutes ? current : next,
      );
    };
    const first = setTimeout(tick, 0);
    const interval = setInterval(tick, TICK_MS);
    document.addEventListener("visibilitychange", tick);
    return () => {
      clearTimeout(first);
      clearInterval(interval);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [timeZone]);

  return now;
}
