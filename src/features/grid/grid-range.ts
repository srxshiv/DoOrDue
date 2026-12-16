import {
  addDays,
  addMonths,
  endOfMonth,
  endOfWeek,
  getDateParts,
  getWeekday,
  startOfMonth,
  startOfWeek,
  type DateRange,
  type LocalDate,
  type WeekStart,
} from "@/features/habits/rules/local-date";

export type GridView = "week" | "month";

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];
const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export function parseGridView(value: unknown): GridView {
  return value === "month" ? "month" : "week";
}

/** The days the grid shows: the week or the month that contains `anchor`. */
export function resolveGridRange(
  view: GridView,
  anchor: LocalDate,
  weekStartsOn: WeekStart,
): DateRange {
  return view === "month"
    ? { from: startOfMonth(anchor), to: endOfMonth(anchor) }
    : { from: startOfWeek(anchor, weekStartsOn), to: endOfWeek(anchor, weekStartsOn) };
}

/** The anchor of the previous or next week or month. */
export function shiftAnchor(view: GridView, anchor: LocalDate, direction: -1 | 1): LocalDate {
  return view === "month"
    ? addMonths(startOfMonth(anchor), direction)
    : addDays(anchor, 7 * direction);
}

/** Widens a range to whole weeks, so weekly quotas at its edges can be judged. */
export function expandToWeeks(range: DateRange, weekStartsOn: WeekStart): DateRange {
  return { from: startOfWeek(range.from, weekStartsOn), to: endOfWeek(range.to, weekStartsOn) };
}

/** Every habit since it began, a dot a day. It has no dates to move between. */
export const ALL_TIME_HREF = "/app/grid?view=all";

export function buildGridHref(view: GridView, date: LocalDate | null): string {
  const params = new URLSearchParams();
  if (view !== "week") params.set("view", view);
  if (date !== null) params.set("date", date);
  const query = params.toString();
  return query ? `/app/grid?${query}` : "/app/grid";
}

function getMonthName(month: number, length: "long" | "short"): string {
  const name = MONTHS[month - 1] ?? "";
  return length === "short" ? name.slice(0, 3) : name;
}

/** "3 Jun 2026". */
export function formatDayMonthYear(date: LocalDate): string {
  const { year, month, day } = getDateParts(date);
  return `${day} ${getMonthName(month, "short")} ${year}`;
}

/** "December 2026" for a month, "30 Nov – 6 Dec 2026" for a week. */
export function formatRangeTitle(view: GridView, range: DateRange): string {
  const from = getDateParts(range.from);
  const to = getDateParts(range.to);
  if (view === "month") return `${getMonthName(from.month, "long")} ${from.year}`;
  const end = `${to.day} ${getMonthName(to.month, "short")} ${to.year}`;
  if (from.year !== to.year)
    return `${from.day} ${getMonthName(from.month, "short")} ${from.year} – ${end}`;
  if (from.month !== to.month) return `${from.day} ${getMonthName(from.month, "short")} – ${end}`;
  return `${from.day} – ${end}`;
}

/** "Saturday 5 December 2026". */
export function formatLongDate(date: LocalDate): string {
  const { year, month, day } = getDateParts(date);
  return `${WEEKDAYS[getWeekday(date)]} ${day} ${getMonthName(month, "long")} ${year}`;
}

/** "December". */
export function formatMonthName(date: LocalDate): string {
  return getMonthName(getDateParts(date).month, "long");
}

/** "30 Nov". */
export function formatShortDate(date: LocalDate): string {
  const { month, day } = getDateParts(date);
  return `${day} ${getMonthName(month, "short")}`;
}

/** The column heading for a day: the weekday's first letters and the day of the month. */
export function getDayHeading(date: LocalDate): { weekday: string; day: number } {
  return { weekday: (WEEKDAYS[getWeekday(date)] ?? "").slice(0, 2), day: getDateParts(date).day };
}
