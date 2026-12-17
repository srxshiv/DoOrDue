import {
  BookOpen,
  Brain,
  CalendarDays,
  Check,
  Clock,
  Droplets,
  Flame,
  Footprints,
  Target,
  Timer,
  type LucideIcon,
} from "lucide-react";
import type { CSSProperties } from "react";
import { Logo } from "@/components/logo";
import { cn } from "@/lib/utils";

type Level = 0 | 1 | 2 | 3 | 4;
type Today = "done" | "partial" | "due";

type SampleHabit = {
  name: string;
  icon: LucideIcon;
  /** The thirteen days before today, oldest first. */
  days: readonly Level[];
  today: Today;
  streak: number;
};

const SAMPLE: readonly SampleHabit[] = [
  {
    name: "Read 20 pages",
    icon: BookOpen,
    days: [3, 4, 0, 4, 4, 3, 4, 4, 2, 4, 4, 4, 4],
    today: "done",
    streak: 11,
  },
  {
    name: "Morning run",
    icon: Footprints,
    days: [0, 2, 3, 0, 0, 3, 2, 0, 4, 0, 3, 4, 2],
    today: "due",
    streak: 3,
  },
  {
    name: "Meditate",
    icon: Brain,
    days: [4, 4, 3, 4, 4, 4, 4, 3, 4, 4, 4, 4, 4],
    today: "done",
    streak: 14,
  },
  {
    name: "Drink water",
    icon: Droplets,
    days: [2, 1, 3, 0, 2, 3, 4, 3, 2, 3, 4, 3, 3],
    today: "partial",
    streak: 9,
  },
];

const LEVEL_CLASS: Record<Level, string> = {
  0: "bg-hero-cell-0",
  1: "bg-hero-cell-1",
  2: "bg-hero-cell-2",
  3: "bg-hero-cell-3",
  4: "bg-hero-cell-4",
};

const FEATURES: readonly { icon: LucideIcon; title: string; text: string }[] = [
  { icon: CalendarDays, title: "Your schedule", text: "Daily, some weekdays, or every few days." },
  { icon: Timer, title: "Built-in clock", text: "Time the habits you measure in minutes." },
  { icon: Target, title: "Goals", text: "Progress that adds itself up as you go." },
];

/** Cells fill in column by column, as if the fortnight were being lived again. */
function delay(column: number, row: number): CSSProperties {
  return { animationDelay: `${180 + column * 38 + row * 70}ms` };
}

function Cell({ level, column, row }: { level: Level; column: number; row: number }) {
  return (
    <span
      className={cn("motion-safe:animate-cell-in aspect-square rounded-[28%]", LEVEL_CLASS[level])}
      style={delay(column, row)}
    />
  );
}

function TodayCell({ state, row }: { state: Today; row: number }) {
  if (state === "due")
    return (
      <span
        className="motion-safe:animate-due-pulse outline-hero-cell-4 aspect-square rounded-[28%] outline-2 -outline-offset-2 outline-dashed"
        style={{ animationDelay: "1.4s" }}
      />
    );
  return (
    <span
      className={cn(
        "motion-safe:animate-cell-in text-hero flex aspect-square items-center justify-center rounded-[28%]",
        state === "done" ? "bg-hero-cell-4" : "bg-hero-cell-2",
      )}
      style={delay(13, row)}
    >
      {state === "done" && <Check className="size-[62%]" strokeWidth={3.5} />}
    </span>
  );
}

function SampleGrid() {
  return (
    <div className="relative">
      <div className="rounded-[1.75rem] bg-white/[0.055] p-5 ring-1 ring-white/10 backdrop-blur-sm xl:p-6">
        <div className="mb-4 flex items-center justify-between gap-4">
          <span className="text-sm font-medium">Last 14 days</span>
          <span className="text-hero-muted flex items-center gap-2 text-xs font-medium">
            <span className="h-1.5 w-16 overflow-hidden rounded-full bg-white/10">
              <span className="bg-hero-cell-4 block h-full w-[86%] rounded-full" />
            </span>
            86% this week
          </span>
        </div>
        <ul className="flex flex-col gap-2.5">
          {SAMPLE.map((habit, row) => {
            const Icon = habit.icon;
            return (
              <li
                key={habit.name}
                className="grid grid-cols-[minmax(0,8.5rem)_1fr_2.75rem] items-center gap-3 xl:grid-cols-[minmax(0,10rem)_1fr_3rem]"
              >
                <span className="flex min-w-0 items-center gap-2.5">
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-[0.6rem] bg-white/10">
                    <Icon className="size-4" />
                  </span>
                  <span className="truncate text-sm font-medium">{habit.name}</span>
                </span>
                <span className="grid grid-cols-14 gap-[3px] xl:gap-1">
                  {habit.days.map((level, column) => (
                    <Cell key={column} level={level} column={column} row={row} />
                  ))}
                  <TodayCell state={habit.today} row={row} />
                </span>
                <span className="text-hero-muted flex items-center justify-end gap-1 text-xs font-semibold tabular-nums">
                  <Flame className="text-hero-cell-4 size-3.5" />
                  {habit.streak}
                </span>
              </li>
            );
          })}
        </ul>
      </div>
      <div
        className="motion-safe:animate-rise absolute -right-3 -bottom-8 xl:-right-6"
        style={{ animationDelay: "1.5s" }}
      >
        <div className="bg-hero-foreground text-hero motion-safe:animate-float flex items-center gap-2.5 rounded-full py-2 pr-4 pl-2 text-sm font-medium shadow-[0_18px_40px_-12px_rgb(0_0_0/0.5)]">
          <span className="bg-hero text-hero-foreground flex size-7 items-center justify-center rounded-full">
            <Clock className="size-3.5" />
          </span>
          Morning run is due by 9:00 PM
        </div>
      </div>
    </div>
  );
}

