"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { LinkPending } from "@/components/link-pending";
import { Button } from "@/components/ui/button";
import { STATUS_LABELS } from "@/features/grid/cell-style";
import { StatusMark } from "@/features/grid/components/status-mark";
import { formatLongDate } from "@/features/grid/grid-range";
import type { HabitColor } from "@/features/habits/colors";
import type { CellStatus } from "@/features/habits/rules/cell-state";
import type { LocalDate } from "@/features/habits/rules/local-date";
import { cn } from "@/lib/utils";

export type CalendarItem = {
  habitId: string;
  name: string;
  icon: string | null;
  color: HabitColor;
  status: CellStatus;
  /** "4 of 8 glasses", or empty for a yes/no habit. */
  amount: string;
  /** How far along a numeric habit is, 0 to 1. */
  fraction: number;
};

export type CalendarDay = {
  date: LocalDate;
  dayOfMonth: number;
  inMonth: boolean;
  isToday: boolean;
  isFuture: boolean;
  expected: number;
  done: number;
  missed: number;
  /** The habits that were due or logged that day. */
  items: CalendarItem[];
};

type DayCalendarProps = {
  /** "December 2026". */
  title: string;
  /** "Mon" to "Sun", in the user's week order. */
  weekdays: readonly string[];
  weeks: readonly (readonly CalendarDay[])[];
  previousHref: string;
  nextHref: string | null;
  initialSelected: LocalDate | null;
};

function describeDay(day: CalendarDay): string {
  const date = formatLongDate(day.date);
  if (day.isFuture) return `${date}: still to come`;
  if (day.expected === 0) return `${date}: nothing due`;
  return `${date}: ${day.done} of ${day.expected} done`;
}

/** A month at a glance, with each day's habits listed beside it when the day is picked. */
export function DayCalendar(props: DayCalendarProps) {
  const { title, weekdays, weeks, previousHref, nextHref, initialSelected } = props;
  const days = weeks.flat();
  const [selectedDate, setSelectedDate] = useState(
    () =>
      initialSelected ??
      days.find((day) => day.isToday)?.date ??
      [...days].reverse().find((day) => day.inMonth && !day.isFuture)?.date ??
      null,
  );
  const selected = days.find((day) => day.date === selectedDate) ?? null;

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-base font-semibold">{title}</h3>
          <div className="flex gap-1.5">
            <Button asChild variant="outline" size="icon-sm" className="relative">
              <Link href={previousHref} scroll={false} aria-label="Previous month">
                <ChevronLeft />
                <LinkPending />
              </Link>
            </Button>
            {nextHref ? (
              <Button asChild variant="outline" size="icon-sm" className="relative">
                <Link href={nextHref} scroll={false} aria-label="Next month">
                  <ChevronRight />
                  <LinkPending />
                </Link>
              </Button>
            ) : (
              <Button variant="outline" size="icon-sm" disabled aria-label="Next month">
                <ChevronRight />
              </Button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-7 gap-1.5">
          {weekdays.map((weekday) => (
            <span
              key={weekday}
              aria-hidden
              className="text-muted-foreground pb-1 text-center text-xs font-medium"
            >
              {weekday}
            </span>
          ))}
          {days.map((day) => {
            const judged = !day.isFuture && day.expected > 0;
            const share = judged ? day.done / day.expected : 0;
            return (
              <button
                key={day.date}
                type="button"
                disabled={day.isFuture}
                aria-pressed={day.date === selectedDate}
                aria-label={describeDay(day)}
                onClick={() => setSelectedDate(day.date)}
                className={cn(
                  "hover:bg-muted/60 focus-visible:ring-ring/50 aria-pressed:border-foreground flex min-h-16 flex-col justify-between gap-1 rounded-lg border p-2 text-left transition-colors outline-none focus-visible:ring-3 disabled:pointer-events-none aria-pressed:ring-1 aria-pressed:ring-current sm:min-h-20",
                  !day.inMonth && "opacity-45",
                  day.isFuture && "border-dashed opacity-60",
                )}
              >
                <span className="flex items-center justify-between gap-1">
                  <span
                    className={cn(
                      "flex size-6 items-center justify-center rounded-full text-xs font-medium tabular-nums",
                      day.isToday && "bg-foreground text-background",
                    )}
                  >
                    {day.dayOfMonth}
                  </span>
                  {judged && day.missed > 0 && (
                    <span className="text-destructive text-[0.6875rem] font-medium max-sm:hidden">
                      {day.missed} missed
                    </span>
                  )}
                </span>
                {judged && (
                  <span className="flex flex-col gap-1">
                    <span className="text-muted-foreground text-[0.6875rem] leading-none tabular-nums">
                      <span className="text-foreground font-semibold">{day.done}</span>/
                      {day.expected}
                    </span>
                    <span className="bg-brand/15 h-1.5 overflow-hidden rounded-full">
                      <span
                        className="bg-brand block h-full rounded-full"
                        style={{ width: `${share * 100}%` }}
                      />
                    </span>
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex flex-col gap-3 lg:border-l lg:pl-6" aria-live="polite">
        {selected ? (
          <>
            <div className="flex flex-col gap-0.5">
              <h3 className="text-base font-semibold">{formatLongDate(selected.date)}</h3>
              <p className="text-muted-foreground text-sm">
                {selected.expected === 0
                  ? "Nothing was due."
                  : `${selected.done} of ${selected.expected} done.`}
              </p>
            </div>
            {selected.items.length > 0 && (
              <ul className="flex flex-col">
                {selected.items.map((item) => (
                  <li key={item.habitId} data-habit-color={item.color}>
                    <Link
                      href={`/app/habits/${item.habitId}`}
                      className="hover:bg-muted/60 focus-visible:ring-ring/50 -mx-2 flex items-center gap-3 rounded-lg px-2 py-2 outline-none focus-visible:ring-3"
                    >
                      <StatusMark status={item.status} fraction={item.fraction} />
                      <span className="flex min-w-0 flex-1 flex-col">
                        <span className="truncate text-sm font-medium">
                          {item.icon && <span aria-hidden>{item.icon} </span>}
                          {item.name}
                        </span>
                        <span className="text-muted-foreground text-xs">
                          {[STATUS_LABELS[item.status], item.amount].filter(Boolean).join(" · ")}
                        </span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </>
        ) : (
          <p className="text-muted-foreground text-sm">Pick a day to see what was due.</p>
        )}
      </div>
    </div>
  );
}
