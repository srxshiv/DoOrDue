import { Bricolage_Grotesque, Instrument_Serif } from "next/font/google";

// A grotesque with a width axis for the poster type, and a serif italic to set one word apart.
const display = Bricolage_Grotesque({
  variable: "--font-bricolage",
  subsets: ["latin"],
  axes: ["opsz", "wdth"],
});
const serif = Instrument_Serif({
  variable: "--font-instrument",
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
});

/** Goes on the outermost element of anything in the poster style, so its typefaces resolve. */
export const posterFonts = `${display.variable} ${serif.variable}`;
