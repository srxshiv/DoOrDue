import { formatShortDate, getDayHeading } from "@/features/grid/grid-range";
import { describeSchedule, describeWindow } from "@/features/habits/describe";
import { readAmount, toDraftDefinition, type HabitFormState } from "@/features/habits/form-state";
import {
  addDays,
  eachDay,
  maxDate,
  type LocalDate,
  type WeekStart,
} from "@/features/habits/rules/local-date";
import { getExpectation } from "@/features/habits/rules/schedule";
import type { Expectation } from "@/features/habits/rules/types";
import { formatDuration } from "@/lib/format";
import { cn } from "@/lib/utils";

type HabitPreviewProps = {
  state: HabitFormState;
  today: LocalDate;
  weekStartsOn: WeekStart;
};

const EXPECTATION_HINTS: Record<Expectation, string> = {
  required: "Due",
  flexible: "Any of these days",
  none: "Off",
};

function describeTracking(state: HabitFormState): string {
  if (state.measurement === "BOOLEAN") return "A tick on each day it is due";
  if (state.measurement === "DURATION") {
    const target = readAmount(state, "target");
    const step = readAmount(state, "incrementStep");
    const write = (minutes: number | null) => (minutes === null ? "?" : formatDuration(minutes));
    return `${write(target)} a day · a clock, or ${write(step)} a click`;
  }
  const amount = [state.target.trim() || "?", state.unitLabel.trim()].filter(Boolean).join(" ");
  return `${amount} a day · each click adds ${state.incrementStep.trim() || "?"}`;
}

function describeCheckIns(state: HabitFormState): string {
  const late = state.allowLate ? "Late check-ins count" : "No late check-ins";
  if (!state.allowBackfill) return `${late} · past days stay closed`;
  const reach = state.limitBackfill
    ? `past days open for ${state.backfillMaxDays.trim() || "?"} days`
    : "past days can be filled in";
  return `${late} · ${reach}`;
}

/** How the habit being edited will look and behave, worked out by the same rules the grid uses. */
export function HabitPreview({ state, today, weekStartsOn }: HabitPreviewProps) {
  const draft = toDraftDefinition(state);
  const from = draft ? maxDate(today, draft.definition.startDate) : today;
  const days = eachDay({ from, to: addDays(from, 6) });
  const startsLater = draft !== null && draft.definition.startDate > today;

  const facts: { label: string; value: string }[] = [
    { label: "Tracked as", value: describeTracking(state) },
    {
      label: "Repeats",
      value: draft ? describeSchedule(draft.rule.schedule, weekStartsOn) : "Finish the schedule",
    },
    {
      label: "Time of day",
      value: draft ? describeWindow(draft.rule.window) || "Any time" : "–",
    },
    {
      label: "Runs",
      value: draft
        ? `From ${formatShortDate(draft.definition.startDate)}${
            draft.definition.endDate ? ` to ${formatShortDate(draft.definition.endDate)}` : ""
          }`
        : "–",
    },
    { label: "Check-ins", value: describeCheckIns(state) },
  ];

  return (
    <div data-habit-color={state.color} className="flex flex-col gap-5 rounded-xl border p-5">
      <div className="flex flex-col gap-0.5">
        <h2 className="text-base font-semibold">Preview</h2>
        <p className="text-muted-foreground text-sm">
          {startsLater ? "Its first week on the grid." : "The next seven days on the grid."}
        </p>
      </div>

      <div className="flex flex-col gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <span
            aria-hidden
            className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-(--habit)/12 text-lg leading-none"
          >
            {state.icon || <span className="size-2.5 rounded-full bg-(--habit)" />}
          </span>
          <span className="flex min-w-0 flex-col">
            <span
              className={cn(
                "truncate text-[0.9375rem] font-medium",
                !state.name.trim() && "text-muted-foreground",
              )}
            >
              {state.name.trim() || "Untitled habit"}
            </span>
            {state.description.trim() && (
              <span className="text-muted-foreground truncate text-xs">
                {state.description.trim()}
              </span>
            )}
          </span>
        </div>

        <ol className="grid grid-cols-7 gap-1.5">
          {days.map((day) => {
            const heading = getDayHeading(day);
            const expectation = draft ? getExpectation(draft.definition, day) : "none";
            return (
              <li key={day} className="flex flex-col items-center gap-1.5">
                <span className="text-muted-foreground text-[0.6875rem] leading-none">
                  {heading.weekday}
                </span>
                <span
                  title={EXPECTATION_HINTS[expectation]}
                  className={cn(
                    "flex aspect-square w-full max-w-10 items-center justify-center rounded-lg text-xs tabular-nums",
                    expectation === "required" && "border-2 border-(--habit) font-medium",
                    expectation === "flexible" &&
                      "border-2 border-dashed border-(--habit)/60 font-medium",
                    expectation === "none" && "bg-muted/60 text-muted-foreground",
                  )}
                >
                  {heading.day}
                </span>
              </li>
            );
          })}
        </ol>
        <p className="text-muted-foreground flex flex-wrap gap-x-4 gap-y-1 text-xs">
          <span className="flex items-center gap-1.5">
            <span aria-hidden className="size-3 rounded-sm border-2 border-(--habit)" />
            Due
          </span>
          {draft?.rule.schedule.type === "TIMES_PER_WEEK" && (
            <span className="flex items-center gap-1.5">
              <span
                aria-hidden
                className="size-3 rounded-sm border-2 border-dashed border-(--habit)/60"
              />
              Any {draft.rule.schedule.timesPerWeek} of the week
            </span>
          )}
          <span className="flex items-center gap-1.5">
            <span aria-hidden className="bg-muted size-3 rounded-sm" />
            Off
          </span>
        </p>
      </div>

      <dl className="flex flex-col gap-3 border-t pt-4 text-sm">
        {facts.map((fact) => (
          <div key={fact.label} className="flex flex-col gap-0.5">
            <dt className="text-muted-foreground text-xs">{fact.label}</dt>
            <dd>{fact.value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
