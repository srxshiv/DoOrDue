import type { ComponentProps, ReactNode } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

/**
 * What a page shows where its data will be, while the data is fetched. Each one is laid out like
 * the content it stands in for, card frames included, so the page keeps its shape when the
 * content arrives.
 */

/** One grey bar. Tinted from the text colour, so it reads on the page and on a card alike. */
function Bone({ className, ...props }: ComponentProps<"div">) {
  return (
    <Skeleton
      className={cn("bg-foreground/[0.07] motion-reduce:animate-none", className)}
      {...props}
    />
  );
}

/** A line of text: the bar is thinner than the line, and the box keeps the line's height. */
function Line({ className, height = "h-5.5" }: { className?: string; height?: string }) {
  return (
    <div className={cn("flex items-center", height)}>
      <Bone className={cn("h-3 w-24", className)} />
    </div>
  );
}

function Loading({
  label = "Loading",
  className,
  children,
}: {
  label?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div role="status" aria-label={label} className={cn("flex flex-col gap-6", className)}>
      {children}
    </div>
  );
}

function times<T>(count: number, render: (index: number) => T): T[] {
  return Array.from({ length: count }, (_, index) => render(index));
}

/** Bars of different lengths look like text; bars of one length look like a table. */
const NAME_WIDTHS = ["w-28", "w-20", "w-32", "w-16", "w-36", "w-24"];

function Figure({ className, children }: { className?: string; children?: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <Line className="w-16" />
      <Bone className={cn("h-6 w-20", className)} />
      {children}
    </div>
  );
}

function SegmentsBone({ className }: { className?: string }) {
  return <Bone className={cn("h-[2.625rem] w-56 max-w-full rounded-full", className)} />;
}

const GRID_COLUMNS = "var(--name-column) repeat(7, minmax(var(--cell), 1fr)) var(--total)";

export function GridSkeleton() {
  return (
    <Loading label="Loading your grid">
      <div className="surface grid grid-cols-2 gap-x-6 gap-y-6 p-5 sm:grid-cols-3 lg:grid-cols-[1.4fr_1fr_1fr_1fr_1fr] lg:items-center lg:px-7">
        <div className="col-span-2 flex items-center gap-4 sm:col-span-3 lg:col-span-1">
          <Bone className="size-15 shrink-0 rounded-full" />
          <Figure />
        </div>
        <Figure />
        <Figure className="h-7 w-36" />
        <Figure>
          <Bone className="mt-1 h-1.5 w-32 max-w-full rounded-full" />
        </Figure>
        <Figure />
      </div>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
        <div className="flex items-center gap-1">
          <Bone className="size-9 rounded-full" />
          <Bone className="size-9 rounded-full" />
        </div>
        <Line height="h-7" className="h-4 w-44" />
        <SegmentsBone className="ml-auto w-[13.5rem]" />
      </div>

      <div className="surface overflow-hidden text-sm [--cell:2.125rem] [--mark:1.75rem] [--name-column:6.75rem] [--row:3rem] [--total:0px] sm:[--cell:3rem] sm:[--mark:2.25rem] sm:[--name-column:15rem] sm:[--row:3.5rem] lg:[--name-column:18rem] lg:[--total:5.5rem]">
        <div className="border-line grid border-b" style={{ gridTemplateColumns: GRID_COLUMNS }}>
          <div />
          {times(7, (index) => (
            <div key={index} className="border-line flex flex-col items-center gap-1 border-l py-3">
              <Bone className="h-3.25 w-5" />
              <Bone className="size-7 rounded-full" />
            </div>
          ))}
          <div />
        </div>
        {times(6, (row) => (
          <div
            key={row}
            className="border-line grid h-[calc(var(--row)+1px)] border-b last:border-b-0"
            style={{ gridTemplateColumns: GRID_COLUMNS }}
          >
            <div className="flex min-w-0 items-center gap-2 px-3 sm:gap-3 sm:px-5">
              <Bone className="size-8 shrink-0 rounded-full max-sm:hidden" />
              <Bone className={cn("h-3 max-w-full", NAME_WIDTHS[row % NAME_WIDTHS.length])} />
            </div>
            {times(7, (column) => (
              <div key={column} className="border-line flex items-center justify-center border-l">
                <Bone className="size-(--mark) rounded-[0.625rem] opacity-60" />
              </div>
            ))}
            <div className="hidden items-center justify-center px-3 lg:flex">
              <Bone className="h-3 w-10" />
            </div>
          </div>
        ))}
      </div>
    </Loading>
  );
}

