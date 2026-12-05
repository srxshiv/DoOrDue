/** Palette tokens. Each maps to a `--habit` colour in globals.css through `data-habit-color`. */
export const HABIT_COLORS = [
  "emerald",
  "sky",
  "indigo",
  "violet",
  "pink",
  "rose",
  "orange",
  "amber",
] as const;

export type HabitColor = (typeof HABIT_COLORS)[number];

export const DEFAULT_HABIT_COLOR: HabitColor = "emerald";

export function toHabitColor(value: string): HabitColor {
  return HABIT_COLORS.find((color) => color === value) ?? DEFAULT_HABIT_COLOR;
}
