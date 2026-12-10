"use client";

import { Play, Square } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { LongSessionDialog } from "@/features/timers/components/long-session-dialog";
import { useHabitClock } from "@/features/timers/use-habit-clock";
import { formatClock } from "@/lib/duration";
import { formatDuration } from "@/lib/format";
import { cn } from "@/lib/utils";

type ClockPanelProps = {
  habitId: string;
  name: string;
  startedAt: string | null;
  /** Whether a clock may be started today. A running one can always be stopped. */
  canStart: boolean;
};

/** The clock for one habit, large enough to leave open while the time is being spent. */
export function ClockPanel({ habitId, name, startedAt, canStart }: ClockPanelProps) {
  const clock = useHabitClock({ habitId, name, startedAt });
  const [confirmingDiscard, setConfirmingDiscard] = useState(false);
  if (!clock.running && !canStart) return null;

  if (!clock.running) {
    return (
      <Button
        size="lg"
        disabled={clock.pending}
        onClick={clock.start}
        className="h-12 w-full bg-(--habit) text-base text-white hover:bg-(--habit)/85"
      >
        <Play data-icon="inline-start" className="fill-current" />
        Start clock
      </Button>
    );
  }

  const elapsed = clock.elapsedSeconds ?? 0;
  return (
    <div
      role="group"
      aria-label="Clock"
      className="flex flex-wrap items-center gap-x-4 gap-y-3 rounded-xl bg-(--habit)/10 p-3 pl-4 ring-1 ring-(--habit)/30 ring-inset"
    >
      <div className="flex items-center gap-3">
        <span aria-hidden className="relative flex size-2.5 shrink-0">
          <span className="absolute inset-0 animate-ping rounded-full bg-(--habit) opacity-60 motion-reduce:animate-none" />
          <span className="relative size-2.5 rounded-full bg-(--habit)" />
        </span>
        <div className="flex flex-col">
          <span className="text-muted-foreground text-xs">Clock running</span>
          <span
            className={cn(
              "text-2xl leading-tight font-semibold tabular-nums",
              clock.elapsedSeconds === null && "opacity-0",
            )}
          >
            {formatClock(elapsed)}
          </span>
        </div>
      </div>
      <div className="ml-auto flex gap-2">
        <Button variant="ghost" disabled={clock.pending} onClick={() => setConfirmingDiscard(true)}>
          Discard
        </Button>
        <Button
          disabled={clock.pending}
          onClick={() => clock.stop()}
          className="bg-(--habit) text-white hover:bg-(--habit)/85"
        >
          <Square data-icon="inline-start" className="fill-current" />
          Stop
        </Button>
      </div>

      <LongSessionDialog clock={clock} name={name} />
      <Dialog open={confirmingDiscard} onOpenChange={setConfirmingDiscard}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Discard this session?</DialogTitle>
            <DialogDescription>
              The clock stops and its {formatDuration(Math.round(elapsed / 60))} is not added to{" "}
              {name}.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmingDiscard(false)}>
              Keep running
            </Button>
            <Button
              variant="destructive"
              onClick={() => {
                setConfirmingDiscard(false);
                clock.discard();
              }}
            >
              Discard
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