export function HabitsSkeleton() {
  return (
    <Loading label="Loading your habits">
      <div className="surface">
        <ul className="divide-line divide-y">
          {times(6, (row) => (
            <li
              key={row}
              className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-8 gap-y-3 px-4 py-4 sm:px-6 lg:grid-cols-[minmax(0,1fr)_auto_6.5rem_5.5rem_auto]"
            >
              <div className="flex min-w-0 items-center gap-3.5">
                <Bone className="size-10 shrink-0 rounded-full" />
                <div className="flex min-w-0 flex-col gap-0.5">
                  <Line height="h-6" className={NAME_WIDTHS[row % NAME_WIDTHS.length]} />
                  <Line className="w-44 max-w-full opacity-70" />
                </div>
              </div>
              <Bone className="h-3.5 w-62 max-w-full max-lg:col-span-2 max-lg:row-start-2" />
              <Bone className="h-3 w-16 max-lg:hidden" />
              <Bone className="h-3 w-9 max-lg:hidden" />
              <Bone className="size-8 rounded-full max-lg:col-start-2 max-lg:row-start-1" />
            </li>
          ))}
        </ul>
      </div>
    </Loading>
  );
}

function PanelBone({ className, children }: { className?: string; children?: ReactNode }) {
  return (
    <div className={cn("surface flex flex-col gap-4 p-5 sm:p-6", className)}>
      <Line height="h-6" className="h-3.5 w-36" />
      {children}
    </div>
  );
}

