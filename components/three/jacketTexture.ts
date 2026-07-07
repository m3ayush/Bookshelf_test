/**
 * Per-book dust-jacket texture: a single canvas laid out like a printed
 * jacket — [ back cover | spine | front cover ] — that wraps the curved
 * case geometry (u follows the outer path, so the same flat artwork lands
 * correctly on every surface).
 *
 * Books start with a fully-designed procedural jacket (cloth color, foil
 * spine, framed title) and upgrade in place when the real cover art loads:
 * the art fills the front panel and the spine/back re-tint to match it.
 */
import * as THREE from "three";
import { jacketRegions } from "./caseGeometry";

const CW = 1024;
const CH = 832;

const FOIL = "#e9cd83";
const FOIL_DIM = "#b8923f";

export interface Jacket {
  texture: THREE.CanvasTexture;
  /** Composite the real cover art into the front panel + re-tint. */
  applyCover: (img: HTMLImageElement) => void;
  dispose: () => void;
}

function foilGradient(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  g.addColorStop(0, "#f7e9bf");
  g.addColorStop(0.5, FOIL);
  g.addColorStop(1, FOIL_DIM);
  return g;
}

function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let line = "";
  for (const w of words) {
    const probe = line ? `${line} ${w}` : w;
    if (ctx.measureText(probe).width > maxWidth && line) {
      lines.push(line);
      line = w;
    } else {
      line = probe;
    }
  }
  if (line) lines.push(line);
  return lines.slice(0, 4);
}

/** Average color of the image's spine-side edge, tamed for cloth. */
function dominantColor(img: HTMLImageElement): string {
  const c = document.createElement("canvas");
  c.width = 12;
  c.height = 12;
  const ctx = c.getContext("2d")!;
  // sample the left fifth — the spine should feel continuous with the art
  ctx.drawImage(img, 0, 0, img.width / 5, img.height, 0, 0, 12, 12);
  const data = ctx.getImageData(0, 0, 12, 12).data;
  let r = 0;
  let g = 0;
  let b = 0;
  const n = data.length / 4;
  for (let i = 0; i < data.length; i += 4) {
    r += data[i];
    g += data[i + 1];
    b += data[i + 2];
  }
  const col = new THREE.Color(r / n / 255, g / n / 255, b / n / 255);
  const hsl = { h: 0, s: 0, l: 0 };
  col.getHSL(hsl);
  col.setHSL(
    hsl.h,
    Math.min(0.85, hsl.s * 1.1),
    THREE.MathUtils.clamp(hsl.l, 0.16, 0.5),
  );
  return `#${col.getHexString()}`;
}

