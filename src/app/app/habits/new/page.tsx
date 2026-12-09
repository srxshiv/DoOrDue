import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/page-header";
import { FormSkeleton } from "@/components/skeletons";
import { requireUser } from "@/features/auth/session";
import { HabitForm } from "@/features/habits/components/habit-form";
import { createEmptyFormState } from "@/features/habits/form-state";
import { getUserNow } from "@/lib/user-clock";

export const metadata: Metadata = { title: "New habit" };

export default function NewHabitPage() {
  return (
    <>
      <PageHeader
        title="New habit"
        description="Say what counts as done and when it is due. Everything here can be changed later."
      />
      <Suspense fallback={<FormSkeleton />}>
        <NewHabitForm />
      </Suspense>
    </>
  );
}

async function NewHabitForm() {
  const user = await requireUser();
  const today = getUserNow(user.timezone).date;
  return (
    <HabitForm
      habitId={null}
      initial={createEmptyFormState(today)}
      today={today}
      weekStartsOn={user.weekStartsOn}
    />
  );
}
