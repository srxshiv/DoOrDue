/** True for a zone name the runtime can compute with, e.g. "Asia/Kolkata". */
export function isValidTimeZone(value: string): boolean {
  if (!value || value.length > 64) return false;
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: value });
    return true;
  } catch {
    return false;
  }
}

/**
 * One spelling per zone, so aliases such as "Asia/Calcutta" and "Asia/Kolkata" compare equal.
 * The spelling is the runtime's own, so only compare values canonicalised by the same runtime.
 */
export function canonicalizeTimeZone(value: string): string {
  return new Intl.DateTimeFormat("en-US", { timeZone: value }).resolvedOptions().timeZone;
}

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;
// Wednesdays at noon UTC from 2015 to 2040: frequent enough to catch differing daylight saving rules.
const SAMPLE_START = Date.UTC(2015, 0, 7, 12);
const SAMPLE_END = Date.UTC(2041, 0, 1);

function sampleClockTimes(zone: string): string[] {
  const format = new Intl.DateTimeFormat("en-US", {
    timeZone: zone,
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "numeric",
    minute: "numeric",
    hourCycle: "h23",
  });
  const times: string[] = [];
  for (let at = SAMPLE_START; at < SAMPLE_END; at += WEEK_MS) times.push(format.format(at));
  return times;
}

/**
 * True when two zone names give the same local times, as the aliases "Asia/Calcutta" and
 * "Asia/Kolkata" do. Spellings cannot settle it across the server and the browser: runtimes
 * disagree on which alias is canonical, and Safari keeps every name as given.
 */
export function isSameTimeZone(a: string, b: string): boolean {
  if (a === b) return true;
  if (!isValidTimeZone(a) || !isValidTimeZone(b)) return false;
  if (canonicalizeTimeZone(a) === canonicalizeTimeZone(b)) return true;
  const first = sampleClockTimes(a);
  const second = sampleClockTimes(b);
  return first.every((time, index) => time === second[index]);
}

/** Every zone the runtime knows, canonical and sorted, always including `current`. */
export function listTimeZones(current: string): string[] {
  const zones = new Set<string>(["UTC", ...Intl.supportedValuesOf("timeZone"), current]);
  return [...zones].sort((a, b) => a.localeCompare(b));
}

export const FALLBACK_TIME_ZONE = "UTC";
