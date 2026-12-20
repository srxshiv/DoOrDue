import { Asterisk, Check } from "lucide-react";
import type { CSSProperties } from "react";
import { cn } from "@/lib/utils";

/**
 * The artwork behind the sign-in pages, drawn from the product itself: a streak ring, a few weeks
 * of a habit grid, tally marks and a "due" sticker. Purely decorative.
 */
export function PosterBackdrop() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden select-none">
      <div className="bg-grain absolute inset-0 opacity-[0.12] mix-blend-multiply dark:opacity-[0.05] dark:mix-blend-screen dark:invert" />
      <StreakRing />
      <Tally />
      <HabitMosaic />
      <DueSticker
        rimId="due-sticker-rim"
        className="right-[7vw] bottom-[17vh] hidden size-[clamp(6.5rem,11vmin,8.75rem)] xl:block"
      />
    </div>
  );
}

const RING_PROGRESS = 73;
const RING_RADIUS = 96;

function pointOnRing(fraction: number, radius: number): [number, number] {
  const angle = fraction * 2 * Math.PI - Math.PI / 2;
  return [
    Math.round((120 + radius * Math.cos(angle)) * 100) / 100,
    Math.round((120 + radius * Math.sin(angle)) * 100) / 100,
  ];
}

/** A month as a ring: a tick for each day, an inked arc for the streak, and today's due dot. */
function StreakRing() {
  const [dueX, dueY] = pointOnRing(RING_PROGRESS / 100, RING_RADIUS);
  return (
    <div className="parallax @container absolute top-[21rem] -right-28 hidden size-60 [--depth:16] md:block lg:top-[max(6vh,4.5rem)] lg:-right-[9vmin] lg:size-[clamp(15rem,36vmin,30rem)]">
      <svg viewBox="0 0 240 240" className="size-full overflow-visible">
        {Array.from({ length: 31 }, (_, day) => {
          const [x1, y1] = pointOnRing(day / 31, 111);
          const [x2, y2] = pointOnRing(day / 31, 118);
          return (
            <line
              key={day}
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              strokeWidth="1.5"
              strokeLinecap="round"
              className={day < 23 ? "stroke-ink/50" : "stroke-ink/15"}
            />
          );
        })}
        <circle
          cx="120"
          cy="120"
          r={RING_RADIUS}
          fill="none"
          strokeWidth="20"
          className="stroke-ink/10"
        />
        <circle
          cx="120"
          cy="120"
          r={RING_RADIUS}
          fill="none"
          strokeWidth="20"
          strokeLinecap="round"
          pathLength={100}
          strokeDasharray="100"
          strokeDashoffset={100 - RING_PROGRESS}
          transform="rotate(-90 120 120)"
          className="stroke-ink animate-ring-fill"
        />
        <circle
          cx="120"
          cy="120"
          r="70"
          strokeWidth="1.5"
          className="fill-lime stroke-ink animate-pop origin-center [transform-box:fill-box]"
          style={{ animationDelay: "150ms" }}
        />
        <circle
          cx={dueX}
          cy={dueY}
          r="13"
          fill="none"
          strokeWidth="3"
          className="stroke-due animate-due-pulse origin-center [animation-delay:2.2s] [transform-box:fill-box]"
        />
        <circle
          cx={dueX}
          cy={dueY}
          r="12"
          strokeWidth="1.5"
          className="fill-due stroke-ink animate-pop origin-center [transform-box:fill-box]"
          style={{ animationDelay: "1.9s" }}
        />
      </svg>
      <div className="text-on-lime absolute inset-0 flex flex-col items-center justify-center">
        <span
          className="count-up font-display text-[19cqw] leading-[0.8] font-extrabold tracking-[-0.06em] [font-stretch:78%]"
          style={{ "--count": 21 } as CSSProperties}
        />
        <span className="mt-[1.5cqw] font-mono text-[3.2cqw] tracking-[0.2em] uppercase">
          day streak
        </span>
      </div>
    </div>
  );
}

const TALLY_STROKES = [0, 68].flatMap((x) => [
  `M${x + 8} 10 L${x + 6} 54`,
  `M${x + 20} 8 L${x + 19} 55`,
  `M${x + 32} 10 L${x + 33} 53`,
  `M${x + 44} 9 L${x + 43} 55`,
  `M${x} 46 L${x + 54} 16`,
]);
TALLY_STROKES.push("M140 10 L139 54", "M152 9 L153 55");

/** Days counted the old way, drawn in one after another. */
function Tally() {
  return (
    <div className="parallax absolute top-[19vh] left-[6vw] hidden -rotate-[7deg] [--depth:9] xl:block">
      <svg viewBox="-4 0 166 64" className="w-[clamp(8rem,10vw,10.5rem)] overflow-visible">
        {TALLY_STROKES.map((path, index) => (
          <path
            key={path}
            d={path}
            fill="none"
            strokeWidth="3.5"
            strokeLinecap="round"
            pathLength={1}
            strokeDasharray="1"
            className="stroke-ink animate-draw"
            style={{ animationDelay: `${700 + index * 90}ms` }}
          />
        ))}
      </svg>
      <p className="text-muted-foreground mt-2.5 font-mono text-[0.6875rem] tracking-[0.18em] uppercase">
        12 days, no breaks
      </p>
    </div>
  );
}

