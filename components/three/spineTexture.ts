import * as THREE from "three";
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

/**
 * Paint a book spine's *artwork* (title, author, foil bands) onto a transparent
 * CanvasTexture. It's used as a decal sitting just proud of the cloth spine, so
 * the cloth color + weave show through everywhere the art is transparent.
 */
export function makeSpineArt(title: string, author: string): THREE.CanvasTexture {
  const w = 220;
  const h = 1024;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d")!;
  ctx.clearRect(0, 0, w, h);

  const foil = "#e9cd83";
  const foilDim = "#b8923f";

  // a faint inset keyline frame, debossed
  ctx.strokeStyle = "rgba(0,0,0,0.22)";
  ctx.lineWidth = 3;
  ctx.strokeRect(20, 26, w - 40, h - 52);
  ctx.strokeStyle = "rgba(233,205,131,0.30)";
  ctx.lineWidth = 1.5;
  ctx.strokeRect(22, 28, w - 44, h - 56);

  // brass foil bands near the head and tail
  const band = (y: number) => {
    const g = ctx.createLinearGradient(0, y, w, y);
    g.addColorStop(0, foilDim);
    g.addColorStop(0.5, foil);
    g.addColorStop(1, foilDim);
    ctx.fillStyle = g;
    ctx.fillRect(28, y, w - 56, 6);
    ctx.fillStyle = "rgba(0,0,0,0.18)";
    ctx.fillRect(28, y + 6, w - 56, 2);
  };
  band(120);
  band(150);
  band(h - 156);
  band(h - 126);

  // rotated typography (read bottom-to-top)
  ctx.save();
  ctx.translate(w / 2, h / 2);
  ctx.rotate(-Math.PI / 2);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  const t = title.length > 30 ? title.slice(0, 29) + "…" : title;

  // embossed title: dark shadow underneath, foil on top
  ctx.font = "600 56px Georgia, 'Times New Roman', serif";
  ctx.fillStyle = "rgba(0,0,0,0.45)";
  ctx.fillText(t, 1.5, -14 + 2, h - 360);
  const grad = ctx.createLinearGradient(0, -40, 0, 10);
  grad.addColorStop(0, "#f7e9bf");
  grad.addColorStop(0.5, foil);
  grad.addColorStop(1, foilDim);
  ctx.fillStyle = grad;
  ctx.fillText(t, 0, -14, h - 360);

  // author, quieter
  ctx.font = "italic 30px Georgia, 'Times New Roman', serif";
  ctx.fillStyle = "rgba(0,0,0,0.35)";
  ctx.fillText(author, 1, 52 + 1.5, h - 380);
  ctx.fillStyle = "rgba(244,236,216,0.82)";
  ctx.fillText(author, 0, 52, h - 380);
  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}
