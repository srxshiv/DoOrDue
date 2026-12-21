"use client";

import {
  CalendarPlus,
  ChevronDown,
  Hash,
  Smile,
  SquareCheck,
  Timer,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition, type FormEvent, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Switch } from "@/components/ui/switch";
import { createHabit, updateHabit } from "@/features/habits/actions";
import { HABIT_COLORS } from "@/features/habits/colors";
import { HabitPreview } from "@/features/habits/components/habit-preview";
import { WEEKDAY_NAMES } from "@/features/habits/describe";
import {
  readAmount,
  switchMeasurement,
  toHabitInput,
  type HabitFormState,
  type WindowKind,
} from "@/features/habits/form-state";
import { HABIT_ICONS } from "@/features/habits/icons";
import type { LocalDate, Weekday, WeekStart } from "@/features/habits/rules/local-date";
import type { Measurement, Schedule } from "@/features/habits/rules/types";
import { habitInputSchema } from "@/features/habits/schema";
import { collectFieldErrors } from "@/lib/action-result";
import { formatDuration } from "@/lib/format";
import { cn } from "@/lib/utils";

type HabitFormProps = {
  /** Null when creating. */
  habitId: string | null;
  initial: HabitFormState;
  today: LocalDate;
  weekStartsOn: WeekStart;
};

type Option<T extends string> = { value: T; label: string };

const MEASUREMENT_OPTIONS: (Option<Measurement> & { icon: LucideIcon; hint: string })[] = [
  { value: "BOOLEAN", label: "Yes / no", icon: SquareCheck, hint: "Done or not" },
  { value: "COUNT", label: "Count", icon: Hash, hint: "Like 8 glasses" },
  { value: "DURATION", label: "Duration", icon: Timer, hint: "Like 30 minutes" },
];

