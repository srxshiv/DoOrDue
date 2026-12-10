/** What a number typed on its own means. */
export type BareUnit = "minutes" | "hours";

const UNIT_MINUTES: Record<string, number> = {
  h: 60,
  hr: 60,
  hrs: 60,
  hour: 60,
  hours: 60,
  m: 1,
  min: 1,
  mins: 1,
  minute: 1,
  minutes: 1,
};

const PART = /(\d+(?:\.\d+)?|\.\d+)\s*([a-z]*)\s*/y;

/**
 * Typed time as whole minutes: "4h", "3h 30m", "1h30", "90 min", "1:30" or "2.5h". A number on
 * its own is read in `bareUnit`. Null for anything that is not a length of time.
 */
export function parseDuration(text: string, bareUnit: BareUnit = "minutes"): number | null {
  const input = text.trim().toLowerCase();
  if (input === "") return null;

  const clock = /^(\d+):([0-5]\d)$/.exec(input);
  if (clock) return Number(clock[1]) * 60 + Number(clock[2]);

  if (/^(\d+(\.\d+)?|\.\d+)$/.test(input)) {
    return Math.round(Number(input) * (bareUnit === "hours" ? 60 : 1));
  }

  let total = 0;
  let previousScale = Number.POSITIVE_INFINITY;
  let index = 0;
  while (index < input.length) {
    PART.lastIndex = index;
    const match = PART.exec(input);
    if (!match) return null;
    const [, amount = "", unit = ""] = match;
    // A unitless number is only allowed as the minutes after hours, as in "1h30".
    const scale = unit === "" ? (previousScale === 60 ? 1 : undefined) : UNIT_MINUTES[unit];
    if (scale === undefined || scale >= previousScale) return null;
    total += Number(amount) * scale;
    previousScale = scale;
    index = PART.lastIndex;
  }
  return Math.round(total);
}

/** Minutes as they would be typed: "45m", "4h", "1h 30m". */
export function formatDurationInput(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (hours === 0) return `${rest}m`;
  return rest === 0 ? `${hours}h` : `${hours}h ${rest}m`;
}

/** Minutes short enough for a grid cell: "45m", "4h", "2h30". */
export function formatCompactDuration(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (hours === 0) return `${rest}m`;
  if (rest === 0 || hours >= 100) return `${hours}h`;
  return `${hours}h${String(rest).padStart(2, "0")}`;
}

/** A running clock: "0:42:07", "12:03:59". */
export function formatClock(totalSeconds: number): string {
  const seconds = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const rest = seconds % 60;
  return `${hours}:${String(minutes).padStart(2, "0")}:${String(rest).padStart(2, "0")}`;
}

/** A running clock where there is little room: "45s", "42m", "1h 05m". */
export function formatShortClock(totalSeconds: number): string {
  const seconds = Math.max(0, Math.floor(totalSeconds));
  if (seconds < 60) return `${seconds}s`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m`;
  return `${Math.floor(minutes / 60)}h ${String(minutes % 60).padStart(2, "0")}m`;
}

/** How to read a number typed on its own for a habit: hours if its target is an hour or more. */
export function getBareUnit(target: number): BareUnit {
  return target >= 60 ? "hours" : "minutes";
}
