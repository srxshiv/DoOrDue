import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PageHeader } from "@/components/page-header";
import { FormSkeleton, HeaderSkeleton } from "@/components/skeletons";
import { requireUser } from "@/features/auth/session";
import { HabitForm } from "@/features/habits/components/habit-form";
import { getHabit } from "@/features/habits/data";
import { toFormState } from "@/features/habits/form-state";
import { resolveRule } from "@/features/habits/rules/schedule";
import { habitIdSchema } from "@/features/habits/schema";
import { getUserNow } from "@/lib/user-clock";

export const metadata: Metadata = { title: "Edit habit" };

export default function EditHabitPage({ params }: PageProps<"/app/habits/[id]/edit">) {
  return (
    <Suspense
      fallback={
        <div className="flex flex-col gap-6">
          <HeaderSkeleton />
          <FormSkeleton />
        </div>
      }
    >
      <EditHabit params={params} />
    </Suspense>
  );
}

async function EditHabit({ params }: Pick<PageProps<"/app/habits/[id]/edit">, "params">) {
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
      <PageHeader
        title={`Edit ${habit.name}`}
        description="Changes to the schedule can apply from today or to the whole history."
      />
      <HabitForm
        key={habit.id}
        habitId={habit.id}
        initial={toFormState(habit, latestRule, today)}
        today={today}
        weekStartsOn={user.weekStartsOn}
      />
    </>
  );
}
