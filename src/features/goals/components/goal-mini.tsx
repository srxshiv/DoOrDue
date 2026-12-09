import Link from "next/link";
import { Meter } from "@/components/meter";
import { GOAL_STATUS_TONES, GoalStatusBadge } from "@/features/goals/components/goal-status-badge";
import { describeGoalValue, describeTimeLeft } from "@/features/goals/describe";
import type { GoalView } from "@/features/goals/view";

/** A goal in a few lines, for places that list goals beside something else. */
export function GoalMini({ view }: { view: GoalView }) {
  const { goal, progress } = view;
  return (
    <Link
      href="/app/goals"
      className="hover:bg-muted/50 focus-visible:ring-ring/50 -mx-2 flex flex-col gap-2 rounded-lg p-2 outline-none focus-visible:ring-3"
    >
      <span className="flex items-center justify-between gap-3">
        <span className="truncate font-medium">{goal.name}</span>
        <GoalStatusBadge status={progress.status} />
      </span>
      <Meter value={progress.fraction} className={GOAL_STATUS_TONES[progress.status].meter} />
      <span className="text-muted-foreground flex justify-between gap-3 text-sm">
        <span>{describeGoalValue(view)}</span>
        <span>
          {describeTimeLeft(progress, goal.definition.startDate, goal.definition.endDate)}
        </span>
      </span>
    </Link>
  );
}
