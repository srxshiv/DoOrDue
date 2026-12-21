import { Check } from "lucide-react";
import { EmptyPoster } from "@/components/empty-poster";
import { cn } from "@/lib/utils";

const EXAMPLES = [
  { icon: "💧", name: "Drink water", tilt: "-rotate-[3deg]" },
  { icon: "📖", name: "Read", tilt: "rotate-[2deg]" },
  { icon: "🏃", name: "Run", tilt: "-rotate-[1.5deg]" },
  { icon: "🧘", name: "Meditate", tilt: "rotate-[3deg]" },
];

/** A few habits people keep, as tickets: the first one already taken. */
function ExampleTickets() {
  return (
    <ul className="flex max-w-[34rem] flex-wrap justify-center gap-x-3 gap-y-3.5">
      {EXAMPLES.map((example, index) => {
        const taken = index === 0;
        return (
          <li
            key={example.name}
            className={cn(
              "animate-pop flex h-11 items-center gap-2.5 rounded-full border-[1.5px] pr-4 pl-1.5 font-mono text-[0.6875rem] tracking-[0.14em] uppercase",
              example.tilt,
              taken
                ? "bg-lime border-ink text-on-lime shadow-[3px_3px_0_0_var(--p-ink)]"
                : "border-ink/30 text-muted-foreground border-dashed",
            )}
            style={{ animationDelay: `${520 + index * 110}ms` }}
          >
            <span
              className={cn(
                "flex size-8 items-center justify-center rounded-full text-base",
                taken ? "bg-paper/70" : "bg-ink/5",
              )}
            >
              {example.icon}
            </span>
            {example.name}
            {taken && <Check className="size-4" strokeWidth={3.25} />}
          </li>
        );
      })}
    </ul>
  );
}

/** The habits page before there are any, or before any are active. */
export function EmptyHabits({ hasArchived }: { hasArchived: boolean }) {
  return (
    <EmptyPoster
      level={2}
      eyebrow={hasArchived ? "No active habits" : "No habits yet"}
      headline={["Start", "with", { marked: "one." }]}
      caption={
        hasArchived
          ? "Your archived habits are below. Start a new one and it gets a row on your grid."
          : "Anything you mean to keep doing: read, run, drink water. Each habit gets its own schedule and a row on your grid."
      }
      art={<ExampleTickets />}
      action={{ href: "/app/habits/new", label: "Create your first habit" }}
      stickerId="empty-habits-sticker-rim"
    />
  );
}
