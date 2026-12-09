import Link from "next/link";
import { Meter } from "@/components/meter";
import { ProgressRing } from "@/components/progress-ring";
import { GoalActions } from "@/features/goals/components/goal-actions";
import { GOAL_STATUS_TONES, GoalStatusBadge } from "@/features/goals/components/goal-status-badge";
import { ManualProgress } from "@/features/goals/components/manual-progress";
import { describePace, describeTimeLeft } from "@/features/goals/describe";
import {
  formatGoalAmount,
  getGoalUnit,
  isDurationGoal,
  type GoalView,
} from "@/features/goals/view";
import { formatShortDate } from "@/features/grid/grid-range";
import { formatNumber } from "@/lib/format";
import { cn } from "@/lib/utils";

/** Where a marker sits on the bar: the pace for an amount to reach, the line to clear for a percentage. */
function getMarker(view: GoalView): { at: number | null; label: string } {
  const { progress, goal } = view;
  if (goal.definition.metric === "CONSISTENCY") {
    return { at: progress.target / 100, label: `The line to clear: ${progress.target}%` };
  }
  if (progress.expected === null || progress.target <= 0) return { at: null, label: "" };
  return {
    at: progress.expected / progress.target,
    label: `A steady pace would be at ${formatGoalAmount(Math.floor(progress.expected), view)} today`,
  };
}

export function GoalCard({ view }: { view: GoalView }) {
  const { goal, progress, habits } = view;
  const { definition } = goal;
  const tone = GOAL_STATUS_TONES[progress.status];
  const consistency = definition.metric === "CONSISTENCY";
  const marker = getMarker(view);
  const pace = describePace(view);
  const barValue = consistency ? progress.value / 100 : progress.fraction;
  const percent = consistency ? progress.value : Math.round(progress.fraction * 100);
  const live = progress.status === "on_track" || progress.status === "at_risk";
  // "7 of 20 workouts" reads better than naming the unit twice.
  const plainNumber = !consistency && !isDurationGoal(view);

  return (
    <article
      aria-label={goal.name}
      className={cn("flex flex-col gap-5 rounded-xl border p-5", goal.archived && "opacity-80")}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1">
          <h3 className="text-lg leading-snug font-semibold">{goal.name}</h3>
          {goal.description && <p className="text-muted-foreground text-sm">{goal.description}</p>}
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <GoalStatusBadge status={progress.status} />
          <GoalActions
            id={goal.id}
            name={goal.name}
            status={progress.status}
            paused={definition.paused}
            markedComplete={definition.markedComplete}
            archived={goal.archived}
          />
        </div>
      </div>

      <div className="flex items-center gap-5">
        <ProgressRing
          value={barValue}
          size={88}
          stroke={9}
          className={tone.meter}
          label={`${percent}% ${consistency ? "consistent" : "of the way"}`}
        >
          <span className="text-xl font-semibold tabular-nums">
            {percent}
            <span className="text-muted-foreground text-sm font-normal">%</span>
          </span>
        </ProgressRing>
        <div className="flex min-w-0 flex-col gap-1">
          <p className="text-2xl leading-tight font-semibold tracking-tight tabular-nums">
            {plainNumber ? formatNumber(progress.value) : formatGoalAmount(progress.value, view)}
            <span className="text-muted-foreground text-base font-normal">
              {" "}
              of {formatGoalAmount(progress.target, view)}
            </span>
          </p>
          <p className="text-muted-foreground text-sm">
            {progress.remaining === 0
              ? consistency
                ? "Above the line"
                : "Target reached"
              : consistency
                ? `${progress.remaining} points to go`
                : `${formatGoalAmount(progress.remaining, view)} to go`}
          </p>
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <div title={marker.label || undefined}>
          <Meter value={barValue} marker={live ? marker.at : null} className={tone.meter} />
        </div>
        <div className="text-muted-foreground flex flex-wrap justify-between gap-x-4 gap-y-1 text-sm">
          <span>
            {formatShortDate(definition.startDate)} – {formatShortDate(definition.endDate)}
          </span>
          <span className="text-foreground font-medium">
            {describeTimeLeft(progress, definition.startDate, definition.endDate)}
          </span>
        </div>
        {pace && <p className="text-sm">{pace}</p>}
      </div>

      <div className="mt-auto flex flex-wrap items-center gap-2 border-t pt-4">
        {definition.metric === "MANUAL" ? (
          <>
            <span className="text-muted-foreground text-sm">Tracked by hand</span>
            {!goal.archived && (
              <span className="ml-auto">
                <ManualProgress
                  goalId={goal.id}
                  name={goal.name}
                  value={definition.manualValue}
                  unit={getGoalUnit(view)}
                />
              </span>
            )}
          </>
        ) : goal.allHabits ? (
          <span className="text-muted-foreground text-sm">
            Counts every habit ({habits.length} right now)
          </span>
        ) : habits.length === 0 ? (
          <span className="text-muted-foreground text-sm">
            The habits it counted were deleted. Edit it to link others.
          </span>
        ) : (
          habits.map((habit) => (
            <Link
              key={habit.id}
              href={`/app/habits/${habit.id}`}
              data-habit-color={habit.color}
              className="hover:bg-muted flex h-8 items-center gap-2 rounded-full border pr-3 pl-1.5 text-sm"
            >
              <span
                aria-hidden
                className="flex size-5 items-center justify-center rounded-full bg-(--habit)/15 text-xs leading-none"
              >
                {habit.icon ?? <span className="size-2 rounded-full bg-(--habit)" />}
              </span>
              {habit.name}
            </Link>
          ))
        )}
      </div>
    </article>
  );
}
