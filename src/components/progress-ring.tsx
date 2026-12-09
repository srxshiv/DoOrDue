import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type ProgressRingProps = {
  /** 0 to 1. */
  value: number;
  /** Diameter in pixels. */
  size?: number;
  stroke?: number;
  /** Sets the ring's colour through `color`, e.g. `text-brand` or `text-(--habit)`. */
  className?: string;
  label?: string;
  children?: ReactNode;
};

/** A ring that fills clockwise from the top. The track is a faint step of the same colour. */
export function ProgressRing({
  value,
  size = 64,
  stroke = 7,
  className,
  label,
  children,
}: ProgressRingProps) {
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const filled = Math.min(1, Math.max(0, value));
  return (
    <div
      role={label ? "img" : undefined}
      aria-label={label}
      className={cn("text-brand relative shrink-0", className)}
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeOpacity={0.16}
          strokeWidth={stroke}
        />
        {filled > 0 && (
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="currentColor"
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={circumference * (1 - filled)}
            className="transition-[stroke-dashoffset] duration-300"
          />
        )}
      </svg>
      {children && (
        <div className="text-foreground absolute inset-0 flex items-center justify-center">
          {children}
        </div>
      )}
    </div>
  );
}
