/**
 * Creates the account `test` (password `testtest`) with fifteen habits, a year of check-ins and a
 * few goals, for trying the app by hand. Running it again deletes that account and rebuilds it,
 * so the history always ends today.
 *
 *   pnpm db:seed                  only seeds a database on this machine
 *   pnpm db:seed --allow-remote   also seeds a hosted one, such as the Neon URL in .env
 */
import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { hashPassword } from "better-auth/crypto";
import { createPlaceholderEmail } from "@/features/auth/placeholder-email";
import type { HabitColor } from "@/features/habits/colors";
import { toLocalDateTime, type LocalDateTime } from "@/features/habits/rules/clock";
import {
  addDays,
  diffDays,
  eachDay,
  minDate,
  startOfWeek,
  type LocalDate,
} from "@/features/habits/rules/local-date";
import { matchesSchedule } from "@/features/habits/rules/schedule";
import type { Schedule, TimeWindow } from "@/features/habits/rules/types";
import { getMaxCheckInValue } from "@/features/habits/schema";
import { PrismaClient, type MeasurementType } from "@/generated/prisma/client";
import { withExplicitSslMode } from "@/lib/connection-string";
import { toDbDate } from "@/lib/db-date";

const USERNAME = "test";
const PASSWORD = "testtest";
const WEEK_STARTS_ON = 1;
const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "::1", "[::1]"]);

/** A week away when every habit slips, so the progress charts have a dip to show. */
const SLUMP = { fromDaysAgo: 52, toDaysAgo: 46, factor: 0.25 };

/** An every-N-days schedule gets its anchor from the rule's first day, as the app does. */
type SeedSchedule =
  Exclude<Schedule, { type: "EVERY_N_DAYS" }> | { type: "EVERY_N_DAYS"; intervalDays: number };

type SeedRule = {
  /** Omitted for the first version, which starts with the habit. */
  fromDaysAgo?: number;
  schedule: SeedSchedule;
  window?: TimeWindow;
  target?: number;
};

type SeedHabit = {
  name: string;
  description?: string;
  icon: string;
  color: HabitColor;
  measurement: MeasurementType;
  unitLabel?: string;
  incrementStep?: number;
  startDaysAgo: number;
  endDaysAgo?: number;
  archivedDaysAgo?: number;
  allowLate?: boolean;
  allowBackfill?: boolean;
  backfillMaxDays?: number;
  rules: SeedRule[];
  pauses?: { fromDaysAgo: number; toDaysAgo?: number }[];
  /** Chance of reaching the target on a due day, on the habit's first day and on its last. */
  consistency: [number, number];
  /** Every due day in this many days before today was done on time. */
  streakDays?: number;
  /** Share of completed days done outside the window or filled in on a later day. */
  lateRate?: number;
  /** Share of missed days that still got some progress. */
  partialRate?: number;
  /** Chance of a check-in on a day that was not due. */
  extraRate?: number;
};

type SeedGoal = {
  name: string;
  description?: string;
  metric: "COMPLETIONS" | "AMOUNT" | "CONSISTENCY" | "MANUAL";
  target: number;
  unitLabel?: string;
  startDaysAgo: number;
  endDaysAhead: number;
  habitNames?: string[];
  allHabits?: boolean;
  manualValue?: number;
  completedDaysAgo?: number;
};

function hours(hour: number, minute = 0): number {
  return hour * 60 + minute;
}

