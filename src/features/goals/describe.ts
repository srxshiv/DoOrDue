import type { GoalProgress, GoalStatus } from "@/features/goals/progress";
import { formatGoalAmount, type GoalView } from "@/features/goals/view";
import { formatShortDate } from "@/features/grid/grid-range";
import type { LocalDate } from "@/features/habits/rules/local-date";
import { pluralize } from "@/lib/format";

export const GOAL_STATUS_LABELS: Record<GoalStatus, string> = {
  upcoming: "Upcoming",
  on_track: "On track",
  at_risk: "At risk",
  completed: "Completed",
  missed: "Missed",
  paused: "Paused",
};

/** "12 of 20 workouts", "75% of 80%". */
export function describeGoalValue(view: GoalView): string {
  const { progress } = view;
  return `${formatGoalAmount(progress.value, view)} of ${formatGoalAmount(progress.target, view)}`;
}

/** "Starts 15 Dec", "21 days left", "Last day", "Ended 30 Nov". */
export function describeTimeLeft(
  progress: GoalProgress,
  startDate: LocalDate,
  endDate: LocalDate,
): string {
  if (progress.status === "upcoming") return `Starts ${formatShortDate(startDate)}`;
  if (progress.daysLeft === 0) return `Ended ${formatShortDate(endDate)}`;
  if (progress.daysLeft === 1) return "Last day";
  return `${pluralize(progress.daysLeft, "day")} left`;
}

/**
 * What it takes from here: "About 5 a week to get there". Null when the goal is not being
 * worked on, is already reached, or is not the kind that has a pace.
 */
export function describePace(view: GoalView): string | null {
  const { progress, goal } = view;
  if (progress.status !== "on_track" && progress.status !== "at_risk") return null;
  if (goal.definition.metric === "CONSISTENCY") {
    return progress.value >= progress.target
      ? "Keep it up to finish above the line"
      : `${progress.target - progress.value} points below the line`;
  }
  if (progress.remaining === 0 || progress.daysLeft === 0) return null;
  const perDay = progress.remaining / progress.daysLeft;
  if (progress.daysLeft <= 7 || perDay >= 1) {
    return `About ${formatGoalAmount(Math.ceil(perDay), view)} a day to get there`;
  }
  return `About ${formatGoalAmount(Math.ceil(perDay * 7), view)} a week to get there`;
}
