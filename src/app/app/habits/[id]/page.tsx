import { ArrowLeft, Pencil } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Meter } from "@/components/meter";
import { PageSkeleton } from "@/components/skeletons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { requireUser } from "@/features/auth/session";
import { TodayCheckIn } from "@/features/checkins/components/today-check-in";
import { listHabitCheckIns } from "@/features/checkins/data";
import { describeDenial } from "@/features/checkins/messages";
import { GoalMini } from "@/features/goals/components/goal-mini";
import { listGoals } from "@/features/goals/data";
import { buildGoalViews, type GoalView } from "@/features/goals/view";
import { STATUS_LABELS } from "@/features/grid/cell-style";
import { formatMonthName, formatShortDate } from "@/features/grid/grid-range";
import { HabitActions } from "@/features/habits/components/habit-actions";
import { getHabit, type HabitRecord } from "@/features/habits/data";
import {
  describeAmount,
  describeSchedule,
  describeStatus,
  describeWindow,
} from "@/features/habits/describe";
import { deriveCellStates } from "@/features/habits/rules/cell-state";
import type { LocalDateTime } from "@/features/habits/rules/clock";
import {
  addDays,
  endOfMonth,
  endOfWeek,
  getDateParts,
  makeLocalDate,
  startOfMonth,
  startOfWeek,
  type DateRange,
  type LocalDate,
  type WeekStart,
} from "@/features/habits/rules/local-date";
import { isPausedOn, resolveRule } from "@/features/habits/rules/schedule";
import { habitIdSchema } from "@/features/habits/schema";
import { loadHistories } from "@/features/progress/data";
import { summarizePerformance } from "@/features/progress/performance";
import { HistoryCalendar } from "@/features/stats/components/history-calendar";
import { StatTiles } from "@/features/stats/components/stat-tiles";
import { WeeklyChart, type WeeklyPoint } from "@/features/stats/components/weekly-chart";
import { summarizeHabit, type WeekSummary } from "@/features/stats/habit-stats";
import { getTimerStart } from "@/features/timers/data";
import { formatRate, pluralize } from "@/lib/format";
import { getUserNow, resolveTimeZone } from "@/lib/user-clock";

export const metadata: Metadata = { title: "Habit" };

const HISTORY_WEEKS = 53;
const CHART_WEEKS = 26;

function toWeeklyPoint(
  week: WeekSummary,
  index: number,
  weeks: readonly WeekSummary[],
): WeeklyPoint {
  return {
    start: week.start,
    label: formatShortDate(week.start),
    range: `${formatShortDate(week.start)} – ${formatShortDate(addDays(week.start, 6))}`,
    percent: week.rate === null ? null : Math.round(week.rate * 100),
    complete: week.complete,
    settled: week.settled,
    current: index === weeks.length - 1,
  };
}

function getPeriods(
  today: LocalDate,
  weekStartsOn: WeekStart,
): { label: string; range: DateRange }[] {
  const { year } = getDateParts(today);
  return [
    {
      label: "This week",
      range: { from: startOfWeek(today, weekStartsOn), to: endOfWeek(today, weekStartsOn) },
    },
    { label: formatMonthName(today), range: { from: startOfMonth(today), to: endOfMonth(today) } },
    {
      label: String(year),
      range: { from: makeLocalDate(year, 1, 1), to: makeLocalDate(year, 12, 31) },
    },
  ];
}

/** The goals this habit feeds, each with where it stands. */
async function loadLinkedGoals(
  userId: string,
  habit: HabitRecord,
  timeZone: string,
  now: LocalDateTime,
  weekStartsOn: WeekStart,
): Promise<GoalView[]> {
  const goals = (await listGoals(userId, timeZone, { archived: false })).filter(
    (goal) =>
      goal.definition.metric !== "MANUAL" &&
      (goal.habitIds.includes(habit.id) || (goal.allHabits && !habit.definition.archived)),
  );
  if (goals.length === 0) return [];
  const earliest = goals
    .map((goal) => goal.definition.startDate)
    .reduce((first, date) => (date < first ? date : first));
  const histories = await loadHistories(userId, timeZone, earliest);
  return buildGoalViews(goals, histories, now, weekStartsOn);
}

export default function HabitPage({ params }: PageProps<"/app/habits/[id]">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <HabitDetail params={params} />
    </Suspense>
  );
}

