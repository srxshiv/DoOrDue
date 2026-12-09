import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PageHeader } from "@/components/page-header";
import { FormSkeleton, HeaderSkeleton } from "@/components/skeletons";
import { requireUser } from "@/features/auth/session";
import { GoalForm } from "@/features/goals/components/goal-form";
import { getGoal } from "@/features/goals/data";
import { toGoalFormState } from "@/features/goals/form-state";
import { listGoalHabitOptions } from "@/features/goals/load";
import { goalIdSchema } from "@/features/goals/schema";
import { getUserNow, resolveTimeZone } from "@/lib/user-clock";

export const metadata: Metadata = { title: "Edit goal" };

export default function EditGoalPage({ params }: PageProps<"/app/goals/[id]/edit">) {
  return (
    <Suspense
      fallback={
        <div className="flex flex-col gap-6">
          <HeaderSkeleton />
          <FormSkeleton />
        </div>
      }
    >
      <EditGoal params={params} />
    </Suspense>
  );
}

async function EditGoal({ params }: Pick<PageProps<"/app/goals/[id]/edit">, "params">) {
  const user = await requireUser();
  const id = goalIdSchema.safeParse((await params).id);
  const [goal, habits] = await Promise.all([
    id.success ? getGoal(user.id, id.data, resolveTimeZone(user.timezone)) : null,
    listGoalHabitOptions(user.id),
  ]);
  if (!goal || goal.archived) notFound();

  return (
    <>
      <PageHeader
        title={`Edit ${goal.name}`}
        description="Progress is worked out afresh from your check-ins, so changes apply at once."
      />
      <GoalForm
        key={goal.id}
        goalId={goal.id}
        initial={toGoalFormState(goal, habits)}
        habits={habits}
        today={getUserNow(user.timezone).date}
        weekStartsOn={user.weekStartsOn}
      />
    </>
  );
}
