"use client";

import { Monitor, Moon, Sun, type LucideIcon } from "lucide-react";
import { useTheme } from "next-themes";
import { useSyncExternalStore } from "react";

const THEMES: { value: string; label: string; icon: LucideIcon }[] = [
  { value: "system", label: "System", icon: Monitor },
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
];

function subscribe() {
  return () => {};
}

/** Light, dark, or whatever the device says. Applies at once and is remembered on this device. */
export function ThemePicker() {
  const { theme, setTheme } = useTheme();
  // The chosen theme lives in the browser, so the server cannot know which button is pressed.
  const mounted = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  return (
    <div role="group" aria-label="Theme" className="flex flex-wrap gap-1.5">
      {THEMES.map(({ value, label, icon: Icon }) => (
        <button
          key={value}
          type="button"
          aria-pressed={mounted && theme === value}
          onClick={() => setTheme(value)}
          className="border-input focus-visible:ring-ring/50 aria-pressed:bg-foreground aria-pressed:text-background aria-pressed:border-foreground hover:bg-muted flex h-10 items-center gap-2 rounded-lg border px-3.5 text-sm transition-colors outline-none focus-visible:ring-3"
        >
          <Icon className="size-4" aria-hidden />
          {label}
        </button>
      ))}
    </div>
  );
}