const HABITS: SeedHabit[] = [
  {
    name: "Drink water",
    icon: "💧",
    color: "sky",
    measurement: "COUNT",
    unitLabel: "glasses",
    startDaysAgo: 320,
    rules: [{ schedule: { type: "DAILY" }, target: 8 }],
    consistency: [0.6, 0.88],
    partialRate: 0.85,
  },
  {
    name: "Meditate",
    description: "Ten minutes, before the phone comes out.",
    icon: "🧘",
    color: "violet",
    measurement: "BOOLEAN",
    startDaysAgo: 200,
    backfillMaxDays: 3,
    rules: [{ schedule: { type: "DAILY" }, window: { startMin: hours(6), endMin: hours(10) } }],
    consistency: [0.55, 0.85],
    streakDays: 41,
    lateRate: 0.15,
  },
  {
    name: "Morning run",
    icon: "🏃",
    color: "orange",
    measurement: "DURATION",
    unitLabel: "min",
    incrementStep: 5,
    startDaysAgo: 240,
    rules: [
      {
        schedule: { type: "WEEKDAYS", weekdays: [1, 3, 5] },
        window: { startMin: hours(5, 30), endMin: hours(9) },
        target: 30,
      },
    ],
    consistency: [0.5, 0.8],
    lateRate: 0.25,
    partialRate: 0.4,
    extraRate: 0.05,
  },
  {
    name: "Read",
    description: "Anything with pages counts.",
    icon: "📚",
    color: "indigo",
    measurement: "COUNT",
    unitLabel: "pages",
    incrementStep: 5,
    startDaysAgo: 380,
    rules: [
      { schedule: { type: "DAILY" }, target: 10 },
      { fromDaysAgo: 60, schedule: { type: "DAILY" }, target: 20 },
    ],
    consistency: [0.7, 0.75],
    lateRate: 0.1,
    partialRate: 0.6,
  },
  {
    name: "Strength training",
    icon: "🏋️",
    color: "rose",
    measurement: "BOOLEAN",
    startDaysAgo: 150,
    rules: [
      { schedule: { type: "TIMES_PER_WEEK", timesPerWeek: 2 } },
      { fromDaysAgo: 45, schedule: { type: "TIMES_PER_WEEK", timesPerWeek: 3 } },
    ],
    consistency: [0.6, 0.8],
  },
  {
    name: "Take vitamins",
    icon: "💊",
    color: "amber",
    measurement: "BOOLEAN",
    startDaysAgo: 280,
    allowLate: false,
    allowBackfill: false,
    rules: [{ schedule: { type: "DAILY" }, window: { startMin: hours(8), endMin: hours(11) } }],
    consistency: [0.95, 0.98],
  },
  {
    name: "Floss",
    icon: "🦷",
    color: "emerald",
    measurement: "BOOLEAN",
    startDaysAgo: 210,
    rules: [{ schedule: { type: "DAILY" }, window: { startMin: hours(21), endMin: null } }],
    consistency: [0.85, 0.3],
    lateRate: 0.3,
  },
  {
    name: "Deep work",
    description: "One focused block, no notifications.",
    icon: "💻",
    color: "indigo",
    measurement: "DURATION",
    unitLabel: "min",
    incrementStep: 15,
    startDaysAgo: 120,
    rules: [
      {
        schedule: { type: "WEEKDAYS", weekdays: [1, 2, 3, 4, 5] },
        window: { startMin: hours(9), endMin: hours(13) },
        target: 120,
      },
    ],
    consistency: [0.45, 0.7],
    lateRate: 0.2,
    partialRate: 0.7,
  },
  {
    name: "Guitar practice",
    icon: "🎸",
    color: "pink",
    measurement: "DURATION",
    unitLabel: "min",
    incrementStep: 5,
    startDaysAgo: 90,
    rules: [{ schedule: { type: "TIMES_PER_WEEK", timesPerWeek: 4 }, target: 30 }],
    consistency: [0.3, 0.7],
  },
  {
    name: "Spanish lesson",
    icon: "🗣️",
    color: "orange",
    measurement: "BOOLEAN",
    startDaysAgo: 100,
    backfillMaxDays: 7,
    rules: [{ schedule: { type: "EVERY_N_DAYS", intervalDays: 2 } }],
    consistency: [0.75, 0.6],
    lateRate: 0.2,
    extraRate: 0.1,
  },
  {
    name: "Review budget",
    icon: "💰",
    color: "amber",
    measurement: "BOOLEAN",
    startDaysAgo: 365,
    rules: [{ schedule: { type: "MONTH_DAYS", monthDays: [1, 15] } }],
    consistency: [0.75, 0.9],
    lateRate: 0.35,
  },
  {
    name: "Walk",
    icon: "🚶",
    color: "emerald",
    measurement: "COUNT",
    unitLabel: "steps",
    incrementStep: 1000,
    startDaysAgo: 60,
    rules: [{ schedule: { type: "DAILY" }, target: 8000 }],
    consistency: [0.35, 0.7],
    partialRate: 0.9,
  },
  {
    name: "No phone after 10pm",
    icon: "📵",
    color: "violet",
    measurement: "BOOLEAN",
    startDaysAgo: 9,
    rules: [{ schedule: { type: "DAILY" } }],
    consistency: [0.5, 0.8],
  },
  {
    name: "No sugar",
    icon: "🍬",
    color: "rose",
    measurement: "BOOLEAN",
    startDaysAgo: 160,
    rules: [{ schedule: { type: "DAILY" } }],
    pauses: [{ fromDaysAgo: 120, toDaysAgo: 106 }, { fromDaysAgo: 8 }],
    consistency: [0.55, 0.6],
    lateRate: 0.1,
  },
  {
    name: "30-day journal",
    description: "A page a day for a month.",
    icon: "✍️",
    color: "sky",
    measurement: "BOOLEAN",
    startDaysAgo: 110,
    endDaysAgo: 81,
    archivedDaysAgo: 75,
    rules: [{ schedule: { type: "DAILY" } }],
    consistency: [0.9, 0.75],
    lateRate: 0.1,
  },
];

