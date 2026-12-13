"use client";

import { ChartColumn, Grid3x3, ListChecks, Settings, Target, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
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

/** The main sections, in the top bar from tablet width up. */
export function AppNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="Main" className="hidden items-center gap-1 md:flex">
      {LINKS.map(({ href, label }) => {
        const active = isActive(pathname, href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "focus-visible:ring-ring/50 relative rounded-full px-3.5 py-1.5 text-[0.9375rem] transition-colors outline-none focus-visible:ring-3",
              active
                ? "bg-accent text-foreground font-medium"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {label}
            <LinkPending />
          </Link>
        );
      })}
    </nav>
  );
}

/** The same sections as a tab bar along the bottom of a phone, within reach of a thumb. */
export function MobileNav() {
  const pathname = usePathname();
  return (
    <nav
      aria-label="Main"
      className="bg-background/90 fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 pb-[env(safe-area-inset-bottom)] shadow-[0_-1px_0_color-mix(in_oklab,var(--foreground)_6%,transparent)] backdrop-blur-md md:hidden"
    >
      {LINKS.map(({ href, label, icon: Icon }) => {
        const active = isActive(pathname, href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "relative flex flex-col items-center gap-1 py-2.5 text-[0.6875rem] outline-none",
              active ? "text-primary font-medium" : "text-muted-foreground",
            )}
          >
            <Icon className="size-5" strokeWidth={active ? 2.25 : 1.75} aria-hidden />
            {label}
            <LinkPending className="inset-x-6 top-0 bottom-auto" />
          </Link>
        );
      })}
    </nav>
  );
}