export function ProgressSkeleton() {
  return (
    <Loading label="Loading your progress">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
        <SegmentsBone className="w-[22rem]" />
        <div className="flex items-center gap-1.5">
          <Bone className="size-9" />
          <Bone className="size-9" />
        </div>
        <Line height="h-7" className="h-4 w-36" />
        <SegmentsBone className="ml-auto w-[15.25rem]" />
      </div>

      <div className="surface grid grid-cols-2 gap-x-6 gap-y-6 p-5 sm:p-6 lg:grid-cols-4">
        {times(4, (index) => (
          <div key={index} className="flex flex-col gap-2">
            <Line className="w-20" />
            <Bone className="h-6 w-14" />
          </div>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <PanelBone className="lg:col-span-2">
          <Bone className="h-83 w-full rounded-xl opacity-70" />
        </PanelBone>
        <PanelBone>
          <div className="flex flex-col gap-5 pt-1">
            {times(5, (index) => (
              <div key={index} className="flex gap-3">
                <Bone className="size-4.5 shrink-0 rounded-full" />
                <div className="flex min-w-0 flex-1 flex-col gap-2">
                  <Bone className="h-3 w-4/5" />
                  <Bone className="h-3 w-3/5 opacity-70" />
                </div>
              </div>
            ))}
          </div>
        </PanelBone>
      </div>
    </Loading>
  );
}

export function GoalsSkeleton() {
  return (
    <Loading label="Loading your goals">
      <div className="flex flex-wrap gap-2">
        {["w-28", "w-24", "w-20", "w-28"].map((width, index) => (
          <Bone key={index} className={cn("h-[2.125rem] rounded-full", width)} />
        ))}
      </div>
      <div className="flex flex-col gap-3">
        <Line className="w-20" />
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {times(3, (index) => (
            <div key={index} className="surface flex flex-col gap-4 p-5">
              <div className="flex items-start justify-between gap-3">
                <Line height="h-5.5" className={cn("h-3.5", NAME_WIDTHS[index + 2])} />
                <Bone className="h-6 w-20 rounded-full" />
              </div>
              <div className="flex items-baseline justify-between gap-3">
                <Bone className="h-7.5 w-32" />
                <Bone className="h-3 w-8" />
              </div>
              <div className="flex flex-col gap-2">
                <Bone className="h-2 w-full rounded-full" />
                <div className="flex justify-between gap-4">
                  <Line className="w-24 opacity-70" />
                  <Line className="w-20 opacity-70" />
                </div>
              </div>
              <Bone className="mt-1 h-7 w-24 rounded-full" />
            </div>
          ))}
        </div>
      </div>
    </Loading>
  );
}

function SettingsCard({ children }: { children: ReactNode }) {
  return (
    <div className="bg-card flex flex-col gap-5 rounded-2xl p-5 sm:p-6">
      <Line height="h-6" className="h-3.5 w-24" />
      {children}
    </div>
  );
}

function FieldBone({ className }: { className?: string }) {
  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <Line className="w-16" />
      <Bone className="h-10 w-full rounded-xl" />
    </div>
  );
}

export function SettingsSkeleton() {
  return (
    <Loading label="Loading your settings" className="max-w-2xl gap-4">
      <SettingsCard>
        {times(2, (index) => (
          <div key={index} className="flex h-13 items-center gap-4">
            <Bone className="size-10 shrink-0 rounded-full" />
            <div className="flex flex-col gap-2">
              <Bone className="h-2.5 w-16 opacity-70" />
              <Bone className="h-3.5 w-32" />
            </div>
          </div>
        ))}
      </SettingsCard>
      <SettingsCard>
        <Bone className="h-10 w-56 max-w-full rounded-full" />
      </SettingsCard>
      <SettingsCard>
        <FieldBone />
      </SettingsCard>
      <SettingsCard>
        <div className="grid gap-4 sm:grid-cols-[1fr_12rem]">
          <FieldBone />
          <FieldBone />
        </div>
      </SettingsCard>
    </Loading>
  );
}

export function HabitSkeleton() {
  return (
    <Loading label="Loading this habit">
      <div className="flex flex-col gap-4">
        <Line className="w-20" />
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex min-w-0 items-center gap-4">
            <Bone className="size-14 shrink-0 rounded-full" />
            <div className="flex min-w-0 flex-col gap-1">
              <Line height="h-9" className="h-5 w-32 sm:w-48" />
              <Line height="h-6" className="w-28 opacity-70 sm:w-36" />
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Bone className="h-9 w-20 rounded-full" />
            <Bone className="size-9 rounded-full" />
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="surface flex flex-col gap-4 p-5 sm:p-6">
          <div className="flex items-baseline justify-between gap-3">
            <Line height="h-6" className="h-3.5 w-14" />
            <Line className="w-20 opacity-70" />
          </div>
          <div className="flex flex-col gap-3">
            <Bone className="h-9 w-28" />
            <Bone className="h-2.5 w-full rounded-full" />
            <Line className="w-16 opacity-70" />
            <div className="flex gap-2">
              <Bone className="h-10 flex-1 rounded-xl" />
              <Bone className="h-10 flex-1 rounded-xl" />
            </div>
            <Line height="h-6" className="ml-auto w-24 opacity-70" />
          </div>
        </div>
        <div className="surface grid grid-cols-2 content-center gap-x-6 gap-y-10 p-5 sm:p-8 lg:col-span-2">
          {times(4, (index) => (
            <div key={index} className="flex flex-col gap-2">
              <Line className="w-16" />
              <Bone className="h-6 w-28" />
            </div>
          ))}
        </div>
      </div>

      <div className="surface grid gap-6 p-5 sm:grid-cols-3 sm:p-6">
        {times(3, (index) => (
          <div key={index} className="flex flex-col gap-2.5">
            <div className="flex items-center justify-between gap-3">
              <Line className="w-20" />
              <Line height="h-7" className="h-4 w-10" />
            </div>
            <Bone className="h-1.5 w-full rounded-full" />
          </div>
        ))}
      </div>

      <PanelBone>
        <Bone className="h-45 w-full max-w-4xl rounded-xl opacity-70" />
      </PanelBone>
    </Loading>
  );
}

function FormSection({ children }: { children: ReactNode }) {
  return (
    <div className="surface flex flex-col gap-5 p-5 sm:p-6">
      <Line height="h-6" className="h-3.5 w-28" />
      {children}
    </div>
  );
}

function FormBones() {
  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_22rem] xl:grid-cols-[minmax(0,1fr)_26rem] xl:gap-8">
      <div className="flex flex-col gap-5">
        <FormSection>
          <FieldBone />
          <FieldBone />
          <div className="flex flex-col gap-2">
            <Line className="w-14" />
            <div className="flex gap-2.5">
              {times(8, (index) => (
                <Bone key={index} className="size-8 rounded-full" />
              ))}
            </div>
          </div>
        </FormSection>
        <FormSection>
          <div className="grid gap-2.5 sm:grid-cols-3">
            {times(3, (index) => (
              <Bone key={index} className="h-19.5 rounded-xl" />
            ))}
          </div>
        </FormSection>
        <FormSection>
          <div className="grid gap-4 sm:grid-cols-2">
            <FieldBone />
            <FieldBone />
          </div>
        </FormSection>
      </div>
      <div className="surface flex flex-col gap-5 p-5 max-lg:order-first">
        <Line className="w-28" />
        <div className="flex items-center gap-3">
          <Bone className="size-9 shrink-0 rounded-full" />
          <Bone className="h-3.5 w-32" />
        </div>
        <div className="flex gap-2">
          {times(7, (index) => (
            <Bone key={index} className="h-10 flex-1 rounded-xl" />
          ))}
        </div>
        <Line className="w-40 opacity-70" />
      </div>
    </div>
  );
}

export function FormSkeleton() {
  return (
    <Loading label="Loading the form">
      <FormBones />
    </Loading>
  );
}

/** For an edit page, whose heading names what is being edited and so waits with the form. */
export function EditSkeleton() {
  return (
    <Loading label="Loading the form">
      <Bone className="h-8 w-56 max-w-full sm:h-9" />
      <FormBones />
    </Loading>
  );
}
