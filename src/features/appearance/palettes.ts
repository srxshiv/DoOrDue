export const PALETTES = [
  { value: "sage", label: "Sage", swatch: "oklch(0.6 0.12 160)" },
  { value: "ocean", label: "Ocean", swatch: "oklch(0.6 0.12 240)" },
  { value: "lavender", label: "Lavender", swatch: "oklch(0.6 0.11 295)" },
  { value: "clay", label: "Clay", swatch: "oklch(0.6 0.11 50)" },
  { value: "rose", label: "Rose", swatch: "oklch(0.6 0.13 10)" },
  { value: "graphite", label: "Graphite", swatch: "oklch(0.4 0.015 260)" },
] as const;

export type Palette = (typeof PALETTES)[number]["value"];

export const DEFAULT_PALETTE: Palette = "sage";
export const PALETTE_STORAGE_KEY = "palette";

export function isPalette(value: unknown): value is Palette {
  return PALETTES.some((palette) => palette.value === value);
}

/**
 * Runs in the page head before anything is drawn, so a chosen theme never flashes the default
 * first. Kept tiny and self-contained: it is sent as text.
 */
export const PALETTE_SCRIPT = `try{var p=localStorage.getItem("${PALETTE_STORAGE_KEY}");if(p&&/^[a-z]+$/.test(p)&&p!=="${DEFAULT_PALETTE}")document.documentElement.dataset.palette=p}catch(e){}`;
