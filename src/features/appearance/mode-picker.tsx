"use client";

import { Monitor, Moon, Sun, type LucideIcon } from "lucide-react";
import { useTheme } from "next-themes";
import { useSyncExternalStore } from "react";
import { cn } from "@/lib/utils";

const MODES: { value: string; label: string; icon: LucideIcon }[] = [
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
  { value: "system", label: "Auto", icon: Monitor },
];

function subscribe() {
  return () => {};
}

/** Light, dark, or whatever the device says. */
export function ModePicker({ className }: { className?: string }) {
  const { theme, setTheme } = useTheme();
  // The choice lives in the browser, so the server cannot know which one is pressed.
  const mounted = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  return (
    <div
      role="group"
      aria-label="Mode"
      className={cn("bg-muted flex gap-0.5 rounded-full p-1", className)}
    >
      {MODES.map(({ value, label, icon: Icon }) => (
        <button
          key={value}
          type="button"
          aria-pressed={mounted && theme === value}
          onClick={() => setTheme(value)}
          className="text-muted-foreground aria-pressed:bg-background aria-pressed:text-foreground focus-visible:ring-ring/50 flex h-8 flex-1 items-center justify-center gap-1.5 rounded-full px-3 text-sm transition-colors outline-none focus-visible:ring-3 aria-pressed:shadow-sm"
        >
          <Icon className="size-3.5" aria-hidden />
          {label}
        </button>
      ))}
    </div>
  );
}
