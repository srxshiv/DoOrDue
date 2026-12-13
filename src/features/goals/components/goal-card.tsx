import Link from "next/link";
import { Meter } from "@/components/meter";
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

  const remaining =
    progress.remaining === 0
      ? consistency
        ? "Above the line"
        : "Target reached"
      : consistency
        ? `${progress.remaining} points to go`
        : `${formatGoalAmount(progress.remaining, view)} to go`;

  return (
    <article
      aria-label={goal.name}
      className={cn("surface flex flex-col gap-4 p-5", goal.archived && "opacity-80")}
    >
      <div className="flex items-start justify-between gap-3">
        <h3 title={goal.description ?? undefined} className="text-base leading-snug font-semibold">
          {goal.name}
        </h3>
        <div className="-mt-1 -mr-2 flex shrink-0 items-center gap-1">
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

      <div className="flex items-baseline justify-between gap-3">
        <p className="text-2xl leading-tight font-semibold tracking-tight tabular-nums">
          {plainNumber ? formatNumber(progress.value) : formatGoalAmount(progress.value, view)}
          <span className="text-muted-foreground text-base font-normal">
            {" "}
            of {formatGoalAmount(progress.target, view)}
          </span>
        </p>
        <span className="text-muted-foreground text-sm font-medium tabular-nums">{percent}%</span>
      </div>

      <div className="flex flex-col gap-2">
        <div title={[marker.label, pace].filter(Boolean).join(". ") || undefined}>
          <Meter value={barValue} marker={live ? marker.at : null} className={tone.meter} />
        </div>
        <div
          title={`${formatShortDate(definition.startDate)} – ${formatShortDate(definition.endDate)}`}
          className="text-muted-foreground flex flex-wrap justify-between gap-x-4 gap-y-1 text-sm"
        >
          <span>{remaining}</span>
          <span>{describeTimeLeft(progress, definition.startDate, definition.endDate)}</span>
        </div>
      </div>

      {(definition.metric === "MANUAL" ? !goal.archived : habits.length > 0 || goal.allHabits) && (
        <div className="mt-auto flex flex-wrap items-center gap-1.5 pt-1">
          {definition.metric === "MANUAL" ? (
            <span className="ml-auto">
              <ManualProgress
                goalId={goal.id}
                name={goal.name}
                value={definition.manualValue}
                unit={getGoalUnit(view)}
              />
            </span>
          ) : goal.allHabits ? (
            <span className="text-muted-foreground text-sm">Every habit</span>
          ) : (
            habits.map((habit) => (
              <Link
                key={habit.id}
                href={`/app/habits/${habit.id}`}
                data-habit-color={habit.color}
                className="bg-muted hover:bg-accent flex h-7 items-center gap-1.5 rounded-full pr-2.5 pl-1 text-xs"
              >
                <span
                  aria-hidden
                  className="flex size-5 items-center justify-center rounded-full bg-(--habit)/15 text-[0.6875rem] leading-none"
                >
                  {habit.icon ?? <span className="size-2 rounded-full bg-(--habit)" />}
                </span>
                {habit.name}
              </Link>
            ))
          )}
        </div>
      )}
    </article>
  );
}
