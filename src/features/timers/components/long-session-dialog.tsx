"use client";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { AmountEditor } from "@/features/checkins/components/amount-editor";
import { MAX_SESSION_MINUTES } from "@/features/timers/session";
import type { HabitClock } from "@/features/timers/use-habit-clock";
import { formatDurationInput } from "@/lib/duration";
import { formatDuration } from "@/lib/format";

/** Shown on stopping a clock that ran for half a day or more: it was probably forgotten. */
export function LongSessionDialog({ clock, name }: { clock: HabitClock; name: string }) {
  const ran = Math.round((clock.elapsedSeconds ?? 0) / 60);
  return (
    <Dialog open={clock.reviewing} onOpenChange={clock.setReviewing}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Forgot to stop the clock?</DialogTitle>
          <DialogDescription>
            The clock on {name} has been running for {formatDuration(ran)}. Enter how long you
            really spent; it goes to the day the clock started.
          </DialogDescription>
        </DialogHeader>
        {clock.reviewing && (
          <AmountEditor
            kind="time"
            bareUnit="hours"
            initialText={formatDurationInput(Math.min(ran, MAX_SESSION_MINUTES))}
            selectInitial
            label="Time spent"
            submitLabel="Add time"
            max={MAX_SESSION_MINUTES}
            onSubmit={(minutes) => clock.stop(minutes)}
          >
            <Button type="button" variant="outline" onClick={clock.discard}>
              Discard
            </Button>
          </AmountEditor>
        )}
      </DialogContent>
    </Dialog>
  );
}
