import type { Period } from "./periods";

function getSettled(periods: readonly Period[]): Period[] {
  return periods.filter((period) => period.outcome !== "open");
}

/** Completed periods as a share of those that are over, 0 to 1. Null when nothing has been due yet. */
export function computeCompletionRate(periods: readonly Period[]): number | null {
  const settled = getSettled(periods);
  if (settled.length === 0) return null;
  return settled.filter((period) => period.outcome === "complete").length / settled.length;
}

/** 0 to 100, like the completion rate but giving part credit for partly done periods. */
export function computeConsistencyScore(periods: readonly Period[]): number | null {
  const settled = getSettled(periods);
  if (settled.length === 0) return null;
  const total = settled.reduce((sum, period) => sum + period.credit, 0);
  return Math.round((100 * total) / settled.length);
}
