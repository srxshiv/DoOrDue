"use client";

import { Area, AreaChart, CartesianGrid, XAxis, YAxis, type TooltipContentProps } from "recharts";
import { ChartContainer, ChartTooltip, type ChartConfig } from "@/components/ui/chart";

export type TrendChartPoint = {
  /** The bucket's first day, "2026-11-30": the chart's category. */
  start: string;
  /** The axis label: "30 Nov", "Nov". */
  label: string;
  /** The tooltip's heading: "Mon 30 Nov", "30 Nov – 6 Dec", "November 2026". */
  title: string;
  /** 0 to 100, or null when nothing was due. */
  percent: number | null;
  done: number;
  settled: number;
};

const chartConfig = {
  percent: { label: "Completion", color: "var(--brand)" },
} satisfies ChartConfig;

function TrendTooltip({
  active,
  label,
  points,
}: Pick<TooltipContentProps, "active" | "label"> & {
  points: ReadonlyMap<string, TrendChartPoint>;
}) {
  const point = typeof label === "string" ? points.get(label) : undefined;
  if (!active || !point) return null;
  return (
    <div className="bg-background grid gap-0.5 rounded-lg border px-2.5 py-1.5 text-xs shadow-xl">
      <span className="font-medium">{point.title}</span>
      <span className="text-muted-foreground">
        {point.percent === null
          ? "Nothing was due"
          : `${point.percent}% · ${point.done} of ${point.settled} check-ins`}
      </span>
    </div>
  );
}

/** Completion over time, one series. Stretches with nothing due leave a gap, not a zero. */
export function TrendChart({ points }: { points: readonly TrendChartPoint[] }) {
  const byStart = new Map(points.map((point) => [point.start, point]));
  const labelOf = (start: unknown) =>
    typeof start === "string" ? (byStart.get(start)?.label ?? "") : "";
  const lonely = points.filter((point) => point.percent !== null).length < 2;

  return (
    <div className="flex flex-col gap-3">
      <ChartContainer config={chartConfig} className="aspect-auto h-64 w-full">
        <AreaChart
          data={[...points]}
          margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
          accessibilityLayer
        >
          <CartesianGrid vertical={false} />
          <XAxis
            dataKey="start"
            tickLine={false}
            axisLine={false}
            tickMargin={8}
            minTickGap={28}
            tickFormatter={labelOf}
          />
          <YAxis
            domain={[0, 100]}
            ticks={[0, 25, 50, 75, 100]}
            tickLine={false}
            axisLine={false}
            width={40}
            tickFormatter={(value: number) => `${value}%`}
          />
          <ChartTooltip
            cursor={{ stroke: "var(--border)", strokeWidth: 1 }}
            content={({ active, label }) => (
              <TrendTooltip active={active} label={label} points={byStart} />
            )}
          />
          <Area
            dataKey="percent"
            type="monotone"
            stroke="var(--color-percent)"
            strokeWidth={2}
            fill="var(--color-percent)"
            fillOpacity={0.12}
            // A single point has no line to draw, so it needs its dot to be seen at all.
            dot={lonely ? { r: 4, fill: "var(--color-percent)", strokeWidth: 0 } : false}
            activeDot={{ r: 4, stroke: "var(--background)", strokeWidth: 2 }}
            connectNulls={false}
            isAnimationActive={false}
          />
        </AreaChart>
      </ChartContainer>

      <details className="text-sm">
        <summary className="text-muted-foreground hover:text-foreground w-fit cursor-pointer text-xs">
          Show as a table
        </summary>
        <div className="mt-2 max-h-64 overflow-y-auto rounded-md border">
          <table className="w-full text-xs">
            <thead className="bg-muted sticky top-0">
              <tr className="text-left">
                <th scope="col" className="px-3 py-1.5 font-medium">
                  When
                </th>
                <th scope="col" className="px-3 py-1.5 text-right font-medium">
                  Check-ins done
                </th>
                <th scope="col" className="px-3 py-1.5 text-right font-medium">
                  Completion
                </th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {[...points].reverse().map((point) => (
                <tr key={point.start}>
                  <th scope="row" className="px-3 py-1.5 text-left font-normal">
                    {point.title}
                  </th>
                  <td className="px-3 py-1.5 text-right tabular-nums">
                    {point.settled === 0 ? "–" : `${point.done} of ${point.settled}`}
                  </td>
                  <td className="px-3 py-1.5 text-right tabular-nums">
                    {point.percent === null ? "Nothing due" : `${point.percent}%`}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
}
