import * as THREE from "three";
import { palette, spinePalette } from "@/lib/theme";

/** Stable-ish hash so a title always maps to the same fallback spine color. */
function hash(str: string): number {
  let h = 0;
  for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) | 0;
  return Math.abs(h);
}

const GENRE_COLORS: Record<string, string> = {
  Fantasy: "#3d5a45",
  "Science Fiction": "#2f4858",
  Classics: "#7c3b34",
  Fiction: "#5c6b52",
  Memoir: "#8a5a2b",
  Nonfiction: "#b07d3c",
  Historical: "#4a3b5c",
  Mystery: "#33424d",
  Romance: "#9a4f3a",
};

export function spineColor(genre: string | undefined, seed: string): string {
  if (genre && GENRE_COLORS[genre]) return GENRE_COLORS[genre];
  return spinePalette[hash(seed) % spinePalette.length];
}

/** Procedurally paint a book spine (title + author) onto a CanvasTexture. */
export function makeSpineTexture(
  title: string,
  author: string,
  color: string,
): THREE.CanvasTexture {
  const w = 256;
  const h = 1024;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d")!;

  // base color
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, w, h);

  // soft cylindrical shading so the spine reads as rounded
  const g = ctx.createLinearGradient(0, 0, w, 0);
  g.addColorStop(0, "rgba(0,0,0,0.30)");
  g.addColorStop(0.12, "rgba(255,255,255,0.10)");
  g.addColorStop(0.5, "rgba(255,255,255,0.0)");
  g.addColorStop(0.88, "rgba(0,0,0,0.06)");
  g.addColorStop(1, "rgba(0,0,0,0.34)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  // brass bands near the head and tail
  ctx.fillStyle = "rgba(226,184,95,0.85)";
  ctx.fillRect(26, 116, w - 52, 5);
  ctx.fillRect(26, h - 150, w - 52, 5);

  // rotated typography
  ctx.save();
  ctx.translate(w / 2, h / 2);
  ctx.rotate(-Math.PI / 2);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  ctx.fillStyle = "rgba(247,242,228,0.97)";
  ctx.font = "600 52px Georgia, 'Times New Roman', serif";
  const t = title.length > 28 ? title.slice(0, 27) + "…" : title;
  ctx.fillText(t, 0, -16, h - 280);

  ctx.fillStyle = "rgba(247,242,228,0.68)";
  ctx.font = "400 32px Georgia, 'Times New Roman', serif";
  ctx.fillText(author, 0, 44, h - 340);
  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export const PAGE_COLOR = palette.paperLight;
