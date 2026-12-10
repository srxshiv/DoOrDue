"use server";

import { refresh } from "next/cache";
import { getCurrentUser } from "@/features/auth/session";
import { getHabit } from "@/features/habits/data";
import { planRuleChange } from "@/features/habits/rule-change";
import { addDays } from "@/features/habits/rules/local-date";
import { isPausedOn } from "@/features/habits/rules/schedule";
import type { RuleVersion } from "@/features/habits/rules/types";
import {
  habitIdSchema,
  habitInputSchema,
  MAX_HABITS,
  type HabitInput,
} from "@/features/habits/schema";
import { collectFieldErrors, fail, succeed, type ActionResult } from "@/lib/action-result";
import { db } from "@/lib/db";
import { toDbDate } from "@/lib/db-date";
import { getUserNow } from "@/lib/user-clock";

const SIGNED_OUT = "Your session has ended. Sign in again.";
const NOT_FOUND = "That habit no longer exists.";
const CHECK_FIELDS = "Check the highlighted fields.";

function toHabitData(input: HabitInput) {
  const numeric = input.measurement !== "BOOLEAN";
  return {
    name: input.name,
    description: input.description === "" ? null : input.description,
    color: input.color,
    icon: input.icon === "" ? null : input.icon,
    unitLabel: input.measurement === "COUNT" && input.unitLabel !== "" ? input.unitLabel : null,
    incrementStep: numeric ? input.incrementStep : 1,
    startDate: toDbDate(input.startDate),
    endDate: input.endDate ? toDbDate(input.endDate) : null,
    allowLate: input.allowLate,
    allowBackfill: input.allowBackfill,
    backfillMaxDays: input.allowBackfill ? input.backfillMaxDays : null,
  };
}

function toRuleData(rule: RuleVersion) {
  const { schedule } = rule;
  return {
    effectiveFrom: toDbDate(rule.effectiveFrom),
    scheduleType: schedule.type,
    weekdays: schedule.type === "WEEKDAYS" ? [...schedule.weekdays] : [],
    timesPerWeek: schedule.type === "TIMES_PER_WEEK" ? schedule.timesPerWeek : null,
    intervalDays: schedule.type === "EVERY_N_DAYS" ? schedule.intervalDays : null,
    anchorDate: schedule.type === "EVERY_N_DAYS" ? toDbDate(schedule.anchorDate) : null,
    monthDays: schedule.type === "MONTH_DAYS" ? [...schedule.monthDays] : [],
    windowStartMin: rule.window.startMin,
    windowEndMin: rule.window.endMin,
    target: rule.target,
  };
}

export async function createHabit(input: unknown): Promise<ActionResult<{ id: string }>> {
  const user = await getCurrentUser();
  if (!user) return fail(SIGNED_OUT);

  const parsed = habitInputSchema.safeParse(input);
  if (!parsed.success) return fail(CHECK_FIELDS, collectFieldErrors(parsed.error));
  const data = parsed.data;

  const [count, last] = await Promise.all([
    db().habit.count({ where: { userId: user.id } }),
    db().habit.findFirst({
      where: { userId: user.id },
      orderBy: { sortOrder: "desc" },
      select: { sortOrder: true },
    }),
  ]);
  if (count >= MAX_HABITS)
    return fail(`You can have up to ${MAX_HABITS} habits. Delete one you no longer need.`);

  const schedule =
    data.schedule.type === "EVERY_N_DAYS"
      ? { ...data.schedule, anchorDate: data.startDate }
      : data.schedule;
  const rule: RuleVersion = {
    effectiveFrom: data.startDate,
    schedule,
    window: data.window,
    target: data.target,
  };

  const habit = await db().habit.create({
    data: {
      ...toHabitData(data),
      userId: user.id,
      measurement: data.measurement,
      sortOrder: (last?.sortOrder ?? -1) + 1,
      rules: { create: toRuleData(rule) },
    },
    select: { id: true },
  });

  refresh();
  return succeed({ id: habit.id });
}