const SCHEDULE_OPTIONS: Option<Schedule["type"]>[] = [
  { value: "DAILY", label: "Every day" },
  { value: "WEEKDAYS", label: "Days of the week" },
  { value: "TIMES_PER_WEEK", label: "Times a week" },
  { value: "EVERY_N_DAYS", label: "Every few days" },
  { value: "MONTH_DAYS", label: "Days of the month" },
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
const ADVANCED_FIELDS = ["backfillMaxDays"];

function toggle<T>(values: readonly T[], value: T): T[] {
  return values.includes(value) ? values.filter((item) => item !== value) : [...values, value];
}

/** "= 1 h 30 min each day it is due" for time, so it is clear how the typing was read. */
/** "= 1 h 30 min" for time, so it is clear how the typing was read. */
function describeAmountField(
  state: HabitFormState,
  field: "target" | "incrementStep",
): string | undefined {
  if (state.measurement !== "DURATION") return undefined;
  const minutes = readAmount(state, field);
  if (minutes === null || minutes === 0) return "Like 2h, 45m or 1h 30m.";
  return `= ${formatDuration(minutes)}`;
}

function hasCustomCheckInRules(state: HabitFormState): boolean {
  return !state.allowLate || !state.allowBackfill || state.limitBackfill;
}

export function HabitForm({ habitId, initial, today, weekStartsOn }: HabitFormProps) {
  const router = useRouter();
  const [state, setState] = useState(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [advancedOpen, setAdvancedOpen] = useState(() => hasCustomCheckInRules(initial));
  const [pending, startTransition] = useTransition();
  const editing = habitId !== null;
  const numeric = state.measurement !== "BOOLEAN";
  const time = state.measurement === "DURATION";
  const weekdayOrder = Array.from(
    { length: 7 },
    (_, index) => ((index + weekStartsOn) % 7) as Weekday,
  );

  function set<K extends keyof HabitFormState>(key: K, value: HabitFormState[K]) {
    setState((current) => ({ ...current, [key]: value }));
  }

  function showErrors(fieldErrors: Record<string, string>) {
    setErrors(fieldErrors);
    if (ADVANCED_FIELDS.some((field) => field in fieldErrors)) setAdvancedOpen(true);
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = habitInputSchema.safeParse(toHabitInput(state));
    if (!parsed.success) {
      showErrors(collectFieldErrors(parsed.error));
      toast.error("Check the highlighted fields.");
      return;
    }
    setErrors({});
    startTransition(async () => {
      const result = editing
        ? await updateHabit(habitId, parsed.data)
        : await createHabit(parsed.data);
      if (!result.ok) {
        showErrors(result.fieldErrors ?? {});
        toast.error(result.error);
        return;
      }
      toast.success(editing ? "Habit saved" : "Habit created");
      router.push("/app/habits");
    });
  }

  return (
    <form
      onSubmit={submit}
      noValidate
      className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_22rem] xl:grid-cols-[minmax(0,1fr)_26rem] xl:gap-8"
    >
      <div className="flex min-w-0 flex-col gap-5">
        <Section title="Basics">
          <div className="flex items-start gap-3">
            <Field label="Icon">
              <IconPicker
                value={state.icon}
                color={state.color}
                onChange={(icon) => set("icon", icon)}
              />
            </Field>
            <div className="min-w-0 flex-1">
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
            </div>
          </div>
          <Field label="Description" htmlFor="description" error={errors.description}>
            <Input
              id="description"
              value={state.description}
              maxLength={280}
              onChange={(event) => set("description", event.target.value)}
            />
          </Field>
          <Field label="Colour">
            <div role="group" aria-label="Colour" className="flex flex-wrap gap-2.5">
              {HABIT_COLORS.map((color) => (
                <button
                  key={color}
                  type="button"
                  data-habit-color={color}
                  aria-label={color}
                  aria-pressed={state.color === color}
                  onClick={() => set("color", color)}
                  className="ring-offset-background aria-pressed:ring-foreground size-8 rounded-full bg-(--habit) ring-offset-2 transition-transform outline-none hover:scale-110 focus-visible:ring-2 aria-pressed:ring-2"
                />
              ))}
            </div>
          </Field>
        </Section>

        <Section
          title="How it is tracked"
          description={editing ? "Fixed once a habit exists." : undefined}
        >
          <div role="group" aria-label="Type" className="grid gap-2.5 sm:grid-cols-3">
            {MEASUREMENT_OPTIONS.map(({ value, label, icon: Icon, hint }) => (
              <button
                key={value}
                type="button"
                aria-label={label}
                aria-pressed={state.measurement === value}
                disabled={editing}
                onClick={() => setState((current) => switchMeasurement(current, value))}
                className="bg-muted/60 focus-visible:ring-ring/50 aria-pressed:bg-accent aria-pressed:ring-primary hover:bg-muted flex flex-col gap-1 rounded-xl p-3.5 text-left transition-colors outline-none focus-visible:ring-3 disabled:pointer-events-none disabled:opacity-60 aria-pressed:ring-2"
              >
                <span className="flex items-center gap-2 font-medium">
                  <Icon className="size-4.5" aria-hidden />
                  {label}
                </span>
                <span className="text-muted-foreground text-sm">{hint}</span>
              </button>
            ))}
          </div>

          {numeric && (
            <div className="grid gap-4 sm:grid-cols-3">
              <Field
                label="Target"
                htmlFor="target"
                hint={describeAmountField(state, "target")}
                error={errors.target}
              >
                <Input
                  id="target"
                  inputMode={time ? "text" : "numeric"}
                  placeholder={time ? "1h 30m" : undefined}
                  autoComplete="off"
                  value={state.target}
                  aria-invalid={errors.target ? true : undefined}
                  onChange={(event) => set("target", event.target.value)}
                />
              </Field>
              {state.measurement === "COUNT" && (
                <Field label="Unit" htmlFor="unitLabel" error={errors.unitLabel}>
                  <Input
                    id="unitLabel"
                    value={state.unitLabel}
                    maxLength={16}
                    placeholder="glasses (optional)"
                    onChange={(event) => set("unitLabel", event.target.value)}
                  />
                </Field>
              )}
              <Field
                label="One click adds"
                htmlFor="incrementStep"
                hint={describeAmountField(state, "incrementStep")}
                error={errors.incrementStep}
              >
                <Input
                  id="incrementStep"
                  inputMode={time ? "text" : "numeric"}
                  placeholder={time ? "15m" : undefined}
                  autoComplete="off"
                  value={state.incrementStep}
                  aria-invalid={errors.incrementStep ? true : undefined}
                  onChange={(event) => set("incrementStep", event.target.value)}
                />
              </Field>
            </div>
          )}
        </Section>

        <Section title="Schedule">
          <Field label="Repeats">
            <ChoiceGroup
              label="Repeats"
              value={state.scheduleType}
              options={SCHEDULE_OPTIONS}
              onChange={(value) => set("scheduleType", value)}
            />
          </Field>

          {state.scheduleType === "WEEKDAYS" && (
            <Field label="Days" error={errors["schedule.weekdays"]}>
              <div role="group" aria-label="Days of the week" className="flex flex-wrap gap-1.5">
                {weekdayOrder.map((weekday) => (
                  <ToggleChip
                    key={weekday}
                    pressed={state.weekdays.includes(weekday)}
                    onClick={() => set("weekdays", toggle(state.weekdays, weekday))}
                    className="w-14"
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
              hint="On any days of the week."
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
              hint="Counted from the start date."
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
            <Field label="Days of the month" error={errors["schedule.monthDays"]}>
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
                    className="w-10 px-0"
                  >
                    {day}
                  </ToggleChip>
                ))}
              </div>
            </Field>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <Field
              label="Starts on"
              htmlFor="startDate"
              hint="Days before it are not counted as missed."
              error={errors.startDate}
            >
              <Input
                id="startDate"
                type="date"
                value={state.startDate}
                aria-invalid={errors.startDate ? true : undefined}
                onChange={(event) => set("startDate", event.target.value)}
              />
            </Field>
            <Field
              label="Ends on"
              htmlFor="endDate"
              optional
              hint="Leave it empty to keep the habit going."
              error={errors.endDate}
            >
              <EndDateInput
                id="endDate"
                value={state.endDate}
                min={state.startDate}
                invalid={Boolean(errors.endDate)}
                onChange={(value) => set("endDate", value)}
              />
            </Field>
          </div>
        </Section>

        <Section title="Time of day">
          <Field label="When" error={errors["window.startMin"] ?? errors["window.endMin"]}>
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
        </Section>

        <section className="surface">
          <button
            type="button"
            aria-expanded={advancedOpen}
            aria-controls="check-in-rules"
            onClick={() => setAdvancedOpen((open) => !open)}
            className="focus-visible:ring-ring/50 flex w-full items-center justify-between gap-4 rounded-xl p-5 text-left outline-none focus-visible:ring-3 sm:p-6"
          >
            <span className="flex items-baseline gap-2">
              <span className="text-base font-semibold">Check-in rules</span>
              {hasCustomCheckInRules(state) && (
                <span className="text-muted-foreground text-sm">Customised</span>
              )}
            </span>
            <ChevronDown
              aria-hidden
              className={cn("size-5 shrink-0 transition-transform", advancedOpen && "rotate-180")}
            />
          </button>
          {advancedOpen && (
            <div id="check-in-rules" className="flex flex-col gap-4 px-5 pb-5 sm:px-6 sm:pb-6">
              <SwitchRow
                id="allowLate"
                label="Allow check-ins outside the time of day"
                hint="They count, marked as late."
                checked={state.allowLate}
                onChange={(checked) => set("allowLate", checked)}
              />
              <SwitchRow
                id="allowBackfill"
                label="Allow filling in past days"
                hint="They count, marked as late."
                checked={state.allowBackfill}
                onChange={(checked) => set("allowBackfill", checked)}
              />
              {state.allowBackfill && (
                <div className="flex flex-col gap-3 pl-12">
                  <SwitchRow
                    id="limitBackfill"
                    label="Only for a few days back"
                    checked={state.limitBackfill}
                    onChange={(checked) => set("limitBackfill", checked)}
                  />
                  {state.limitBackfill && (
                    <Field
                      label="Days back"
                      htmlFor="backfillMaxDays"
                      error={errors.backfillMaxDays}
                    >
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
            </div>
          )}
        </section>

        {editing && (
          <Section title="Applying changes">
            <Field
              label="The new rule applies"
              hint={
                state.applyFrom === "today"
                  ? "Past days keep their old rule."
                  : "Past days are judged again by the new rule."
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
          <Button type="submit" size="lg" disabled={pending}>
            {pending ? "Saving…" : editing ? "Save changes" : "Create habit"}
          </Button>
          <Button asChild variant="ghost" size="lg">
            <Link href={editing ? `/app/habits/${habitId}` : "/app/habits"}>Cancel</Link>
          </Button>
        </div>
      </div>

      <aside className="max-lg:order-first lg:sticky lg:top-24">
        <HabitPreview state={state} today={today} />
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
  description?: string;
  children: ReactNode;
}) {
  return (
    <section className="surface flex flex-col gap-5 p-5 sm:p-6">
      <div className="flex items-baseline gap-2">
        <h2 className="text-base font-semibold">{title}</h2>
        {description && <span className="text-muted-foreground text-sm">{description}</span>}
      </div>
      {children}
    </section>
  );
}

type FieldProps = {
  label: string;
  htmlFor?: string;
  optional?: boolean;
  hint?: string;
  error?: string;
  children: ReactNode;
};

function Field({ label, htmlFor, optional, hint, error, children }: FieldProps) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-baseline gap-2">
        {htmlFor ? (
          <Label htmlFor={htmlFor}>{label}</Label>
        ) : (
          <span className="text-sm leading-none font-medium">{label}</span>
        )}
        {optional && <span className="text-muted-foreground text-xs">Optional</span>}
      </div>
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

type EndDateInputProps = {
  id: string;
  value: string;
  min: string;
  invalid: boolean;
  onChange: (value: string) => void;
};

/**
 * Keeps the date box hidden until the user asks for one: Safari draws today's date into an
 * empty date box, and iOS fills it in as soon as the box is tapped.
 */
function EndDateInput({ id, value, min, invalid, onChange }: EndDateInputProps) {
  const [open, setOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  function openDateBox() {
    flushSync(() => setOpen(true));
    const input = inputRef.current;
    if (!input) return;
    input.focus();
    try {
      input.showPicker();
    } catch {
      // Some browsers refuse to open the picker from script; the focused box still takes typing.
    }
  }

  function clearDate() {
    flushSync(() => {
      onChange("");
      setOpen(false);
    });
    triggerRef.current?.focus();
  }

  if (value === "" && !open) {
    return (
      <button
        ref={triggerRef}
        id={id}
        type="button"
        aria-describedby={`${id}-none`}
        onClick={openDateBox}
        className="border-input text-muted-foreground hover:border-ring hover:text-foreground focus-visible:border-ring focus-visible:ring-ring/50 dark:bg-input/30 flex h-10 w-full items-center justify-between rounded-lg border border-dashed px-3 text-base transition-colors outline-none focus-visible:ring-3 md:text-sm"
      >
        <span id={`${id}-none`}>No end date</span>
        <CalendarPlus className="size-4" aria-hidden />
      </button>
    );
  }

  return (
    <div
      className="flex gap-2"
      onBlur={(event) => {
        const next = event.relatedTarget;
        // A picker opening can blur the box with nowhere to go; only collapse when focus moved on.
        if (value === "" && next !== null && !event.currentTarget.contains(next)) setOpen(false);
      }}
    >
      <Input
        ref={inputRef}
        id={id}
        type="date"
        value={value}
        min={min}
        aria-invalid={invalid || undefined}
        onChange={(event) => onChange(event.target.value)}
      />
      <Button type="button" variant="outline" onClick={clearDate}>
        No end
      </Button>
    </div>
  );
}

type IconPickerProps = { value: string; color: string; onChange: (icon: string) => void };

function IconPicker({ value, color, onChange }: IconPickerProps) {
  const [open, setOpen] = useState(false);
  const pick = (icon: string) => {
    onChange(icon);
    setOpen(false);
  };
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          data-habit-color={color}
          aria-label={value ? `Icon: ${value}. Change` : "Choose an icon"}
          className="border-input focus-visible:ring-ring/50 hover:bg-muted/60 flex size-10 items-center justify-center rounded-full border bg-(--habit)/12 text-xl leading-none outline-none focus-visible:ring-3"
        >
          {value || <Smile className="text-muted-foreground size-5" aria-hidden />}
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-80">
        <div role="group" aria-label="Icons" className="grid grid-cols-8 gap-1">
          {HABIT_ICONS.map((icon) => (
            <button
              key={icon}
              type="button"
              aria-label={icon}
              aria-pressed={value === icon}
              onClick={() => pick(icon)}
              className="hover:bg-muted aria-pressed:bg-muted focus-visible:ring-ring/50 flex size-9 items-center justify-center rounded-md text-xl leading-none outline-none focus-visible:ring-3"
            >
              {icon}
            </button>
          ))}
        </div>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="mt-2 w-full"
          disabled={value === ""}
          onClick={() => pick("")}
        >
          No icon
        </Button>
      </PopoverContent>
    </Popover>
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
        "bg-muted/70 focus-visible:ring-ring/50 aria-pressed:bg-primary aria-pressed:text-primary-foreground hover:bg-muted h-9 rounded-full px-4 text-sm transition-colors outline-none focus-visible:ring-3 disabled:opacity-50",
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
