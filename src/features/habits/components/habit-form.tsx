"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent, type ReactNode } from "react";
import { toast } from "sonner";
import { NativeSelect } from "@/components/native-select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { createHabit, updateHabit } from "@/features/habits/actions";
import { HABIT_COLORS } from "@/features/habits/colors";
import { WEEKDAY_NAMES } from "@/features/habits/describe";
import { toHabitInput, type HabitFormState, type WindowKind } from "@/features/habits/form-state";
import type { Weekday, WeekStart } from "@/features/habits/rules/local-date";
import type { Measurement, Schedule } from "@/features/habits/rules/types";
import { habitInputSchema } from "@/features/habits/schema";
import { collectFieldErrors } from "@/lib/action-result";
import { cn } from "@/lib/utils";

type HabitFormProps = {
  /** Null when creating. */
  habitId: string | null;
  initial: HabitFormState;
  weekStartsOn: WeekStart;
};

type Option<T extends string> = { value: T; label: string };

const MEASUREMENT_OPTIONS: Option<Measurement>[] = [
  { value: "BOOLEAN", label: "Yes / no" },
  { value: "COUNT", label: "Count" },
  { value: "DURATION", label: "Minutes" },
];

const SCHEDULE_OPTIONS: Option<Schedule["type"]>[] = [
  { value: "DAILY", label: "Every day" },
  { value: "WEEKDAYS", label: "On chosen days of the week" },
  { value: "TIMES_PER_WEEK", label: "A number of times a week, any days" },
  { value: "EVERY_N_DAYS", label: "Every few days" },
  { value: "MONTH_DAYS", label: "On chosen days of the month" },
];

const WINDOW_OPTIONS: Option<WindowKind>[] = [
  { value: "any", label: "Any time" },
  { value: "before", label: "Before" },
  { value: "after", label: "After" },
  { value: "between", label: "Between" },
];

const APPLY_OPTIONS: Option<HabitFormState["applyFrom"]>[] = [
  { value: "today", label: "From today" },
  { value: "beginning", label: "From the beginning" },
];

const MONTH_DAYS = Array.from({ length: 31 }, (_, index) => index + 1);

function toggle<T>(values: readonly T[], value: T): T[] {
  return values.includes(value) ? values.filter((item) => item !== value) : [...values, value];
}

