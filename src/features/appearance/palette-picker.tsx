"use client";

import { Check } from "lucide-react";
import { PALETTES } from "@/features/appearance/palettes";
import { usePalette } from "@/features/appearance/use-palette";
import { cn } from "@/lib/utils";

/** The colour themes, as swatches. */
export function PalettePicker({ className }: { className?: string }) {
  const [palette, choose] = usePalette();
  return (
    <div role="group" aria-label="Colour theme" className={cn("flex flex-wrap gap-2", className)}>
      {PALETTES.map(({ value, label, swatch }) => {
        const chosen = palette === value;
        return (
          <button
            key={value}
            type="button"
            aria-pressed={chosen}
            aria-label={label}
            title={label}
            onClick={() => choose(value)}
            style={{ backgroundColor: swatch }}
            className={cn(
              "focus-visible:ring-ring/50 flex size-9 items-center justify-center rounded-full text-white transition-transform outline-none hover:scale-105 focus-visible:ring-3",
              chosen && "ring-foreground/70 ring-offset-background ring-2 ring-offset-2",
            )}
          >
            {chosen && <Check className="size-4" strokeWidth={3} aria-hidden />}
          </button>
        );
      })}
    </div>
  );
}
