const compact = new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 });
const grouped = new Intl.NumberFormat("en");

/** 1284 as "1,284"; from ten thousand up, 12900 as "12.9K". */
export function formatNumber(value: number): string {
  return Math.abs(value) >= 10_000 ? compact.format(value) : grouped.format(value);
}

/** Minutes as "45 min", "2 h" or "2 h 30 min". */
export function formatDuration(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest === 0 ? `${formatNumber(hours)} h` : `${formatNumber(hours)} h ${rest} min`;
}

/** A 0-to-1 rate as "75%", or a dash when there is nothing to rate. */
export function formatRate(rate: number | null): string {
  return rate === null ? "–" : `${Math.round(rate * 100)}%`;
}

/** "1 day", "3 days". */
export function pluralize(count: number, singular: string, plural = `${singular}s`): string {
  return `${formatNumber(count)} ${count === 1 ? singular : plural}`;
}