const GOALS: SeedGoal[] = [
  {
    name: "Read 600 pages",
    metric: "AMOUNT",
    target: 600,
    unitLabel: "pages",
    startDaysAgo: 30,
    endDaysAhead: 40,
    habitNames: ["Read"],
  },
  {
    name: "50 morning runs",
    metric: "COMPLETIONS",
    target: 50,
    startDaysAgo: 120,
    endDaysAhead: 45,
    habitNames: ["Morning run"],
  },
  {
    name: "Stay above 80%",
    description: "Across every habit, until the year is out.",
    metric: "CONSISTENCY",
    target: 80,
    startDaysAgo: 60,
    endDaysAhead: 12,
    allHabits: true,
  },
  {
    name: "Publish 12 blog posts",
    metric: "MANUAL",
    target: 12,
    unitLabel: "posts",
    startDaysAgo: 90,
    endDaysAhead: 90,
    manualValue: 7,
  },
  {
    name: "Meditate 25 times",
    metric: "COMPLETIONS",
    target: 25,
    startDaysAgo: 100,
    endDaysAhead: -60,
    habitNames: ["Meditate"],
    completedDaysAgo: 62,
  },
];

/** Mulberry32: the same habits get the same history shape on every run. */
function createRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const random = createRandom(20261219);

function randomInt(min: number, max: number): number {
  return min + Math.floor(random() * (max - min + 1));
}

function chance(probability: number): boolean {
  return random() < probability;
}

function shuffle<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = randomInt(0, i);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/** The instant the wall clock in `timeZone` reads `minutes` past midnight on `date`. */
function toInstant(date: LocalDate, minutes: number, timeZone: string): Date {
  const guess = toDbDate(date).getTime() + minutes * 60_000;
  const local = toLocalDateTime(new Date(guess), timeZone);
  const driftMinutes = diffDays(date, local.date) * 24 * 60 + local.minutes - minutes;
  return new Date(guess - driftMinutes * 60_000);
}

function isAfter(a: LocalDateTime, b: LocalDateTime): boolean {
  return a.date > b.date || (a.date === b.date && a.minutes > b.minutes);
}

