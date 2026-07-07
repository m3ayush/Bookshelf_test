/**
 * The hardcover "case" (front board + curved spine + back board) built as one
 * continuous bent slab, so a single dust-jacket texture wraps back → spine →
 * front exactly like a printed jacket. Geometries are cached by quantized
 * height and shared across books — every book on the shelf reuses a handful
 * of buffers instead of building its own.
 *
 * Local frame (matches the shelf): x = thickness, y = height, z = depth,
 * spine bulging toward +z (out of the shelf, toward the viewer).
 */
import * as THREE from "three";
import { DEPTH, SLOT_W } from "./layout";

export const BOOK_W = SLOT_W * 0.82; // book thickness (x)
export const BOARD_T = BOOK_W * 0.14; // cover board thickness
export const SPINE_BULGE = 0.055; // spine arc beyond the hinge line
export const SQUARE = 0.014; // cover overhang past the page block
/** z where the flat boards end and the spine arc begins. */
export const HINGE_Z = DEPTH / 2 - SPINE_BULGE;

const ARC_SEGS = 10;

interface PathPoint {
  x: number;
  z: number;
  nx: number;
  nz: number;
  /** normalized arclength along the outer path (0 = back fore-edge). */
  u: number;
}

let outerPathCache: PathPoint[] | null = null;

/** Outer cross-section path: back board → spine arc → front board. */
export function outerPath(): PathPoint[] {
  if (outerPathCache) return outerPathCache;
  const W = BOOK_W;
  const pts: PathPoint[] = [];

  // back board (outward normal -x), fore edge to hinge
  pts.push({ x: -W / 2, z: -DEPTH / 2, nx: -1, nz: 0, u: 0 });
  pts.push({ x: -W / 2, z: HINGE_Z, nx: -1, nz: 0, u: 0 });

  // elliptical spine arc; normals from the ellipse gradient so shading is
  // smooth through both hinges.
  for (let k = 1; k < ARC_SEGS; k++) {
    const th = (k / ARC_SEGS) * Math.PI;
    const x = -(W / 2) * Math.cos(th);
    const z = HINGE_Z + SPINE_BULGE * Math.sin(th);
    const nx = -Math.cos(th) / (W / 2);
    const nz = Math.sin(th) / SPINE_BULGE;
    const len = Math.hypot(nx, nz);
    pts.push({ x, z, nx: nx / len, nz: nz / len, u: 0 });
  }

  // front board (outward normal +x), hinge to fore edge
  pts.push({ x: W / 2, z: HINGE_Z, nx: 1, nz: 0, u: 0 });
  pts.push({ x: W / 2, z: -DEPTH / 2, nx: 1, nz: 0, u: 0 });

  // cumulative arclength → u
  let total = 0;
  const cum = [0];
  for (let i = 1; i < pts.length; i++) {
    total += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z);
    cum.push(total);
  }
  for (let i = 0; i < pts.length; i++) pts[i].u = cum[i] / total;

  outerPathCache = pts;
  return pts;
}

/** u-coordinates where the jacket regions meet: [back | spine | front]. */
export function jacketRegions(): { backEnd: number; spineEnd: number } {
  const pts = outerPath();
  return { backEnd: pts[1].u, spineEnd: pts[pts.length - 2].u };
}

/** Inner cross-section: the outer path offset inward by the board thickness. */
function innerPath(): { x: number; z: number }[] {
  const W = BOOK_W;
  const t = BOARD_T;
  const innerBulge = Math.max(SPINE_BULGE - t, SPINE_BULGE * 0.4);
  const pts: { x: number; z: number }[] = [];
  pts.push({ x: -W / 2 + t, z: -DEPTH / 2 });
  pts.push({ x: -W / 2 + t, z: HINGE_Z });
  for (let k = 1; k < ARC_SEGS; k++) {
    const th = (k / ARC_SEGS) * Math.PI;
    pts.push({
      x: -(W / 2 - t) * Math.cos(th),
      z: HINGE_Z + innerBulge * Math.sin(th),
    });
  }
  pts.push({ x: W / 2 - t, z: HINGE_Z });
  pts.push({ x: W / 2 - t, z: -DEPTH / 2 });
  return pts;
}

const QUANT = 0.025;
const quantize = (h: number) => Math.round(h / QUANT) * QUANT;

const caseCache = new Map<number, THREE.BufferGeometry>();
const pageCache = new Map<number, THREE.BoxGeometry>();
const hitCache = new Map<number, THREE.BoxGeometry>();

/**
 * Build (or reuse) the case geometry for a book of height `h`.
 * Material group 0 = outer jacket surface, group 1 = inner faces + edges.
 */
