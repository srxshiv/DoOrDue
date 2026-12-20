import { ArrowRight, Check } from "lucide-react";
import Link from "next/link";
import { DueSticker } from "@/features/auth/components/poster-art";
import { PosterHeadline } from "@/features/auth/components/poster-headline";
import { posterFonts } from "@/lib/poster-fonts";
import { cn } from "@/lib/utils";

const CELL = "animate-pop block size-[clamp(1.75rem,4.6vmin,2.75rem)] rounded-[22%] border-[1.5px]";

/** The row a first habit will get: a week of open squares, today's already ticked. */
function GhostRow() {
  return (
    <div aria-hidden className="flex items-end gap-3 sm:gap-4">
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

/** What the grid shows before there are any habits: a small poster in the sign-in pages' style. */
export function EmptyGrid() {
  return (
    <section
      className={cn(
        posterFonts,
        "poster border-rule relative isolate flex min-h-[34rem] flex-1 flex-col items-center justify-center gap-[clamp(2.25rem,6vh,3.5rem)] rounded-[1.75rem] border-[1.5px] px-5 py-16 sm:px-10",
      )}
    >
      <div
        aria-hidden
        className="bg-grain pointer-events-none absolute inset-0 -z-10 rounded-[inherit] opacity-[0.07] mix-blend-multiply dark:opacity-[0.05] dark:mix-blend-screen dark:invert"
      />
      <DueSticker
        rimId="empty-grid-sticker-rim"
        className="-right-3 -bottom-7 hidden size-24 -rotate-[8deg] sm:block lg:right-12 lg:size-28"
      />
      <PosterHeadline
        words={["Nothing’s", { marked: "due" }, "yet."]}
        caption="Your grid is empty. Add a habit and it gets a row here, a square for every day."
      />
      <GhostRow />
      <Link
        href="/app/habits/new"
        className="group/cta bg-primary text-primary-foreground focus-visible:ring-ring/50 animate-fade-rise relative isolate flex h-(--field-h) items-center justify-center gap-2.5 overflow-hidden rounded-(--field-radius) px-7 text-[1.0625rem] font-semibold transition-[color,translate] duration-300 outline-none [animation-delay:600ms] before:absolute before:inset-0 before:-z-10 before:origin-left before:scale-x-0 before:bg-(--submit-sweep) before:transition-transform before:duration-500 before:ease-[cubic-bezier(0.7,0,0.2,1)] hover:text-(--submit-sweep-fg) hover:before:scale-x-100 focus-visible:ring-3 active:translate-y-px"
      >
        Create your first habit
        <ArrowRight className="size-[18px] transition-transform duration-300 group-hover/cta:translate-x-1" />
      </Link>
    </section>
  );
}