export function createJacket(
  title: string,
  author: string,
  baseColor: string,
): Jacket {
  const canvas = document.createElement("canvas");
  canvas.width = CW;
  canvas.height = CH;
  const ctx = canvas.getContext("2d")!;

  const { backEnd, spineEnd } = jacketRegions();
  const bx1 = backEnd * CW; // back panel: 0..bx1
  const fx0 = spineEnd * CW; // front panel: fx0..CW
  const spineW = fx0 - bx1;
  const frontW = CW - fx0;

  let coverImg: HTMLImageElement | null = null;
  let tint = baseColor;

  const shade = (hexColor: string, amt: number) => {
    const c = new THREE.Color(hexColor);
    const hsl = { h: 0, s: 0, l: 0 };
    c.getHSL(hsl);
    c.setHSL(hsl.h, hsl.s, THREE.MathUtils.clamp(hsl.l + amt, 0, 1));
    return `#${c.getHexString()}`;
  };

  const paintClothBase = () => {
    const g = ctx.createLinearGradient(0, 0, 0, CH);
    g.addColorStop(0, shade(tint, 0.05));
    g.addColorStop(0.5, tint);
    g.addColorStop(1, shade(tint, -0.06));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, CW, CH);
  };

  const paintHinges = () => {
    // soft grooves where the boards meet the spine
    for (const x of [bx1, fx0]) {
      const g = ctx.createLinearGradient(x - 14, 0, x + 14, 0);
      g.addColorStop(0, "rgba(0,0,0,0)");
      g.addColorStop(0.5, "rgba(0,0,0,0.30)");
      g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = g;
      ctx.fillRect(x - 14, 0, 28, CH);
    }
  };

  const paintSpine = () => {
    const cx = bx1 + spineW / 2;

    // foil bands near head and tail
    const band = (y: number) => {
      ctx.fillStyle = foilGradient(ctx, bx1, y, fx0, y);
      ctx.fillRect(bx1 + 18, y, spineW - 36, 5);
      ctx.fillStyle = "rgba(0,0,0,0.20)";
      ctx.fillRect(bx1 + 18, y + 5, spineW - 36, 2);
    };
    band(56);
    band(78);
    band(CH - 84);
    band(CH - 62);

    // title + author, rotated to read top-to-bottom
    ctx.save();
    ctx.translate(cx, CH / 2);
    ctx.rotate(Math.PI / 2);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const maxLen = CH - 260;

    const t = title.length > 34 ? `${title.slice(0, 33)}…` : title;
    ctx.font = `600 ${Math.round(spineW * 0.42)}px Georgia, 'Times New Roman', serif`;
    ctx.fillStyle = "rgba(0,0,0,0.45)";
    ctx.fillText(t, 1.5, -spineW * 0.12 + 2, maxLen);
    ctx.fillStyle = foilGradient(ctx, 0, -spineW * 0.3, 0, spineW * 0.1);
    ctx.fillText(t, 0, -spineW * 0.12, maxLen);

    ctx.font = `italic ${Math.round(spineW * 0.22)}px Georgia, 'Times New Roman', serif`;
    ctx.fillStyle = "rgba(0,0,0,0.35)";
    ctx.fillText(author, 1, spineW * 0.3 + 1.5, maxLen);
    ctx.fillStyle = "rgba(246,238,220,0.85)";
    ctx.fillText(author, 0, spineW * 0.3, maxLen);
    ctx.restore();
  };

  const paintFront = () => {
    if (coverImg) {
      // full-bleed cover art, center-cropped to the panel
      const scale = Math.max(frontW / coverImg.width, CH / coverImg.height);
      const sw = frontW / scale;
      const sh = CH / scale;
      const sx = (coverImg.width - sw) / 2;
      const sy = (coverImg.height - sh) * 0.3;
      ctx.drawImage(coverImg, sx, sy, sw, sh, fx0, 0, frontW, CH);
      // shadow falling into the hinge over the art
      const g = ctx.createLinearGradient(fx0, 0, fx0 + 26, 0);
      g.addColorStop(0, "rgba(0,0,0,0.32)");
      g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = g;
      ctx.fillRect(fx0, 0, 26, CH);
      return;
    }

    // procedural front: keyline frame + wrapped foil title
    const inset = 34;
    ctx.strokeStyle = "rgba(0,0,0,0.25)";
    ctx.lineWidth = 4;
    ctx.strokeRect(fx0 + inset, inset, frontW - 2 * inset, CH - 2 * inset);
    ctx.strokeStyle = "rgba(233,205,131,0.45)";
    ctx.lineWidth = 2;
    ctx.strokeRect(
      fx0 + inset + 6,
      inset + 6,
      frontW - 2 * (inset + 6),
      CH - 2 * (inset + 6),
    );

    const cx = fx0 + frontW / 2;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "600 64px Georgia, 'Times New Roman', serif";
    const lines = wrapLines(ctx, title, frontW - 140);
    const lh = 76;
    const y0 = CH * 0.38 - ((lines.length - 1) * lh) / 2;
    lines.forEach((line, i) => {
      ctx.fillStyle = "rgba(0,0,0,0.45)";
      ctx.fillText(line, cx + 2, y0 + i * lh + 2);
      ctx.fillStyle = foilGradient(ctx, 0, y0 + i * lh - 30, 0, y0 + i * lh + 26);
      ctx.fillText(line, cx, y0 + i * lh);
    });

    // rule + author
    ctx.fillStyle = FOIL_DIM;
    ctx.fillRect(cx - 60, y0 + lines.length * lh + 8, 120, 3);
    ctx.font = "italic 40px Georgia, 'Times New Roman', serif";
    ctx.fillStyle = "rgba(246,238,220,0.9)";
    ctx.fillText(author, cx, y0 + lines.length * lh + 64);
  };

  const paintBack = () => {
    const inset = 34;
    ctx.strokeStyle = "rgba(0,0,0,0.22)";
    ctx.lineWidth = 4;
    ctx.strokeRect(inset, inset, bx1 - 2 * inset, CH - 2 * inset);

    // small colophon: the title initial in a foil ring
    const cx = bx1 / 2;
    const cy = CH / 2;
    ctx.beginPath();
    ctx.arc(cx, cy, 54, 0, Math.PI * 2);
    ctx.strokeStyle = FOIL_DIM;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "600 60px Georgia, 'Times New Roman', serif";
    ctx.fillStyle = foilGradient(ctx, 0, cy - 40, 0, cy + 40);
    ctx.fillText(title.trim().charAt(0).toUpperCase(), cx, cy + 2);
  };

  const paint = () => {
    paintClothBase();
    paintBack();
    paintFront();
    paintSpine();
    paintHinges();
    texture.needsUpdate = true;
  };

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  paint();

  return {
    texture,
    applyCover: (img) => {
      coverImg = img;
      tint = dominantColor(img);
      paint();
    },
    dispose: () => texture.dispose(),
  };
}
