"use client";

import { ChartColumn, Grid3x3, ListChecks, Settings, Target, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLayoutEffect, useRef, useState, type RefObject } from "react";
import { LinkPending } from "@/components/link-pending";
import { cn } from "@/lib/utils";

const LINKS: { href: string; label: string; icon: LucideIcon }[] = [
  { href: "/app/grid", label: "Grid", icon: Grid3x3 },
  { href: "/app/habits", label: "Habits", icon: ListChecks },
  { href: "/app/progress", label: "Progress", icon: ChartColumn },
  { href: "/app/goals", label: "Goals", icon: Target },
  { href: "/app/settings", label: "Settings", icon: Settings },
];

function isActive(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}

/**
 * Which section to highlight: the one just pressed while its page is on the way, so the
 * highlight answers the press at once, otherwise the one the address is in.
 */
function useHighlightedSection() {
  const pathname = usePathname();
  const [picked, setPicked] = useState<{ href: string; from: string } | null>(null);
  // A press only counts until the address changes; from then on the address decides.
  const pending = picked?.from === pathname ? picked.href : null;
  return {
    pathname,
    highlighted: pending ?? LINKS.find((link) => isActive(pathname, link.href))?.href,
    pick: (href: string) => setPicked({ href, from: pathname }),
  };
}

type Box = { left: number; width: number };

/**
 * The highlight behind the current link. When another link takes it, it glides over from where
 * it last was. `lastBoxRef` is shared by the pills of one nav and remembers that place.
 */
function NavPill({
  lastBoxRef,
  className,
}: {
  lastBoxRef: RefObject<Box | null>;
  className?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    const pill = ref.current;
    const nav = pill?.closest("nav");
    if (!pill || !nav) return;
    const rect = pill.getBoundingClientRect();
    const box = { left: rect.left - nav.getBoundingClientRect().left, width: rect.width };
    const from = lastBoxRef.current;
    lastBoxRef.current = box;
    if (!from || (from.left === box.left && from.width === box.width)) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    pill.animate(
      [
        { transform: `translateX(${from.left - box.left}px)`, width: `${from.width}px` },
        { transform: "translateX(0)", width: `${box.width}px` },
      ],
      { duration: 420, easing: "cubic-bezier(0.32, 0.72, 0, 1)" },
    );
  }, [lastBoxRef]);

  return <span ref={ref} aria-hidden className={cn("absolute -z-10", className)} />;
}

/** The main sections, as a row of tabs in the top bar from tablet width up. */
export function AppNav() {
  const { pathname, highlighted, pick } = useHighlightedSection();
  const lastBoxRef = useRef<Box | null>(null);
  return (
    <nav
      aria-label="Main"
      className="bg-foreground/[0.045] ring-foreground/[0.05] hidden items-center rounded-full p-1 ring-1 ring-inset md:flex"
    >
      {LINKS.map(({ href, label }) => {
        const lit = href === highlighted;
        return (
          <Link
            key={href}
            href={href}
            onNavigate={() => pick(href)}
            aria-current={isActive(pathname, href) ? "page" : undefined}
            className={cn(
              "focus-visible:ring-ring/50 relative isolate flex h-8 items-center rounded-full px-3.5 text-sm font-medium transition-colors duration-300 outline-none focus-visible:ring-3",
              lit ? "text-foreground" : "text-muted-foreground hover:text-foreground",
            )}
          >
            {lit && (
              <NavPill
                lastBoxRef={lastBoxRef}
                className="bg-card dark:bg-accent ring-foreground/[0.07] inset-0 rounded-full shadow-[0_1px_2px_0_rgb(0_0_0/0.06),0_1px_1px_-0.5px_rgb(0_0_0/0.04)] ring-1"
              />
            )}
            {label}
            <LinkPending className="inset-x-3.5 bottom-1" />
          </Link>
        );
      })}
    </nav>
  );
}

/** The same sections as a floating tab bar at the foot of a phone, within reach of a thumb. */
export function MobileNav() {
  const { pathname, highlighted, pick } = useHighlightedSection();
  const lastBoxRef = useRef<Box | null>(null);
  return (
    <nav
      aria-label="Main"
      className="bg-card/80 ring-border fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-40 grid grid-cols-5 rounded-[1.75rem] p-1.5 shadow-[0_10px_30px_-8px_rgb(0_0_0/0.25)] ring-1 backdrop-blur-xl backdrop-saturate-150 md:hidden"
    >
      {LINKS.map(({ href, label, icon: Icon }) => {
        const lit = href === highlighted;
        return (
          <Link
            key={href}
            href={href}
            onNavigate={() => pick(href)}
            aria-current={isActive(pathname, href) ? "page" : undefined}
            className={cn(
              "relative flex flex-col items-center gap-0.5 rounded-[1.375rem] py-1.5 text-[0.6875rem] leading-4 font-medium transition-colors duration-300 outline-none",
              lit ? "text-foreground" : "text-muted-foreground",
            )}
          >
            <span className="relative isolate flex h-7 w-13 items-center justify-center">
              {lit && (
                <NavPill lastBoxRef={lastBoxRef} className="bg-primary/15 inset-0 rounded-full" />
              )}
              <Icon
                aria-hidden
                strokeWidth={lit ? 2.25 : 1.75}
                className={cn(
                  "size-[1.15rem] transition-colors duration-300",
                  lit && "text-primary",
                )}
              />
            </span>
            {label}
            <LinkPending className="inset-x-7 top-0.5 bottom-auto" />
          </Link>
        );
      })}
    </nav>
  );
}
