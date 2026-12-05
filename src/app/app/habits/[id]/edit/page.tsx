import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireUser } from "@/features/auth/session";
import { HabitForm } from "@/features/habits/components/habit-form";
import { getHabit } from "@/features/habits/data";
import { toFormState } from "@/features/habits/form-state";
import { resolveRule } from "@/features/habits/rules/schedule";
import { habitIdSchema } from "@/features/habits/schema";
import { getUserNow } from "@/lib/user-clock";

export const metadata: Metadata = { title: "Edit habit" };

export default async function EditHabitPage({ params }: PageProps<"/app/habits/[id]/edit">) {
  const user = await requireUser();
  const id = habitIdSchema.safeParse((await params).id);
  const habit = id.success ? await getHabit(user.id, id.data) : null;
  if (!habit || habit.definition.archived) notFound();

  const today = getUserNow(user.timezone).date;
  const latestRule =
    habit.definition.rules[habit.definition.rules.length - 1] ??
    resolveRule(habit.definition, today);

  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight">Edit {habit.name}</h1>
      <HabitForm
        key={habit.id}
        habitId={habit.id}
        initial={toFormState(habit, latestRule, today)}
        weekStartsOn={user.weekStartsOn}
      />
    </>
  );
}
