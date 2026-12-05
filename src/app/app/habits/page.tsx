import type { Metadata } from "next";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { requireUser } from "@/features/auth/session";
import { HabitList } from "@/features/habits/components/habit-list";
import { listHabits } from "@/features/habits/data";
import { getUserNow } from "@/lib/user-clock";

export const metadata: Metadata = { title: "Habits" };

export default async function HabitsPage() {
  const user = await requireUser();
  const [habits, archived] = await Promise.all([
    listHabits(user.id, { archived: false }),
    listHabits(user.id, { archived: true }),
  ]);
  const today = getUserNow(user.timezone).date;

  return (
    <>
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold tracking-tight">Habits</h1>
        <Button asChild>
          <Link href="/app/habits/new">New habit</Link>
        </Button>
      </div>

      {habits.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-lg border border-dashed p-10 text-center">
          <p className="font-medium">No habits yet</p>
          <p className="text-muted-foreground max-w-sm text-sm">
            Create one, set when it is due, and it will appear as a row on your grid.
          </p>
          <Button asChild>
            <Link href="/app/habits/new">Create your first habit</Link>
          </Button>
        </div>
      ) : (
        <HabitList
          habits={habits}
          archived={false}
          today={today}
          weekStartsOn={user.weekStartsOn}
        />
      )}

      {archived.length > 0 && (
        <section className="flex flex-col gap-3">
          <h2 className="text-muted-foreground text-sm font-medium">Archived</h2>
          <HabitList habits={archived} archived today={today} weekStartsOn={user.weekStartsOn} />
        </section>
      )}
    </>
  );
}
