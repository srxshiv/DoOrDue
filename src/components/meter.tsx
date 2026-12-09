import { cn } from "@/lib/utils";

type MeterProps = {
  /** 0 to 1. */
  value: number;
  /** A second, fainter mark on the track: where the value ought to be by now. */
  marker?: number | null;
  /** Sets the colour through `color`, e.g. `text-brand` or `text-(--habit)`. */
  className?: string;
  label?: string;
};

/** A thin horizontal bar. The track is a faint step of the fill's own colour. */
export function Meter({ value, marker, className, label }: MeterProps) {
  const filled = Math.min(1, Math.max(0, value));
  return (
    <div
      role={label ? "img" : undefined}
      aria-label={label}
      className={cn("text-brand relative h-2 w-full rounded-full bg-current/15", className)}
    >
      <div
        className="h-full rounded-full bg-current transition-[width] duration-300"
        style={{ width: `${filled * 100}%` }}
      />
      {marker !== null && marker !== undefined && marker > 0 && marker < 1 && (
        <span
          aria-hidden
          className="bg-foreground/60 absolute -top-0.5 -bottom-0.5 w-0.5 rounded-full"
          style={{ left: `${marker * 100}%` }}
        />
      )}
    </div>
  );
}
