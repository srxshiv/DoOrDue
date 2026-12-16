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

/** The detail is kept for hovering: the tile itself shows only the number. */
function Tile({ label, value, detail }: TileProps) {
  return (
    <div title={detail} className="flex flex-col gap-2">
      <dt className="text-muted-foreground text-sm">{label}</dt>
      <dd className="flex items-center gap-2 text-2xl leading-none font-semibold tracking-tight tabular-nums">
        {value}
      </dd>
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
    <dl className="surface grid h-full grid-cols-2 content-center gap-x-6 gap-y-10 p-5 sm:p-8">
      <Tile
        label="Streak"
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
        label="Best"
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
        <Tile label="Total" value={formatNumber(daysCheckedIn)} detail="Since the habit began" />
      ) : (
        <Tile
          label="Total"
          value={formatTotal(total, measurement, unitLabel)}
          detail={`Across ${pluralize(daysCheckedIn, "day")}`}
        />
      )}
    </dl>
  );
}
