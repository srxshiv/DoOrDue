import { formatLongDate, formatShortDate } from "@/features/grid/grid-range";
import { getSquareClass, STATUS_LABELS } from "@/features/grid/cell-style";
import type { CellState, CellStatus } from "@/features/habits/rules/cell-state";
import { getDateParts, getWeekday } from "@/features/habits/rules/local-date";
import type { HabitColor } from "@/features/habits/colors";
import { cn } from "@/lib/utils";

type HistoryCalendarProps = {
  calendar: readonly (readonly CellState[])[];
  color: HabitColor;
};

const WEEKDAY_LETTERS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const LEGEND: CellStatus[] = ["done", "late", "partial", "missed", "not_scheduled"];

function describeDay(cell: CellState): string {
  const amount = cell.value > 0 && cell.target > 1 ? ` (${cell.value} of ${cell.target})` : "";
  return `${formatLongDate(cell.date)}: ${STATUS_LABELS[cell.status]}${amount}`;
}

function getMonthLabel(week: readonly CellState[], previous: readonly CellState[] | undefined) {
  const first = week[0];
  if (!first) return "";
  const month = getDateParts(first.date).month;
  const previousFirst = previous?.[0];
  if (previousFirst && getDateParts(previousFirst.date).month === month) return "";
  return MONTHS[month - 1] ?? "";
}

export function HistoryCalendar({ calendar, color }: HistoryCalendarProps) {
  const days = calendar.flat();
  const count = (status: CellStatus) => days.filter((cell) => cell.status === status).length;
  const firstDay = days[0];
  const lastDay = days[days.length - 1];
  const summary =
    firstDay && lastDay
      ? `${formatShortDate(firstDay.date)} to ${formatShortDate(lastDay.date)}: ` +
        `${count("done") + count("late")} days done, ${count("partial")} partly done, ` +
        `${count("missed")} missed`
      : "No history yet";
  const columns = `auto repeat(${calendar.length}, var(--square))`;

  return (
    <div
      data-habit-color={color}
      className="flex flex-col gap-4 [--square:0.75rem] xl:[--square:0.9375rem]"
    >
      <div className="overflow-x-auto pb-1 max-sm:[direction:rtl]">
        <div
          role="img"
          aria-label={summary}
          className="inline-grid gap-0.75 pr-3 [direction:ltr]"
          style={{ gridTemplateColumns: columns }}
        >
          <span aria-hidden />
          {calendar.map((week, index) => (
            <span
              key={week[0]?.date ?? index}
              aria-hidden
              className="text-muted-foreground h-4 overflow-visible text-[0.6875rem] leading-4 whitespace-nowrap"
            >
              {getMonthLabel(week, calendar[index - 1])}
            </span>
          ))}

          {Array.from({ length: 7 }, (_, row) => {
            const sample = calendar[0]?.[row];
            const weekday = sample ? getWeekday(sample.date) : row;
            return [
              <span
                key={`label-${row}`}
                aria-hidden
                className="text-muted-foreground pr-1.5 text-[0.6875rem] leading-3"
              >
                {row % 2 === 0 ? WEEKDAY_LETTERS[weekday] : ""}
              </span>,
              ...calendar.map((week, column) => {
                const cell = week[row];
                return cell ? (
                  <span
                    key={cell.date}
                    title={describeDay(cell)}
                    className={cn("size-(--square)", getSquareClass(cell.status))}
                  />
                ) : (
                  <span key={`empty-${column}-${row}`} />
                );
              }),
            ];
          })}
        </div>
      </div>

      <ul className="text-muted-foreground flex flex-wrap gap-x-4 gap-y-1 text-xs">
        {LEGEND.map((status) => (
          <li key={status} className="flex items-center gap-1.5">
            <span aria-hidden className={cn("size-3", getSquareClass(status))} />
            {STATUS_LABELS[status]}
          </li>
        ))}
      </ul>
    </div>
  );
}
