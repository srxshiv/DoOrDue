"use client";

import { Hash, Pencil, Percent, SquareCheck, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent, type ReactNode } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { createGoal, updateGoal } from "@/features/goals/actions";
import {
  getPresetRange,
  isDurationSelection,
  toGoalInput,
  type GoalFormState,
  type GoalHabitOption,
  type GoalPreset,
} from "@/features/goals/form-state";
import type { GoalMetric } from "@/features/goals/progress";
import { goalInputSchema } from "@/features/goals/schema";
import { formatShortDate } from "@/features/grid/grid-range";
import {
  diffDays,
  isLocalDate,
  type LocalDate,
  type WeekStart,
} from "@/features/habits/rules/local-date";
import { collectFieldErrors } from "@/lib/action-result";
import { formatDuration, formatNumber, pluralize } from "@/lib/format";
import { cn } from "@/lib/utils";

type GoalFormProps = {
  /** Null when creating. */
  goalId: string | null;
  initial: GoalFormState;
  habits: readonly GoalHabitOption[];
  today: LocalDate;
  weekStartsOn: WeekStart;
};

const METRIC_OPTIONS: { value: GoalMetric; label: string; icon: LucideIcon; hint: string }[] = [
  {
    value: "COMPLETIONS",
    label: "Completions",
    icon: SquareCheck,
    hint: "How many times a habit gets done. “20 workouts this month.”",
  },
  {
    value: "AMOUNT",
    label: "Total amount",
    icon: Hash,
    hint: "Counts or minutes added up. “100 hours of reading this year.”",
  },
  {
    value: "CONSISTENCY",
    label: "Consistency",
    icon: Percent,
    hint: "A share of what was due. “80% across all habits.”",
  },
  {
    value: "MANUAL",
    label: "By hand",
    icon: Pencil,
    hint: "Progress you record yourself, with no habit behind it.",
  },
];

const PRESETS: { value: GoalPreset; label: string }[] = [
  { value: "today", label: "Today" },
  { value: "week", label: "This week" },
  { value: "month", label: "This month" },
  { value: "year", label: "This year" },
];

/** What the goal amounts to, in words, for the summary beside the form. */
function describeGoal(state: GoalFormState, habits: readonly GoalHabitOption[]): string {
  const target = state.target.trim() || "?";
  const selected = habits.filter((habit) => state.habitIds.includes(habit.id));
  const names =
    state.allHabits && state.metric !== "AMOUNT"
      ? "every habit"
      : selected.length === 0
        ? "the habits you pick"
        : selected.map((habit) => habit.name).join(", ");
  switch (state.metric) {
    case "COMPLETIONS":
      return `Get ${names} done ${target} ${state.unitLabel.trim() || "times"}.`;
    case "AMOUNT": {
      const unit = isDurationSelection(state, habits)
        ? state.durationUnit
        : state.unitLabel.trim() || selected[0]?.unitLabel || "in total";
      return `Log ${target} ${unit} across ${names}.`;
    }
    case "CONSISTENCY":
      return `Do at least ${target}% of what is due for ${names}.`;
    case "MANUAL":
      return `Reach ${[target, state.unitLabel.trim()].filter(Boolean).join(" ")}, recording progress yourself.`;
  }
}

/** "31 days · about 5 a week", or null while the dates or target are unfinished. */
function describeEffort(state: GoalFormState, habits: readonly GoalHabitOption[]): string | null {
  if (!isLocalDate(state.startDate) || !isLocalDate(state.endDate)) return null;
  const days = diffDays(state.startDate, state.endDate) + 1;
  if (days < 1) return null;
  const length = pluralize(days, "day");
  const target = Number(state.target);
  if (state.metric === "CONSISTENCY" || !Number.isInteger(target) || target < 1) return length;

  const duration = isDurationSelection(state, habits);
  const amount = duration && state.durationUnit === "hours" ? target * 60 : target;
  const perWeek = Math.ceil((amount / days) * 7);
  const pace = duration ? formatDuration(perWeek) : formatNumber(perWeek);
  return days <= 7 ? length : `${length} · about ${pace} a week`;
}

