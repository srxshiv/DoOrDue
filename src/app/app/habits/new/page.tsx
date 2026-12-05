import type { Metadata } from "next";
import { requireUser } from "@/features/auth/session";
import { HabitForm } from "@/features/habits/components/habit-form";
import { createEmptyFormState } from "@/features/habits/form-state";
import { getUserNow } from "@/lib/user-clock";

export const metadata: Metadata = { title: "New habit" };

export default async function NewHabitPage() {
  const user = await requireUser();
  const today = getUserNow(user.timezone).date;
  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight">New habit</h1>
      <HabitForm
        habitId={null}
        initial={createEmptyFormState(today)}
        weekStartsOn={user.weekStartsOn}
      />
    </>
  );
}
