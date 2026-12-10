"use client";

import { useOptimistic, useState, useTransition } from "react";
import { toast } from "sonner";
import type { CheckInEntry } from "@/features/checkins/schema";
import { formatShortDate } from "@/features/grid/grid-range";
import { discardTimer, startTimer, stopTimer } from "@/features/timers/actions";
import type { TimerStop } from "@/features/timers/schema";
import { LONG_SESSION_MINUTES } from "@/features/timers/session";
import { useNowSeconds } from "@/features/timers/use-now-seconds";
import { fail } from "@/lib/action-result";
import { formatDuration } from "@/lib/format";

const OFFLINE = "Could not reach the server. Check your connection and try again.";

type HabitClockOptions = {
  habitId: string;
  name: string;
  /** When the clock started, as an ISO instant, or null when it is not running. */
  startedAt: string | null;
  /** Called with the day's new value once a session's time is saved. */
  onStopped?: (entry: CheckInEntry) => void;
};

function describeStop(name: string, stop: TimerStop): string {
  if (stop.added === 0) return "That was under a minute, so no time was added.";
  const day = stop.isToday ? "" : ` for ${formatShortDate(stop.date)}, the day the clock started`;
  const amount = `Added ${formatDuration(stop.added)} to ${name}${day}.`;
  return stop.reachedTarget ? `${amount} Target reached.` : amount;
}

/**
 * Starting, stopping and discarding one habit's clock. Each shows at once and is saved in the
 * background; if the server refuses, the clock goes back and a message says why.
 */
export function useHabitClock({ habitId, name, startedAt, onStopped }: HabitClockOptions) {
  const [shown, setShown] = useOptimistic(startedAt);
  const [pending, startTransition] = useTransition();
  // A clock left running for half a day was probably forgotten, so its time is checked first.
  const [reviewing, setReviewing] = useState(false);
  const now = useNowSeconds();
  const elapsedSeconds =
    shown === null || now === null ? null : Math.max(0, now - Date.parse(shown) / 1000);

  function start() {
    startTransition(async () => {
      setShown(new Date().toISOString());
      const result = await startTimer(habitId).catch(() => fail(OFFLINE));
      if (!result.ok) toast.error(result.error);
    });
  }

  /** Stops the clock and adds its time, or the `minutes` given instead. */
  function stop(minutes?: number) {
    const long = elapsedSeconds !== null && elapsedSeconds >= LONG_SESSION_MINUTES * 60;
    if (minutes === undefined && long) {
      setReviewing(true);
      return;
    }
    setReviewing(false);
    startTransition(async () => {
      setShown(null);
      const result = await stopTimer({ habitId, minutes }).catch(() => fail(OFFLINE));
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      onStopped?.(result.data.entry);
      if (result.data.added === 0) toast(describeStop(name, result.data));
      else toast.success(describeStop(name, result.data));
    });
  }

  function discard() {
    setReviewing(false);
    startTransition(async () => {
      setShown(null);
      const result = await discardTimer(habitId).catch(() => fail(OFFLINE));
      if (!result.ok) toast.error(result.error);
    });
  }

  return {
    running: shown !== null,
    elapsedSeconds,
    pending,
    reviewing,
    setReviewing,
    start,
    stop,
    discard,
  };
}

export type HabitClock = ReturnType<typeof useHabitClock>;
