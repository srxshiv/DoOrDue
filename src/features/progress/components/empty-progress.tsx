import { Check } from "lucide-react";
import { EmptyPoster } from "@/components/empty-poster";
import { cn } from "@/lib/utils";

/** How full each day of the sketched week is, in percent: a wobbly climb up to today. */
const WEEK = [30, 48, 38, 62, 55, 78, 96];

/** A week of completion as bars, each a little taller, today's inked in. */
function RisingWeek() {
  return (
    <div className="border-ink/30 flex h-[clamp(6.5rem,17vmin,9.5rem)] items-end gap-[clamp(0.45rem,1.3vmin,0.8rem)] border-b-[1.5px] px-2">
      {WEEK.map((height, day) => {
        const today = day === WEEK.length - 1;
        return (
          <span
            key={day}
            className="relative flex h-full w-[clamp(1.6rem,4.4vmin,2.6rem)] items-end"
          >
            {today && (
              <span className="animate-fade-rise text-muted-foreground absolute bottom-full left-1/2 mb-1.5 flex -translate-x-1/2 flex-col items-center font-mono text-[0.625rem] leading-tight tracking-[0.18em] uppercase [animation-delay:1300ms]">
                today
                <span className="tracking-normal">↓</span>
              </span>
            )}
            <span
              className={cn(
                "animate-grow-up relative block w-full origin-bottom rounded-t-[0.55rem] rounded-b-[0.15rem] border-[1.5px] border-b-0",
                today ? "bg-lime border-ink text-on-lime" : "border-ink/30 border-dashed",
              )}
              style={{ height: `${height}%`, animationDelay: `${420 + day * 90}ms` }}
            >
              {today && (
                <Check
                  className="absolute inset-x-0 top-2 mx-auto size-[58%] max-h-5"
                  strokeWidth={3.5}
                />
              )}
            </span>
          </span>
        );
      })}
    </div>
  );
}

/** The progress page before there is any habit to chart. */
export function EmptyProgress() {
  return (
    <EmptyPoster
      level={2}
      eyebrow="Nothing to chart yet"
      headline={["Trends", "take", { marked: "time." }]}
      caption="Add a habit and check in for a few days. Your completion, streaks and best days show up here."
      art={<RisingWeek />}
      action={{ href: "/app/habits/new", label: "Create a habit" }}
      stickerId="empty-progress-sticker-rim"
    />
  );
}