function pickOnTimeMinute(window: TimeWindow): number {
  const { startMin, endMin } = window;
  if (startMin === null && endMin === null) return randomInt(hours(7), hours(22));
  const start = startMin ?? Math.max(0, (endMin ?? 0) - 240);
  const end = endMin ?? Math.min(24 * 60, start + 180);
  return randomInt(start, end - 1);
}

type ResolvedRule = {
  effectiveFrom: LocalDate;
  schedule: Schedule;
  window: TimeWindow;
  target: number;
};

type CheckInRow = { localDate: LocalDate; value: number; completedAt: Date | null };

/** The rule versions, pauses and check-ins one seeded habit gets, as of `now`. */
function buildHabitHistory(habit: SeedHabit, now: LocalDateTime, timeZone: string) {
  const today = now.date;
  const startDate = addDays(today, -habit.startDaysAgo);
  const endDate = habit.endDaysAgo === undefined ? null : addDays(today, -habit.endDaysAgo);
  const lastDay = endDate === null ? today : minDate(endDate, today);
  const step = habit.incrementStep ?? 1;

  const rules: ResolvedRule[] = habit.rules.map((rule) => {
    const effectiveFrom =
      rule.fromDaysAgo === undefined ? startDate : addDays(today, -rule.fromDaysAgo);
    const schedule: Schedule =
      rule.schedule.type === "EVERY_N_DAYS"
        ? { ...rule.schedule, anchorDate: effectiveFrom }
        : rule.schedule;
    return {
      effectiveFrom,
      schedule,
      window: rule.window ?? { startMin: null, endMin: null },
      target: rule.target ?? 1,
    };
  });
  const pauses = (habit.pauses ?? []).map((pause) => ({
    startDate: addDays(today, -pause.fromDaysAgo),
    endDate: pause.toDaysAgo === undefined ? null : addDays(today, -pause.toDaysAgo),
  }));

  const ruleOn = (date: LocalDate) =>
    rules.reduce((found, rule) => (rule.effectiveFrom <= date ? rule : found));
  const isPaused = (date: LocalDate) =>
    pauses.some((p) => p.startDate <= date && (p.endDate === null || date <= p.endDate));
  const isInStreak = (date: LocalDate) => {
    const daysAgo = diffDays(date, today);
    return habit.streakDays !== undefined && daysAgo >= 1 && daysAgo <= habit.streakDays;
  };
  const consistencyOn = (date: LocalDate) => {
    if (isInStreak(date)) return 1;
    const [from, to] = habit.consistency;
    const progress = diffDays(startDate, date) / Math.max(1, diffDays(startDate, lastDay));
    const daysAgo = diffDays(date, today);
    const slumped = daysAgo >= SLUMP.toDaysAgo && daysAgo <= SLUMP.fromDaysAgo;
    return (from + (to - from) * progress) * (slumped ? SLUMP.factor : 1);
  };

  const checkIns: CheckInRow[] = [];

  const addPartial = (date: LocalDate, rule: ResolvedRule) => {
    const steps = Math.floor((rule.target - 1) / step);
    if (habit.measurement === "BOOLEAN" || steps < 1) return;
    checkIns.push({ localDate: date, value: step * randomInt(1, steps), completedAt: null });
  };

  const pickCompletion = (date: LocalDate, rule: ResolvedRule): LocalDateTime => {
    const onTime = { date, minutes: pickOnTimeMinute(rule.window) };
    if (isInStreak(date) || !chance(habit.lateRate ?? 0)) return onTime;

    const maxDelay = Math.min(habit.backfillMaxDays ?? 2, 2, diffDays(date, today));
    if (habit.allowBackfill !== false && maxDelay >= 1 && chance(0.5)) {
      return {
        date: addDays(date, randomInt(1, maxDelay)),
        minutes: randomInt(hours(7), hours(23)),
      };
    }
    const { startMin, endMin } = rule.window;
    if (habit.allowLate === false) return onTime;
    if (endMin !== null && endMin < 24 * 60) {
      return { date, minutes: randomInt(endMin, Math.min(24 * 60 - 1, endMin + 180)) };
    }
    if (startMin !== null && startMin > 0) {
      return { date, minutes: randomInt(Math.max(0, startMin - 120), startMin - 1) };
    }
    return onTime;
  };

  const addCompletion = (date: LocalDate, rule: ResolvedRule) => {
    let at = pickCompletion(date, rule);
    if (isAfter(at, now)) {
      if (date === today) return addPartial(date, rule);
      at = { date, minutes: pickOnTimeMinute(rule.window) };
    }
    const overshoot = habit.measurement !== "BOOLEAN" && chance(0.15);
    const value = overshoot
      ? Math.min(rule.target + step, getMaxCheckInValue(habit.measurement))
      : rule.target;
    checkIns.push({
      localDate: date,
      value,
      completedAt: toInstant(at.date, at.minutes, timeZone),
    });
  };

  const flexWeeks = new Map<LocalDate, LocalDate[]>();
  for (const date of eachDay({ from: startDate, to: lastDay })) {
    if (isPaused(date)) continue;
    const rule = ruleOn(date);
    if (rule.schedule.type === "TIMES_PER_WEEK") {
      const week = startOfWeek(date, WEEK_STARTS_ON);
      flexWeeks.set(week, [...(flexWeeks.get(week) ?? []), date]);
    } else if (matchesSchedule(rule.schedule, date)) {
      if (chance(consistencyOn(date))) addCompletion(date, rule);
      else if (chance(habit.partialRate ?? 0)) addPartial(date, rule);
    } else if (chance(habit.extraRate ?? 0)) {
      addCompletion(date, rule);
    }
  }

  for (const days of flexWeeks.values()) {
    const rule = ruleOn(days[0]);
    if (rule.schedule.type !== "TIMES_PER_WEEK") continue;
    const perWeek = rule.schedule.timesPerWeek;
    const count = chance(consistencyOn(days[0]))
      ? perWeek + (chance(0.15) ? 1 : 0)
      : Math.max(0, perWeek - randomInt(1, 2));
    for (const date of shuffle(days).slice(0, count)) addCompletion(date, ruleOn(date));
  }

  return { startDate, endDate, rules, pauses, checkIns };
}

