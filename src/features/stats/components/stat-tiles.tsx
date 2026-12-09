import { Flame, Trophy } from "lucide-react";
import type { ReactNode } from "react";
import type { Measurement } from "@/features/habits/rules/types";
import type { HabitStats } from "@/features/stats/habit-stats";
import { formatDuration, formatNumber, formatRate, pluralize } from "@/lib/format";
import { cn } from "@/lib/utils";

type StatTilesProps = {
  stats: HabitStats;
  measurement: Measurement;
  unitLabel: string | null;
};

function formatTotal(total: number, measurement: Measurement, unitLabel: string | null): string {
  if (measurement === "DURATION") return formatDuration(total);
  return unitLabel ? `${formatNumber(total)} ${unitLabel}` : formatNumber(total);
}

type TileProps = { label: string; value: ReactNode; detail: string };

function Tile({ label, value, detail }: TileProps) {
  return (
    <div className="bg-background flex flex-col gap-1.5 p-5">
      <dt className="text-muted-foreground text-sm">{label}</dt>
      <dd className="flex items-center gap-2 text-2xl leading-tight font-semibold tracking-tight tabular-nums">
        {value}
      </dd>
      <dd className="text-muted-foreground text-sm">{detail}</dd>
    </div>
  );
}

/** A habit's lifetime numbers. Expects `--habit` to be set by an ancestor. */
export function StatTiles({ stats, measurement, unitLabel }: StatTilesProps) {
  const { streaks, completionRate, consistency, daysCheckedIn, total } = stats;
  const rateDetail =
    completionRate === null
      ? "Nothing has been due yet"
      : measurement === "BOOLEAN"
        ? `Of the ${streaks.unit === "week" ? "weeks" : "days"} it was due`
        : `Consistency ${consistency ?? 0}, counting partly done days`;

  return (
    <dl className="bg-border grid h-full grid-cols-2 gap-px overflow-hidden rounded-xl border xl:grid-cols-4">
      <Tile
        label="Current streak"
        value={
          <>
            <Flame
              aria-hidden
              className={cn(
                "size-5",
                streaks.current > 0 ? "text-(--habit)" : "text-muted-foreground/40",
              )}
            />
            {pluralize(streaks.current, streaks.unit)}
          </>
        }
        detail={
          streaks.current > 0 && streaks.current === streaks.best
            ? "Your best yet"
            : "In a row, up to today"
        }
      />
      <Tile
        label="Longest streak"
        value={
          <>
            <Trophy aria-hidden className="text-muted-foreground/60 size-5" />
            {pluralize(streaks.best, streaks.unit)}
          </>
        }
        detail="Your record so far"
      />
      <Tile label="Completion" value={formatRate(completionRate)} detail={rateDetail} />
      {measurement === "BOOLEAN" ? (
        <Tile
          label="Total completions"
          value={formatNumber(daysCheckedIn)}
          detail="Since the habit began"
        />
      ) : (
        <Tile
          label="Total logged"
          value={formatTotal(total, measurement, unitLabel)}
          detail={`Across ${pluralize(daysCheckedIn, "day")}`}
        />
      )}
    </dl>
  );
}
