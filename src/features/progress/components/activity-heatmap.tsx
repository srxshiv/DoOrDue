import Link from "next/link";
import { LinkPending } from "@/components/link-pending";
import { formatLongDate } from "@/features/grid/grid-range";
import { getDateParts, getWeekday, type LocalDate } from "@/features/habits/rules/local-date";
import { getHeatLevel, type DaySummary } from "@/features/progress/day-summary";
import { cn } from "@/lib/utils";

type ActivityHeatmapProps = {
  /** Whole weeks, oldest first: the first day is a week's first day. */
  days: readonly DaySummary[];
  today: LocalDate;
  /** The link that opens a day in the calendar below. */
  dayHref: (date: LocalDate) => string;
  selected: LocalDate | null;
};

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const LEVEL_CLASSES = ["bg-heat-0", "bg-heat-1", "bg-heat-2", "bg-heat-3", "bg-heat-4"];

function describeDay(day: DaySummary): string {
  const date = formatLongDate(day.date);
  if (day.expected === 0) return `${date}: nothing due`;
  return `${date}: ${day.done} of ${day.expected} done`;
}

function getCellClass(day: DaySummary, today: LocalDate): string {
  if (day.date > today) return "bg-muted/30";
  const level = getHeatLevel(day);
  return level === null ? "ring-border ring-1 ring-inset" : (LEVEL_CLASSES[level] ?? "");
}

/** Every day as a square, a column per week: the darker the square, the more of that day got done. */
export function ActivityHeatmap({ days, today, dayHref, selected }: ActivityHeatmapProps) {
  const weeks: DaySummary[][] = [];
  for (let index = 0; index < days.length; index += 7) weeks.push(days.slice(index, index + 7));
  const done = days.reduce((sum, day) => sum + day.done, 0);
  const first = days[0];
  const last = days[days.length - 1];
  const summary =
    first && last
      ? `${formatLongDate(first.date)} to ${formatLongDate(last.date)}: ${done} check-ins done`
      : "No activity yet";

  return (
    <div className="flex flex-col gap-4 [--square:0.75rem] xl:[--square:0.9375rem]">
      <div className="overflow-x-auto pb-1 max-sm:[direction:rtl]">
        <div
          aria-label={summary}
          className="inline-grid gap-0.75 pr-3 [direction:ltr]"
          style={{ gridTemplateColumns: `auto repeat(${weeks.length}, var(--square))` }}
        >
          <span aria-hidden />
          {weeks.map((week, index) => {
            const start = week[0];
            const before = weeks[index - 1]?.[0];
            const month = start ? getDateParts(start.date).month : 0;
            const changed = !before || getDateParts(before.date).month !== month;
            return (
              <span
                key={start?.date ?? index}
                aria-hidden
                className="text-muted-foreground h-4 text-[0.6875rem] leading-4 whitespace-nowrap"
              >
                {changed ? MONTHS[month - 1] : ""}
              </span>
            );
          })}

          {Array.from({ length: 7 }, (_, row) => {
            const sample = weeks[0]?.[row];
            return [
              <span
                key={`label-${row}`}
                aria-hidden
                className="text-muted-foreground pr-1.5 text-[0.6875rem] leading-(--square)"
              >
                {row % 2 === 0 && sample ? WEEKDAYS[getWeekday(sample.date)] : ""}
              </span>,
              ...weeks.map((week, column) => {
                const day = week[row];
                if (!day) return <span key={`empty-${column}-${row}`} />;
                if (day.date > today) {
                  return (
                    <span
                      key={day.date}
                      aria-hidden
                      className={cn("size-(--square) rounded-[3px]", getCellClass(day, today))}
                    />
                  );
                }
                return (
                  <Link
                    key={day.date}
                    href={dayHref(day.date)}
                    scroll={false}
                    prefetch={false}
                    title={describeDay(day)}
                    aria-label={describeDay(day)}
                    data-heat-day
                    className={cn(
                      "focus-visible:ring-ring size-(--square) rounded-[3px] outline-none focus-visible:ring-2",
                      getCellClass(day, today),
                      selected === day.date && "ring-foreground ring-2 ring-offset-1",
                    )}
                  >
                    <LinkPending />
                  </Link>
                );
              }),
            ];
          })}
        </div>
      </div>

      <div className="text-muted-foreground flex flex-wrap items-center gap-x-5 gap-y-2 text-xs">
        <span className="flex items-center gap-1.5">
          <span aria-hidden className="ring-border size-3 rounded-[3px] ring-1 ring-inset" />
          Nothing due
        </span>
        <span className="flex items-center gap-1.5">
          None done
          {LEVEL_CLASSES.map((level) => (
            <span key={level} aria-hidden className={cn("size-3 rounded-[3px]", level)} />
          ))}
          All done
        </span>
      </div>
    </div>
  );
}