export async function updateHabit(id: unknown, input: unknown): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return fail(SIGNED_OUT);

  const parsedId = habitIdSchema.safeParse(id);
  if (!parsedId.success) return fail(NOT_FOUND);
  const parsed = habitInputSchema.safeParse(input);
  if (!parsed.success) return fail(CHECK_FIELDS, collectFieldErrors(parsed.error));
  const data = parsed.data;

  const habit = await getHabit(user.id, parsedId.data);
  if (!habit) return fail(NOT_FOUND);
  if (habit.definition.measurement !== data.measurement) {
    return fail("A habit's type cannot change once it exists. Create a new habit instead.");
  }

  const change = planRuleChange({
    existing: habit.definition.rules,
    draft: { schedule: data.schedule, window: data.window, target: data.target },
    applyFrom: data.applyFrom,
    today: getUserNow(user.timezone).date,
    startDate: data.startDate,
  });

  await db().$transaction(async (tx) => {
    await tx.habit.update({ where: { id: habit.id }, data: toHabitData(data) });
    if (change.kind === "none") return;

    const ruleData = toRuleData(change.rule);
    if (change.kind === "replace_all") {
      await tx.habitRule.deleteMany({ where: { habitId: habit.id } });
      await tx.habitRule.create({ data: { ...ruleData, habitId: habit.id } });
    } else if (change.kind === "update_latest") {
      await tx.habitRule.update({
        where: {
          habitId_effectiveFrom: { habitId: habit.id, effectiveFrom: ruleData.effectiveFrom },
        },
        data: ruleData,
      });
    } else {
      await tx.habitRule.create({ data: { ...ruleData, habitId: habit.id } });
    }
  });

  refresh();
  return succeed();
}

export async function setHabitArchived(id: unknown, archived: boolean): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return fail(SIGNED_OUT);
  const parsedId = habitIdSchema.safeParse(id);
  if (!parsedId.success || typeof archived !== "boolean") return fail(NOT_FOUND);

  const { count } = await db().habit.updateMany({
    where: { id: parsedId.data, userId: user.id },
    data: { archivedAt: archived ? new Date() : null },
  });
  if (count === 0) return fail(NOT_FOUND);
  // An archived habit takes no more time, so a clock left running on it goes too.
  if (archived) {
    await db().habitTimer.deleteMany({ where: { habitId: parsedId.data, userId: user.id } });
  }

  refresh();
  return succeed();
}

export async function deleteHabit(id: unknown): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return fail(SIGNED_OUT);
  const parsedId = habitIdSchema.safeParse(id);
  if (!parsedId.success) return fail(NOT_FOUND);

  const { count } = await db().habit.deleteMany({ where: { id: parsedId.data, userId: user.id } });
  if (count === 0) return fail(NOT_FOUND);

  refresh();
  return succeed();
}

/** Pauses from today until resumed. Paused days are not expected and do not break a streak. */
export async function pauseHabit(id: unknown): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return fail(SIGNED_OUT);
  const parsedId = habitIdSchema.safeParse(id);
  if (!parsedId.success) return fail(NOT_FOUND);

  const habit = await getHabit(user.id, parsedId.data);
  if (!habit) return fail(NOT_FOUND);
  const today = getUserNow(user.timezone).date;
  if (isPausedOn(habit.definition, today)) return fail("This habit is already paused.");

  await db().$transaction([
    db().habitPause.create({ data: { habitId: habit.id, startDate: toDbDate(today) } }),
    // Paused from today, the habit takes no time today, so a running clock would have nowhere to go.
    db().habitTimer.deleteMany({ where: { habitId: habit.id, userId: user.id } }),
  ]);
  refresh();
  return succeed();
}

export async function resumeHabit(id: unknown): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return fail(SIGNED_OUT);
  const parsedId = habitIdSchema.safeParse(id);
  if (!parsedId.success) return fail(NOT_FOUND);

  const habit = await getHabit(user.id, parsedId.data);
  if (!habit) return fail(NOT_FOUND);
  const today = toDbDate(getUserNow(user.timezone).date);
  const yesterday = toDbDate(addDays(getUserNow(user.timezone).date, -1));
  const coversToday = { habitId: habit.id, OR: [{ endDate: null }, { endDate: { gte: today } }] };

  await db().$transaction([
    // A pause that began today or later never took effect, so it is removed outright.
    db().habitPause.deleteMany({ where: { ...coversToday, startDate: { gte: today } } }),
    db().habitPause.updateMany({
      where: { ...coversToday, startDate: { lt: today } },
      data: { endDate: yesterday },
    }),
  ]);

  refresh();
  return succeed();
}

export async function moveHabit(id: unknown, direction: unknown): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return fail(SIGNED_OUT);
  const parsedId = habitIdSchema.safeParse(id);
  if (!parsedId.success || (direction !== "up" && direction !== "down")) return fail(NOT_FOUND);

  const habits = await db().habit.findMany({
    where: { userId: user.id, archivedAt: null },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    select: { id: true },
  });
  const from = habits.findIndex((habit) => habit.id === parsedId.data);
  const to = direction === "up" ? from - 1 : from + 1;
  const moved = habits[from];
  const displaced = habits[to];
  if (!moved || !displaced) return fail("That habit cannot move any further.");

  habits[from] = displaced;
  habits[to] = moved;
  await db().$transaction(
    habits.map((habit, index) =>
      db().habit.update({ where: { id: habit.id }, data: { sortOrder: index } }),
    ),
  );

  refresh();
  return succeed();
}
