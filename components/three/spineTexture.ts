import { spinePalette } from "@/lib/theme";

/** Stable-ish hash so a title always maps to the same fallback spine color. */
function hash(str: string): number {
  let h = 0;
  for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) | 0;
  return Math.abs(h);
}

const GENRE_COLORS: Record<string, string> = {
  Fantasy: "#2f5740",
  "Science Fiction": "#26414f",
  Classics: "#7c2f2c",
  Fiction: "#55603f",
  Memoir: "#8a5424",
  Nonfiction: "#9a6a2e",
  Historical: "#433458",
  Mystery: "#2a3640",
  Romance: "#94402f",
};

export function spineColor(genre: string | undefined, seed: string): string {
  if (genre && GENRE_COLORS[genre]) return GENRE_COLORS[genre];
  return spinePalette[hash(seed) % spinePalette.length];
}

/** Per-book deterministic "randomness" in [0,1) — used for shelf micro-variation. */
export function jitter(seed: string, salt = 0): number {
  return ((hash(seed + ":" + salt) % 1000) / 1000);
}
