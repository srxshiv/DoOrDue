import { Grid3x3 } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { EmptyState } from "@/components/empty-state";
import { GridSkeleton } from "@/components/skeletons";
import { Button } from "@/components/ui/button";
import { requireUser } from "@/features/auth/session";
import type { CheckInEntry } from "@/features/checkins/schema";
import { listGoals } from "@/features/goals/data";
import { buildGoalViews, countGoals } from "@/features/goals/view";
import { GridLegend } from "@/features/grid/components/grid-legend";
import { summarizeAllTime } from "@/features/grid/all-time";
import { AllTimeGrid } from "@/features/grid/components/all-time-grid";
import { GridToolbar } from "@/features/grid/components/grid-toolbar";
import { GridViewSwitch } from "@/features/grid/components/grid-view-switch";
import { GridWorkspace, type GridHabit } from "@/features/grid/components/grid-workspace";
import {
  buildGridHref,
  expandToWeeks,
  formatMonthName,
  formatRangeTitle,
  parseGridView,
  resolveGridRange,
  shiftAnchor,
} from "@/features/grid/grid-range";
import { buildOverview } from "@/features/grid/overview";
import type { HabitRecord } from "@/features/habits/data";
import { describeSchedule, describeWindow } from "@/features/habits/describe";
import {
  addDays,
  isLocalDate,
  minDate,
  type DateRange,
  type LocalDate,
  type WeekStart,
} from "@/features/habits/rules/local-date";
import type { LocalDateTime } from "@/features/habits/rules/clock";
import { resolveRule } from "@/features/habits/rules/schedule";
import { loadHistories, type HabitHistoryRecord } from "@/features/progress/data";
import { listRunningTimers } from "@/features/timers/data";
import { getUserNow, resolveTimeZone } from "@/lib/user-clock";

export const metadata: Metadata = { title: "Grid" };

/** How far back the overview's streak can reach. */
const OVERVIEW_DAYS = 400;

function toGridHabit(
  habit: HabitRecord,
  today: LocalDate,
  weekStartsOn: WeekStart,
  timerStartedAt: string | null,
): GridHabit {
  const rule = resolveRule(habit.definition, today);
  const { measurement } = habit.definition;
  return {
    id: habit.id,
    name: habit.name,
    color: habit.color,
    icon: habit.icon,
    summary: [describeSchedule(rule.schedule, weekStartsOn), describeWindow(rule.window)]
      .filter(Boolean)
      .join(" · "),
    unit: measurement === "COUNT" ? (habit.unitLabel ?? "") : "",
    incrementStep: habit.incrementStep,
    definition: habit.definition,
    timerStartedAt,
  };
}

function toEntries(histories: readonly HabitHistoryRecord[], range: DateRange): CheckInEntry[] {
  return histories.flatMap(({ habit, checkIns }) =>
    [...checkIns]
      .filter(([date]) => date >= range.from && date <= range.to)
      .map(([date, record]) => ({ habitId: habit.id, date, ...record })),
  );
}

function EmptyGrid() {
  return (
    <EmptyState
      icon={Grid3x3}
      title="Your grid is empty"
      description="Add a habit and it shows up here, one row a habit."
    >
      <Button asChild size="lg">
        <Link href="/app/habits/new">Create your first habit</Link>
      </Button>
    </EmptyState>
  );
}

export default function GridPage({ searchParams }: PageProps<"/app/grid">) {
  return (
    <Suspense fallback={<GridSkeleton />}>
      <Grid searchParams={searchParams} />
    </Suspense>
  );
}

async function Grid({ searchParams }: Pick<PageProps<"/app/grid">, "searchParams">) {
  const user = await requireUser();
  const params = await searchParams;
  const timeZone = resolveTimeZone(user.timezone);
  const now = getUserNow(user.timezone);
  if (params.view === "all")
    return (
      <AllTime userId={user.id} timeZone={timeZone} now={now} weekStartsOn={user.weekStartsOn} />
    );

  const view = parseGridView(params.view);
  const anchor = isLocalDate(params.date) ? params.date : now.date;
  const range = resolveGridRange(view, anchor, user.weekStartsOn);
  const shown = expandToWeeks(range, user.weekStartsOn);
  const previousHref = buildGridHref(view, shiftAnchor(view, anchor, -1));
  const nextHref = buildGridHref(view, shiftAnchor(view, anchor, 1));

  const overviewFrom = addDays(now.date, -OVERVIEW_DAYS);
  const loadedFrom = minDate(overviewFrom, shown.from);
  const [histories, goals, timers] = await Promise.all([
    loadHistories(user.id, timeZone, loadedFrom),
    listGoals(user.id, timeZone, { archived: false }),
    listRunningTimers(user.id),
  ]);
  const timerStarts = new Map(timers.map((timer) => [timer.habitId, timer.startedAt]));
  const active = histories.filter((history) => !history.definition.archived);

  if (active.length === 0) {
    return <EmptyGrid />;
  }

  // A goal can reach further back than the overview does; its numbers need that history too.
  const earliestGoal = goals.reduce<LocalDate | null>(
    (earliest, goal) =>
      earliest === null || goal.definition.startDate < earliest
        ? goal.definition.startDate
        : earliest,
    null,
  );
  const goalHistories =
    earliestGoal !== null && earliestGoal < loadedFrom
      ? await loadHistories(user.id, timeZone, earliestGoal)
      : histories;
  const goalCounts = countGoals(buildGoalViews(goals, goalHistories, now, user.weekStartsOn));

  return (
    <GridWorkspace
      key={`${range.from}:${range.to}:${timeZone}`}
      habits={active.map(({ habit }) =>
        toGridHabit(habit, now.date, user.weekStartsOn, timerStarts.get(habit.id) ?? null),
      )}
      entries={toEntries(active, shown)}
      range={range}
      view={view}
      initialNow={now}
      timeZone={timeZone}
      weekStartsOn={user.weekStartsOn}
      previousHref={previousHref}
      nextHref={nextHref}
      overview={buildOverview(active, now, user.weekStartsOn, overviewFrom)}
      goals={goalCounts}
      monthName={formatMonthName(now.date)}
      toolbar={
        <GridToolbar
          view={view}
          title={formatRangeTitle(view, range)}
          anchor={anchor}
          previousHref={previousHref}
          nextHref={nextHref}
          awayFromToday={now.date < range.from || now.date > range.to}
        />
      }
      footer={<GridLegend />}
    />
  );
}

type AllTimeProps = {
  userId: string;
  timeZone: string;
  now: LocalDateTime;
  weekStartsOn: WeekStart;
};

async function AllTime({ userId, timeZone, now, weekStartsOn }: AllTimeProps) {
  const histories = (await loadHistories(userId, timeZone)).filter(
    (history) => !history.definition.archived,
  );
  if (histories.length === 0) return <EmptyGrid />;
  return (
    <>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
        <h1 className="text-xl font-semibold tracking-tight">All time</h1>
        <GridViewSwitch current="all" anchor={null} className="ml-auto" />
      </div>
      <AllTimeGrid
        habits={histories.map(({ habit, definition, checkIns }) => ({
          id: habit.id,
          name: habit.name,
          color: habit.color,
          icon: habit.icon,
          summary: summarizeAllTime(definition, checkIns, now, weekStartsOn),
        }))}
      />
    </>
  );
}
