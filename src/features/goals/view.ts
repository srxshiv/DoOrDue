import type { GoalRecord } from "@/features/goals/data";
import { computeGoalProgress, type GoalProgress } from "@/features/goals/progress";
import type { HabitRecord } from "@/features/habits/data";
import type { LocalDateTime } from "@/features/habits/rules/clock";
import type { WeekStart } from "@/features/habits/rules/local-date";
import type { HabitHistoryRecord } from "@/features/progress/data";
import { formatDuration, formatNumber } from "@/lib/format";

/** A goal with where it stands today and the habits it draws on. */
export type GoalView = {
  goal: GoalRecord;
  progress: GoalProgress;
  habits: HabitRecord[];
};

function pickHistories(
  goal: GoalRecord,
  histories: readonly HabitHistoryRecord[],
): HabitHistoryRecord[] {
  if (goal.definition.metric === "MANUAL") return [];
  if (goal.allHabits) return histories.filter((history) => !history.definition.archived);
  const linked = new Set(goal.habitIds);
  return histories.filter((history) => linked.has(history.habit.id));
}

/** `histories` must hold every check-in on or after the earliest goal's start date. */
export function buildGoalViews(
  goals: readonly GoalRecord[],
  histories: readonly HabitHistoryRecord[],
  now: LocalDateTime,
  weekStartsOn: WeekStart,
): GoalView[] {
  return goals.map((goal) => {
    const linked = pickHistories(goal, histories);
    return {
      goal,
      progress: computeGoalProgress(goal.definition, linked, now, weekStartsOn),
      habits: linked.map((history) => history.habit),
    };
  });
}

/** Whether the goal adds up minutes, so its amounts read as hours and minutes. */
export function isDurationGoal(view: Pick<GoalView, "goal" | "habits">): boolean {
  return (
    view.goal.definition.metric === "AMOUNT" &&
    view.habits.length > 0 &&
    view.habits.every((habit) => habit.definition.measurement === "DURATION")
  );
}

/** The word that follows a goal's numbers: "workouts", "glasses", "times", or nothing. */
export function getGoalUnit(view: Pick<GoalView, "goal" | "habits">): string {
  const { goal } = view;
  if (goal.unitLabel) return goal.unitLabel;
  if (goal.definition.metric === "COMPLETIONS") return "times";
  if (goal.definition.metric === "AMOUNT") return view.habits[0]?.unitLabel ?? "";
  return "";
}

/** One of a goal's amounts in its own terms: "75%", "12 h 30 min", "14 workouts". */
export function formatGoalAmount(value: number, view: Pick<GoalView, "goal" | "habits">): string {
  if (view.goal.definition.metric === "CONSISTENCY") return `${value}%`;
  if (isDurationGoal(view)) return formatDuration(value);
  const unit = getGoalUnit(view);
  return unit ? `${formatNumber(value)} ${unit}` : formatNumber(value);
}

/** How many goals are being worked on right now, and how they are doing. */
export function countGoals(views: readonly GoalView[]): {
  active: number;
  onTrack: number;
  atRisk: number;
} {
  const onTrack = views.filter((view) => view.progress.status === "on_track").length;
  const atRisk = views.filter((view) => view.progress.status === "at_risk").length;
  return { active: onTrack + atRisk, onTrack, atRisk };
}
