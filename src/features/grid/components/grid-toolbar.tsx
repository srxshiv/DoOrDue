import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { buildGridHref, type GridView } from "@/features/grid/grid-range";
import type { LocalDate } from "@/features/habits/rules/local-date";
import { cn } from "@/lib/utils";

type GridToolbarProps = {
  view: GridView;
  title: string;
  /** The day the shown range is built around; kept when switching between week and month. */
  anchor: LocalDate;
  previousHref: string;
  nextHref: string;
};

const VIEWS: { view: GridView; label: string }[] = [
  { view: "week", label: "Week" },
  { view: "month", label: "Month" },
];

export function GridToolbar({ view, title, anchor, previousHref, nextHref }: GridToolbarProps) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="flex items-center gap-1">
        <Button asChild variant="outline" size="icon">
          <Link href={previousHref} aria-label={`Previous ${view}`}>
            <ChevronLeft />
          </Link>
        </Button>
        <Button asChild variant="outline" size="icon">
          <Link href={nextHref} aria-label={`Next ${view}`}>
            <ChevronRight />
          </Link>
        </Button>
        <Button asChild variant="outline">
          <Link href={buildGridHref(view, null)}>Today</Link>
        </Button>
      </div>
      <h1 className="text-lg font-semibold tracking-tight">{title}</h1>
      <nav aria-label="View" className="bg-muted ml-auto flex rounded-lg p-0.5">
        {VIEWS.map((option) => (
          <Link
            key={option.view}
            href={buildGridHref(option.view, anchor)}
            aria-current={option.view === view ? "page" : undefined}
            className={cn(
              "rounded-md px-3 py-1 text-sm",
              option.view === view
                ? "bg-background font-medium shadow-xs"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {option.label}
          </Link>
        ))}
      </nav>
    </div>
  );
}
