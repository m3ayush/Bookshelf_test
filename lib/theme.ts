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

  wood: "#6e4a2f",
  woodDark: "#3d2918",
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
  "#7c3b34", // leather red
  "#3d5a45", // forest
  "#2f4858", // slate blue
  "#8a5a2b", // tan
  "#6e4a2f", // walnut
  "#b07d3c", // ochre
  "#4a3b5c", // plum
  "#5c6b52", // sage
  "#9a4f3a", // terracotta
  "#33424d", // ink blue
] as const;

/** Easing used across GSAP timelines for a calm, cinematic feel. */
export const easeCinematic = "power3.inOut";
