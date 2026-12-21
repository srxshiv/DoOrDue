import type { CSSProperties } from "react";
import { EmptyPoster } from "@/components/empty-poster";

const DONE = 14;
const TARGET = 20;
const RADIUS = 50;

/** A goal as a ring filling toward its target, the count climbing in the middle. */
function TargetRing() {
  return (
    <div className="@container relative size-[clamp(8.5rem,21vmin,11.5rem)]">
      <svg viewBox="0 0 120 120" className="size-full overflow-visible">
        <circle
          cx="60"
          cy="60"
          r={RADIUS}
          fill="none"
          strokeWidth="1.5"
          strokeDasharray="3 4"
          className="stroke-ink/30"
        />
        <circle
          cx="60"
          cy="60"
          r={RADIUS}
          fill="none"
          strokeWidth="11"
          strokeLinecap="round"
          pathLength={100}
          strokeDasharray="100"
          strokeDashoffset={100 - (DONE / TARGET) * 100}
          transform="rotate(-90 60 60)"
          className="stroke-ink animate-ring-fill"
        />
        <circle
          cx="60"
          cy="60"
          r="38"
          strokeWidth="1.5"
          className="fill-lime stroke-ink animate-pop origin-center [transform-box:fill-box]"
          style={{ animationDelay: "150ms" }}
        />
      </svg>
      <div className="text-on-lime absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-display flex items-baseline text-[22cqw] leading-[0.85] font-extrabold tracking-[-0.05em] [font-stretch:78%]">
          <span className="count-up" style={{ "--count": DONE } as CSSProperties} />
          <span className="text-[0.55em] opacity-60">/{TARGET}</span>
        </span>
        <span className="mt-[2cqw] font-mono text-[5.5cqw] tracking-[0.18em] uppercase">
          workouts
        </span>
      </div>
    </div>
  );
}

/** The goals page before there are any. */
export function EmptyGoals() {
  return (
    <EmptyPoster
      level={2}
      eyebrow="No goals yet"
      headline={["Set", "the", { marked: "bar." }]}
      caption="Like 20 workouts this month, or 100 hours of reading this year. A goal adds up your check-ins and tells you if you’re on pace."
      art={<TargetRing />}
      action={{ href: "/app/goals/new", label: "Set your first goal" }}
      stickerId="empty-goals-sticker-rim"
    />
  );
}
