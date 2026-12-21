import Link from "next/link";
import type { AllTimeSummary, DotMark } from "@/features/grid/all-time";
import { formatDayMonthYear, formatLongDate } from "@/features/grid/grid-range";
import type { HabitColor } from "@/features/habits/colors";
import { pluralize } from "@/lib/format";
import { cn } from "@/lib/utils";

export type AllTimeHabit = {
  id: string;
  name: string;
  color: HabitColor;
  icon: string | null;
  summary: AllTimeSummary;
};

const DOT_CLASSES: Record<DotMark, string> = {
  done: "bg-(--habit)",
  partial: "bg-(--habit)/35",
  empty: "bg-foreground/15 dark:bg-foreground/12",
};

const DOT_TITLES: Record<DotMark, string> = { done: "done", partial: "partly done", empty: "" };

/** Each habit since the day it began, a dot a day, filled on the days it was done. */
export function AllTimeGrid({ habits }: { habits: readonly AllTimeHabit[] }) {
  return (
    <ul data-dims-while-loading className="grid gap-4 xl:grid-cols-2">
      {habits.map(({ id, name, color, icon, summary }) => (
        <li key={id} data-habit-color={color} className="surface flex flex-col gap-4 p-5 sm:p-6">
          <div className="flex items-center justify-between gap-4">
            <span className="flex min-w-0 items-center gap-2.5">
              <span
                aria-hidden
                className="flex size-8 shrink-0 items-center justify-center rounded-full bg-(--habit)/12 text-base leading-none"
              >
                {icon ?? <span className="size-2.5 rounded-full bg-(--habit)" />}
              </span>
              <Link
                href={`/app/habits/${id}`}
                className="truncate font-medium underline-offset-4 hover:underline"
              >
                {name}
              </Link>
            </span>
            <span className="text-muted-foreground shrink-0 text-sm">
              {summary.days.length === 0 ? "Starts" : "Since"} {formatDayMonthYear(summary.start)}
            </span>
          </div>

          {summary.days.length > 0 && (
            <div
              role="img"
              aria-label={`${name}: done on ${pluralize(summary.done, "day")} of ${summary.days.length} since ${formatDayMonthYear(summary.start)}`}
              className="flex flex-wrap gap-[3px] sm:gap-1"
            >
              {summary.days.map((day) => (
                <span
                  key={day.date}
                  title={[formatLongDate(day.date), DOT_TITLES[day.mark]]
                    .filter(Boolean)
                    .join(", ")}
                  className={cn(
                    "size-2 rounded-full sm:size-2.5",
                    DOT_CLASSES[day.mark],
                    day.isToday && "ring-offset-card ring-1 ring-(--habit) ring-offset-1",
                  )}
                />
              ))}
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}
