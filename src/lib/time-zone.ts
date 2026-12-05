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

/** Every zone the runtime knows, canonical and sorted, always including `current`. */
export function listTimeZones(current: string): string[] {
  const zones = new Set<string>(["UTC", ...Intl.supportedValuesOf("timeZone"), current]);
  return [...zones].sort((a, b) => a.localeCompare(b));
}

export const FALLBACK_TIME_ZONE = "UTC";
