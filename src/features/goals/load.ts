import "server-only";
import { listGoals } from "@/features/goals/data";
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
  // Histories load beside the goals rather than after them, so they cannot be cut to the
  // earliest goal's start; the whole history is one cheap query and saves a round trip.
  const [goals, histories] = await Promise.all([
    listGoals(userId, timeZone),
    loadHistories(userId, timeZone),
  ]);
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
