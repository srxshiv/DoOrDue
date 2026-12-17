import { Skeleton } from "@/components/ui/skeleton";

/** Holds the form's place while the session is checked, at roughly the form's size. */
export function AuthSkeleton({ fields = 2 }: { fields?: number }) {
  return (
    <div role="status" aria-label="Loading" className="flex flex-col gap-8">
      <Skeleton className="h-[3.25rem] w-full rounded-2xl" />
      <div className="flex flex-col gap-3">
        <Skeleton className="h-11 w-3/4 rounded-xl" />
        <Skeleton className="h-5 w-full rounded-lg" />
      </div>
      <div className="flex flex-col gap-5">
        {Array.from({ length: fields }, (_, index) => (
          <Skeleton key={index} className="h-[5.25rem] w-full rounded-2xl" />
        ))}
        <Skeleton className="h-[3.25rem] w-full rounded-2xl" />
      </div>
    </div>
  );
}
