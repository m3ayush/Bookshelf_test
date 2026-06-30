/**
 * Shared palette for the "creamy library" theme.
 * Mirror of the @theme tokens in app/globals.css — used by Three.js
 * materials/lights and any JS that needs raw hex values.
 */
export const palette = {
  paper: "#f4ecd8",
  paperLight: "#fbf6ea",
  paperRaised: "#efe4cb",
  paperMuted: "#e6d8bb",

  ink: "#2a2420",
  inkSoft: "#5c5147",
  inkFaint: "#8a7d6c",

  wood: "#5a3a22",
  woodDark: "#2c1c10",
  woodLight: "#946a45",

  brass: "#be8a32",
  brassBright: "#e2b85f",
  leather: "#7c3b34",
  sage: "#616f52",

  line: "#d9c9a6",
} as const;

export type PaletteKey = keyof typeof palette;

/** A warm, library-friendly set of spine colors for procedural book spines. */
export const spinePalette = [
  "#7c2f2c", // leather red
  "#2f5740", // forest
  "#26414f", // slate blue
  "#8a5424", // cognac
  "#4a3326", // walnut
  "#9a6a2e", // ochre
  "#433458", // plum
  "#55603f", // sage olive
  "#94402f", // terracotta
  "#2a3640", // ink blue
] as const;

/** Easing used across GSAP timelines for a calm, cinematic feel. */
export const easeCinematic = "power3.inOut";
