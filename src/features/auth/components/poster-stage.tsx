"use client";

import { useEffect, useRef, useSyncExternalStore, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * The page the sign-in poster is printed on. It tells the artwork where the pointer is (--px and
 * --py, from -1 to 1) so the shapes drift against it; touch screens and reduced motion get none.
 */
export function PosterStage({ className, children }: { className?: string; children: ReactNode }) {
  const stage = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = stage.current;
    const still =
      !matchMedia("(pointer: fine)").matches ||
      matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!element || still) return;

    let frame = 0;
    function follow(event: PointerEvent) {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        element?.style.setProperty("--px", ((event.clientX / innerWidth) * 2 - 1).toFixed(3));
        element?.style.setProperty("--py", ((event.clientY / innerHeight) * 2 - 1).toFixed(3));
      });
    }
    addEventListener("pointermove", follow, { passive: true });
    return () => {
      removeEventListener("pointermove", follow);
      cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <div ref={stage} className={className}>
      {children}
    </div>
  );
}

const subscribeToNothing = () => () => {};
const DAY_MS = 86_400_000;

function describeToday(): string {
  const now = new Date();
  const year = now.getFullYear();
  const dayOfYear = Math.floor((now.getTime() - new Date(year, 0, 1).getTime()) / DAY_MS) + 1;
  const daysInYear = new Date(year, 1, 29).getMonth() === 1 ? 366 : 365;
  const date = new Intl.DateTimeFormat(undefined, {
    weekday: "short",
    day: "numeric",
    month: "short",
  }).format(now);
  return `${dayOfYear}/${daysInYear}|${date}`;
}

/** Today, as the masthead of a daily paper: the day of the year and the date, in the visitor's zone. */
export function TodayStamp({ className }: { className?: string }) {
  // The date is the visitor's, so it is only known in the browser; the server leaves it blank.
  const today = useSyncExternalStore(subscribeToNothing, describeToday, () => null);
  const [dayOfYear, date] = today?.split("|") ?? ["", ""];
  return (
    <p
      className={cn(
        "text-muted-foreground items-center gap-5 font-mono text-[0.6875rem] tracking-[0.16em] uppercase transition-opacity duration-500",
        today ? "opacity-100" : "opacity-0",
        className,
      )}
    >
      <span>Nº {dayOfYear}</span>
      <span aria-hidden className="bg-due size-1.5 rounded-full" />
      <span>{date}</span>
    </p>
  );
}