export function getCaseGeometry(h: number): THREE.BufferGeometry {
  const hq = quantize(h);
  const hit = caseCache.get(hq);
  if (hit) return hit;

  const outer = outerPath();
  const inner = innerPath();
  const H = hq;

  const pos: number[] = [];
  const nrm: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];

  const push = (
    corners: [number, number, number][],
    normals: [number, number, number][],
    uvs: [number, number][],
    flip = false,
  ) => {
    const base = pos.length / 3;
    for (let i = 0; i < 4; i++) {
      pos.push(...corners[i]);
      nrm.push(...normals[i]);
      uv.push(...uvs[i]);
    }
    if (flip) idx.push(base, base + 2, base + 1, base, base + 3, base + 2);
    else idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
  };

  // --- group 0: outer shell (the jacket) -------------------------------
  for (let i = 0; i < outer.length - 1; i++) {
    const a = outer[i];
    const b = outer[i + 1];
    push(
      [
        [a.x, -H / 2, a.z],
        [b.x, -H / 2, b.z],
        [b.x, H / 2, b.z],
        [a.x, H / 2, a.z],
      ],
      [
        [a.nx, 0, a.nz],
        [b.nx, 0, b.nz],
        [b.nx, 0, b.nz],
        [a.nx, 0, a.nz],
      ],
      [
        [a.u, 0],
        [b.u, 0],
        [b.u, 1],
        [a.u, 1],
      ],
    );
  }
  const group0End = idx.length;

  // --- group 1: inner shell, top/bottom rims, fore-edge ends ------------
  for (let i = 0; i < inner.length - 1; i++) {
    const a = inner[i];
    const b = inner[i + 1];
    const oa = outer[i];
    const ob = outer[i + 1];
    push(
      [
        [a.x, -H / 2, a.z],
        [b.x, -H / 2, b.z],
        [b.x, H / 2, b.z],
        [a.x, H / 2, a.z],
      ],
      [
        [-oa.nx, 0, -oa.nz],
        [-ob.nx, 0, -ob.nz],
        [-ob.nx, 0, -ob.nz],
        [-oa.nx, 0, -oa.nz],
      ],
      [
        [oa.u, 0],
        [ob.u, 0],
        [ob.u, 1],
        [oa.u, 1],
      ],
      true,
    );
  }
  for (let i = 0; i < outer.length - 1; i++) {
    const oa = outer[i];
    const ob = outer[i + 1];
    const ia = inner[i];
    const ib = inner[i + 1];
    // top rim (+y)
    push(
      [
        [oa.x, H / 2, oa.z],
        [ob.x, H / 2, ob.z],
        [ib.x, H / 2, ib.z],
        [ia.x, H / 2, ia.z],
      ],
      [
        [0, 1, 0],
        [0, 1, 0],
        [0, 1, 0],
        [0, 1, 0],
      ],
      [
        [oa.u, 1],
        [ob.u, 1],
        [ob.u, 0.98],
        [oa.u, 0.98],
      ],
    );
    // bottom rim (-y)
    push(
      [
        [oa.x, -H / 2, oa.z],
        [ob.x, -H / 2, ob.z],
        [ib.x, -H / 2, ib.z],
        [ia.x, -H / 2, ia.z],
      ],
      [
        [0, -1, 0],
        [0, -1, 0],
        [0, -1, 0],
        [0, -1, 0],
      ],
      [
        [oa.u, 0],
        [ob.u, 0],
        [ob.u, 0.02],
        [oa.u, 0.02],
      ],
      true,
    );
  }
  // fore-edge board ends (-z), back then front
  const ends: [PathPoint, { x: number; z: number }][] = [
    [outer[0], inner[0]],
    [outer[outer.length - 1], inner[inner.length - 1]],
  ];
  for (const [o, inn] of ends) {
    push(
      [
        [o.x, -H / 2, o.z],
        [inn.x, -H / 2, inn.z],
        [inn.x, H / 2, inn.z],
        [o.x, H / 2, o.z],
      ],
      [
        [0, 0, -1],
        [0, 0, -1],
        [0, 0, -1],
        [0, 0, -1],
      ],
      [
        [o.u, 0],
        [o.u, 0],
        [o.u, 1],
        [o.u, 1],
      ],
      true,
    );
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(nrm, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.addGroup(0, group0End, 0);
  geo.addGroup(group0End, idx.length - group0End, 1);

  caseCache.set(hq, geo);
  return geo;
}

/** Page block dimensions/position shared by geometry + Book placement. */
export function pageBlock(h: number): {
  w: number;
  h: number;
  d: number;
  z: number;
} {
  const w = BOOK_W - 2 * BOARD_T - 0.004;
  const ph = h - 2 * SQUARE;
  const zSpine = HINGE_Z - BOARD_T * 0.5; // glued against the inner spine
  const zFore = -DEPTH / 2 + SQUARE; // recessed behind the board edges
  return { w, h: ph, d: zSpine - zFore, z: (zSpine + zFore) / 2 };
}

export function getPageGeometry(h: number): THREE.BoxGeometry {
  const hq = quantize(h);
  const hit = pageCache.get(hq);
  if (hit) return hit;
  const p = pageBlock(hq);
  const geo = new THREE.BoxGeometry(p.w, p.h, p.d);
  pageCache.set(hq, geo);
  return geo;
}

/** Invisible raycast proxy so hover/click land on one clean box. */
export function getHitGeometry(h: number): THREE.BoxGeometry {
  const hq = quantize(h);
  const hit = hitCache.get(hq);
  if (hit) return hit;
  const geo = new THREE.BoxGeometry(BOOK_W, hq, DEPTH);
  hitCache.set(hq, geo);
  return geo;
}
