import { Check } from "lucide-react";
import { Bricolage_Grotesque, Instrument_Serif } from "next/font/google";
import Link from "next/link";
import { ThemeToggle } from "@/components/theme-toggle";
import { PosterBackdrop, Tape } from "@/features/auth/components/poster-art";
import { PosterStage, TodayStamp } from "@/features/auth/components/poster-stage";
import { cn } from "@/lib/utils";

// A grotesque with a width axis for the poster type, and a serif italic to set one word apart.
const display = Bricolage_Grotesque({
  variable: "--font-bricolage",
  subsets: ["latin"],
  axes: ["opsz", "wdth"],
});
const serif = Instrument_Serif({
  variable: "--font-instrument",
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
});

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <PosterStage
      className={cn(
        display.variable,
        serif.variable,
        "poster relative isolate flex min-h-svh flex-1 flex-col overflow-x-clip",
      )}
    >
      <PosterBackdrop />
      <header className="border-rule relative z-10 grid h-16 grid-cols-[1fr_auto_1fr] items-center gap-4 border-b px-5 sm:px-8">
        <Link
          href="/"
          className="group/home focus-visible:ring-ring/50 flex w-fit items-center gap-2.5 rounded-lg outline-none focus-visible:ring-3"
        >
          <span
            aria-hidden
            className="bg-lime border-ink text-on-lime flex size-8 items-center justify-center rounded-[0.55rem] border-[1.5px] transition-transform duration-300 group-hover/home:-rotate-12"
          >
            <Check className="size-[18px]" strokeWidth={3.25} />
          </span>
          <span className="font-display text-[1.375rem] font-extrabold tracking-[-0.04em] [font-stretch:85%]">
            Do <span className="font-serif font-normal tracking-normal italic">or</span> Due
          </span>
        </Link>
        <TodayStamp className="hidden md:flex" />
        <ThemeToggle className="border-ink/20 hover:border-ink col-start-3 justify-self-end border-[1.5px]" />
      </header>
      <main className="relative z-10 flex flex-1 flex-col items-center justify-center px-5 pt-10 pb-6 sm:px-8 sm:pt-12">
        {children}
      </main>
      <Tape />
    </PosterStage>
  );
}
