import { Plus, Target } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
import { DashboardSkeleton } from "@/components/skeletons";
import { Button } from "@/components/ui/button";
import { requireUser } from "@/features/auth/session";
import { GoalCard } from "@/features/goals/components/goal-card";
import { loadGoalViews } from "@/features/goals/load";
import type { GoalStatus } from "@/features/goals/progress";
import type { GoalView } from "@/features/goals/view";
import { getUserNow, resolveTimeZone } from "@/lib/user-clock";

export const metadata: Metadata = { title: "Goals" };

/** Goals needing attention come first. */
const STATUS_ORDER: Record<GoalStatus, number> = {
  at_risk: 0,
  on_track: 1,
  upcoming: 2,
  paused: 3,
  completed: 4,
  missed: 5,
};

function isFinished(view: GoalView): boolean {
  return view.progress.status === "completed" || view.progress.status === "missed";
}

function byUrgency(a: GoalView, b: GoalView): number {
  return (
    STATUS_ORDER[a.progress.status] - STATUS_ORDER[b.progress.status] ||
    a.goal.definition.endDate.localeCompare(b.goal.definition.endDate)
  );
}

export default function GoalsPage() {
  return (
    <>
      <PageHeader title="Goals">
        <Button asChild className="rounded-full">
          <Link href="/app/goals/new">
            <Plus data-icon="inline-start" />
            New goal
          </Link>
        </Button>
      </PageHeader>
      <Suspense fallback={<DashboardSkeleton />}>
        <Goals />
      </Suspense>
    </>
  );
}

/** A quiet row of counts: how many goals are where. */
function Summary({ views }: { views: readonly GoalView[] }) {
  const count = (status: GoalStatus) =>
    views.filter((view) => view.progress.status === status).length;
  const figures = [
    { label: "in progress", value: count("on_track") + count("at_risk") },
    { label: "on track", value: count("on_track") },
    { label: "at risk", value: count("at_risk") },
    { label: "completed", value: count("completed") },
  ].filter((figure, index) => index === 0 || figure.value > 0);
  return (
    <dl aria-label="Goals by status" className="flex flex-wrap gap-2">
      {figures.map((figure) => (
        <div
          key={figure.label}
          className="bg-card flex items-baseline gap-1.5 rounded-full px-3.5 py-1.5 text-sm shadow-[0_0_0_1px_color-mix(in_oklab,var(--foreground)_7%,transparent)]"
        >
          <dd className="font-semibold tabular-nums">{figure.value}</dd>
          <dt className="text-muted-foreground">{figure.label}</dt>
        </div>
      ))}
    </dl>
  );
}

function GoalSection({ title, views }: { title: string; views: readonly GoalView[] }) {
  if (views.length === 0) return null;
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-muted-foreground text-sm font-medium">{title}</h2>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {views.map((view) => (
          <GoalCard key={view.goal.id} view={view} />
        ))}
      </div>
    </section>
  );
}

async function Goals() {
  const user = await requireUser();
  const now = getUserNow(user.timezone);
  const views = await loadGoalViews(
    user.id,
    resolveTimeZone(user.timezone),
    now,
    user.weekStartsOn,
  );

  if (views.length === 0) {
    return (
      <EmptyState
        icon={Target}
        title="No goals yet"
        description="Like 20 workouts this month, or 100 hours of reading this year."
      >
        <Button asChild size="lg">
          <Link href="/app/goals/new">Set your first goal</Link>
        </Button>
      </EmptyState>
    );
  }

  const current = views.filter((view) => !view.goal.archived);
  const active = current.filter((view) => !isFinished(view)).sort(byUrgency);
  const finished = current.filter(isFinished).sort(byUrgency);
  const archived = views.filter((view) => view.goal.archived);

  return (
    <>
      <Summary views={current} />
      {active.length === 0 && (
        <p className="surface text-muted-foreground p-6 text-center text-[0.9375rem]">
          Nothing in progress right now.
        </p>
      )}
      <GoalSection title="In progress" views={active} />
      <GoalSection title="Finished" views={finished} />
      <GoalSection title="Archived" views={archived} />
    </>
  );
}