function assertSafeTarget(connectionString: string) {
  let url: URL;
  try {
    url = new URL(connectionString);
  } catch {
    throw new Error("DATABASE_URL is not a valid connection string.");
  }
  if (LOCAL_HOSTS.has(url.hostname) || process.argv.includes("--allow-remote")) return;
  throw new Error(
    `DATABASE_URL points at ${url.hostname}${url.pathname}, which is not on this machine.\n` +
      `Point DATABASE_URL at a local database, or run \`pnpm db:seed --allow-remote\` to seed it anyway.\n` +
      `Either way, any existing account named "${USERNAME}" is deleted first.`,
  );
}

async function main() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error("DATABASE_URL is not set.");
  assertSafeTarget(connectionString);

  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const nowInstant = new Date();
  const now = toLocalDateTime(nowInstant, timeZone);
  const today = now.date;
  const passwordHash = await hashPassword(PASSWORD);
  const habits = HABITS.map((habit) => ({ habit, ...buildHabitHistory(habit, now, timeZone) }));

  const db = new PrismaClient({
    adapter: new PrismaPg({ connectionString: withExplicitSslMode(connectionString) }),
  });

  try {
    const summary = await db.$transaction(
      async (tx) => {
        await tx.user.deleteMany({ where: { username: USERNAME } });

        const userId = crypto.randomUUID();
        await tx.user.create({
          data: {
            id: userId,
            name: USERNAME,
            email: createPlaceholderEmail(),
            username: USERNAME,
            displayUsername: USERNAME,
            timezone: timeZone,
            weekStartsOn: WEEK_STARTS_ON,
            accounts: {
              create: {
                id: crypto.randomUUID(),
                accountId: userId,
                providerId: "credential",
                password: passwordHash,
              },
            },
          },
        });

        const habitIds = new Map<string, string>();
        let checkInCount = 0;
        for (const [index, entry] of habits.entries()) {
          const { habit } = entry;
          const created = await tx.habit.create({
            data: {
              userId,
              name: habit.name,
              description: habit.description ?? null,
              color: habit.color,
              icon: habit.icon,
              measurement: habit.measurement,
              unitLabel: habit.unitLabel ?? null,
              incrementStep: habit.incrementStep ?? 1,
              startDate: toDbDate(entry.startDate),
              endDate: entry.endDate === null ? null : toDbDate(entry.endDate),
              allowLate: habit.allowLate ?? true,
              allowBackfill: habit.allowBackfill ?? true,
              backfillMaxDays: habit.backfillMaxDays ?? null,
              sortOrder: index,
              archivedAt:
                habit.archivedDaysAgo === undefined
                  ? null
                  : toInstant(addDays(today, -habit.archivedDaysAgo), hours(20), timeZone),
              rules: {
                create: entry.rules.map(({ effectiveFrom, schedule, window, target }) => ({
                  effectiveFrom: toDbDate(effectiveFrom),
                  scheduleType: schedule.type,
                  weekdays: schedule.type === "WEEKDAYS" ? [...schedule.weekdays] : [],
                  timesPerWeek: schedule.type === "TIMES_PER_WEEK" ? schedule.timesPerWeek : null,
                  intervalDays: schedule.type === "EVERY_N_DAYS" ? schedule.intervalDays : null,
                  anchorDate:
                    schedule.type === "EVERY_N_DAYS" ? toDbDate(schedule.anchorDate) : null,
                  monthDays: schedule.type === "MONTH_DAYS" ? [...schedule.monthDays] : [],
                  windowStartMin: window.startMin,
                  windowEndMin: window.endMin,
                  target,
                })),
              },
              pauses: {
                create: entry.pauses.map((pause) => ({
                  startDate: toDbDate(pause.startDate),
                  endDate: pause.endDate === null ? null : toDbDate(pause.endDate),
                })),
              },
            },
            select: { id: true },
          });
          habitIds.set(habit.name, created.id);

          const { count } = await tx.checkIn.createMany({
            data: entry.checkIns.map((checkIn) => ({
              habitId: created.id,
              userId,
              localDate: toDbDate(checkIn.localDate),
              value: checkIn.value,
              completedAt: checkIn.completedAt,
            })),
          });
          checkInCount += count;
        }

        for (const goal of GOALS) {
          await tx.goal.create({
            data: {
              userId,
              name: goal.name,
              description: goal.description ?? null,
              metric: goal.metric,
              target: goal.target,
              unitLabel: goal.unitLabel ?? null,
              startDate: toDbDate(addDays(today, -goal.startDaysAgo)),
              endDate: toDbDate(addDays(today, goal.endDaysAhead)),
              allHabits: goal.allHabits ?? false,
              manualValue: goal.manualValue ?? 0,
              completedAt:
                goal.completedDaysAgo === undefined
                  ? null
                  : toInstant(addDays(today, -goal.completedDaysAgo), hours(19), timeZone),
              habits: {
                create: (goal.habitNames ?? []).map((name) => {
                  const habitId = habitIds.get(name);
                  if (!habitId)
                    throw new Error(`Goal "${goal.name}" links unknown habit "${name}"`);
                  return { habitId };
                }),
              },
            },
          });
        }

        return { checkInCount };
      },
      { maxWait: 20_000, timeout: 120_000 },
    );

    const url = new URL(connectionString);
    console.log(
      `Seeded ${url.hostname}${url.pathname}: user "${USERNAME}" / "${PASSWORD}", ` +
        `${HABITS.length} habits, ${summary.checkInCount} check-ins, ${GOALS.length} goals, ` +
        `time zone ${timeZone}.`,
    );
  } finally {
    await db.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