export function HabitForm({ habitId, initial, weekStartsOn }: HabitFormProps) {
  const router = useRouter();
  const [state, setState] = useState(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [pending, startTransition] = useTransition();
  const editing = habitId !== null;
  const numeric = state.measurement !== "BOOLEAN";
  const weekdayOrder = Array.from(
    { length: 7 },
    (_, index) => ((index + weekStartsOn) % 7) as Weekday,
  );

  function set<K extends keyof HabitFormState>(key: K, value: HabitFormState[K]) {
    setState((current) => ({ ...current, [key]: value }));
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = habitInputSchema.safeParse(toHabitInput(state));
    if (!parsed.success) {
      setErrors(collectFieldErrors(parsed.error));
      toast.error("Check the highlighted fields.");
      return;
    }
    setErrors({});
    startTransition(async () => {
      const result = editing
        ? await updateHabit(habitId, parsed.data)
        : await createHabit(parsed.data);
      if (!result.ok) {
        setErrors(result.fieldErrors ?? {});
        toast.error(result.error);
        return;
      }
      toast.success(editing ? "Habit saved" : "Habit created");
      router.push("/app/habits");
    });
  }

  return (
    <form onSubmit={submit} noValidate className="flex max-w-2xl flex-col gap-8">
      <Section title="Basics">
        <Field label="Name" htmlFor="name" error={errors.name}>
          <Input
            id="name"
            value={state.name}
            maxLength={60}
            placeholder="Read, run, drink water…"
            aria-invalid={errors.name ? true : undefined}
            onChange={(event) => set("name", event.target.value)}
          />
        </Field>
        <Field
          label="Description"
          htmlFor="description"
          hint="Optional."
          error={errors.description}
        >
          <Input
            id="description"
            value={state.description}
            maxLength={280}
            onChange={(event) => set("description", event.target.value)}
          />
        </Field>
        <Field label="Colour">
          <div role="group" aria-label="Colour" className="flex flex-wrap gap-2">
            {HABIT_COLORS.map((color) => (
              <button
                key={color}
                type="button"
                data-habit-color={color}
                aria-label={color}
                aria-pressed={state.color === color}
                onClick={() => set("color", color)}
                className="ring-offset-background aria-pressed:ring-foreground size-7 rounded-full bg-(--habit) ring-offset-2 outline-none focus-visible:ring-2 aria-pressed:ring-2"
              />
            ))}
          </div>
        </Field>
      </Section>

      <Section title="What counts as done">
        <Field
          label="Type"
          hint={
            editing
              ? "The type cannot change once a habit exists."
              : "Yes / no is a simple tick. Count and minutes have a daily target."
          }
        >
          <ChoiceGroup
            label="Type"
            value={state.measurement}
            options={MEASUREMENT_OPTIONS}
            disabled={editing}
            onChange={(value) => set("measurement", value)}
          />
        </Field>
        {numeric && (
          <div className="grid gap-4 sm:grid-cols-3">
            <Field
              label={state.measurement === "DURATION" ? "Target minutes" : "Target"}
              htmlFor="target"
              error={errors.target}
            >
              <Input
                id="target"
                inputMode="numeric"
                value={state.target}
                aria-invalid={errors.target ? true : undefined}
                onChange={(event) => set("target", event.target.value)}
              />
            </Field>
            {state.measurement === "COUNT" && (
              <Field label="Unit" htmlFor="unitLabel" hint="Optional." error={errors.unitLabel}>
                <Input
                  id="unitLabel"
                  value={state.unitLabel}
                  maxLength={16}
                  placeholder="glasses"
                  onChange={(event) => set("unitLabel", event.target.value)}
                />
              </Field>
            )}
            <Field label="One click adds" htmlFor="incrementStep" error={errors.incrementStep}>
              <Input
                id="incrementStep"
                inputMode="numeric"
                value={state.incrementStep}
                aria-invalid={errors.incrementStep ? true : undefined}
                onChange={(event) => set("incrementStep", event.target.value)}
              />
            </Field>
          </div>
        )}
      </Section>

      <Section title="When">
        <Field label="Repeats" htmlFor="scheduleType">
          <NativeSelect
            id="scheduleType"
            value={state.scheduleType}
            onChange={(event) => {
              const next = SCHEDULE_OPTIONS.find((option) => option.value === event.target.value);
              if (next) set("scheduleType", next.value);
            }}
          >
            {SCHEDULE_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </NativeSelect>
        </Field>

        {state.scheduleType === "WEEKDAYS" && (
          <Field label="Days" error={errors["schedule.weekdays"]}>
            <div role="group" aria-label="Days of the week" className="flex flex-wrap gap-1.5">
              {weekdayOrder.map((weekday) => (
                <ToggleChip
                  key={weekday}
                  pressed={state.weekdays.includes(weekday)}
                  onClick={() => set("weekdays", toggle(state.weekdays, weekday))}
                  className="w-12"
                >
                  {WEEKDAY_NAMES[weekday]}
                </ToggleChip>
              ))}
            </div>
          </Field>
        )}

        {state.scheduleType === "TIMES_PER_WEEK" && (
          <Field
            label="Times a week"
            htmlFor="timesPerWeek"
            hint="Any days count. The week is done once you reach this number."
            error={errors["schedule.timesPerWeek"]}
          >
            <Input
              id="timesPerWeek"
              inputMode="numeric"
              className="w-24"
              value={state.timesPerWeek}
              aria-invalid={errors["schedule.timesPerWeek"] ? true : undefined}
              onChange={(event) => set("timesPerWeek", event.target.value)}
            />
          </Field>
        )}

        {state.scheduleType === "EVERY_N_DAYS" && (
          <Field
            label="Every how many days"
            htmlFor="intervalDays"
            hint="Counted from the start date: 3 means the start date, then every third day after it."
            error={errors["schedule.intervalDays"]}
          >
            <Input
              id="intervalDays"
              inputMode="numeric"
              className="w-24"
              value={state.intervalDays}
              aria-invalid={errors["schedule.intervalDays"] ? true : undefined}
              onChange={(event) => set("intervalDays", event.target.value)}
            />
          </Field>
        )}

        {state.scheduleType === "MONTH_DAYS" && (
          <Field
            label="Days of the month"
            hint="A day a month does not have, such as the 31st in April, is skipped."
            error={errors["schedule.monthDays"]}
          >
            <div
              role="group"
              aria-label="Days of the month"
              className="grid w-fit grid-cols-7 gap-1.5"
            >
              {MONTH_DAYS.map((day) => (
                <ToggleChip
                  key={day}
                  pressed={state.monthDays.includes(day)}
                  onClick={() => set("monthDays", toggle(state.monthDays, day))}
                  className="w-9 px-0"
                >
                  {day}
                </ToggleChip>
              ))}
            </div>
          </Field>
        )}

        <Field label="Time of day" error={errors["window.startMin"] ?? errors["window.endMin"]}>
          <div className="flex flex-wrap items-center gap-2">
            <ChoiceGroup
              label="Time of day"
              value={state.windowKind}
              options={WINDOW_OPTIONS}
              onChange={(value) => set("windowKind", value)}
            />
            {(state.windowKind === "after" || state.windowKind === "between") && (
              <Input
                type="time"
                aria-label="Window opens at"
                className="w-32"
                value={state.windowStart}
                onChange={(event) => set("windowStart", event.target.value)}
              />
            )}
            {state.windowKind === "between" && (
              <span className="text-muted-foreground text-sm">and</span>
            )}
            {(state.windowKind === "before" || state.windowKind === "between") && (
              <Input
                type="time"
                aria-label="Window closes at"
                className="w-32"
                value={state.windowEnd}
                onChange={(event) => set("windowEnd", event.target.value)}
              />
            )}
          </div>
        </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Starts on" htmlFor="startDate" error={errors.startDate}>
            <Input
              id="startDate"
              type="date"
              value={state.startDate}
              aria-invalid={errors.startDate ? true : undefined}
              onChange={(event) => set("startDate", event.target.value)}
            />
          </Field>
          <Field label="Ends on" htmlFor="endDate" hint="Optional." error={errors.endDate}>
            <Input
              id="endDate"
              type="date"
              value={state.endDate}
              min={state.startDate}
              aria-invalid={errors.endDate ? true : undefined}
              onChange={(event) => set("endDate", event.target.value)}
            />
          </Field>
        </div>
      </Section>

      <Section title="Checking in">
        <SwitchRow
          id="allowLate"
          label="Allow check-ins outside the time of day"
          hint="They count, and are marked as late. When off, today is missed once the time has passed."
          checked={state.allowLate}
          onChange={(checked) => set("allowLate", checked)}
        />
        <SwitchRow
          id="allowBackfill"
          label="Allow filling in past days"
          hint="Past days you fill in later count, and are marked as late."
          checked={state.allowBackfill}
          onChange={(checked) => set("allowBackfill", checked)}
        />
        {state.allowBackfill && (
          <div className="flex flex-col gap-2 pl-1">
            <SwitchRow
              id="limitBackfill"
              label="Only for a few days back"
              checked={state.limitBackfill}
              onChange={(checked) => set("limitBackfill", checked)}
            />
            {state.limitBackfill && (
              <Field label="Days back" htmlFor="backfillMaxDays" error={errors.backfillMaxDays}>
                <Input
                  id="backfillMaxDays"
                  inputMode="numeric"
                  className="w-24"
                  value={state.backfillMaxDays}
                  aria-invalid={errors.backfillMaxDays ? true : undefined}
                  onChange={(event) => set("backfillMaxDays", event.target.value)}
                />
              </Field>
            )}
          </div>
        )}
      </Section>

      {editing && (
        <Section title="Applying changes">
          <Field
            label="Changes to the repeat, time of day or target apply"
            hint={
              state.applyFrom === "today"
                ? "Past days keep the rule they had, so your history and streaks stay as they were."
                : "Every past day is judged again by the new rule. Streaks and missed days may change."
            }
          >
            <ChoiceGroup
              label="Apply changes"
              value={state.applyFrom}
              options={APPLY_OPTIONS}
              onChange={(value) => set("applyFrom", value)}
            />
          </Field>
        </Section>
      )}

      <div className="flex gap-2">
        <Button type="submit" disabled={pending}>
          {pending ? "Saving…" : editing ? "Save changes" : "Create habit"}
        </Button>
        <Button asChild variant="ghost">
          <Link href="/app/habits">Cancel</Link>
        </Button>
      </div>
    </form>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-4">
      <h2 className="border-b pb-2 text-sm font-medium">{title}</h2>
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
    <div className="flex flex-col gap-1.5">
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

type ToggleChipProps = {
  pressed: boolean;
  onClick: () => void;
  className?: string;
  disabled?: boolean;
  children: ReactNode;
};

function ToggleChip({ pressed, onClick, className, disabled, children }: ToggleChipProps) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "border-input focus-visible:ring-ring/50 aria-pressed:bg-foreground aria-pressed:text-background aria-pressed:border-foreground h-8 rounded-md border px-3 text-sm outline-none focus-visible:ring-3 disabled:opacity-50",
        className,
      )}
    >
      {children}
    </button>
  );
}

type ChoiceGroupProps<T extends string> = {
  label: string;
  value: T;
  options: readonly Option<T>[];
  disabled?: boolean;
  onChange: (value: T) => void;
};

function ChoiceGroup<T extends string>({
  label,
  value,
  options,
  disabled,
  onChange,
}: ChoiceGroupProps<T>) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-1.5">
      {options.map((option) => (
        <ToggleChip
          key={option.value}
          pressed={option.value === value}
          disabled={disabled}
          onClick={() => onChange(option.value)}
        >
          {option.label}
        </ToggleChip>
      ))}
    </div>
  );
}

type SwitchRowProps = {
  id: string;
  label: string;
  hint?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
};

function SwitchRow({ id, label, hint, checked, onChange }: SwitchRowProps) {
  return (
    <div className="flex items-start gap-3">
      <Switch id={id} checked={checked} onCheckedChange={onChange} className="mt-0.5" />
      <div className="flex flex-col gap-0.5">
        <Label htmlFor={id}>{label}</Label>
        {hint && <p className="text-muted-foreground text-sm">{hint}</p>}
      </div>
    </div>
  );
}
