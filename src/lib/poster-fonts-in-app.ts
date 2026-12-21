import { Bricolage_Grotesque, Instrument_Serif } from "next/font/google";

// The poster typefaces of `poster-fonts.ts`, the same files, but never preloaded. They live in
// their own module because a route preloads every font its modules call. A page that only shows
// a poster when it is empty would otherwise fetch them on every visit; people reach the app
// through the sign-in pages, which have already put them in the browser's cache.
const display = Bricolage_Grotesque({
  variable: "--font-bricolage",
  subsets: ["latin"],
  axes: ["opsz", "wdth"],
  preload: false,
});
const serif = Instrument_Serif({
  variable: "--font-instrument",
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  preload: false,
});

/** Goes on the outermost element of a poster inside the app, so its typefaces resolve. */
export const posterFontsInApp = `${display.variable} ${serif.variable}`;
