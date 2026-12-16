import { SegmentedLinks } from "@/components/segmented-links";
import { ALL_TIME_HREF, buildGridHref } from "@/features/grid/grid-range";
import type { LocalDate } from "@/features/habits/rules/local-date";

type GridViewSwitchProps = {
  current: "week" | "month" | "all";
  /** The day a week or month opens on; kept when switching between them. */
  anchor: LocalDate | null;
  className?: string;
};

export function GridViewSwitch({ current, anchor, className }: GridViewSwitchProps) {
  return (
    <SegmentedLinks
      label="View"
      className={className}
      items={[
        { href: buildGridHref("week", anchor), label: "Week", current: current === "week" },
        { href: buildGridHref("month", anchor), label: "Month", current: current === "month" },
        { href: ALL_TIME_HREF, label: "All time", current: current === "all" },
      ]}
    />
  );
}