export function GoalForm({ goalId, initial, habits, today, weekStartsOn }: GoalFormProps) {
  const router = useRouter();
  const [state, setState] = useState(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [pending, startTransition] = useTransition();
  const editing = goalId !== null;
  const linked = state.metric !== "MANUAL";
  const duration = isDurationSelection(state, habits);
  const selected = habits.filter((habit) => state.habitIds.includes(habit.id));
  const activeHabits = habits.filter(
    (habit) => !habit.archived || state.habitIds.includes(habit.id),
  );
  const activePreset = PRESETS.find(({ value }) => {
    const range = getPresetRange(value, today, weekStartsOn);
    return range.from === state.startDate && range.to === state.endDate;
  })?.value;

  function set<K extends keyof GoalFormState>(key: K, value: GoalFormState[K]) {
    setState((current) => ({ ...current, [key]: value }));
  }

  function chooseMetric(metric: GoalMetric) {
    setState((current) => ({
      ...current,
      metric,
      target:
        metric === "CONSISTENCY" ? "80" : current.metric === "CONSISTENCY" ? "20" : current.target,
      // An amount cannot be added up over yes/no habits.
      habitIds:
        metric === "AMOUNT"
          ? current.habitIds.filter(
              (id) => habits.find((habit) => habit.id === id)?.measurement !== "BOOLEAN",
            )
          : current.habitIds,
    }));
  }

  function toggleHabit(id: string) {
    set(
      "habitIds",
      state.habitIds.includes(id)
        ? state.habitIds.filter((habitId) => habitId !== id)
        : [...state.habitIds, id],
    );
  }

  /** Why a habit cannot be picked for this goal, or null when it can. */
  function getBlock(habit: GoalHabitOption): string | null {
    if (state.metric !== "AMOUNT") return null;
    if (habit.measurement === "BOOLEAN") return "A yes/no habit has no amount";
    const first = selected.find((picked) => picked.id !== habit.id);
    if (first && first.measurement !== habit.measurement) {
      return "Counts and minutes cannot be added together";
    }
    return null;
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = goalInputSchema.safeParse(toGoalInput(state, habits));
    if (!parsed.success) {
      setErrors(collectFieldErrors(parsed.error));
      toast.error("Check the highlighted fields.");
      return;
    }
    setErrors({});
    startTransition(async () => {
      const result = editing
        ? await updateGoal(goalId, parsed.data)
        : await createGoal(parsed.data);
      if (!result.ok) {
        setErrors(result.fieldErrors ?? {});
        toast.error(result.error);
        return;
      }
      toast.success(editing ? "Goal saved" : "Goal created");
      router.push("/app/goals");
    });
  }

  const effort = describeEffort(state, habits);

  return (
    <form
      onSubmit={submit}
      noValidate
      className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_22rem] xl:grid-cols-[minmax(0,1fr)_26rem] xl:gap-8"
    >
      <div className="flex min-w-0 flex-col gap-5">
        <Section title="The goal" description="Name it the way you would say it out loud.">
          <Field label="Name" htmlFor="goal-name" error={errors.name}>
            <Input
              id="goal-name"
              value={state.name}
              maxLength={80}
              placeholder="Complete 20 workouts this month"
              aria-invalid={errors.name ? true : undefined}
              onChange={(event) => set("name", event.target.value)}
            />
          </Field>
          <Field
            label="Description"
            htmlFor="goal-description"
            hint="Optional. Why it matters, or what done looks like."
            error={errors.description}
          >
            <Input
              id="goal-description"
              value={state.description}
              maxLength={280}
              onChange={(event) => set("description", event.target.value)}
            />
          </Field>
        </Section>

        <Section
          title="What it measures"
          description={
            editing
              ? "This cannot change once a goal exists. Create a new goal to measure something else."
              : "Three kinds are worked out from your check-ins. The fourth you update yourself."
          }
        >
          <div role="group" aria-label="Measure" className="grid gap-2.5 sm:grid-cols-2">
            {METRIC_OPTIONS.map(({ value, label, icon: Icon, hint }) => (
              <button
                key={value}
                type="button"
                aria-label={label}
                aria-pressed={state.metric === value}
                disabled={editing}
                onClick={() => chooseMetric(value)}
                className="border-input focus-visible:ring-ring/50 aria-pressed:border-foreground aria-pressed:bg-muted/60 hover:bg-muted/40 flex flex-col gap-1.5 rounded-xl border p-3.5 text-left transition-colors outline-none focus-visible:ring-3 disabled:pointer-events-none disabled:opacity-60 aria-pressed:ring-1 aria-pressed:ring-current"
              >
                <span className="flex items-center gap-2 font-medium">
                  <Icon className="size-4.5" aria-hidden />
                  {label}
                </span>
                <span className="text-muted-foreground text-sm">{hint}</span>
              </button>
            ))}
          </div>
        </Section>

        {linked && (
          <Section
            title="Habits that count"
            description="Progress updates by itself whenever you check one of these in."
          >
            {state.metric !== "AMOUNT" && (
              <div className="flex items-start gap-3">
                <Switch
                  id="all-habits"
                  checked={state.allHabits}
                  onCheckedChange={(checked) => set("allHabits", checked)}
                  className="mt-0.5"
                />
                <div className="flex flex-col gap-0.5">
                  <Label htmlFor="all-habits">Every habit</Label>
                  <p className="text-muted-foreground text-sm">
                    Includes habits you add later, and leaves out archived ones.
                  </p>
                </div>
              </div>
            )}
            {!(state.allHabits && state.metric !== "AMOUNT") &&
              (activeHabits.length === 0 ? (
                <p className="text-muted-foreground text-sm">
                  You have no habits yet.{" "}
                  <Link
                    href="/app/habits/new"
                    className="text-foreground underline underline-offset-4"
                  >
                    Create one
                  </Link>{" "}
                  first, or track this goal by hand.
                </p>
              ) : (
                <div role="group" aria-label="Habits" className="flex flex-wrap gap-2">
                  {activeHabits.map((habit) => {
                    const block = getBlock(habit);
                    return (
                      <button
                        key={habit.id}
                        type="button"
                        data-habit-color={habit.color}
                        aria-pressed={state.habitIds.includes(habit.id)}
                        disabled={block !== null}
                        title={block ?? undefined}
                        onClick={() => toggleHabit(habit.id)}
                        className="border-input focus-visible:ring-ring/50 hover:bg-muted/50 flex h-10 items-center gap-2 rounded-lg border pr-3.5 pl-2 text-sm transition-colors outline-none focus-visible:ring-3 disabled:pointer-events-none disabled:opacity-45 aria-pressed:border-(--habit) aria-pressed:bg-(--habit)/12 aria-pressed:font-medium aria-pressed:ring-1 aria-pressed:ring-(--habit)"
                      >
                        <span
                          aria-hidden
                          className="flex size-6 items-center justify-center rounded-md bg-(--habit)/15 text-sm leading-none"
                        >
                          {habit.icon ?? <span className="size-2 rounded-full bg-(--habit)" />}
                        </span>
                        {habit.name}
                      </button>
                    );
                  })}
                </div>
              ))}
            {errors.habitIds && (
              <p role="alert" className="text-destructive text-sm">
                {errors.habitIds}
              </p>
            )}
          </Section>
        )}

        <Section title="Target" description="The number that means the goal is reached.">
          <div className="flex flex-wrap items-start gap-4">
            <div className="w-40">
              <Field
                label={state.metric === "CONSISTENCY" ? "Target percentage" : "Target"}
                htmlFor="goal-target"
                error={errors.target}
              >
                <div className="relative">
                  <Input
                    id="goal-target"
                    inputMode="numeric"
                    value={state.target}
                    aria-invalid={errors.target ? true : undefined}
                    className={state.metric === "CONSISTENCY" ? "pr-8" : undefined}
                    onChange={(event) => set("target", event.target.value)}
                  />
                  {state.metric === "CONSISTENCY" && (
                    <span className="text-muted-foreground pointer-events-none absolute inset-y-0 right-3 flex items-center text-sm">
                      %
                    </span>
                  )}
                </div>
              </Field>
            </div>
            {duration && (
              <Field label="Measured in">
                <div role="group" aria-label="Measured in" className="flex gap-1.5">
                  {(["hours", "minutes"] as const).map((unit) => (
                    <Chip
                      key={unit}
                      pressed={state.durationUnit === unit}
                      onClick={() => set("durationUnit", unit)}
                    >
                      {unit === "hours" ? "Hours" : "Minutes"}
                    </Chip>
                  ))}
                </div>
              </Field>
            )}
            {state.metric !== "CONSISTENCY" && !duration && (
              <div className="w-48">
                <Field
                  label="Unit"
                  htmlFor="goal-unit"
                  hint={
                    state.metric === "COMPLETIONS"
                      ? "Optional. “workouts”, “runs”…"
                      : "Optional. “km”, “pages”, “₹”…"
                  }
                  error={errors.unitLabel}
                >
                  <Input
                    id="goal-unit"
                    value={state.unitLabel}
                    maxLength={16}
                    placeholder={
                      state.metric === "COMPLETIONS"
                        ? "times"
                        : (selected[0]?.unitLabel ?? undefined)
                    }
                    onChange={(event) => set("unitLabel", event.target.value)}
                  />
                </Field>
              </div>
            )}
          </div>
        </Section>

        <Section
          title="Dates"
          description="From when to when. Pick a period, or set your own dates."
        >
          <div role="group" aria-label="Period" className="flex flex-wrap gap-1.5">
            {PRESETS.map(({ value, label }) => (
              <Chip
                key={value}
                pressed={activePreset === value}
                onClick={() => {
                  const range = getPresetRange(value, today, weekStartsOn);
                  setState((current) => ({ ...current, startDate: range.from, endDate: range.to }));
                }}
              >
                {label}
              </Chip>
            ))}
            <Chip
              pressed={activePreset === undefined}
              onClick={() => document.getElementById("goal-start")?.focus()}
            >
              Custom
            </Chip>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Starts on" htmlFor="goal-start" error={errors.startDate}>
              <Input
                id="goal-start"
                type="date"
                value={state.startDate}
                aria-invalid={errors.startDate ? true : undefined}
                onChange={(event) => set("startDate", event.target.value)}
              />
            </Field>
            <Field label="Deadline" htmlFor="goal-end" error={errors.endDate}>
              <Input
                id="goal-end"
                type="date"
                value={state.endDate}
                min={state.startDate}
                aria-invalid={errors.endDate ? true : undefined}
                onChange={(event) => set("endDate", event.target.value)}
              />
            </Field>
          </div>
        </Section>

        <div className="flex gap-2">
          <Button type="submit" size="lg" disabled={pending}>
            {pending ? "Saving…" : editing ? "Save changes" : "Create goal"}
          </Button>
          <Button asChild variant="ghost" size="lg">
            <Link href="/app/goals">Cancel</Link>
          </Button>
        </div>
      </div>

      <aside className="flex flex-col gap-4 rounded-xl border p-5 max-lg:order-first lg:sticky lg:top-24">
        <div className="flex flex-col gap-0.5">
          <h2 className="text-base font-semibold">In short</h2>
          <p className="text-muted-foreground text-sm">How this goal will be judged.</p>
        </div>
        <p className="text-lg leading-snug font-medium">{describeGoal(state, habits)}</p>
        <dl className="flex flex-col gap-3 border-t pt-4 text-sm">
          <div className="flex flex-col gap-0.5">
            <dt className="text-muted-foreground text-xs">Runs</dt>
            <dd>
              {isLocalDate(state.startDate) && isLocalDate(state.endDate)
                ? `${formatShortDate(state.startDate)} to ${formatShortDate(state.endDate)}`
                : "Set both dates"}
            </dd>
          </div>
          {effort && (
            <div className="flex flex-col gap-0.5">
              <dt className="text-muted-foreground text-xs">Effort</dt>
              <dd>{effort}</dd>
            </div>
          )}
          <div className="flex flex-col gap-0.5">
            <dt className="text-muted-foreground text-xs">Progress</dt>
            <dd>
              {linked
                ? "Counted from your check-ins, including ones already made inside these dates."
                : "You add to it from the Goals page whenever you make progress."}
            </dd>
          </div>
        </dl>
      </aside>
    </form>
  );
}

