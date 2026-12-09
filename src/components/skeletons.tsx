import { Skeleton } from "@/components/ui/skeleton";

/** Placeholders shaped like the content they stand in for, so the page does not jump when it arrives. */

export function HeaderSkeleton() {
  return (
    <div className="flex items-end justify-between gap-4">
      <div className="flex flex-col gap-2">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-4 w-72 max-w-full" />
      </div>
      <Skeleton className="h-9 w-28" />
    </div>
  );
}

export function GridSkeleton() {
  return (
    <div role="status" aria-label="Loading your grid" className="flex flex-col gap-6">
      <Skeleton className="h-32 w-full rounded-xl" />
      <div className="flex items-center justify-between gap-4">
        <Skeleton className="h-9 w-72 max-w-full" />
        <Skeleton className="h-9 w-36" />
      </div>
      <Skeleton className="h-96 w-full rounded-xl" />
    </div>
  );
}

export function RowsSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <div role="status" aria-label="Loading" className="flex flex-col gap-2">
      {Array.from({ length: rows }, (_, index) => (
        <Skeleton key={index} className="h-18 w-full rounded-xl" />
      ))}
    </div>
  );
}

export function DashboardSkeleton() {
  return (
    <div role="status" aria-label="Loading" className="flex flex-col gap-6">
      <Skeleton className="h-28 w-full rounded-xl" />
      <div className="grid gap-6 lg:grid-cols-3">
        <Skeleton className="h-80 rounded-xl lg:col-span-2" />
        <Skeleton className="h-80 rounded-xl" />
      </div>
    </div>
  );
}

export function FormSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading"
      className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem] xl:grid-cols-[minmax(0,1fr)_26rem] xl:gap-8"
    >
      <div className="flex flex-col gap-5">
        <Skeleton className="h-64 rounded-xl" />
        <Skeleton className="h-44 rounded-xl" />
        <Skeleton className="h-56 rounded-xl" />
      </div>
      <Skeleton className="h-96 rounded-xl max-lg:order-first" />
    </div>
  );
}

/** For a page whose heading also depends on what is being loaded. */
export function PageSkeleton() {
  return (
    <div className="flex flex-col gap-6">
      <HeaderSkeleton />
      <DashboardSkeleton />
    </div>
  );
}