/**
 * Five habits over eight days, today last. 2 done, 1 partly done, 0 missed; today's column has
 * two ticks (T), one due (D) and one still open (O).
 */
const MOSAIC = ["2212202T", "2022122T", "1222220D", "2202212T", "2212222O"];

function MosaicCell({ state, delay }: { state: string; delay: number }) {
  const style = { animationDelay: `${delay}ms` };
  const base = "animate-pop relative block size-[clamp(1.15rem,2.8vmin,2.05rem)] rounded-[22%]";
  if (state === "T")
    return (
      <span style={style} className={cn(base, "bg-lime border-ink text-on-lime border-[1.5px]")}>
        <Check className="absolute inset-0 m-auto size-[62%]" strokeWidth={3.5} />
      </span>
    );
  if (state === "D")
    return (
      <span style={style} className={cn(base, "bg-due border-ink border-[1.5px]")}>
        <span className="border-due animate-due-pulse absolute -inset-[1.5px] rounded-[inherit] border-2" />
      </span>
    );
  if (state === "O")
    return (
      <span style={style} className={cn(base, "border-ink/45 border-[1.5px] border-dashed")} />
    );
  const fill = { "2": "bg-cell-2", "1": "bg-cell-1", "0": "border-ink/15 border-[1.5px]" }[state];
  return <span style={style} className={cn(base, fill)} />;
}

function HabitMosaic() {
  return (
    <div className="parallax absolute bottom-[13vh] -left-[1.5vw] hidden -rotate-[7deg] [--depth:24] xl:block">
      <p className="text-muted-foreground mb-2 flex justify-end pr-[0.1rem] font-mono text-[0.625rem] tracking-[0.18em] uppercase">
        today ↓
      </p>
      <div className="grid grid-cols-8 gap-[clamp(0.25rem,0.6vmin,0.45rem)]">
        {MOSAIC.flatMap((row, habit) =>
          [...row].map((state, day) => (
            <MosaicCell
              key={`${habit}-${day}`}
              state={state}
              delay={day === 7 ? 1500 + habit * 120 : 300 + (habit + day) * 40}
            />
          )),
        )}
      </div>
    </div>
  );
}

/** An orange "due" sticker slapped on the page, its rim text slowly turning. */
export function DueSticker({ className, rimId }: { className: string; rimId: string }) {
  return (
    <div className={cn("parallax absolute [--depth:30]", className)}>
      <div className="animate-float size-full">
        <div
          className="animate-pop bg-due border-ink relative size-full rounded-full border-[1.5px] shadow-[5px_5px_0_0_var(--p-ink)]"
          style={{ animationDelay: "1s" }}
        >
          <svg viewBox="0 0 100 100" className="animate-spin-slow absolute inset-0 size-full">
            <defs>
              <path id={rimId} d="M50 50m-36 0a36 36 0 1 1 72 0a36 36 0 1 1-72 0" />
            </defs>
            <text className="fill-ink font-mono text-[8.5px] font-medium uppercase">
              <textPath href={`#${rimId}`} textLength="224" lengthAdjust="spacing">
                Do it today • or it&rsquo;s due •
              </textPath>
            </text>
          </svg>
          <Check className="text-ink absolute inset-0 m-auto size-[34%]" strokeWidth={3.25} />
        </div>
      </div>
    </div>
  );
}

const TAPE_PHRASES = ["Do it today", "Or it's due", "Your habits", "Your rules"];

/** A strip of lime tape across the foot of the page, its words running past. */
export function Tape() {
  const phrases = [...TAPE_PHRASES, ...TAPE_PHRASES, ...TAPE_PHRASES];
  return (
    <div aria-hidden className="relative z-10 pt-6 pb-9 select-none sm:pb-11">
      <div className="border-ink bg-lime text-on-lime -mx-[4vw] -rotate-[1.6deg] overflow-hidden border-y-[1.5px] py-2.5 sm:py-3">
        <div className="animate-marquee flex w-max">
          {[0, 1].map((copy) => (
            <div key={copy} className="flex shrink-0 items-center">
              {phrases.map((phrase, index) => (
                <span
                  key={index}
                  className="font-display flex items-center gap-[0.9em] pr-[0.9em] text-[clamp(1.05rem,1.6vw,1.45rem)] leading-none font-extrabold tracking-[-0.015em] uppercase [font-stretch:82%]"
                >
                  {phrase}
                  <Asterisk className="text-due size-[0.95em]" strokeWidth={3.5} />
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>
      <DueSticker
        rimId="due-sticker-rim-tape"
        className="-top-4 right-4 size-[5.25rem] sm:right-10 xl:hidden"
      />
    </div>
  );
}