function Section({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <section className="flex flex-col gap-5 rounded-xl border p-5 sm:p-6">
      <div className="flex flex-col gap-0.5">
        <h2 className="text-base font-semibold">{title}</h2>
        <p className="text-muted-foreground text-sm">{description}</p>
      </div>
      {children}
    </section>
  );
}

type FieldProps = {
  label: string;
  htmlFor?: string;
  hint?: string;
  error?: string;
  children: ReactNode;
};

function Field({ label, htmlFor, hint, error, children }: FieldProps) {
  return (
    <div className="flex flex-col gap-2">
      {htmlFor ? (
        <Label htmlFor={htmlFor}>{label}</Label>
      ) : (
        <span className="text-sm leading-none font-medium">{label}</span>
      )}
      {children}
      {hint && !error && <p className="text-muted-foreground text-sm">{hint}</p>}
      {error && (
        <p role="alert" className="text-destructive text-sm">
          {error}
        </p>
      )}
    </div>
  );
}

function Chip({
  pressed,
  onClick,
  children,
}: {
  pressed: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onClick}
      className={cn(
        "border-input focus-visible:ring-ring/50 aria-pressed:bg-foreground aria-pressed:text-background aria-pressed:border-foreground hover:bg-muted h-10 rounded-lg border px-3.5 text-sm transition-colors outline-none focus-visible:ring-3",
      )}
    >
      {children}
    </button>
  );
}
