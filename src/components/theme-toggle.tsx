"use client";

import { Palette } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { ModePicker } from "@/features/appearance/mode-picker";
import { PalettePicker } from "@/features/appearance/palette-picker";

/** Light or dark, and the colour theme, from anywhere in the app. */
export function ThemeToggle() {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" className="rounded-full" aria-label="Appearance">
          <Palette />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-auto gap-4 rounded-2xl p-4">
        <ModePicker />
        <PalettePicker className="justify-between" />
      </PopoverContent>
    </Popover>
  );
}
