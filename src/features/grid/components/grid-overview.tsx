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
    <div className={cn("bg-background flex flex-col gap-2 p-4 lg:px-6 lg:py-5", className)}>
      <span className="text-muted-foreground text-sm">{label}</span>
      {children}
    </div>
  );
}

function describeToday({ done, expected }: Tally): { headline: string; detail: string } {
  if (expected === 0) return { headline: "Nothing due", detail: "A free day. Enjoy it." };
  if (done >= expected) return { headline: "All done", detail: `${done} of ${expected} for today` };
  const left = expected - done;
  return { headline: `${done} of ${expected} done`, detail: `${left} still to do today` };
}

function WeekBars({ days }: { days: readonly OverviewDay[] }) {
  return (
    <div aria-hidden className="flex h-12 items-end gap-1.5">
      {days.map((day) => (
        <div key={day.date} className="flex flex-1 flex-col items-center gap-1">
          <div className="bg-brand/15 relative h-8 w-full max-w-5 overflow-hidden rounded-sm">
            {day.share !== null && (
              <div
                className="bg-brand absolute inset-x-0 bottom-0 rounded-sm transition-[height] duration-300"
                style={{ height: `${day.share * 100}%` }}
              />
            )}
          </div>
          <span
            className={cn(
              "text-[0.625rem] leading-none",
              day.isToday ? "text-foreground font-semibold" : "text-muted-foreground",
            )}
          >
            {WEEKDAY_INITIALS[getWeekday(day.date)]}
          </span>
        </div>
      ))}
    </div>
  );
}

/** The strip above the grid: today at a glance, then the streak, the week, the month and goals. */
export function GridOverview({ data, liveToday, goals, monthName }: GridOverviewProps) {
  const today = liveToday ?? data.today;
  const { headline, detail } = describeToday(today);
  const allDone = today.expected > 0 && today.done >= today.expected;
  const { streak, week, month } = data;

  return (
    <section
      aria-label="Overview"
      className="bg-border grid grid-cols-2 gap-px overflow-hidden rounded-xl border lg:grid-cols-[1.5fr_1fr_1.3fr_1fr_1fr]"
    >
      <div className="bg-background col-span-2 flex items-center gap-4 p-4 lg:col-span-1 lg:px-6 lg:py-5">
        <ProgressRing
          value={today.expected === 0 ? 0 : today.done / today.expected}
          size={72}
          stroke={8}
          label={`Today: ${detail}`}
        >
          {allDone ? (
            <Check className="text-brand size-7" strokeWidth={3} aria-hidden />
          ) : (
            <span className="text-lg font-semibold tabular-nums">
              {today.done}
              <span className="text-muted-foreground text-sm font-normal">/{today.expected}</span>
            </span>
          )}
        </ProgressRing>
        <div className="flex min-w-0 flex-col gap-0.5">
          <span className="text-muted-foreground text-sm">Today</span>
          <span className="text-2xl leading-tight font-semibold tracking-tight">{headline}</span>
          <span className="text-muted-foreground text-sm">{detail}</span>
        </div>
      </div>

      <Block label="Perfect-day streak">
        <span className="flex items-center gap-2 text-2xl leading-tight font-semibold tracking-tight tabular-nums">
          <Flame
            className={cn("size-5", streak.current > 0 ? "text-brand" : "text-muted-foreground/50")}
            aria-hidden
          />
          {pluralize(streak.current, "day")}
        </span>
        <span className="text-muted-foreground text-sm">
          Best so far: {pluralize(streak.best, "day")}
        </span>
      </Block>

      <Block label="This week">
        <div className="flex flex-col gap-3 xl:flex-row xl:items-end xl:justify-between xl:gap-4">
          <div className="flex flex-col gap-0.5">
            <span className="text-2xl leading-tight font-semibold tracking-tight tabular-nums">
              {formatRate(week.rate)}
            </span>
            <span className="text-muted-foreground text-sm">
              {week.settled === 0 ? "Nothing due yet" : `${week.done} of ${week.settled} check-ins`}
            </span>
          </div>
          <div className="w-full max-w-36 shrink-0 xl:w-32">
            <WeekBars days={week.days} />
          </div>
        </div>
      </Block>

      <Block label={monthName}>
        <span className="text-2xl leading-tight font-semibold tracking-tight tabular-nums">
          {formatRate(month.rate)}
        </span>
        <Meter value={month.rate ?? 0} />
        <span className="text-muted-foreground text-sm">
          {month.settled === 0 ? "Nothing due yet" : `${month.done} of ${month.settled} check-ins`}
        </span>
      </Block>

      <Block label="Goals">
        {goals.active === 0 ? (
          <>
            <span className="text-2xl leading-tight font-semibold tracking-tight">None yet</span>
            <Link
              href="/app/goals/new"
              className="text-foreground text-sm font-medium underline underline-offset-4"
            >
              Set a goal
            </Link>
          </>
        ) : (
          <>
            <span className="text-2xl leading-tight font-semibold tracking-tight tabular-nums">
              {goals.onTrack} of {goals.active}
              <span className="text-muted-foreground text-base font-normal"> on track</span>
            </span>
            <Link href="/app/goals" className="text-sm font-medium underline underline-offset-4">
              {goals.atRisk > 0 ? `${pluralize(goals.atRisk, "goal")} at risk` : "View goals"}
            </Link>
          </>
        )}
      </Block>
    </section>
  );
}
