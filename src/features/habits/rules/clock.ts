import { makeLocalDate, type LocalDate } from "./local-date";

/** A wall-clock moment in some zone: the day and the minutes since its midnight. */
export type LocalDateTime = { date: LocalDate; minutes: number };

const formatters = new Map<string, Intl.DateTimeFormat>();

function getFormatter(timeZone: string): Intl.DateTimeFormat {
  let formatter = formatters.get(timeZone);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat("en-US", {
      timeZone,
      hourCycle: "h23",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    });
    formatters.set(timeZone, formatter);
  }
  return formatter;
}

/** The only place a time zone is applied: what the wall clock in `timeZone` reads at `instant`. */
export function toLocalDateTime(instant: Date, timeZone: string): LocalDateTime {
  const parts: Partial<Record<Intl.DateTimeFormatPartTypes, number>> = {};
  for (const part of getFormatter(timeZone).formatToParts(instant))
    parts[part.type] = Number(part.value);
  const { year, month, day, hour, minute } = parts;
  if (
    year === undefined ||
    month === undefined ||
    day === undefined ||
    hour === undefined ||
    minute === undefined
  ) {
    throw new RangeError(`Could not read the local time in ${timeZone}`);
  }
  return { date: makeLocalDate(year, month, day), minutes: hour * 60 + minute };
}
