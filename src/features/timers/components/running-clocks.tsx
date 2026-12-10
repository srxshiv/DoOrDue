"use client";

import { Square } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { LongSessionDialog } from "@/features/timers/components/long-session-dialog";
import type { RunningTimer } from "@/features/timers/schema";
import { useHabitClock } from "@/features/timers/use-habit-clock";
import { formatClock } from "@/lib/duration";
import { cn } from "@/lib/utils";

function RunningClock({ timer }: { timer: RunningTimer }) {
  const clock = useHabitClock({
    habitId: timer.habitId,
    name: timer.name,
    startedAt: timer.startedAt,
  });
  if (!clock.running) return null;

  return (
    <li
      data-habit-color={timer.color}
      className="flex h-9 items-center gap-0.5 rounded-full border border-(--habit)/30 bg-(--habit)/10 pr-0.5 pl-3"
    >
      <Link
        href={`/app/habits/${timer.habitId}`}
        className="flex min-w-0 items-center gap-2 text-sm outline-none focus-visible:underline"
      >
        <span aria-hidden className="relative flex size-2 shrink-0">
          <span className="absolute inset-0 animate-ping rounded-full bg-(--habit) opacity-60 motion-reduce:animate-none" />
          <span className="relative size-2 rounded-full bg-(--habit)" />
        </span>
        <span className="max-w-36 truncate font-medium max-lg:hidden">
          {timer.icon && <span aria-hidden>{timer.icon} </span>}
          {timer.name}
        </span>
        <span
          className={cn("font-semibold tabular-nums", clock.elapsedSeconds === null && "opacity-0")}
        >
          <span className="sr-only">{timer.name}, running for </span>
          {formatClock(clock.elapsedSeconds ?? 0)}
        </span>
      </Link>
      <Button
        variant="ghost"
        size="icon-sm"
        className="rounded-full hover:bg-(--habit)/15"
        aria-label={`Stop the clock on ${timer.name}`}
        title="Stop the clock and add its time"
        disabled={clock.pending}
        onClick={() => clock.stop()}
      >
        <Square className="size-3 fill-current" />
      </Button>
      <LongSessionDialog clock={clock} name={timer.name} />
    </li>
  );
}

/** Every running clock, kept in the header so one is never left running out of sight. */
export function RunningClocks({ timers }: { timers: readonly RunningTimer[] }) {
  if (timers.length === 0) return null;
  return (
    <ul aria-label="Running clocks" className="flex items-center gap-1.5">
      {timers.map((timer) => (
        <RunningClock key={timer.habitId} timer={timer} />
      ))}
    </ul>
  );
}
