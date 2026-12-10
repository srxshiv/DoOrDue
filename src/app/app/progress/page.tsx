import {
  CalendarDays,
  ChartColumn,
  Sparkles,
  TrendingDown,
  TrendingUp,
  TriangleAlert,
  Trophy,
  type LucideIcon,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
import { SegmentedLinks } from "@/components/segmented-links";
import { DashboardSkeleton } from "@/components/skeletons";
import { Button } from "@/components/ui/button";
import { requireUser } from "@/features/auth/session";
import { listGoals } from "@/features/goals/data";
import { buildGoalViews } from "@/features/goals/view";
import { formatLongDate, formatMonthName, formatShortDate } from "@/features/grid/grid-range";
import { deriveCellStates, type CellStatus } from "@/features/habits/rules/cell-state";
import type { LocalDateTime } from "@/features/habits/rules/clock";
import {
  addDays,
  addMonths,
  diffDays,
  endOfMonth,
  endOfWeek,
  getDateParts,
  minDate,
  startOfMonth,
  startOfWeek,
  type DateRange,
  type LocalDate,
  type Weekday,
  type WeekStart,
} from "@/features/habits/rules/local-date";
import { ActivityHeatmap } from "@/features/progress/components/activity-heatmap";
import {
  DayCalendar,
  type CalendarDay,
  type CalendarItem,
} from "@/features/progress/components/day-calendar";
import {
  describeAttention,
  PerformanceTable,
  type PerformanceRow,
} from "@/features/progress/components/performance-table";
import { ProgressControls } from "@/features/progress/components/progress-controls";
import { TrendChart, type TrendChartPoint } from "@/features/progress/components/trend-chart";
import { loadHistories, type HabitHistoryRecord } from "@/features/progress/data";
import {
  bucketDays,
  countPerfectDayStreaks,
  summarizeDays,
  summarizeWeekdays,
  totalDays,
  type Granularity,
  type TrendPoint,
} from "@/features/progress/day-summary";
import { compareRates, pickBestWeekday, rankByConsistency } from "@/features/progress/insights";
import { summarizePerformance } from "@/features/progress/performance";
import {
  buildProgressHref,
  describePreviousPeriod,
  getPreviousRange,
  parseProgressQuery,
  pickGranularity,
  resolvePeriodRange,
  type ProgressQuery,
} from "@/features/progress/period";
import { formatDuration, formatRate, pluralize } from "@/lib/format";
import { getUserNow, resolveTimeZone } from "@/lib/user-clock";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Progress" };

const HEATMAP_WEEKS = 53;
const WEEKDAY_NAMES = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];
const DUE_STATUSES: ReadonlySet<CellStatus> = new Set(["done", "late", "partial", "missed", "due"]);

type Context = {
  query: ProgressQuery;
  range: DateRange;
  histories: readonly HabitHistoryRecord[];
  now: LocalDateTime;
  weekStartsOn: WeekStart;
};

