import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { HabitActions } from "@/features/habits/components/habit-actions";
import type { HabitRecord } from "@/features/habits/data";
import { describeAmount, describeSchedule, describeWindow } from "@/features/habits/describe";
import type { LocalDate, WeekStart } from "@/features/habits/rules/local-date";
import { isPausedOn, resolveRule } from "@/features/habits/rules/schedule";

type HabitListProps = {
  habits: readonly HabitRecord[];
  archived: boolean;
  today: LocalDate;
  weekStartsOn: WeekStart;
};

function getStatusLabel(habit: HabitRecord, today: LocalDate): string | null {
  const { definition } = habit;
  if (definition.endDate !== null && definition.endDate < today) return "Ended";
  if (definition.startDate > today) return "Not started";
  return isPausedOn(definition, today) ? "Paused" : null;
}

export function HabitList({ habits, archived, today, weekStartsOn }: HabitListProps) {
  return (
    <ul className="divide-y rounded-lg border">
      {habits.map((habit, index) => {
        const rule = resolveRule(habit.definition, today);
        const summary = [
          describeSchedule(rule.schedule, weekStartsOn),
          describeWindow(rule.window),
          describeAmount(habit.definition.measurement, rule.target, habit.unitLabel),
        ].filter(Boolean);
        const status = getStatusLabel(habit, today);

        return (
          <li
            key={habit.id}
            data-habit-color={habit.color}
            className="flex items-center gap-3 px-3 py-2.5"
          >
            <span aria-hidden className="size-2.5 shrink-0 rounded-full bg-(--habit)" />
            <div className="flex min-w-0 flex-1 flex-col">
              <span className="flex items-center gap-2">
                {archived ? (
                  <span className="truncate font-medium">{habit.name}</span>
                ) : (
                  <Link
                    href={`/app/habits/${habit.id}/edit`}
                    className="truncate font-medium underline-offset-4 hover:underline"
                  >
                    {habit.name}
                  </Link>
                )}
                {status && <Badge variant="secondary">{status}</Badge>}
              </span>
              <span className="text-muted-foreground truncate text-sm">{summary.join(" · ")}</span>
            </div>
            <HabitActions
              id={habit.id}
              name={habit.name}
              archived={archived}
              paused={isPausedOn(habit.definition, today)}
              canMoveUp={index > 0}
              canMoveDown={index < habits.length - 1}
            />
          </li>
        );
      })}
    </ul>
  );
}
