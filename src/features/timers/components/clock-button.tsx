"use client";

import { Play, Square } from "lucide-react";
import type { CheckInEntry } from "@/features/checkins/schema";
import { LongSessionDialog } from "@/features/timers/components/long-session-dialog";
import { useHabitClock } from "@/features/timers/use-habit-clock";
import { formatShortClock } from "@/lib/duration";
import { cn } from "@/lib/utils";

type ClockButtonProps = {
  habitId: string;
  name: string;
  startedAt: string | null;
  /** Whether a clock may be started on the habit today. A running one can always be stopped. */
  canStart: boolean;
  onStopped?: (entry: CheckInEntry) => void;
  className?: string;
};

/** A small start and stop button for a habit measured in time, as the grid shows it. */
export function ClockButton(props: ClockButtonProps) {
  const { habitId, name, startedAt, canStart, onStopped, className } = props;
  const clock = useHabitClock({ habitId, name, startedAt, onStopped });
  if (!clock.running && !canStart) return null;

  return (
    <>
      {clock.running ? (
        <button
          type="button"
          aria-label={`Stop the clock on ${name}`}
          title="Stop the clock and add its time"
          disabled={clock.pending}
          onClick={() => clock.stop()}
          className={cn(
            "focus-visible:ring-ring/50 flex h-7 shrink-0 items-center gap-1.5 rounded-full bg-(--habit) px-2 text-xs font-medium text-white tabular-nums outline-none hover:bg-(--habit)/85 focus-visible:ring-3",
            className,
          )}
        >
          <Square className="size-2.5 fill-current" aria-hidden />
          <span className={cn("max-sm:hidden", clock.elapsedSeconds === null && "opacity-0")}>
            {formatShortClock(clock.elapsedSeconds ?? 0)}
          </span>
        </button>
      ) : (
        <button
          type="button"
          aria-label={`Start a clock on ${name}`}
          title="Start a clock"
          disabled={clock.pending}
          onClick={clock.start}
          className={cn(
            "text-muted-foreground focus-visible:ring-ring/50 flex size-7 shrink-0 items-center justify-center rounded-full outline-none hover:bg-(--habit)/12 hover:text-(--habit) focus-visible:ring-3",
            className,
          )}
        >
          <Play className="size-3.5 translate-x-px fill-current" aria-hidden />
        </button>
      )}
      <LongSessionDialog clock={clock} name={name} />
    </>
  );
}
