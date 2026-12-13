import { Flame, TriangleAlert } from "lucide-react";
import Link from "next/link";
import { Meter } from "@/components/meter";
import type { HabitRecord } from "@/features/habits/data";
import type { AttentionReason, HabitPerformance } from "@/features/progress/performance";
import { formatDuration, formatNumber, formatRate, pluralize } from "@/lib/format";
import { cn } from "@/lib/utils";

export type PerformanceRow = {
  habit: HabitRecord;
  performance: HabitPerformance;
  /** Goals this habit feeds that are being worked on, and how many of those are behind. */
  goals: { active: number; atRisk: number };
};

export function describeAttention(reason: AttentionReason): string {
  if (reason.kind === "missed_run") {
    return `Missed the last ${pluralize(reason.missed, reason.unit)} it was due`;
  }
  return `Down from ${formatRate(reason.from)} to ${formatRate(reason.to)} over the last two weeks`;
}

function formatLogged({ habit, performance }: PerformanceRow): string {
  const { measurement } = habit.definition;
  if (measurement === "BOOLEAN") return "–";
  if (measurement === "DURATION") return formatDuration(performance.total);
  return [formatNumber(performance.total), habit.unitLabel].filter(Boolean).join(" ");
}

/** One row per habit for the chosen period. Streaks are lifetime figures. */
export function PerformanceTable({ rows }: { rows: readonly PerformanceRow[] }) {
  return (
    <div className="surface overflow-x-auto">
      <table className="w-full min-w-[56rem] text-sm">
        <thead>
          <tr className="text-muted-foreground border-border/60 border-b text-left text-xs">
            <th scope="col" className="px-5 py-3 font-medium">
              Habit
            </th>
            <th scope="col" className="w-56 px-4 py-3 font-medium">
              Completion
            </th>
            <th scope="col" className="px-4 py-3 text-right font-medium">
              Streak
            </th>
            <th scope="col" className="px-4 py-3 text-right font-medium">
              Longest
            </th>
            <th scope="col" className="px-4 py-3 text-right font-medium">
              Completions
            </th>
            <th scope="col" className="px-4 py-3 text-right font-medium">
              Logged
            </th>
            <th scope="col" className="px-5 py-3 text-right font-medium">
              Goals
            </th>
          </tr>
        </thead>
        <tbody className="divide-border/60 divide-y">
          {rows.map((row) => {
            const { habit, performance, goals } = row;
            const { streaks } = performance;
            return (
              <tr
                key={habit.id}
                data-habit-color={habit.color}
                className="hover:bg-muted/40 transition-colors"
              >
                <th scope="row" className="px-5 py-3.5 text-left font-normal">
                  <div className="flex items-center gap-3">
                    <span
                      aria-hidden
                      className="flex size-9 shrink-0 items-center justify-center rounded-full bg-(--habit)/12 text-lg leading-none"
                    >
                      {habit.icon ?? <span className="size-2.5 rounded-full bg-(--habit)" />}
                    </span>
                    <div className="flex min-w-0 flex-col gap-0.5">
                      <Link
                        href={`/app/habits/${habit.id}`}
                        className="truncate text-[0.9375rem] font-medium underline-offset-4 hover:underline"
                      >
                        {habit.name}
                      </Link>
                      {performance.attention && (
                        <span className="text-muted-foreground flex items-center gap-1.5 text-xs">
                          <TriangleAlert aria-hidden className="text-warn size-3.5 shrink-0" />
                          {describeAttention(performance.attention)}
                        </span>
                      )}
                    </div>
                  </div>
                </th>
                <td className="px-4 py-3.5">
                  <div className="flex items-center gap-3">
                    <Meter
                      value={performance.completionRate ?? 0}
                      className="text-(--habit)"
                      label={`${formatRate(performance.completionRate)} complete`}
                    />
                    <span className="w-24 shrink-0 tabular-nums">
                      <span className="font-semibold">
                        {formatRate(performance.completionRate)}
                      </span>
                      {performance.settled > 0 && (
                        <span className="text-muted-foreground text-xs">
                          {" "}
                          {performance.complete}/{performance.settled}
                        </span>
                      )}
                    </span>
                  </div>
                </td>
                <td className="px-4 py-3.5 text-right tabular-nums">
                  <span className="inline-flex items-center gap-1.5">
                    <Flame
                      aria-hidden
                      className={cn(
                        "size-4",
                        streaks.current > 0 ? "text-(--habit)" : "text-muted-foreground/40",
                      )}
                    />
                    {pluralize(streaks.current, streaks.unit)}
                  </span>
                </td>
                <td className="px-4 py-3.5 text-right tabular-nums">
                  {pluralize(streaks.best, streaks.unit)}
                </td>
                <td className="px-4 py-3.5 text-right tabular-nums">
                  {formatNumber(performance.completions)}
                </td>
                <td className="px-4 py-3.5 text-right tabular-nums">{formatLogged(row)}</td>
                <td className="px-5 py-3.5 text-right">
                  {goals.active === 0 ? (
                    <span className="text-muted-foreground">–</span>
                  ) : (
                    <Link href="/app/goals" className="underline underline-offset-4">
                      {goals.atRisk > 0
                        ? `${goals.atRisk} of ${goals.active} at risk`
                        : `${pluralize(goals.active, "goal")} on track`}
                    </Link>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
