"use server";

import { refresh } from "next/cache";
import { getCurrentUser } from "@/features/auth/session";
import {
  goalIdSchema,
  goalInputSchema,
  manualValueSchema,
  MAX_GOALS,
  type GoalInput,
} from "@/features/goals/schema";
import { collectFieldErrors, fail, succeed, type ActionResult } from "@/lib/action-result";
import { db } from "@/lib/db";
import { toDbDate } from "@/lib/db-date";

const SIGNED_OUT = "Your session has ended. Sign in again.";
const NOT_FOUND = "That goal no longer exists.";
const CHECK_FIELDS = "Check the highlighted fields.";

function toGoalData(input: GoalInput) {
  const linked = input.metric !== "MANUAL";
  return {
    name: input.name,
    description: input.description === "" ? null : input.description,
    metric: input.metric,
    target: input.target,
    unitLabel: input.unitLabel === "" || input.metric === "CONSISTENCY" ? null : input.unitLabel,
    startDate: toDbDate(input.startDate),
    endDate: toDbDate(input.endDate),
    allHabits: linked && input.allHabits,
  };
}

/**
 * The habits a goal should link, checked against what the user owns. An amount can only be
 * added up across habits measured the same way, and a yes/no habit has no amount.
 */
async function resolveLinks(
  userId: string,
  input: GoalInput,
): Promise<{ ok: true; habitIds: string[] } | { ok: false; error: string }> {
  if (input.metric === "MANUAL" || input.allHabits) return { ok: true, habitIds: [] };

  const habits = await db().habit.findMany({
    where: { userId, id: { in: input.habitIds } },
    select: { id: true, measurement: true },
  });
  if (habits.length !== input.habitIds.length) {
    return { ok: false, error: "One of those habits no longer exists." };
  }
  if (input.metric === "AMOUNT") {
    const measurements = new Set(habits.map((habit) => habit.measurement));
    if (measurements.has("BOOLEAN")) {
      return { ok: false, error: "A yes/no habit has no amount. Count its completions instead." };
    }
    if (measurements.size > 1) {
      return { ok: false, error: "Counts and minutes cannot be added together." };
    }
  }
  return { ok: true, habitIds: habits.map((habit) => habit.id) };
}

export async function createGoal(input: unknown): Promise<ActionResult<{ id: string }>> {
  const user = await getCurrentUser();
  if (!user) return fail(SIGNED_OUT);

  const parsed = goalInputSchema.safeParse(input);
  if (!parsed.success) return fail(CHECK_FIELDS, collectFieldErrors(parsed.error));

  const [count, links] = await Promise.all([
    db().goal.count({ where: { userId: user.id } }),
    resolveLinks(user.id, parsed.data),
  ]);
  if (count >= MAX_GOALS)
    return fail(`You can have up to ${MAX_GOALS} goals. Delete one you no longer need.`);
  if (!links.ok) return fail(links.error, { habitIds: links.error });

  const goal = await db().goal.create({
    data: {
      ...toGoalData(parsed.data),
      userId: user.id,
      habits: { create: links.habitIds.map((habitId) => ({ habitId })) },
    },
    select: { id: true },
  });

  refresh();
  return succeed({ id: goal.id });
}

export async function updateGoal(id: unknown, input: unknown): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return fail(SIGNED_OUT);

  const parsedId = goalIdSchema.safeParse(id);
  if (!parsedId.success) return fail(NOT_FOUND);
  const parsed = goalInputSchema.safeParse(input);
  if (!parsed.success) return fail(CHECK_FIELDS, collectFieldErrors(parsed.error));

  const [existing, links] = await Promise.all([
    db().goal.findFirst({
      where: { id: parsedId.data, userId: user.id },
      select: { id: true, metric: true },
    }),
    resolveLinks(user.id, parsed.data),
  ]);
  if (!existing) return fail(NOT_FOUND);
  if (existing.metric !== parsed.data.metric) {
    return fail("What a goal measures cannot change once it exists. Create a new goal instead.");
  }
  if (!links.ok) return fail(links.error, { habitIds: links.error });

  await db().$transaction([
    db().goal.update({ where: { id: existing.id }, data: toGoalData(parsed.data) }),
    db().goalHabit.deleteMany({ where: { goalId: existing.id } }),
    db().goalHabit.createMany({
      data: links.habitIds.map((habitId) => ({ goalId: existing.id, habitId })),
    }),
  ]);

  refresh();
  return succeed();
}

async function patchGoal(
  id: unknown,
  data: { pausedAt?: Date | null; completedAt?: Date | null; archivedAt?: Date | null },
): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return fail(SIGNED_OUT);
  const parsedId = goalIdSchema.safeParse(id);
  if (!parsedId.success) return fail(NOT_FOUND);

  const { count } = await db().goal.updateMany({
    where: { id: parsedId.data, userId: user.id },
    data,
  });
  if (count === 0) return fail(NOT_FOUND);

  refresh();
  return succeed();
}

export async function setGoalPaused(id: unknown, paused: boolean): Promise<ActionResult> {
  if (typeof paused !== "boolean") return fail(NOT_FOUND);
  return patchGoal(id, { pausedAt: paused ? new Date() : null });
}

/** Marks a goal complete whatever its numbers say, or takes that back. */
export async function setGoalCompleted(id: unknown, completed: boolean): Promise<ActionResult> {
  if (typeof completed !== "boolean") return fail(NOT_FOUND);
  return patchGoal(id, { completedAt: completed ? new Date() : null });
}

export async function setGoalArchived(id: unknown, archived: boolean): Promise<ActionResult> {
  if (typeof archived !== "boolean") return fail(NOT_FOUND);
  return patchGoal(id, { archivedAt: archived ? new Date() : null });
}

export async function deleteGoal(id: unknown): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return fail(SIGNED_OUT);
  const parsedId = goalIdSchema.safeParse(id);
  if (!parsedId.success) return fail(NOT_FOUND);

  const { count } = await db().goal.deleteMany({ where: { id: parsedId.data, userId: user.id } });
  if (count === 0) return fail(NOT_FOUND);

  refresh();
  return succeed();
}

/** Sets a manual goal's progress outright, so a repeated request cannot double-count. */
export async function setGoalManualValue(id: unknown, value: unknown): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return fail(SIGNED_OUT);
  const parsedId = goalIdSchema.safeParse(id);
  if (!parsedId.success) return fail(NOT_FOUND);
  const parsedValue = manualValueSchema.safeParse(value);
  if (!parsedValue.success) {
    return fail(parsedValue.error.issues[0]?.message ?? "Enter a number.");
  }

  const { count } = await db().goal.updateMany({
    where: { id: parsedId.data, userId: user.id, metric: "MANUAL" },
    data: { manualValue: parsedValue.data },
  });
  if (count === 0) return fail(NOT_FOUND);

  refresh();
  return succeed();
}
