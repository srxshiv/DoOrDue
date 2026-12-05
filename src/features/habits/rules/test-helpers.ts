import type { LocalDateTime } from "./clock";
import { parseLocalDate, type LocalDate } from "./local-date";
import type {
  CheckInMap,
  CheckInRecord,
  HabitDefinition,
  RuleVersion,
  Schedule,
  TimeWindow,
} from "./types";

export const d = parseLocalDate;

export function at(date: string, time = "12:00"): LocalDateTime {
  const [hours, minutes] = time.split(":").map(Number);
  return { date: d(date), minutes: (hours ?? 0) * 60 + (minutes ?? 0) };
}

export const ALL_DAY: TimeWindow = { startMin: null, endMin: null };

export function rule(
  schedule: Schedule,
  overrides: Partial<Omit<RuleVersion, "schedule">> = {},
): RuleVersion {
  return { effectiveFrom: d("2026-01-01"), schedule, window: ALL_DAY, target: 1, ...overrides };
}

export function habit(overrides: Partial<HabitDefinition> = {}): HabitDefinition {
  return {
    id: "habit-1",
    measurement: "BOOLEAN",
    startDate: d("2026-01-01"),
    endDate: null,
    archived: false,
    rules: [rule({ type: "DAILY" })],
    pauses: [],
    allowLate: true,
    allowBackfill: true,
    backfillMaxDays: null,
    ...overrides,
  };
}

/** Check-ins from `{ "2026-12-01": 1 }`, each completed at noon on its own day unless given in full. */
export function checkIns(entries: Record<string, number | CheckInRecord>): CheckInMap {
  const map = new Map<LocalDate, CheckInRecord>();
  for (const [date, entry] of Object.entries(entries)) {
    map.set(d(date), typeof entry === "number" ? { value: entry, completedAt: at(date) } : entry);
  }
  return map;
}
