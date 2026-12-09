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
      <PageHeader
        title="Goals"
        description="Something to reach by a date. Goals linked to habits fill in from your check-ins."
      >
        <Button asChild>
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

function Summary({ views }: { views: readonly GoalView[] }) {
  const count = (status: GoalStatus) =>
    views.filter((view) => view.progress.status === status).length;
  const figures = [
    {
      label: "In progress",
      value: count("on_track") + count("at_risk"),
      detail: "Being worked on now",
    },
    { label: "On track", value: count("on_track"), detail: "Keeping up with the pace" },
    { label: "At risk", value: count("at_risk"), detail: "Behind where they should be" },
    { label: "Completed", value: count("completed"), detail: "Reached, all time" },
  ];
  return (
    <dl className="bg-border grid grid-cols-2 gap-px overflow-hidden rounded-xl border lg:grid-cols-4">
      {figures.map((figure) => (
        <div key={figure.label} className="bg-background flex flex-col gap-1 p-4 lg:px-6 lg:py-5">
          <dt className="text-muted-foreground text-sm">{figure.label}</dt>
          <dd className="text-2xl leading-tight font-semibold tracking-tight tabular-nums">
            {figure.value}
          </dd>
          <dd className="text-muted-foreground text-sm">{figure.detail}</dd>
        </div>
      ))}
    </dl>
  );
}

function GoalSection({
  title,
  description,
  views,
}: {
  title: string;
  description: string;
  views: readonly GoalView[];
}) {
  if (views.length === 0) return null;
  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-col gap-0.5">
        <h2 className="text-lg font-semibold">{title}</h2>
        <p className="text-muted-foreground text-sm">{description}</p>
      </div>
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
        description="Pick a number and a deadline: 20 workouts this month, 100 hours of reading this year, or 80% consistency across everything."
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
        <p className="text-muted-foreground rounded-xl border border-dashed p-6 text-center text-[0.9375rem]">
          Nothing in progress right now. Set a new goal to aim at something.
        </p>
      )}
      <GoalSection
        title="In progress"
        description="The marker on each bar shows where a steady pace would be today."
        views={active}
      />
      <GoalSection
        title="Finished"
        description="Goals that were reached, or whose deadline has passed."
        views={finished}
      />
      <GoalSection
        title="Archived"
        description="Kept for the record. Restore one from its menu."
        views={archived}
      />
    </>
  );
}
