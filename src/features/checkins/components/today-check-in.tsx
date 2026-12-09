"use client";

import { Check, Minus, Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Meter } from "@/components/meter";
import { Button } from "@/components/ui/button";
import { setCheckIn } from "@/features/checkins/actions";
import type { LocalDate } from "@/features/habits/rules/local-date";
import type { Measurement } from "@/features/habits/rules/types";
import { MAX_CHECK_IN_VALUE } from "@/features/habits/schema";
import { fail } from "@/lib/action-result";
import { formatNumber } from "@/lib/format";

type TodayCheckInProps = {
  habitId: string;
  date: LocalDate;
  measurement: Measurement;
  value: number;
  target: number;
  step: number;
  /** "glasses", "min", or empty. */
  unit: string;
  /** "Due today", "Not expected", "Done late"… */
  statusLabel: string;
  /** Why today cannot be changed, or null when it can. */
  denial: string | null;
};

/** Today's check-in for one habit, without going to the grid. */
export function TodayCheckIn(props: TodayCheckInProps) {
  const { habitId, date, measurement, target, step, unit, statusLabel, denial } = props;
  const router = useRouter();
  const [value, setValue] = useState(props.value);
  const [saved, setSaved] = useState(props.value);
  if (saved !== props.value) {
    setSaved(props.value);
    setValue(props.value);
  }
  const [pending, startTransition] = useTransition();
  const locked = denial !== null;
  const done = value >= target;

  function change(next: number) {
    const clamped = Math.min(MAX_CHECK_IN_VALUE, Math.max(0, next));
    if (clamped === value) return;
    const previous = value;
    setValue(clamped);
    startTransition(async () => {
      const result = await setCheckIn({ habitId, date, value: clamped }).catch(() =>
        fail("Could not save. Check your connection and try again."),
      );
      if (!result.ok) {
        setValue(previous);
        toast.error(result.error);
        return;
      }
      // The streak and the charts on this page are worked out on the server.
      router.refresh();
    });
  }

  return (
    <section
      aria-labelledby="today-heading"
      aria-busy={pending}
      className="flex flex-col gap-4 rounded-xl border p-5"
    >
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="today-heading" className="text-base font-semibold">
          Today
        </h2>
        <span className="text-muted-foreground text-sm">{done ? "Done" : statusLabel}</span>
      </div>

      {measurement === "BOOLEAN" ? (
        <Button
          size="lg"
          variant={done ? "default" : "outline"}
          disabled={locked}
          aria-pressed={done}
          onClick={() => change(done ? 0 : 1)}
          className={
            done
              ? "h-12 border-transparent bg-(--habit) text-base text-white hover:bg-(--habit)/85"
              : "h-12 border-2 border-(--habit) text-base"
          }
        >
          <Check data-icon="inline-start" strokeWidth={3} />
          {done ? "Done for today" : "Mark as done"}
        </Button>
      ) : (
        <div className="flex flex-col gap-3">
          <p className="text-3xl font-semibold tracking-tight tabular-nums">
            {formatNumber(value)}
            <span className="text-muted-foreground text-lg font-normal">
              {" "}
              / {formatNumber(target)} {unit}
            </span>
          </p>
          <Meter value={target <= 0 ? 0 : value / target} className="h-2.5 text-(--habit)" />
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="lg"
              className="flex-1"
              disabled={locked || value === 0}
              aria-label={`Take away ${step}`}
              onClick={() => change(value - step)}
            >
              <Minus data-icon="inline-start" />
              {step}
            </Button>
            <Button
              size="lg"
              className="flex-1"
              disabled={locked}
              aria-label={`Add ${step}`}
              onClick={() => change(value + step)}
            >
              <Plus data-icon="inline-start" />
              {step}
            </Button>
          </div>
        </div>
      )}

      {locked ? (
        <p className="text-muted-foreground text-sm">{denial}</p>
      ) : (
        measurement === "BOOLEAN" &&
        done && <p className="text-muted-foreground text-sm">Press again to undo.</p>
      )}
    </section>
  );
}
