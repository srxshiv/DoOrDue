"use client";

import { Check, Minus, Pencil, Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Meter } from "@/components/meter";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { setCheckIn } from "@/features/checkins/actions";
import { AmountEditor } from "@/features/checkins/components/amount-editor";
import type { LocalDate } from "@/features/habits/rules/local-date";
import type { Measurement } from "@/features/habits/rules/types";
import { getMaxCheckInValue } from "@/features/habits/schema";
import { ClockPanel } from "@/features/timers/components/clock-panel";
import { fail } from "@/lib/action-result";
import { formatDurationInput, getBareUnit } from "@/lib/duration";
import { formatDuration, formatNumber } from "@/lib/format";

type TodayCheckInProps = {
  habitId: string;
  name: string;
  date: LocalDate;
  measurement: Measurement;
  value: number;
  target: number;
  step: number;
  /** "glasses", or empty. */
  unit: string;
  /** "Due today", "Not expected", "Done late"… */
  statusLabel: string;
  /** Why today cannot be changed, or null when it can. */
  denial: string | null;
  /** When this habit's clock started, as an ISO instant, or null when it is not running. */
  timerStartedAt: string | null;
};

/** Minutes the quick buttons add to a habit measured in time. */
const QUICK_ADD = [15, 30, 60];

/** "1 h 30 min to go", "Target reached", "45 min over the target". */
function describeRemaining(value: number, target: number, time: boolean): string {
  const format = (amount: number) => (time ? formatDuration(amount) : formatNumber(amount));
  if (value < target) return `${format(target - value)} to go`;
  if (value === target) return "Target reached";
  return `${format(value - target)} over the target`;
}

/** Today's check-in for one habit, without going to the grid. */
export function TodayCheckIn(props: TodayCheckInProps) {
  const { habitId, name, date, measurement, target, step, unit, statusLabel, denial } = props;
  const router = useRouter();
  const [value, setValue] = useState(props.value);
  const [saved, setSaved] = useState(props.value);
  if (saved !== props.value) {
    setSaved(props.value);
    setValue(props.value);
  }
  const [pending, startTransition] = useTransition();
  const [editing, setEditing] = useState(false);
  const locked = denial !== null;
  const done = value >= target;
  const time = measurement === "DURATION";
  const max = getMaxCheckInValue(measurement);

  function change(next: number) {
    const clamped = Math.min(max, Math.max(0, next));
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

  const editor = (
    <Popover open={editing} onOpenChange={setEditing}>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="sm" disabled={locked}>
          <Pencil data-icon="inline-start" />
          {time ? "Set time" : "Set amount"}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-72 p-4">
        <AmountEditor
          kind={time ? "time" : "count"}
          bareUnit={getBareUnit(target)}
          initialText={time ? formatDurationInput(value) : String(value)}
          selectInitial
          label={time ? "Time today" : "Today's amount"}
          unit={unit}
          submitLabel="Save"
          max={max}
          onSubmit={(next) => {
            setEditing(false);
            change(next);
          }}
        >
          {value > 0 && (
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setEditing(false);
                change(0);
              }}
            >
              Clear
            </Button>
          )}
        </AmountEditor>
      </PopoverContent>
    </Popover>
  );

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
          <div className="flex flex-col gap-2">
            <p className="text-3xl font-semibold tracking-tight tabular-nums">
              {time ? formatDuration(value) : formatNumber(value)}
              <span className="text-muted-foreground text-lg font-normal">
                {" / "}
                {time
                  ? formatDuration(target)
                  : [formatNumber(target), unit].filter(Boolean).join(" ")}
              </span>
            </p>
            <Meter value={target <= 0 ? 0 : value / target} className="h-2.5 text-(--habit)" />
            <p className="text-muted-foreground text-sm">
              {describeRemaining(value, target, time)}
            </p>
          </div>

          {time ? (
            <>
              <ClockPanel
                habitId={habitId}
                name={name}
                startedAt={props.timerStartedAt}
                canStart={!locked}
              />
              {!locked && (
                <div className="flex flex-wrap items-center gap-2">
                  {QUICK_ADD.map((minutes) => (
                    <Button
                      key={minutes}
                      variant="outline"
                      size="sm"
                      aria-label={`Add ${formatDuration(minutes)}`}
                      disabled={value >= max}
                      onClick={() => change(value + minutes)}
                    >
                      +{formatDurationInput(minutes)}
                    </Button>
                  ))}
                  <div className="ml-auto">{editor}</div>
                </div>
              )}
            </>
          ) : (
            <>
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
              {!locked && <div className="flex justify-end">{editor}</div>}
            </>
          )}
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
