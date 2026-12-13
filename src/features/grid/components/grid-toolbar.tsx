import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { LinkPending } from "@/components/link-pending";
import { SegmentedLinks } from "@/components/segmented-links";
import { Button } from "@/components/ui/button";
import { buildGridHref, type GridView } from "@/features/grid/grid-range";
import type { LocalDate } from "@/features/habits/rules/local-date";

type GridToolbarProps = {
  view: GridView;
  title: string;
  /** The day the shown range is built around; kept when switching between week and month. */
  anchor: LocalDate;
  previousHref: string;
  nextHref: string;
  /** False when the shown range already includes today. */
  awayFromToday: boolean;
};

export function GridToolbar(props: GridToolbarProps) {
  const { view, title, anchor, previousHref, nextHref, awayFromToday } = props;
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
      <div className="flex items-center gap-1">
        <Button asChild variant="ghost" size="icon" className="relative rounded-full">
          <Link href={previousHref} aria-label={`Previous ${view}`}>
            <ChevronLeft />
            <LinkPending />
          </Link>
        </Button>
        <Button asChild variant="ghost" size="icon" className="relative rounded-full">
          <Link href={nextHref} aria-label={`Next ${view}`}>
            <ChevronRight />
            <LinkPending />
          </Link>
        </Button>
      </div>
      <h1 className="text-xl font-semibold tracking-tight">{title}</h1>
      {awayFromToday && (
        <Button asChild variant="secondary" size="sm" className="relative rounded-full">
          <Link href={buildGridHref(view, null)}>
            Today
            <LinkPending />
          </Link>
        </Button>
      )}
      <SegmentedLinks
        label="View"
        className="ml-auto"
        items={[
          { href: buildGridHref("week", anchor), label: "Week", current: view === "week" },
          { href: buildGridHref("month", anchor), label: "Month", current: view === "month" },
        ]}
      />
    </div>
  );
}
