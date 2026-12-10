/** A clock left running this long was probably forgotten, so stopping it asks how long it really was. */
export const LONG_SESSION_MINUTES = 12 * 60;

/** The most one session can add, since it all goes to the day the clock started. */
export const MAX_SESSION_MINUTES = 24 * 60;

/** Whole minutes between two instants, to the nearest minute. */
export function getSessionMinutes(startedAt: Date, stoppedAt: Date): number {
  return Math.max(0, Math.round((stoppedAt.getTime() - startedAt.getTime()) / 60_000));
}

type CompletionInput = {
  /** The day's minutes before this session was added. */
  before: number;
  /** The day's minutes with it. */
  after: number;
  target: number;
  startedAt: Date;
  stoppedAt: Date;
  /** When the day had already reached its target, if it had. */
  previous: Date | null;
};

/**
 * When the day first reached its target. Within a session that is the minute the target was
 * passed, not the minute the clock was stopped, so a session that runs past a habit's time
 * window still counts as on time if the target was reached inside it.
 */
export function getCompletedAt(input: CompletionInput): Date | null {
  const { before, after, target, startedAt, stoppedAt, previous } = input;
  if (after < target) return null;
  if (before >= target) return previous ?? stoppedAt;
  const reached = new Date(startedAt.getTime() + (target - before) * 60_000);
  return reached < stoppedAt ? reached : stoppedAt;
}
