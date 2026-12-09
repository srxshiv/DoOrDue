import { formatMonthName, formatShortDate } from "@/features/grid/grid-range";
import {
  addDays,
  addMonths,
  diffDays,
  endOfMonth,
  endOfWeek,
  getDateParts,
  isLocalDate,
  makeLocalDate,
  minDate,
  startOfMonth,
  startOfWeek,
  type DateRange,
  type LocalDate,
  type WeekStart,
} from "@/features/habits/rules/local-date";
import type { Granularity } from "@/features/progress/day-summary";

export const PERIODS = ["week", "month", "year", "all", "custom"] as const;
export type PeriodKind = (typeof PERIODS)[number];

export const TABS = ["overview", "activity", "habits"] as const;
export type ProgressTab = (typeof TABS)[number];

/** Where the Progress page is looking, as its URL says. */
export type ProgressQuery = {
  tab: ProgressTab;
  period: PeriodKind;
  /** The day the week, month or year is built around. Null means today. */
  anchor: LocalDate | null;
  /** Only for a custom period. */
  from: LocalDate | null;
  to: LocalDate | null;
  /** How the trend is grouped. Null lets the length of the period decide. */
  by: Granularity | null;
  /** The day picked in the calendar. */
  day: LocalDate | null;
};

type RawParams = Record<string, string | string[] | undefined>;

function pick<T extends string>(value: unknown, allowed: readonly T[], fallback: T): T {
  return allowed.find((item) => item === value) ?? fallback;
}

export function parseProgressQuery(params: RawParams): ProgressQuery {
  const by = pick(params.by, ["day", "week", "month", "auto"] as const, "auto");
  return {
    tab: pick(params.tab, TABS, "overview"),
    period: pick(params.period, PERIODS, "month"),
    anchor: isLocalDate(params.date) ? params.date : null,
    from: isLocalDate(params.from) ? params.from : null,
    to: isLocalDate(params.to) ? params.to : null,
    by: by === "auto" ? null : by,
    day: isLocalDate(params.day) ? params.day : null,
  };
}

/** The page's URL for a query, leaving out whatever is at its default. */
export function buildProgressHref(query: ProgressQuery): string {
  const params = new URLSearchParams();
  if (query.tab !== "overview") params.set("tab", query.tab);
  if (query.period !== "month") params.set("period", query.period);
  if (query.anchor !== null && query.period !== "all" && query.period !== "custom") {
    params.set("date", query.anchor);
  }
  if (query.period === "custom") {
    if (query.from !== null) params.set("from", query.from);
    if (query.to !== null) params.set("to", query.to);
  }
  if (query.by !== null) params.set("by", query.by);
  if (query.day !== null) params.set("day", query.day);
  const text = params.toString();
  return text ? `/app/progress?${text}` : "/app/progress";
}

/**
 * The days a period covers. "All time" runs from the first habit's start to today, and a
 * custom period with missing or backwards dates falls back to the last 30 days.
 */
export function resolvePeriodRange(
  query: Pick<ProgressQuery, "period" | "anchor" | "from" | "to">,
  today: LocalDate,
  weekStartsOn: WeekStart,
  earliest: LocalDate,
): DateRange {
  const anchor = query.anchor ?? today;
  switch (query.period) {
    case "week":
      return { from: startOfWeek(anchor, weekStartsOn), to: endOfWeek(anchor, weekStartsOn) };
    case "month":
      return { from: startOfMonth(anchor), to: endOfMonth(anchor) };
    case "year": {
      const { year } = getDateParts(anchor);
      return { from: makeLocalDate(year, 1, 1), to: makeLocalDate(year, 12, 31) };
    }
    case "all":
      return { from: minDate(earliest, today), to: today };
    case "custom":
      return query.from !== null && query.to !== null && query.from <= query.to
        ? { from: query.from, to: query.to }
        : { from: addDays(today, -29), to: today };
  }
}

/** The anchor one period earlier or later. Null for periods that do not step. */
export function shiftPeriod(
  period: PeriodKind,
  anchor: LocalDate,
  direction: -1 | 1,
): LocalDate | null {
  if (period === "week") return addDays(anchor, 7 * direction);
  if (period === "month") return addMonths(startOfMonth(anchor), direction);
  if (period === "year") return addMonths(startOfMonth(anchor), 12 * direction);
  return null;
}

/** The stretch of the same kind just before `range`, to compare against. Null for "all time". */
export function getPreviousRange(period: PeriodKind, range: DateRange): DateRange | null {
  if (period === "all") return null;
  if (period === "month") {
    const from = addMonths(range.from, -1);
    return { from, to: endOfMonth(from) };
  }
  if (period === "year") {
    const { year } = getDateParts(range.from);
    return { from: makeLocalDate(year - 1, 1, 1), to: makeLocalDate(year - 1, 12, 31) };
  }
  const length = diffDays(range.from, range.to) + 1;
  return { from: addDays(range.from, -length), to: addDays(range.from, -1) };
}

/** "7 – 13 Dec 2026", "December 2026", "2026", "All time". */
export function formatPeriodTitle(period: PeriodKind, range: DateRange): string {
  const from = getDateParts(range.from);
  const to = getDateParts(range.to);
  if (period === "all") return "All time";
  if (period === "year") return String(from.year);
  if (period === "month") return `${formatMonthName(range.from)} ${from.year}`;
  const end = `${formatShortDate(range.to)} ${to.year}`;
  if (from.year !== to.year) return `${formatShortDate(range.from)} ${from.year} – ${end}`;
  if (from.month !== to.month) return `${formatShortDate(range.from)} – ${end}`;
  return `${from.day} – ${end}`;
}

/** What the period is called when comparing against it: "the previous month". */
export function describePreviousPeriod(period: PeriodKind): string {
  if (period === "week") return "the week before";
  if (period === "month") return "the month before";
  if (period === "year") return "the year before";
  return "the same stretch before";
}

/** Days for up to a month and a half, weeks for up to half a year, months beyond that. */
export function pickGranularity(range: DateRange): Granularity {
  const days = diffDays(range.from, range.to) + 1;
  if (days <= 45) return "day";
  return days <= 190 ? "week" : "month";
}