export default function ProgressPage({ searchParams }: PageProps<"/app/progress">) {
  return (
    <>
      <PageHeader
        title="Progress"
        description="How consistent you have been across every habit, over any stretch of time."
      />
      <Suspense fallback={<DashboardSkeleton />}>
        <Progress searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Progress({ searchParams }: Pick<PageProps<"/app/progress">, "searchParams">) {
  const user = await requireUser();
  const query = parseProgressQuery(await searchParams);
  const timeZone = resolveTimeZone(user.timezone);
  const now = getUserNow(user.timezone);
  const { weekStartsOn } = user;

  const all = await loadHistories(user.id, timeZone);
  const histories = all.filter((history) => !history.definition.archived);
  if (histories.length === 0) {
    return (
      <EmptyState
        icon={ChartColumn}
        title="Nothing to chart yet"
        description="Create a habit and check in for a few days. Trends, streaks and patterns show up here."
      >
        <Button asChild size="lg">
          <Link href="/app/habits/new">Create a habit</Link>
        </Button>
      </EmptyState>
    );
  }

  const earliest = histories
    .map((history) => history.definition.startDate)
    .reduce((first, date) => (date < first ? date : first));
  const range = resolvePeriodRange(query, now.date, weekStartsOn, earliest);
  const context: Context = { query, range, histories, now, weekStartsOn };

  return (
    <>
      <ProgressControls query={query} range={range} today={now.date} />
      {query.tab === "overview" && <Overview {...context} />}
      {query.tab === "activity" && <Activity {...context} />}
      {query.tab === "habits" && (
        <Habits {...context} userId={user.id} timeZone={timeZone} all={all} />
      )}
    </>
  );
}

function Panel({
  title,
  description,
  action,
  className,
  children,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section className={cn("flex flex-col gap-4 rounded-xl border p-5", className)}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex flex-col gap-0.5">
          <h2 className="text-base font-semibold">{title}</h2>
          {description && <p className="text-muted-foreground text-sm">{description}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

function toChartPoint(
  point: TrendPoint,
  granularity: Granularity,
  manyYears: boolean,
): TrendChartPoint {
  const { year } = getDateParts(point.start);
  const monthName = formatMonthName(point.start);
  const label =
    granularity === "month"
      ? `${monthName.slice(0, 3)}${manyYears ? ` ${String(year).slice(2)}` : ""}`
      : formatShortDate(point.start);
  const title =
    granularity === "day"
      ? formatLongDate(point.start)
      : granularity === "week"
        ? `${formatShortDate(point.start)} – ${formatShortDate(point.end)}`
        : `${monthName} ${year}`;
  return {
    start: point.start,
    label,
    title,
    percent: point.rate === null ? null : Math.round(point.rate * 100),
    done: point.done,
    settled: point.settled,
  };
}

type Insight = { icon: LucideIcon; tone: string; title: string; detail: string; href?: string };

function Overview({ query, range, histories, now, weekStartsOn }: Context) {
  const days = summarizeDays(histories, range, now, weekStartsOn);
  const totals = totalDays(days);
  const previousRange = getPreviousRange(query.period, range);
  const previous = previousRange
    ? totalDays(summarizeDays(histories, previousRange, now, weekStartsOn))
    : null;
  const delta = compareRates(totals.rate, previous?.rate ?? null);
  const streak = countPerfectDayStreaks(days);

  const length = diffDays(range.from, range.to) + 1;
  const granularity = query.by ?? pickGranularity(range);
  const manyYears = getDateParts(range.from).year !== getDateParts(range.to).year;
  const points = bucketDays(
    days.filter((day) => day.date <= now.date),
    granularity,
    weekStartsOn,
  ).map((point) => toChartPoint(point, granularity, manyYears));
  const groupings: { value: Granularity; label: string; fits: boolean }[] = [
    { value: "day", label: "Daily", fits: length <= 92 },
    { value: "week", label: "Weekly", fits: length >= 14 },
    { value: "month", label: "Monthly", fits: length >= 60 },
  ];

  const performances = histories.map((history) => ({
    habit: history.habit,
    ...summarizePerformance(history, range, now, weekStartsOn),
  }));
  const { most, least } = rankByConsistency(performances);
  const bestWeekday = pickBestWeekday(summarizeWeekdays(days));
  const slipping = performances.filter((performance) => performance.attention !== null);

  const insights: Insight[] = [];
  if (delta !== null) {
    const versus = describePreviousPeriod(query.period);
    insights.push({
      icon: delta < 0 ? TrendingDown : TrendingUp,
      tone: delta < 0 ? "text-warn" : "text-brand",
      title:
        delta === 0
          ? `Level with ${versus}`
          : `${delta > 0 ? "Up" : "Down"} ${pluralize(Math.abs(delta), "point")} on ${versus}`,
      detail: `${formatRate(totals.rate)} now, ${formatRate(previous?.rate ?? null)} then.`,
    });
  }
  if (most) {
    insights.push({
      icon: Trophy,
      tone: "text-brand",
      title: `Most consistent: ${most.habit.name}`,
      detail: `${formatRate(most.completionRate)} done, ${most.complete} of ${most.settled}.`,
      href: `/app/habits/${most.habit.id}`,
    });
  }
  if (least) {
    insights.push({
      icon: Sparkles,
      tone: "text-muted-foreground",
      title: `Most room to grow: ${least.habit.name}`,
      detail: `${formatRate(least.completionRate)} done, ${least.complete} of ${least.settled}.`,
      href: `/app/habits/${least.habit.id}`,
    });
  }
  if (bestWeekday) {
    insights.push({
      icon: CalendarDays,
      tone: "text-brand",
      title: `Your best day is ${WEEKDAY_NAMES[bestWeekday.weekday]}`,
      detail: `${formatRate(bestWeekday.rate)} of what was due on ${WEEKDAY_NAMES[bestWeekday.weekday]}s got done.`,
    });
  }
  for (const performance of slipping) {
    if (!performance.attention) continue;
    insights.push({
      icon: TriangleAlert,
      tone: "text-warn",
      title: `${performance.habit.name} is slipping`,
      detail: `${describeAttention(performance.attention)}.`,
      href: `/app/habits/${performance.habit.id}`,
    });
  }

  const figures = [
    {
      label: "Completion",
      value: formatRate(totals.rate),
      detail:
        totals.settled === 0
          ? "Nothing has been due yet"
          : `${totals.done} of ${totals.settled} check-ins done`,
    },
    {
      label: "Perfect days",
      value: String(totals.perfectDays),
      detail: `Of ${pluralize(totals.dueDays, "day")} with something due`,
    },
    {
      label: "Longest perfect run",
      value: pluralize(streak.best, "day"),
      detail: "Days in a row with everything done",
    },
    {
      label: "Missed",
      value: String(totals.missed),
      detail:
        totals.partial > 0
          ? `Plus ${totals.partial} left partly done`
          : "Check-ins that were due and not done",
    },
  ];

  return (
    <>
      <dl className="bg-border grid grid-cols-2 gap-px overflow-hidden rounded-xl border lg:grid-cols-4">
        {figures.map((figure) => (
          <div key={figure.label} className="bg-background flex flex-col gap-1 p-4 lg:px-6 lg:py-5">
            <dt className="text-muted-foreground text-sm">{figure.label}</dt>
            <dd className="text-2xl leading-tight font-semibold tracking-tight tabular-nums">
              {figure.value}
            </dd>
            <dd className="text-muted-foreground text-sm">{figure.detail}</dd>
          </div>
        ))}
      </dl>

      <div className="grid gap-6 lg:grid-cols-3">
        <Panel
          title="Completion over time"
          description="The share of due check-ins that got done."
          className="lg:col-span-2"
          action={
            <SegmentedLinks
              label="Group by"
              items={groupings
                .filter((grouping) => grouping.fits || grouping.value === granularity)
                .map((grouping) => ({
                  href: buildProgressHref({ ...query, by: grouping.value }),
                  label: grouping.label,
                  current: grouping.value === granularity,
                }))}
            />
          }
        >
          <TrendChart points={points} />
        </Panel>

        <Panel title="Insights" description="What the numbers say, in plain words.">
          {insights.length === 0 ? (
            <p className="text-muted-foreground text-sm">
              Not enough history in this period yet. Patterns start to show after a week or so of
              check-ins.
            </p>
          ) : (
            <ul className="flex flex-col gap-1">
              {insights.map((insight) => {
                const body = (
                  <>
                    <insight.icon
                      aria-hidden
                      className={cn("mt-0.5 size-4.5 shrink-0", insight.tone)}
                    />
                    <span className="flex flex-col gap-0.5">
                      <span className="text-[0.9375rem] font-medium">{insight.title}</span>
                      <span className="text-muted-foreground text-sm">{insight.detail}</span>
                    </span>
                  </>
                );
                return (
                  <li key={insight.title}>
                    {insight.href ? (
                      <Link
                        href={insight.href}
                        className="hover:bg-muted/60 -mx-2 flex gap-3 rounded-lg p-2"
                      >
                        {body}
                      </Link>
                    ) : (
                      <div className="-mx-2 flex gap-3 p-2">{body}</div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </Panel>
      </div>
    </>
  );
}

function describeAmount(history: HabitHistoryRecord, value: number, target: number): string {
  const { habit, definition } = history;
  if (definition.measurement === "BOOLEAN") return "";
  if (definition.measurement === "DURATION") {
    return `${formatDuration(value)} of ${formatDuration(target)}`;
  }
  return [`${value} of ${target}`, habit.unitLabel].filter(Boolean).join(" ");
}

/** The month around `focus`, as whole weeks, with each day's habits. */
function buildCalendar(
  histories: readonly HabitHistoryRecord[],
  focus: LocalDate,
  now: LocalDateTime,
  weekStartsOn: WeekStart,
): CalendarDay[][] {
  const month = { from: startOfMonth(focus), to: endOfMonth(focus) };
  const shown = {
    from: startOfWeek(month.from, weekStartsOn),
    to: endOfWeek(month.to, weekStartsOn),
  };
  const rows = histories.map((history) => ({
    history,
    cells: deriveCellStates(history.definition, history.checkIns, shown, now, weekStartsOn),
  }));
  const length = diffDays(shown.from, shown.to) + 1;
  const days: CalendarDay[] = Array.from({ length }, (_, index) => {
    const date = addDays(shown.from, index);
    const items: CalendarItem[] = [];
    let done = 0;
    let missed = 0;
    for (const { history, cells } of rows) {
      const cell = cells[index];
      if (!cell || !DUE_STATUSES.has(cell.status)) continue;
      if (cell.status === "done" || cell.status === "late") done += 1;
      if (cell.status === "missed") missed += 1;
      items.push({
        habitId: history.habit.id,
        name: history.habit.name,
        icon: history.habit.icon,
        color: history.habit.color,
        status: cell.status,
        amount: describeAmount(history, cell.value, cell.target),
        fraction: cell.target <= 0 ? 0 : cell.value / cell.target,
      });
    }
    return {
      date,
      dayOfMonth: getDateParts(date).day,
      inMonth: date >= month.from && date <= month.to,
      isToday: date === now.date,
      isFuture: date > now.date,
      expected: items.length,
      done,
      missed,
      items,
    };
  });
  const weeks: CalendarDay[][] = [];
  for (let index = 0; index < days.length; index += 7) weeks.push(days.slice(index, index + 7));
  return weeks;
}

function Activity({ query, range, histories, now, weekStartsOn }: Context) {
  const end = minDate(range.to, now.date);
  // A week or a month is too short for a heatmap to say much, so those show the year up to it.
  const wide = query.period === "year" || query.period === "all";
  const heatFrom = wide ? range.from : addDays(end, -7 * (HEATMAP_WEEKS - 1));
  const heatRange = {
    from: startOfWeek(heatFrom, weekStartsOn),
    to: endOfWeek(wide ? range.to : end, weekStartsOn),
  };
  const heatDays = summarizeDays(histories, heatRange, now, weekStartsOn);

  const focus = query.day !== null && query.day <= now.date ? query.day : end;
  const monthStart = startOfMonth(focus);
  const nextMonth = addMonths(monthStart, 1);
  const weekdays = Array.from(
    { length: 7 },
    (_, index) => WEEKDAY_NAMES[((index + weekStartsOn) % 7) as Weekday]?.slice(0, 3) ?? "",
  );

  return (
    <>
      <Panel
        title="Activity"
        description={
          wide
            ? "Every day in this period. Pick a square to open that day below."
            : `The year up to ${formatShortDate(end)}. Pick a square to open that day below.`
        }
      >
        <ActivityHeatmap
          days={heatDays}
          today={now.date}
          selected={query.day}
          dayHref={(date) => buildProgressHref({ ...query, day: date })}
        />
      </Panel>

      <Panel
        title="Calendar"
        description="Each day's check-ins: how many were due and how many got done."
      >
        <DayCalendar
          key={`${monthStart}:${query.day ?? ""}`}
          title={`${formatMonthName(monthStart)} ${getDateParts(monthStart).year}`}
          weekdays={weekdays}
          weeks={buildCalendar(histories, focus, now, weekStartsOn)}
          previousHref={buildProgressHref({ ...query, day: addMonths(monthStart, -1) })}
          nextHref={nextMonth <= now.date ? buildProgressHref({ ...query, day: nextMonth }) : null}
          initialSelected={query.day}
        />
      </Panel>
    </>
  );
}

async function Habits({
  range,
  histories,
  now,
  weekStartsOn,
  userId,
  timeZone,
  all,
}: Context & { userId: string; timeZone: string; all: readonly HabitHistoryRecord[] }) {
  const goals = buildGoalViews(
    await listGoals(userId, timeZone, { archived: false }),
    all,
    now,
    weekStartsOn,
  ).filter((view) => view.progress.status === "on_track" || view.progress.status === "at_risk");

  const rows: PerformanceRow[] = histories.map((history) => {
    const feeding = goals.filter((view) =>
      view.habits.some((habit) => habit.id === history.habit.id),
    );
    return {
      habit: history.habit,
      performance: summarizePerformance(history, range, now, weekStartsOn),
      goals: {
        active: feeding.length,
        atRisk: feeding.filter((view) => view.progress.status === "at_risk").length,
      },
    };
  });

  return (
    <div className="flex flex-col gap-3">
      <PerformanceTable rows={rows} />
      <p className="text-muted-foreground text-sm">
        Completion, completions and logged amounts cover the chosen period. Streaks run over each
        habit&apos;s whole life.
      </p>
    </div>
  );
}
