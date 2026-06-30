/**
 * Procedural PBR-ish textures, generated once on the client via <canvas>.
 *
 * Everything here is a lazily-built, shared singleton — we pay the canvas cost
 * a single time and reuse the same GPU textures across every book / board.
 * These give the scene its tactile quality: real walnut grain on the case,
 * a woven cloth normal on the covers, and stacked-paper striations on the
 * page blocks. Without them the materials read as flat plastic.
 */
import * as THREE from "three";

/* ----------------------------------------------------------------------- *
 * tiny value-noise helpers (no deps)
 * ----------------------------------------------------------------------- */

function makeNoise(seed = 1) {
  const r = (x: number, y: number) => {
    let h = (x * 374761393 + y * 668265263 + seed * 2246822519) >>> 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
    return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
  };
  const smooth = (t: number) => t * t * (3 - 2 * t);
  return (x: number, y: number) => {
    const x0 = Math.floor(x);
    const y0 = Math.floor(y);
    const xf = x - x0;
    const yf = y - y0;
    const v00 = r(x0, y0);
    const v10 = r(x0 + 1, y0);
    const v01 = r(x0, y0 + 1);
    const v11 = r(x0 + 1, y0 + 1);
    const u = smooth(xf);
    const v = smooth(yf);
    return THREE.MathUtils.lerp(
      THREE.MathUtils.lerp(v00, v10, u),
      THREE.MathUtils.lerp(v01, v11, u),
      v,
    );
  };
}

function fbm(
  noise: (x: number, y: number) => number,
  x: number,
  y: number,
  octaves = 4,
) {
  let amp = 0.5;
  let freq = 1;
  let sum = 0;
  let norm = 0;
  for (let i = 0; i < octaves; i++) {
    sum += amp * noise(x * freq, y * freq);
    norm += amp;
    amp *= 0.5;
    freq *= 2.07;
  }
  return sum / norm;
}

function newCanvas(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return { c, ctx: c.getContext("2d")! };
}

const hex = (h: string) => {
  const n = parseInt(h.replace("#", ""), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255] as const;
};

/** Build a tangent-space normal map from a height field (central differences). */
function heightToNormal(
  height: Float32Array,
  w: number,
  h: number,
  strength: number,
): ImageData {
  const out = new ImageData(w, h);
  const at = (x: number, y: number) =>
    height[((y + h) % h) * w + ((x + w) % w)];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const dx = (at(x - 1, y) - at(x + 1, y)) * strength;
      const dy = (at(x, y - 1) - at(x, y + 1)) * strength;
      const len = Math.hypot(dx, dy, 1);
      const i = (y * w + x) * 4;
      out.data[i] = ((dx / len) * 0.5 + 0.5) * 255;
      out.data[i + 1] = ((dy / len) * 0.5 + 0.5) * 255;
      out.data[i + 2] = (1 / len) * 0.5 * 255 + 128;
      out.data[i + 3] = 255;
    }
  }
  return out;
}

/* ----------------------------------------------------------------------- *
 * walnut wood — color + normal + roughness (the bookcase)
 * ----------------------------------------------------------------------- */

export interface WoodMaps {
  map: THREE.CanvasTexture;
  normalMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
}

let woodCache: WoodMaps | null = null;

