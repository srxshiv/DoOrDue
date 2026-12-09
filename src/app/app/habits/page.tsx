import { ListChecks, Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
import { RowsSkeleton } from "@/components/skeletons";
import { Button } from "@/components/ui/button";
import { requireUser } from "@/features/auth/session";
import { HabitList, type HabitListItem } from "@/features/habits/components/habit-list";
import {
  describeAmount,
  describeSchedule,
  describeStatus,
  describeWindow,
} from "@/features/habits/describe";
import { deriveCellStates } from "@/features/habits/rules/cell-state";
import type { LocalDateTime } from "@/features/habits/rules/clock";
import { addDays, type WeekStart } from "@/features/habits/rules/local-date";
import { isPausedOn, resolveRule } from "@/features/habits/rules/schedule";
import { loadHistories, type HabitHistoryRecord } from "@/features/progress/data";
import { summarizePerformance } from "@/features/progress/performance";
import { getUserNow, resolveTimeZone } from "@/lib/user-clock";

export const metadata: Metadata = { title: "Habits" };

const RECENT_DAYS = 14;
const RATE_DAYS = 30;

function toListItem(
  history: HabitHistoryRecord,
  now: LocalDateTime,
  weekStartsOn: WeekStart,
): HabitListItem {
  const { habit, definition, checkIns } = history;
  const rule = resolveRule(definition, now.date);
  const performance = summarizePerformance(
    history,
    { from: addDays(now.date, -RATE_DAYS + 1), to: now.date },
    now,
    weekStartsOn,
  );
  return {
    habit,
    summary: [
      describeSchedule(rule.schedule, weekStartsOn),
      describeWindow(rule.window),
      describeAmount(definition.measurement, rule.target, habit.unitLabel),
    ]
      .filter(Boolean)
      .join(" · "),
    status: definition.archived ? null : describeStatus(definition, now.date),
    paused: isPausedOn(definition, now.date),
    recent: deriveCellStates(
      definition,
      checkIns,
      { from: addDays(now.date, -RECENT_DAYS + 1), to: now.date },
      now,
      weekStartsOn,
    ),
    streaks: performance.streaks,
    rate: performance.completionRate,
  };
}

export default function HabitsPage() {
  return (
    <>
      <PageHeader
        title="Habits"
        description="Everything you track. Open a habit for its history, or change how it works."
      >
        <Button asChild>
          <Link href="/app/habits/new">
            <Plus data-icon="inline-start" />
            New habit
          </Link>
        </Button>
      </PageHeader>
      <Suspense fallback={<RowsSkeleton />}>
        <Habits />
      </Suspense>
    </>
  );
}

async function Habits() {
  const user = await requireUser();
  const now = getUserNow(user.timezone);
  const histories = await loadHistories(user.id, resolveTimeZone(user.timezone));
  const items = histories.map((history) => toListItem(history, now, user.weekStartsOn));
  const active = items.filter((item) => !item.habit.definition.archived);
  const archived = items.filter((item) => item.habit.definition.archived);

  return (
    <>
      {active.length === 0 ? (
        <EmptyState
          icon={ListChecks}
          title="No habits yet"
          description="Create one, set when it is due, and it will appear as a row on your grid."
        >
          <Button asChild size="lg">
            <Link href="/app/habits/new">Create your first habit</Link>
          </Button>
        </EmptyState>
      ) : (
        <HabitList items={active} archived={false} />
      )}

      {archived.length > 0 && (
        <section className="flex flex-col gap-3">
          <div className="flex flex-col gap-0.5">
            <h2 className="text-lg font-semibold">Archived</h2>
            <p className="text-muted-foreground text-sm">
              Off the grid, with their history kept. Restore one to pick it up again.
            </p>
          </div>
          <HabitList items={archived} archived />
        </section>
      )}
    </>
  );
}
