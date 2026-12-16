import { Check, Flame } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { Meter } from "@/components/meter";
import { ProgressRing } from "@/components/progress-ring";
import type { GridOverviewData, OverviewDay } from "@/features/grid/overview";
import type { Tally } from "@/features/grid/tally";
import { getWeekday } from "@/features/habits/rules/local-date";
import { formatRate, pluralize } from "@/lib/format";
import { cn } from "@/lib/utils";

export type GoalCounts = { active: number; onTrack: number; atRisk: number };

type GridOverviewProps = {
  data: GridOverviewData;
  /** Today's count from the grid itself, when today is on screen: it moves the instant a cell is ticked. */
  liveToday: Tally | null;
  goals: GoalCounts;
  monthName: string;
};

const WEEKDAY_INITIALS = ["S", "M", "T", "W", "T", "F", "S"];

function Block({
  label,
  children,
  className,
}: {
  label: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex min-w-0 flex-col gap-1.5", className)}>
      <span className="text-muted-foreground text-sm">{label}</span>
      {children}
    </div>
  );
}

const VALUE = "text-2xl leading-none font-semibold tracking-tight tabular-nums";

function describeToday({ done, expected }: Tally): string {
  if (expected === 0) return "Free day";
  if (done >= expected) return "All done";
  return `${done} of ${expected}`;
}

function WeekBars({ days }: { days: readonly OverviewDay[] }) {
  return (
    <div aria-hidden className="flex h-7 items-end gap-1">
      {days.map((day) => (
        <div
          key={day.date}
          title={WEEKDAY_INITIALS[getWeekday(day.date)]}
          className={cn(
            "bg-brand/20 relative h-full w-2.5 overflow-hidden rounded-full",
            day.isToday && "ring-brand/40 ring-1",
          )}
        >
          {day.share !== null && (
            <div
              className="bg-brand absolute inset-x-0 bottom-0 rounded-full transition-[height] duration-300"
              style={{ height: `${day.share * 100}%` }}
            />
          )}
        </div>
      ))}
    </div>
  );
}

/** The strip above the grid: today at a glance, then the streak, the week, the month and goals. */
export function GridOverview({ data, liveToday, goals, monthName }: GridOverviewProps) {
  const today = liveToday ?? data.today;
  const headline = describeToday(today);
  const allDone = today.expected > 0 && today.done >= today.expected;
  const { streak, week, month } = data;

  return (
    <section
      aria-label="Overview"
      className="surface grid grid-cols-2 gap-x-6 gap-y-6 p-5 sm:grid-cols-3 lg:grid-cols-[1.4fr_1fr_1fr_1fr_1fr] lg:items-center lg:px-7"
    >
      <div className="col-span-2 flex items-center gap-4 sm:col-span-3 lg:col-span-1">
        <ProgressRing
          value={today.expected === 0 ? 0 : today.done / today.expected}
          size={60}
          stroke={7}
          label={`Today: ${today.done} of ${today.expected} done`}
        >
          {allDone ? (
            <Check className="text-brand size-6" strokeWidth={3} aria-hidden />
          ) : (
            <span className="text-sm font-semibold tabular-nums">
              {today.expected === 0 ? "–" : `${Math.round((today.done / today.expected) * 100)}%`}
            </span>
          )}
        </ProgressRing>
        <Block label="Today">
          <span className={VALUE}>{headline}</span>
        </Block>
      </div>

      <Block label="Streak">
        <span className={cn(VALUE, "flex items-center gap-1.5")}>
          <Flame
            className={cn("size-5", streak.current > 0 ? "text-brand" : "text-muted-foreground/40")}
            aria-hidden
          />
          {pluralize(streak.current, "day")}
        </span>
      </Block>

      <Block label="This week">
        <div className="flex items-end gap-4">
          <span className={VALUE}>{formatRate(week.rate)}</span>
          <WeekBars days={week.days} />
        </div>
      </Block>

      <Block label={monthName}>
        <span className={VALUE}>{formatRate(month.rate)}</span>
        <Meter value={month.rate ?? 0} className="mt-1 h-1.5 max-w-32" />
      </Block>

      <Block label="Goals">
        {goals.active === 0 ? (
          <Link href="/app/goals/new" className="text-lg leading-none font-medium hover:underline">
            Set one
          </Link>
        ) : (
          <Link href="/app/goals" className={cn(VALUE, "hover:underline")}>
            {goals.onTrack}/{goals.active}
            <span className="text-muted-foreground text-sm font-normal"> on track</span>
          </Link>
        )}
      </Block>
    </section>
  );
}
