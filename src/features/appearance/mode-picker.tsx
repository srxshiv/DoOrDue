"use client";

import { Moon, Sun, type LucideIcon } from "lucide-react";
import { useTheme } from "next-themes";
import { useSyncExternalStore } from "react";
import { cn } from "@/lib/utils";

const MODES: { value: "light" | "dark"; label: string; icon: LucideIcon }[] = [
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
];

function subscribe() {
  return () => {};
}

/** Light or dark. Until one is chosen, the device's own setting decides. */
export function ModePicker({ className }: { className?: string }) {
  const { resolvedTheme, setTheme } = useTheme();
  // The choice lives in the browser, so the server cannot know which one is pressed.
  const mounted = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  return (
    <div
      role="group"
      aria-label="Theme"
      className={cn("bg-muted flex gap-0.5 rounded-full p-1", className)}
    >
      {MODES.map(({ value, label, icon: Icon }) => (
        <button
          key={value}
          type="button"
          aria-pressed={mounted && resolvedTheme === value}
          onClick={() => setTheme(value)}
          className="text-muted-foreground aria-pressed:bg-card aria-pressed:text-foreground aria-pressed:ring-border focus-visible:ring-ring/50 flex h-8 flex-1 items-center justify-center gap-1.5 rounded-full px-3 text-sm transition-colors outline-none focus-visible:ring-3 aria-pressed:ring-1"
        >
          <Icon className="size-3.5" aria-hidden />
          {label}
        </button>
      ))}
    </div>
  );
}
