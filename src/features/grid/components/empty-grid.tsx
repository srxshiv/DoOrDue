import { Check } from "lucide-react";
import { EmptyPoster } from "@/components/empty-poster";
import { cn } from "@/lib/utils";

const CELL = "animate-pop block size-[clamp(1.75rem,4.6vmin,2.75rem)] rounded-[22%] border-[1.5px]";

/** The row a first habit will get: a week of open squares, today's already ticked. */
function GhostRow() {
  return (
    <div className="flex items-end gap-3 sm:gap-4">
      <span className="animate-fade-rise border-ink/30 text-muted-foreground hidden h-[clamp(1.75rem,4.6vmin,2.75rem)] items-center rounded-full border-[1.5px] border-dashed px-4 font-mono text-[0.6875rem] tracking-[0.16em] uppercase [animation-delay:480ms] sm:flex">
        Your habit
      </span>
      <div className="flex gap-[clamp(0.3rem,0.8vmin,0.5rem)]">
        {Array.from({ length: 6 }, (_, day) => (
          <span
            key={day}
            className={cn(CELL, "border-ink/30 border-dashed")}
            style={{ animationDelay: `${520 + day * 70}ms` }}
          />
        ))}
        <span className="relative">
          <span className="animate-fade-rise text-muted-foreground absolute bottom-full left-1/2 mb-1.5 flex -translate-x-1/2 flex-col items-center font-mono text-[0.625rem] leading-tight tracking-[0.18em] uppercase [animation-delay:1250ms]">
            today
            <span className="tracking-normal">↓</span>
          </span>
          <span
            className={cn(CELL, "bg-lime border-ink text-on-lime relative")}
            style={{ animationDelay: "1250ms" }}
          >
            <Check className="absolute inset-0 m-auto size-[62%]" strokeWidth={3.5} />
          </span>
        </span>
      </div>
    </div>
  );
}

/** What the grid shows before there are any habits. */
export function EmptyGrid() {
  return (
    <EmptyPoster
      headline={["Nothing’s", { marked: "due" }, "yet."]}
      caption="Your grid is empty. Add a habit and it gets a row here, a square for every day."
      art={<GhostRow />}
      action={{ href: "/app/habits/new", label: "Create your first habit" }}
      stickerId="empty-grid-sticker-rim"
    />
  );
}
