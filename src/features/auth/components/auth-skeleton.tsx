/** Holds the form's place while the session is checked: empty outlines where the fields will be. */
export function AuthSkeleton({ fields = 2 }: { fields?: number }) {
  return (
    <div role="status" aria-label="Loading" className="flex flex-col gap-5">
      {Array.from({ length: fields }, (_, index) => (
        <div key={index} className="flex flex-col gap-2">
          <span className="bg-ink/8 h-3.5 w-28 animate-pulse rounded-[0.3rem]" />
          <span className="border-ink/12 h-(--field-h) rounded-(--field-radius) border-[1.5px] border-dashed" />
        </div>
      ))}
      <span className="bg-ink/10 mt-1 h-(--field-h) animate-pulse rounded-(--field-radius)" />
    </div>
  );
}
