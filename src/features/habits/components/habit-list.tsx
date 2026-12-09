import { Flame } from "lucide-react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { getSquareClass, STATUS_LABELS } from "@/features/grid/cell-style";
import { formatLongDate } from "@/features/grid/grid-range";
import { HabitActions } from "@/features/habits/components/habit-actions";
import type { HabitRecord } from "@/features/habits/data";
import type { CellState } from "@/features/habits/rules/cell-state";
import type { Streaks } from "@/features/habits/rules/streaks";
import { formatRate, pluralize } from "@/lib/format";
import { cn } from "@/lib/utils";

export type HabitListItem = {
  habit: HabitRecord;
  /** "Mon, Wed, Fri · before 09:00 · 8 glasses". */
  summary: string;
  /** "Paused", "Ended", "Not started", or null. */
  status: string | null;
  paused: boolean;
  /** The last two weeks, oldest first. */
  recent: readonly CellState[];
  streaks: Streaks;
  /** Completion over the last 30 days. */
  rate: number | null;
};

type HabitListProps = { items: readonly HabitListItem[]; archived: boolean };

const COLUMNS =
  "grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-8 gap-y-3 lg:grid-cols-[minmax(0,1fr)_auto_6.5rem_5.5rem_auto]";

function RecentStrip({ cells }: { cells: readonly CellState[] }) {
  const done = cells.filter((cell) => cell.status === "done" || cell.status === "late").length;
  const missed = cells.filter((cell) => cell.status === "missed").length;
  return (
    <div
      role="img"
      aria-label={`Last ${cells.length} days: ${done} done, ${missed} missed`}
      className="flex gap-1"
    >
      {cells.map((cell) => (
        <span
          key={cell.date}
          title={`${formatLongDate(cell.date)}: ${STATUS_LABELS[cell.status]}`}
          className={cn("size-3.5", getSquareClass(cell.status))}
        />
      ))}
    </div>
  );
}

export function HabitList({ items, archived }: HabitListProps) {
  return (
    <div className="rounded-xl border">
      <div
        aria-hidden
        className={cn(
          COLUMNS,
          "text-muted-foreground border-b px-4 py-2.5 text-xs font-medium tracking-wide uppercase max-lg:hidden sm:px-5",
        )}
      >
        <span>Habit</span>
        <span>Last 14 days</span>
        <span>Streak</span>
        <span>30 days</span>
        <span className="w-9" />
      </div>
      <ul className="divide-y">
        {items.map(({ habit, summary, status, paused, recent, streaks, rate }, index) => (
          <li
            key={habit.id}
            data-habit-color={habit.color}
            className={cn(COLUMNS, "hover:bg-muted/40 px-4 py-3.5 transition-colors sm:px-5")}
          >
            <div className="flex min-w-0 items-center gap-3.5">
              <span
                aria-hidden
                className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-(--habit)/12 text-xl leading-none"
              >
                {habit.icon ?? <span className="size-3 rounded-full bg-(--habit)" />}
              </span>
              <div className="flex min-w-0 flex-col gap-0.5">
                <span className="flex items-center gap-2">
                  <Link
                    href={`/app/habits/${habit.id}`}
                    className="truncate text-base font-medium underline-offset-4 hover:underline"
                  >
                    {habit.name}
                  </Link>
                  {status && <Badge variant="secondary">{status}</Badge>}
                </span>
                <span className="text-muted-foreground truncate text-sm">{summary}</span>
              </div>
            </div>

            <div className="max-lg:col-span-2 max-lg:row-start-2">
              <RecentStrip cells={recent} />
            </div>

            <div className="flex items-center gap-1.5 text-sm tabular-nums max-lg:hidden">
              <Flame
                aria-hidden
                className={cn(
                  "size-4",
                  streaks.current > 0 ? "text-(--habit)" : "text-muted-foreground/40",
                )}
              />
              <span className="font-medium">{pluralize(streaks.current, streaks.unit)}</span>
            </div>

            <div className="text-sm font-medium tabular-nums max-lg:hidden">{formatRate(rate)}</div>

            <div className="max-lg:col-start-2 max-lg:row-start-1">
              <HabitActions
                id={habit.id}
                name={habit.name}
                archived={archived}
                paused={paused}
                canMoveUp={index > 0}
                canMoveDown={index < items.length - 1}
              />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
