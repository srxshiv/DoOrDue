import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/page-header";
import { FormSkeleton } from "@/components/skeletons";
import { requireUser } from "@/features/auth/session";
import { GoalForm } from "@/features/goals/components/goal-form";
import { createEmptyGoalState } from "@/features/goals/form-state";
import { listGoalHabitOptions } from "@/features/goals/load";
import { getUserNow } from "@/lib/user-clock";

export const metadata: Metadata = { title: "New goal" };

export default function NewGoalPage({ searchParams }: PageProps<"/app/goals/new">) {
  return (
    <>
      <PageHeader
        title="New goal"
        description="A number to reach and a date to reach it by. Link habits and it keeps score for you."
      />
      <Suspense fallback={<FormSkeleton />}>
        <NewGoalForm searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function NewGoalForm({ searchParams }: Pick<PageProps<"/app/goals/new">, "searchParams">) {
  const user = await requireUser();
  const [params, habits] = await Promise.all([searchParams, listGoalHabitOptions(user.id)]);
  const today = getUserNow(user.timezone).date;
  // A link from a habit's page arrives with that habit already picked.
  const preselected = habits.find((habit) => habit.id === params.habit && !habit.archived);

  return (
    <GoalForm
      goalId={null}
      initial={createEmptyGoalState(today, preselected?.id ?? null)}
      habits={habits}
      today={today}
      weekStartsOn={user.weekStartsOn}
    />
  );
}
