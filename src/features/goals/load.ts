import "server-only";
import { listGoals, type GoalRecord } from "@/features/goals/data";
import type { GoalHabitOption } from "@/features/goals/form-state";
import { buildGoalViews, type GoalView } from "@/features/goals/view";
import { listAllHabits } from "@/features/habits/data";
import type { LocalDateTime } from "@/features/habits/rules/clock";
import type { WeekStart } from "@/features/habits/rules/local-date";
import { loadHistories } from "@/features/progress/data";

/** Every goal a user has, archived ones included, each with where it stands today. */
export async function loadGoalViews(
  userId: string,
  timeZone: string,
  now: LocalDateTime,
  weekStartsOn: WeekStart,
): Promise<GoalView[]> {
  const goals = await listGoals(userId, timeZone);
  const linked = goals.filter((goal) => goal.definition.metric !== "MANUAL");
  if (linked.length === 0) return buildGoalViews(goals, [], now, weekStartsOn);

  const earliest = linked
    .map((goal: GoalRecord) => goal.definition.startDate)
    .reduce((first, date) => (date < first ? date : first));
  const histories = await loadHistories(userId, timeZone, earliest);
  return buildGoalViews(goals, histories, now, weekStartsOn);
}

/** The user's habits as the goal form offers them. */
export async function listGoalHabitOptions(userId: string): Promise<GoalHabitOption[]> {
  const habits = await listAllHabits(userId);
  return habits.map((habit) => ({
    id: habit.id,
    name: habit.name,
    icon: habit.icon,
    color: habit.color,
    measurement: habit.definition.measurement,
    unitLabel: habit.unitLabel,
    archived: habit.definition.archived,
  }));
}
