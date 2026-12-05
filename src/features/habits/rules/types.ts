import type { LocalDateTime } from "./clock";
import type { LocalDate, Weekday } from "./local-date";

export type Schedule =
  | { type: "DAILY" }
  | { type: "WEEKDAYS"; weekdays: readonly Weekday[] }
  | { type: "TIMES_PER_WEEK"; timesPerWeek: number }
  | { type: "EVERY_N_DAYS"; intervalDays: number; anchorDate: LocalDate }
  | { type: "MONTH_DAYS"; monthDays: readonly number[] };

/** Minutes since local midnight. `startMin` is inclusive, `endMin` exclusive; null means unbounded. */
export type TimeWindow = { startMin: number | null; endMin: number | null };

export type RuleVersion = {
  effectiveFrom: LocalDate;
  schedule: Schedule;
  window: TimeWindow;
  target: number;
};

export type Measurement = "BOOLEAN" | "COUNT" | "DURATION";

export type Pause = { startDate: LocalDate; endDate: LocalDate | null };

export type HabitDefinition = {
  id: string;
  measurement: Measurement;
  startDate: LocalDate;
  endDate: LocalDate | null;
  archived: boolean;
  /** Ascending by `effectiveFrom`, never empty. */
  rules: readonly RuleVersion[];
  pauses: readonly Pause[];
  allowLate: boolean;
  allowBackfill: boolean;
  backfillMaxDays: number | null;
};

export type CheckInRecord = {
  value: number;
  /** When the value first reached the target, on the user's wall clock. */
  completedAt: LocalDateTime | null;
};

export type CheckInMap = ReadonlyMap<LocalDate, CheckInRecord>;

/** `flexible`: a day of an N-times-a-week rule, where any day can count toward the week. */
export type Expectation = "required" | "flexible" | "none";