export function woodTextures(): WoodMaps {
  if (woodCache) return woodCache;

  const S = 512;
  const grainNoise = makeNoise(7);
  const warpNoise = makeNoise(23);
  const fiberNoise = makeNoise(91);

  // 1) height field: wavy growth-ring bands running along U, fine fibers, knots
  const height = new Float32Array(S * S);
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const u = x / S;
      const v = y / S;
      // low-freq warp bends the rings so they aren't perfectly straight
      const warp = (fbm(warpNoise, u * 2.5, v * 2.5, 3) - 0.5) * 0.35;
      const rings = Math.sin((v * 9 + warp * 9 + fbm(grainNoise, u, v, 2)) *
        Math.PI * 2);
      // longitudinal fibers: stretched along U, tight along V
      const fiber = fbm(fiberNoise, u * 7, v * 150, 3) - 0.5;
      height[y * S + x] = 0.5 + rings * 0.32 + fiber * 0.18;
    }
  }

  // 2) color map from height (dark + light walnut), with tonal cathedral figure
  const dark = hex("#2c1c10");
  const mid = hex("#5a3a22");
  const light = hex("#946a45");
  const toneNoise = makeNoise(140);
  const { c: cc, ctx: cctx } = newCanvas(S, S);
  const cimg = cctx.createImageData(S, S);
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const i = y * S + x;
      const hgt = THREE.MathUtils.clamp(height[i], 0, 1);
      const tone = fbm(toneNoise, (x / S) * 3, (y / S) * 3, 3);
      // two-stage ramp: dark grain -> mid -> light figure
      let r: number, g: number, b: number;
      if (hgt < 0.5) {
        const t = hgt / 0.5;
        r = THREE.MathUtils.lerp(dark[0], mid[0], t);
        g = THREE.MathUtils.lerp(dark[1], mid[1], t);
        b = THREE.MathUtils.lerp(dark[2], mid[2], t);
      } else {
        const t = (hgt - 0.5) / 0.5;
        r = THREE.MathUtils.lerp(mid[0], light[0], t);
        g = THREE.MathUtils.lerp(mid[1], light[1], t);
        b = THREE.MathUtils.lerp(mid[2], light[2], t);
      }
      const k = 0.82 + tone * 0.3; // large-scale lightness drift
      const o = i * 4;
      cimg.data[o] = THREE.MathUtils.clamp(r * k, 0, 255);
      cimg.data[o + 1] = THREE.MathUtils.clamp(g * k, 0, 255);
      cimg.data[o + 2] = THREE.MathUtils.clamp(b * k, 0, 255);
      cimg.data[o + 3] = 255;
    }
  }
  cctx.putImageData(cimg, 0, 0);

  // 3) roughness: grooves hold varnish (glossier) vs raised grain (matte)
  const { c: rc, ctx: rctx } = newCanvas(S, S);
  const rimg = rctx.createImageData(S, S);
  for (let i = 0; i < S * S; i++) {
    const hgt = THREE.MathUtils.clamp(height[i], 0, 1);
    const rough = 0.38 + (1 - hgt) * 0.34;
    const o = i * 4;
    const val = THREE.MathUtils.clamp(rough * 255, 0, 255);
    rimg.data[o] = rimg.data[o + 1] = rimg.data[o + 2] = val;
    rimg.data[o + 3] = 255;
  }
  rctx.putImageData(rimg, 0, 0);

  // 4) normal from height
  const { c: nc, ctx: nctx } = newCanvas(S, S);
  nctx.putImageData(heightToNormal(height, S, S, 1.6), 0, 0);

  const map = new THREE.CanvasTexture(cc);
  map.colorSpace = THREE.SRGBColorSpace;
  const normalMap = new THREE.CanvasTexture(nc);
  const roughnessMap = new THREE.CanvasTexture(rc);
  for (const t of [map, normalMap, roughnessMap]) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 8;
  }
  woodCache = { map, normalMap, roughnessMap };
  return woodCache;
}

/* ----------------------------------------------------------------------- *
 * cloth — a subtle woven normal for hardback covers
 * ----------------------------------------------------------------------- */

let clothCache: THREE.CanvasTexture | null = null;

export function clothNormalMap(): THREE.CanvasTexture {
  if (clothCache) return clothCache;
  const S = 128;
  const reps = 9;
  const grit = makeNoise(55);
  const height = new Float32Array(S * S);
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const u = (x / S) * reps * Math.PI * 2;
      const v = (y / S) * reps * Math.PI * 2;
      // plain over/under weave
      const warp = Math.sin(u) * (Math.sin(v) > 0 ? 1 : 0.35);
      const weft = Math.sin(v) * (Math.sin(u) > 0 ? 0.35 : 1);
      const speck = (fbm(grit, x / S * 40, y / S * 40, 2) - 0.5) * 0.4;
      height[y * S + x] = 0.5 + (warp + weft) * 0.2 + speck;
    }
  }
  const { c, ctx } = newCanvas(S, S);
  ctx.putImageData(heightToNormal(height, S, S, 0.9), 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 3);
  tex.anisotropy = 4;
  clothCache = tex;
  return clothCache;
}

/* ----------------------------------------------------------------------- *
 * paper — stacked page striations (color + normal) for the page block
 * ----------------------------------------------------------------------- */

export interface PaperMaps {
  map: THREE.CanvasTexture;
  normalMap: THREE.CanvasTexture;
}

let paperCache: PaperMaps | null = null;

export function paperTextures(): PaperMaps {
  if (paperCache) return paperCache;
  const W = 256;
  const H = 64;
  const grain = makeNoise(202);
  const height = new Float32Array(W * H);
  const { c: cc, ctx: cctx } = newCanvas(W, H);
  const cimg = cctx.createImageData(W, H);
  const cream = hex("#efe4cb");
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const i = y * W + x;
      // thin page lines repeating along x; a touch of warble so they're organic
      const wob = (fbm(grain, x / W * 8, y / H * 2, 2) - 0.5) * 2.2;
      const line = Math.sin((x + wob) * 0.5);
      const groove = line < -0.8 ? 1 : 0;
      const dust = fbm(grain, x / W * 60, y / H * 30, 2);
      height[i] = 0.6 - groove * 0.55 + dust * 0.1;
      const shade = 1 - groove * 0.26 - (1 - dust) * 0.06;
      const o = i * 4;
      cimg.data[o] = cream[0] * shade;
      cimg.data[o + 1] = cream[1] * shade;
      cimg.data[o + 2] = cream[2] * shade;
      cimg.data[o + 3] = 255;
    }
  }
  cctx.putImageData(cimg, 0, 0);

  const { c: nc, ctx: nctx } = newCanvas(W, H);
  nctx.putImageData(heightToNormal(height, W, H, 1.3), 0, 0);

  const map = new THREE.CanvasTexture(cc);
  map.colorSpace = THREE.SRGBColorSpace;
  const normalMap = new THREE.CanvasTexture(nc);
  for (const t of [map, normalMap]) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 4;
  }
  paperCache = { map, normalMap };
  return paperCache;
}
