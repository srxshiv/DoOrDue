"use client";

import { useSyncExternalStore } from "react";
import {
  DEFAULT_PALETTE,
  isPalette,
  PALETTE_STORAGE_KEY,
  type Palette,
} from "@/features/appearance/palettes";

const CHANGE_EVENT = "palette-change";

function subscribe(onChange: () => void): () => void {
  // Another tab choosing a theme fires "storage"; this tab fires its own event.
  window.addEventListener("storage", onChange);
  window.addEventListener(CHANGE_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(CHANGE_EVENT, onChange);
  };
}

function read(): Palette {
  try {
    const stored = localStorage.getItem(PALETTE_STORAGE_KEY);
    return isPalette(stored) ? stored : DEFAULT_PALETTE;
  } catch {
    return DEFAULT_PALETTE;
  }
}

function apply(palette: Palette) {
  const root = document.documentElement;
  if (palette === DEFAULT_PALETTE) delete root.dataset.palette;
  else root.dataset.palette = palette;
}

/** The colour theme chosen on this device, and a way to change it. Null until known. */
export function usePalette(): [Palette | null, (palette: Palette) => void] {
  const palette = useSyncExternalStore(subscribe, read, () => null);
  function choose(next: Palette) {
    try {
      localStorage.setItem(PALETTE_STORAGE_KEY, next);
    } catch {
      // Private browsing can refuse storage; the theme still applies until the page closes.
    }
    apply(next);
    window.dispatchEvent(new Event(CHANGE_EVENT));
  }
  return [palette, choose];
}
