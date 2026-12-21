import Link from "next/link";
import { LinkPending } from "@/components/link-pending";
import { cn } from "@/lib/utils";

export type SegmentedLink = { href: string; label: string; current: boolean };

type SegmentedLinksProps = {
  /** What the choice is between, for assistive technology: "View", "Period". */
  label: string;
  items: readonly SegmentedLink[];
  className?: string;
};

/** A row of mutually exclusive views, each its own URL. */
export function SegmentedLinks({ label, items, className }: SegmentedLinksProps) {
  return (
    <nav
      aria-label={label}
      data-segments
      className={cn("bg-muted inline-flex rounded-full p-1", className)}
    >
      {items.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          scroll={false}
          aria-current={item.current ? "page" : undefined}
          className={cn(
            "focus-visible:ring-ring/50 relative rounded-full px-3.5 py-1.5 text-sm font-medium whitespace-nowrap outline-none focus-visible:ring-3",
            item.current
              ? "bg-card text-foreground ring-border ring-1"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          {item.label}
          <LinkPending />
        </Link>
      ))}
    </nav>
  );
}
