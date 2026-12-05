/** A calendar day, "YYYY-MM-DD", with no time and no zone. Compare with `<` and `>` directly. */
export type LocalDate = string & { readonly __brand: "LocalDate" };

export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;
export type WeekStart = 0 | 1;
export type DateRange = { from: LocalDate; to: LocalDate };

export function isWeekday(value: number): value is Weekday {
  return Number.isInteger(value) && value >= 0 && value <= 6;
}

const PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
const EPOCH_WEEKDAY = 4;

function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

export function getDaysInMonth(year: number, month: number): number {
  if (month === 2) return isLeapYear(year) ? 29 : 28;
  return month === 4 || month === 6 || month === 9 || month === 11 ? 30 : 31;
}

export function isLocalDate(value: unknown): value is LocalDate {
  if (typeof value !== "string") return false;
  const match = PATTERN.exec(value);
  if (!match) return false;
  const month = Number(match[2]);
  const day = Number(match[3]);
  return month >= 1 && month <= 12 && day >= 1 && day <= getDaysInMonth(Number(match[1]), month);
}

export function parseLocalDate(value: string): LocalDate {
  if (!isLocalDate(value)) throw new RangeError(`Invalid local date: ${value}`);
  return value;
}

export function getDateParts(date: LocalDate): { year: number; month: number; day: number } {
  return {
    year: Number(date.slice(0, 4)),
    month: Number(date.slice(5, 7)),
    day: Number(date.slice(8, 10)),
  };
}

export function makeLocalDate(year: number, month: number, day: number): LocalDate {
  const text = `${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  return parseLocalDate(text);
}

/** Days since 1970-01-01. Integer arithmetic only, so no zone or DST can shift it. */
export function toEpochDay(date: LocalDate): number {
  const { year, month, day } = getDateParts(date);
  const shiftedYear = month <= 2 ? year - 1 : year;
  const era = Math.floor(shiftedYear / 400);
  const yearOfEra = shiftedYear - era * 400;
  const dayOfYear = Math.floor((153 * (month > 2 ? month - 3 : month + 9) + 2) / 5) + day - 1;
  const dayOfEra =
    yearOfEra * 365 + Math.floor(yearOfEra / 4) - Math.floor(yearOfEra / 100) + dayOfYear;
  return era * 146097 + dayOfEra - 719468;
}

export function fromEpochDay(epochDay: number): LocalDate {
  const shifted = epochDay + 719468;
  const era = Math.floor(shifted / 146097);
  const dayOfEra = shifted - era * 146097;
  const yearOfEra = Math.floor(
    (dayOfEra -
      Math.floor(dayOfEra / 1460) +
      Math.floor(dayOfEra / 36524) -
      Math.floor(dayOfEra / 146096)) /
      365,
  );
  const dayOfYear =
    dayOfEra - (365 * yearOfEra + Math.floor(yearOfEra / 4) - Math.floor(yearOfEra / 100));
  const monthIndex = Math.floor((5 * dayOfYear + 2) / 153);
  const day = dayOfYear - Math.floor((153 * monthIndex + 2) / 5) + 1;
  const month = monthIndex < 10 ? monthIndex + 3 : monthIndex - 9;
  const year = yearOfEra + era * 400 + (month <= 2 ? 1 : 0);
  return makeLocalDate(year, month, day);
}

export function addDays(date: LocalDate, days: number): LocalDate {
  return fromEpochDay(toEpochDay(date) + days);
}

/** Whole days from `from` to `to`; negative when `to` is earlier. */
export function diffDays(from: LocalDate, to: LocalDate): number {
  return toEpochDay(to) - toEpochDay(from);
}

export function getWeekday(date: LocalDate): Weekday {
  const weekday = (((toEpochDay(date) % 7) + 7 + EPOCH_WEEKDAY) % 7) as Weekday;
  return weekday;
}

export function startOfWeek(date: LocalDate, weekStartsOn: WeekStart): LocalDate {
  return addDays(date, -((getWeekday(date) - weekStartsOn + 7) % 7));
}

export function endOfWeek(date: LocalDate, weekStartsOn: WeekStart): LocalDate {
  return addDays(startOfWeek(date, weekStartsOn), 6);
}

export function startOfMonth(date: LocalDate): LocalDate {
  const { year, month } = getDateParts(date);
  return makeLocalDate(year, month, 1);
}

export function endOfMonth(date: LocalDate): LocalDate {
  const { year, month } = getDateParts(date);
  return makeLocalDate(year, month, getDaysInMonth(year, month));
}

/** Same day in another month, clamped to that month's length. */
export function addMonths(date: LocalDate, months: number): LocalDate {
  const { year, month, day } = getDateParts(date);
  const index = year * 12 + (month - 1) + months;
  const targetYear = Math.floor(index / 12);
  const targetMonth = index - targetYear * 12 + 1;
  return makeLocalDate(
    targetYear,
    targetMonth,
    Math.min(day, getDaysInMonth(targetYear, targetMonth)),
  );
}

export function minDate(a: LocalDate, b: LocalDate): LocalDate {
  return a <= b ? a : b;
}

export function maxDate(a: LocalDate, b: LocalDate): LocalDate {
  return a >= b ? a : b;
}

/** Every day in the range, inclusive. Empty when the range is reversed. */
export function eachDay(range: DateRange): LocalDate[] {
  const first = toEpochDay(range.from);
  const count = toEpochDay(range.to) - first + 1;
  return count > 0 ? Array.from({ length: count }, (_, index) => fromEpochDay(first + index)) : [];
}
