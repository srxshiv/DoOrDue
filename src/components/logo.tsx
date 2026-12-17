import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

/** The app's mark: a ticked square in the theme's colour, with the name beside it. */
export function Logo({
  className,
  markClassName,
  withName = true,
}: {
  className?: string;
  markClassName?: string;
  withName?: boolean;
}) {
  return (
    <span className={cn("flex items-center gap-2 font-semibold tracking-tight", className)}>
      <span
        aria-hidden
        className={cn(
          "bg-primary text-primary-foreground flex size-7 items-center justify-center rounded-[0.6rem]",
          markClassName,
        )}
      >
        <Check className="size-4" strokeWidth={3} />
      </span>
      {withName && <span>Do Or Due</span>}
    </span>
  );
}