async function HabitDetail({ params }: Pick<PageProps<"/app/habits/[id]">, "params">) {
  const user = await requireUser();
  const id = habitIdSchema.safeParse((await params).id);
  const habit = id.success ? await getHabit(user.id, id.data) : null;
  if (!habit) notFound();

  const timeZone = resolveTimeZone(user.timezone);
  const now = getUserNow(user.timezone);
  const { weekStartsOn } = user;
  const [checkIns, goals, timerStartedAt] = await Promise.all([
    listHabitCheckIns(user.id, habit.id, timeZone),
    loadLinkedGoals(user.id, habit, timeZone, now, weekStartsOn),
    getTimerStart(user.id, habit.id),
  ]);

  const { definition } = habit;
  const history = { definition, checkIns };
  const stats = summarizeHabit(definition, checkIns, now, weekStartsOn, HISTORY_WEEKS);
  const [today] = deriveCellStates(
    definition,
    checkIns,
    { from: now.date, to: now.date },
    now,
    weekStartsOn,
  );
  const periods = getPeriods(now.date, weekStartsOn).map(({ label, range }) => ({
    label,
    performance: summarizePerformance(history, range, now, weekStartsOn),
  }));

  const rule = resolveRule(definition, now.date);
  const summary = [
    describeSchedule(rule.schedule, weekStartsOn),
    describeWindow(rule.window),
    describeAmount(definition.measurement, rule.target, habit.unitLabel),
  ].filter(Boolean);
  const status = describeStatus(definition, now.date);
  const unit = definition.measurement === "COUNT" ? (habit.unitLabel ?? "") : "";

  return (
    <div data-habit-color={habit.color} className="flex flex-col gap-6">
      <div className="flex flex-col gap-4">
        <Link
          href="/app/habits"
          className="text-muted-foreground hover:text-foreground flex w-fit items-center gap-1.5 text-sm"
        >
          <ArrowLeft className="size-4" aria-hidden />
          All habits
        </Link>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex min-w-0 items-center gap-4">
            <span
              aria-hidden
              className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-(--habit)/12 text-3xl leading-none"
            >
              {habit.icon ?? <span className="size-4 rounded-full bg-(--habit)" />}
            </span>
            <div className="flex min-w-0 flex-col gap-1">
              <h1 className="flex flex-wrap items-center gap-x-3 gap-y-1 text-2xl font-semibold tracking-tight sm:text-[1.75rem] sm:leading-9">
                <span className="truncate">{habit.name}</span>
                {status && <Badge variant="secondary">{status}</Badge>}
              </h1>
              <p className="text-muted-foreground text-[0.9375rem]">{summary.join(" · ")}</p>
              {habit.description && (
                <p className="max-w-prose text-[0.9375rem]">{habit.description}</p>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2">
            {!definition.archived && (
              <Button asChild variant="outline">
                <Link href={`/app/habits/${habit.id}/edit`}>
                  <Pencil data-icon="inline-start" />
                  Edit
                </Link>
              </Button>
            )}
            <HabitActions
              id={habit.id}
              name={habit.name}
              archived={definition.archived}
              paused={isPausedOn(definition, now.date)}
              afterDeleteHref="/app/habits"
              triggerVariant="outline"
            />
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {today && (
          <TodayCheckIn
            habitId={habit.id}
            name={habit.name}
            date={now.date}
            measurement={definition.measurement}
            value={today.value}
            target={today.target}
            step={habit.incrementStep}
            unit={unit}
            statusLabel={STATUS_LABELS[today.status]}
            denial={today.write.allowed ? null : describeDenial(today.write.reason)}
            timerStartedAt={timerStartedAt}
          />
        )}
        <div className="lg:col-span-2">
          <StatTiles
            stats={stats}
            measurement={definition.measurement}
            unitLabel={habit.unitLabel}
          />
        </div>
      </div>

      <section
        aria-label="Progress by period"
        className="bg-border grid gap-px overflow-hidden rounded-xl border sm:grid-cols-3"
      >
        {periods.map(({ label, performance }) => (
          <div key={label} className="bg-background flex flex-col gap-2.5 p-5">
            <div className="flex items-baseline justify-between gap-3">
              <span className="text-muted-foreground text-sm">{label}</span>
              <span className="text-xl font-semibold tabular-nums">
                {formatRate(performance.completionRate)}
              </span>
            </div>
            <Meter value={performance.completionRate ?? 0} className="text-(--habit)" />
            <span className="text-muted-foreground text-sm">
              {performance.settled === 0
                ? "Nothing due yet"
                : `${performance.complete} of ${pluralize(performance.settled, stats.streaks.unit)} done`}
            </span>
          </div>
        ))}
      </section>

      <section
        aria-labelledby="history-heading"
        className="flex flex-col gap-4 rounded-xl border p-5"
      >
        <div className="flex flex-col gap-0.5">
          <h2 id="history-heading" className="text-base font-semibold">
            History
          </h2>
          <p className="text-muted-foreground text-sm">
            Every day of the last year. Hover a square for the date.
          </p>
        </div>
        <HistoryCalendar calendar={stats.calendar} color={habit.color} />
      </section>

      <div className="grid gap-6 lg:grid-cols-3">
        <section
          aria-labelledby="weekly-heading"
          className="flex flex-col gap-4 rounded-xl border p-5 lg:col-span-2"
        >
          <div className="flex flex-col gap-0.5">
            <h2 id="weekly-heading" className="text-base font-semibold">
              Week by week
            </h2>
            <p className="text-muted-foreground text-sm">
              The share of what was due each week that got done.
            </p>
          </div>
          <WeeklyChart points={stats.weeks.slice(-CHART_WEEKS).map(toWeeklyPoint)} />
        </section>

        <section
          aria-labelledby="goals-heading"
          className="flex flex-col gap-4 rounded-xl border p-5"
        >
          <div className="flex items-baseline justify-between gap-3">
            <h2 id="goals-heading" className="text-base font-semibold">
              Goals
            </h2>
            <Link
              href={`/app/goals/new?habit=${habit.id}`}
              className="text-sm font-medium underline underline-offset-4"
            >
              New goal
            </Link>
          </div>
          {goals.length === 0 ? (
            <p className="text-muted-foreground text-sm">
              No goal counts this habit yet. Set one to aim at a number or a deadline.
            </p>
          ) : (
            <div className="flex flex-col gap-3">
              {goals.map((view) => (
                <GoalMini key={view.goal.id} view={view} />
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
