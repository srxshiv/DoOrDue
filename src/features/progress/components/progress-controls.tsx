import { ChevronLeft, ChevronRight } from "lucide-react";
import Form from "next/form";
import Link from "next/link";
import { LinkPending } from "@/components/link-pending";
import { SegmentedLinks } from "@/components/segmented-links";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { DateRange, LocalDate } from "@/features/habits/rules/local-date";
import {
  buildProgressHref,
  formatPeriodTitle,
  shiftPeriod,
  type PeriodKind,
  type ProgressQuery,
  type ProgressTab,
} from "@/features/progress/period";

type ProgressControlsProps = {
  query: ProgressQuery;
  range: DateRange;
  today: LocalDate;
};

const PERIOD_LABELS: Record<PeriodKind, string> = {
  week: "Week",
  month: "Month",
  year: "Year",
  all: "All time",
  custom: "Custom",
};

const TAB_LABELS: Record<ProgressTab, string> = {
  overview: "Overview",
  activity: "Activity",
  habits: "Habits",
};

/** The period picker and the tabs. Every choice is a link, so each view has its own URL. */
export function ProgressControls({ query, range, today }: ProgressControlsProps) {
  const anchor = query.anchor ?? today;
  const previous = shiftPeriod(query.period, anchor, -1);
  const next = shiftPeriod(query.period, anchor, 1);
  const atNow = range.from <= today && today <= range.to;
  // Changing the period keeps the tab, and drops what only made sense for the old period.
  const withPeriod = (period: PeriodKind): ProgressQuery => ({
    ...query,
    period,
    by: null,
    day: null,
    from: period === "custom" ? range.from : null,
    to: period === "custom" ? (range.to > today ? today : range.to) : null,
  });

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
        <SegmentedLinks
          label="Period"
          items={(Object.keys(PERIOD_LABELS) as PeriodKind[]).map((period) => ({
            href: buildProgressHref(withPeriod(period)),
            label: PERIOD_LABELS[period],
            current: query.period === period,
          }))}
        />
        {previous !== null && next !== null && (
          <div className="flex items-center gap-1.5">
            <Button asChild variant="outline" size="icon" className="relative">
              <Link
                href={buildProgressHref({ ...query, anchor: previous, day: null })}
                aria-label={`Previous ${query.period}`}
              >
                <ChevronLeft />
                <LinkPending />
              </Link>
            </Button>
            <Button asChild variant="outline" size="icon" className="relative">
              <Link
                href={buildProgressHref({ ...query, anchor: next, day: null })}
                aria-label={`Next ${query.period}`}
              >
                <ChevronRight />
                <LinkPending />
              </Link>
            </Button>
            {!atNow && (
              <Button asChild variant="outline" className="relative">
                <Link href={buildProgressHref({ ...query, anchor: null, day: null })}>
                  Back to now
                  <LinkPending />
                </Link>
              </Button>
            )}
          </div>
        )}
        <h2 className="text-xl font-semibold tracking-tight">
          {formatPeriodTitle(query.period, range)}
        </h2>
        <SegmentedLinks
          label="Section"
          className="ml-auto"
          items={(Object.keys(TAB_LABELS) as ProgressTab[]).map((tab) => ({
            href: buildProgressHref({ ...query, tab }),
            label: TAB_LABELS[tab],
            current: query.tab === tab,
          }))}
        />
      </div>

      {query.period === "custom" && (
        <Form action="/app/progress" className="flex flex-wrap items-end gap-3">
          <input type="hidden" name="period" value="custom" />
          {query.tab !== "overview" && <input type="hidden" name="tab" value={query.tab} />}
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="range-from">From</Label>
            <Input
              id="range-from"
              name="from"
              type="date"
              required
              defaultValue={range.from}
              max={today}
              className="w-44"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="range-to">To</Label>
            <Input
              id="range-to"
              name="to"
              type="date"
              required
              defaultValue={range.to}
              max={today}
              className="w-44"
            />
          </div>
          <Button type="submit" size="lg" variant="outline">
            Show
          </Button>
        </Form>
      )}
    </div>
  );
}