function Headline({ className }: { className?: string }) {
  return (
    <p className={cn("font-semibold tracking-[-0.035em]", className)}>
      Do it today.
      <br />
      <span className="text-hero-muted">Or it&rsquo;s </span>
      <span className="text-hero-cell-4 relative inline-block">
        due
        <svg
          aria-hidden
          viewBox="0 0 120 12"
          preserveAspectRatio="none"
          className="absolute -bottom-[0.08em] left-0 h-[0.16em] w-full"
        >
          <path
            d="M2 8 C 22 2, 38 11, 58 6 S 96 3, 118 7"
            fill="none"
            stroke="currentColor"
            strokeWidth="4"
            strokeLinecap="round"
            className="motion-safe:animate-draw"
            pathLength={1}
            strokeDasharray={1}
          />
        </svg>
      </span>
      <span className="text-hero-muted">.</span>
    </p>
  );
}

/** The left half of the sign-in pages from large screens up; the layout decides when it shows. */
export function BrandPanel() {
  return (
    <aside className="bg-hero text-hero-foreground relative m-3 flex flex-1 flex-col overflow-hidden rounded-[2rem]">
      <div className="bg-graph-paper pointer-events-none absolute inset-0 [mask-image:radial-gradient(ellipse_at_30%_35%,black_15%,transparent_75%)]" />
      <div className="bg-hero-cell-3/25 pointer-events-none absolute -top-40 -right-32 size-[30rem] rounded-full blur-3xl" />

      <div className="relative flex flex-1 flex-col justify-between gap-12 p-10 xl:p-14">
        <Logo
          className="text-lg"
          markClassName="bg-hero-foreground text-hero size-8 rounded-[0.7rem]"
        />

        <div className="flex flex-col gap-10 xl:gap-12">
          <div className="motion-safe:animate-rise flex flex-col gap-5">
            <Headline className="text-[clamp(3rem,5.2vw,5rem)] leading-[0.98]" />
            <p className="text-hero-muted max-w-md text-lg leading-relaxed">
              Habits on your own schedule. Tick them off before they&rsquo;re due, and watch the
              days fill in.
            </p>
          </div>
          <div className="max-w-xl">
            <SampleGrid />
          </div>
        </div>

        <ul className="grid grid-cols-3 gap-6 border-t border-white/10 pt-6 [@media(max-height:860px)]:hidden">
          {FEATURES.map(({ icon: Icon, title, text }) => (
            <li key={title} className="flex flex-col gap-1.5">
              <Icon className="text-hero-cell-4 size-[18px]" />
              <span className="text-sm font-semibold">{title}</span>
              <span className="text-hero-muted text-[0.8125rem] leading-snug">{text}</span>
            </li>
          ))}
        </ul>
      </div>
    </aside>
  );
}

/** The same idea, folded into a banner above the form on smaller screens. */
export function BrandBanner() {
  const habit = SAMPLE[2];
  return (
    <div className="bg-hero text-hero-foreground relative overflow-hidden rounded-[1.75rem] p-5 sm:p-6 lg:hidden">
      <div className="bg-graph-paper pointer-events-none absolute inset-0 [mask-image:linear-gradient(to_bottom,black,transparent)]" />
      <div className="relative flex flex-col gap-4">
        <Logo markClassName="bg-hero-foreground text-hero" />
        <Headline className="text-[2rem] leading-[1.02] sm:text-[2.5rem]" />
        <span className="grid grid-cols-14 gap-1">
          {habit.days.map((level, column) => (
            <Cell key={column} level={level} column={column} row={0} />
          ))}
          <TodayCell state="due" row={0} />
        </span>
      </div>
    </div>
  );
}
