import { ArrowRight } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { DueSticker } from "@/features/auth/components/poster-art";
import { PosterHeadline, type HeadlineWord } from "@/features/auth/components/poster-headline";
import { posterFontsInApp } from "@/lib/poster-fonts-in-app";
import { cn } from "@/lib/utils";

type EmptyPosterProps = {
  /** What is missing, said plainly above the headline: "No habits yet". */
  eyebrow?: string;
  headline: HeadlineWord[];
  caption: string;
  /** A sketch of what will be here once there is something, drawn from the product. */
  art: ReactNode;
  /** Usually the step that fills the emptiness. */
  action: { href: string; label: string };
  /** For the sticker's rim text, which follows a path that needs an id unique on the page. */
  stickerId: string;
  /** 2 when the page above already has its own title. */
  level?: 1 | 2;
};

/** What a section shows before it has anything to show: a small poster in the sign-in pages' style. */
export function EmptyPoster({
  eyebrow,
  headline,
  caption,
  art,
  action,
  stickerId,
  level = 1,
}: EmptyPosterProps) {
  return (
    <section
      className={cn(
        posterFontsInApp,
        "poster border-rule relative isolate flex min-h-[34rem] flex-1 flex-col items-center justify-center gap-[clamp(2rem,5.5vh,3.25rem)] rounded-[1.75rem] border-[1.5px] px-5 py-14 sm:px-10",
      )}
    >
      <div
        aria-hidden
        className="bg-grain pointer-events-none absolute inset-0 -z-10 rounded-[inherit] opacity-[0.07] mix-blend-multiply dark:opacity-[0.05] dark:mix-blend-screen dark:invert"
      />
      <DueSticker
        rimId={stickerId}
        className="-right-3 -bottom-7 hidden size-24 -rotate-[8deg] sm:block lg:right-12 lg:size-28"
      />
      <div className="flex flex-col items-center gap-4 sm:gap-5">
        {eyebrow && (
          <p className="animate-fade-rise text-muted-foreground font-mono text-[0.6875rem] tracking-[0.18em] uppercase">
            {eyebrow}
          </p>
        )}
        <PosterHeadline words={headline} caption={caption} level={level} />
      </div>
      <div aria-hidden className="flex max-w-full justify-center">
        {art}
      </div>
      <Link
        href={action.href}
        className="group/cta bg-primary text-primary-foreground focus-visible:ring-ring/50 animate-fade-rise relative isolate flex h-(--field-h) items-center justify-center gap-2.5 overflow-hidden rounded-(--field-radius) px-7 text-[1.0625rem] font-semibold transition-[color,translate] duration-300 outline-none [animation-delay:600ms] before:absolute before:inset-0 before:-z-10 before:origin-left before:scale-x-0 before:bg-(--submit-sweep) before:transition-transform before:duration-500 before:ease-[cubic-bezier(0.7,0,0.2,1)] hover:text-(--submit-sweep-fg) hover:before:scale-x-100 focus-visible:ring-3 active:translate-y-px"
      >
        {action.label}
        <ArrowRight className="size-[18px] transition-transform duration-300 group-hover/cta:translate-x-1" />
      </Link>
    </section>
  );
}
