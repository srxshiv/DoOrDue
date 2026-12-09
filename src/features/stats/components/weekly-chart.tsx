"use client";

import { Bar, BarChart, CartesianGrid, XAxis, YAxis, type TooltipContentProps } from "recharts";
import { ChartContainer, ChartTooltip, type ChartConfig } from "@/components/ui/chart";

export type WeeklyPoint = {
  /** The week's first day, "2026-11-30". */
  start: string;
  /** "30 Nov". */
  label: string;
  /** "30 Nov – 6 Dec". */
  range: string;
  /** 0 to 100, or null when nothing was due. */
  percent: number | null;
  complete: number;
  settled: number;
  current: boolean;
};

const chartConfig = {
  percent: { label: "Completion", color: "var(--habit)" },
} satisfies ChartConfig;

function WeekTooltip({
  active,
  label,
  points,
}: Pick<TooltipContentProps, "active" | "label"> & { points: ReadonlyMap<string, WeeklyPoint> }) {
  const point = typeof label === "string" ? points.get(label) : undefined;
  if (!active || !point) return null;
  return (
    <div className="bg-background grid gap-0.5 rounded-lg border px-2.5 py-1.5 text-xs shadow-xl">
      <span className="font-medium">
        {point.range}
        {point.current && " (so far)"}
      </span>
      <span className="text-muted-foreground">
        {point.percent === null
          ? "Nothing was due"
          : `${point.percent}% done · ${point.complete} of ${point.settled}`}
      </span>
    </div>
  );
}

export function WeeklyChart({ points }: { points: readonly WeeklyPoint[] }) {
  const byStart = new Map(points.map((point) => [point.start, point]));
  const labelOf = (start: unknown) =>
    typeof start === "string" ? (byStart.get(start)?.label ?? "") : "";

  return (
    <div className="flex flex-col gap-3">
      <ChartContainer config={chartConfig} className="aspect-auto h-48 w-full">
        <BarChart
          data={[...points]}
          margin={{ top: 8, right: 0, left: 0, bottom: 0 }}
          accessibilityLayer
        >
          <CartesianGrid vertical={false} />
          <XAxis
            dataKey="start"
            tickLine={false}
            axisLine={false}
            tickMargin={8}
            minTickGap={24}
            tickFormatter={labelOf}
          />
          <YAxis
            domain={[0, 100]}
            ticks={[0, 50, 100]}
            tickLine={false}
            axisLine={false}
            width={36}
            tickFormatter={(value: number) => `${value}%`}
          />
          <ChartTooltip
            cursor={{ fillOpacity: 0.5 }}
            content={({ active, label }) => (
              <WeekTooltip active={active} label={label} points={byStart} />
            )}
          />
          <Bar
            dataKey="percent"
            fill="var(--color-percent)"
            radius={[4, 4, 0, 0]}
            maxBarSize={24}
          />
        </BarChart>
      </ChartContainer>

      <details className="text-sm">
        <summary className="text-muted-foreground hover:text-foreground w-fit cursor-pointer text-xs">
          Show as a table
        </summary>
        <div className="mt-2 max-h-64 overflow-y-auto rounded-md border">
          <table className="w-full text-xs">
            <thead className="bg-muted/50 sticky top-0">
              <tr className="text-left">
                <th scope="col" className="px-3 py-1.5 font-medium">
                  Week
                </th>
                <th scope="col" className="px-3 py-1.5 text-right font-medium">
                  Done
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
                    {point.range}
                    {point.current && " (so far)"}
                  </th>
                  <td className="px-3 py-1.5 text-right tabular-nums">
                    {point.settled === 0 ? "–" : `${point.complete} of ${point.settled}`}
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
