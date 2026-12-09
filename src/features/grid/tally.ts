import type { CellState, CellStatus } from "@/features/habits/rules/cell-state";
import type { LocalDate } from "@/features/habits/rules/local-date";
import type { FlexSegment } from "@/features/habits/rules/weeks";

export type Tally = { done: number; expected: number };

const DONE: ReadonlySet<CellStatus> = new Set(["done", "late"]);
const DUE: ReadonlySet<CellStatus> = new Set(["done", "late", "partial", "missed", "due"]);

/**
 * One habit across the shown days: how many were due and how many are done. Days still to
 * come count as due, so a week reads "4 of 7". An N-times-a-week habit owes its weekly count,
 * not a number of particular days.
 */
export function tallyRow(
  cells: readonly CellState[],
  findSegment: (date: LocalDate) => FlexSegment | undefined,
): Tally {
  let done = 0;
  let expected = 0;
  const seen = new Set<FlexSegment>();
  for (const cell of cells) {
    if (cell.status === "inactive" || cell.expectation === "none") continue;
    if (cell.expectation === "required") {
      expected += 1;
      if (DONE.has(cell.status)) done += 1;
      continue;
    }
    const segment = findSegment(cell.date);
    if (!segment || seen.has(segment)) continue;
    seen.add(segment);
    expected += segment.quota;
    done += Math.min(segment.doneCount, segment.quota);
  }
  return { done, expected };
}

/** One day down the shown habits: what was due by now and how much of it is done. */
export function tallyColumn(statuses: readonly CellStatus[]): Tally {
  let done = 0;
  let expected = 0;
  for (const status of statuses) {
    if (DUE.has(status)) expected += 1;
    if (DONE.has(status)) done += 1;
  }
  return { done, expected };
}
