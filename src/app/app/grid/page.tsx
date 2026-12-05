import type { Metadata } from "next";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { requireUser } from "@/features/auth/session";
import { listCheckIns } from "@/features/checkins/data";
import { GridLegend } from "@/features/grid/components/grid-legend";
import { GridToolbar } from "@/features/grid/components/grid-toolbar";
import { HabitGrid, type GridHabit } from "@/features/grid/components/habit-grid";
import {
  buildGridHref,
  expandToWeeks,
  formatRangeTitle,
  parseGridView,
  resolveGridRange,
  shiftAnchor,
} from "@/features/grid/grid-range";
import { listHabits, type HabitRecord } from "@/features/habits/data";
import { describeSchedule, describeWindow } from "@/features/habits/describe";
import { isLocalDate, type LocalDate, type WeekStart } from "@/features/habits/rules/local-date";
import { resolveRule } from "@/features/habits/rules/schedule";
import { getUserNow, resolveTimeZone } from "@/lib/user-clock";

export const metadata: Metadata = { title: "Grid" };

function toGridHabit(habit: HabitRecord, today: LocalDate, weekStartsOn: WeekStart): GridHabit {
  const rule = resolveRule(habit.definition, today);
  const { measurement } = habit.definition;
  return {
    id: habit.id,
    name: habit.name,
    color: habit.color,
    summary: [describeSchedule(rule.schedule, weekStartsOn), describeWindow(rule.window)]
      .filter(Boolean)
      .join(" · "),
    unit:
      measurement === "DURATION" ? "min" : measurement === "COUNT" ? (habit.unitLabel ?? "") : "",
    incrementStep: habit.incrementStep,
    definition: habit.definition,
  };
}

export default async function GridPage({ searchParams }: PageProps<"/app/grid">) {
  const user = await requireUser();
  const params = await searchParams;
  const timeZone = resolveTimeZone(user.timezone);
  const now = getUserNow(user.timezone);

  const view = parseGridView(params.view);
  const anchor = isLocalDate(params.date) ? params.date : now.date;
  const range = resolveGridRange(view, anchor, user.weekStartsOn);
  const previousHref = buildGridHref(view, shiftAnchor(view, anchor, -1));
  const nextHref = buildGridHref(view, shiftAnchor(view, anchor, 1));

  const [habits, entries] = await Promise.all([
    listHabits(user.id, { archived: false }),
    listCheckIns(user.id, expandToWeeks(range, user.weekStartsOn), timeZone),
  ]);

  return (
    <>
      <GridToolbar
        view={view}
        title={formatRangeTitle(view, range)}
        anchor={anchor}
        previousHref={previousHref}
        nextHref={nextHref}
      />

      {habits.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-lg border border-dashed p-10 text-center">
          <p className="font-medium">Your grid is empty</p>
          <p className="text-muted-foreground max-w-sm text-sm">
            Each habit becomes a row here, with a cell to tick for every day.
          </p>
          <Button asChild>
            <Link href="/app/habits/new">Create your first habit</Link>
          </Button>
        </div>
      ) : (
        <>
          <HabitGrid
            key={`${range.from}:${range.to}:${timeZone}`}
            habits={habits.map((habit) => toGridHabit(habit, now.date, user.weekStartsOn))}
            entries={entries}
            range={range}
            view={view}
            initialNow={now}
            timeZone={timeZone}
            weekStartsOn={user.weekStartsOn}
            previousHref={previousHref}
            nextHref={nextHref}
          />
          <GridLegend />
        </>
      )}
    </>
  );
}
