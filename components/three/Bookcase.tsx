"use client";

import { useMemo } from "react";
import * as THREE from "three";
import { woodTextures } from "./textures";
import {
  BOARD_T,
  CASE_INNER_W,
  CASE_OUTER_W,
  CASE_ROWS,
  DEPTH,
  ROW_H,
  SIDE_T,
  type CasePlacement,
} from "./layout";

interface WoodOpts {
  repeat: [number, number];
  rotate?: boolean;
  tint?: string;
  roughness?: number;
  envMapIntensity?: number;
}

/** Build a walnut material with grain scaled/oriented for a given board. */
function makeWood(
  { map, normalMap, roughnessMap }: ReturnType<typeof woodTextures>,
  { repeat, rotate, tint, roughness = 1, envMapIntensity = 0.32 }: WoodOpts,
) {
  const maps = [map, normalMap, roughnessMap].map((t) => {
    const c = t.clone();
    c.needsUpdate = true;
    c.wrapS = c.wrapT = THREE.RepeatWrapping;
    c.repeat.set(repeat[0], repeat[1]);
    if (rotate) {
      c.center.set(0.5, 0.5);
      c.rotation = Math.PI / 2;
    }
    return c;
  });
  const m = new THREE.MeshStandardMaterial({
    map: maps[0],
    normalMap: maps[1],
    roughnessMap: maps[2],
    color: tint ?? "#ffffff",
    roughness,
    metalness: 0.0,
    envMapIntensity,
  });
  m.normalScale.set(0.7, 0.7);
  return m;
}

/* Every case is the same size now, so the whole wall shares one material
 * set, built once and kept for the life of the app. */
let woodMats: {
  shelf: THREE.MeshStandardMaterial;
  side: THREE.MeshStandardMaterial;
  back: THREE.MeshStandardMaterial;
  molding: THREE.MeshStandardMaterial;
} | null = null;

function caseMaterials() {
  if (woodMats) return woodMats;
  const tex = woodTextures();
  const totalH = CASE_ROWS * ROW_H + BOARD_T;
  const outerW = CASE_OUTER_W;
  woodMats = {
    shelf: makeWood(tex, { repeat: [CASE_INNER_W / 1.1, DEPTH / 1.1] }),
    side: makeWood(tex, {
      repeat: [DEPTH / 1.1, totalH / 1.3],
      rotate: true,
      tint: "#e7e1d6",
    }),
    back: makeWood(tex, {
      repeat: [CASE_INNER_W / 1.4, totalH / 1.4],
      rotate: true,
      tint: "#8c7d6b",
      roughness: 1,
      envMapIntensity: 0.18,
    }),
    molding: makeWood(tex, {
      repeat: [outerW / 1.0, 0.5],
      tint: "#b8a890",
      envMapIntensity: 0.4,
    }),
  };
  return woodMats;
}

/* Brass nameplates, cached per label (labels repeat across sessions of the
 * same shelf, and there are only ever a handful). */
const plateCache = new Map<string, THREE.MeshStandardMaterial>();

function plateMaterial(name: string) {
  const hit = plateCache.get(name);
  if (hit) return hit;

  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 112;
  const ctx = c.getContext("2d")!;

  const g = ctx.createLinearGradient(0, 0, 0, 112);
  g.addColorStop(0, "#e8c476");
  g.addColorStop(0.45, "#c99e4a");
  g.addColorStop(0.55, "#b98c38");
  g.addColorStop(1, "#a97f31");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 112);

  ctx.strokeStyle = "rgba(60,40,10,0.55)";
  ctx.lineWidth = 4;
  ctx.strokeRect(10, 10, 492, 92);
  ctx.strokeStyle = "rgba(255,240,200,0.5)";
  ctx.lineWidth = 1.5;
  ctx.strokeRect(14, 14, 484, 84);

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = "600 44px Georgia, 'Times New Roman', serif";
  // engraved: light catch below, dark inked letterform on top
  ctx.fillStyle = "rgba(255,244,214,0.55)";
  ctx.fillText(name.toUpperCase(), 256, 58 + 2, 460);
  ctx.fillStyle = "#3a2a12";
  ctx.fillText(name.toUpperCase(), 256, 58, 460);

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const m = new THREE.MeshStandardMaterial({
    map,
    metalness: 0.7,
    roughness: 0.32,
    envMapIntensity: 1.1,
  });
  plateCache.set(name, m);
  return m;
}

/** One wooden bookcase (fixed CASE_ROWS × PER_ROW) with a brass nameplate. */
export function Bookcase({ name }: { name: string }) {
  const rows = CASE_ROWS;
  const width = CASE_INNER_W;
  const span = rows * ROW_H; // top board sits at y = span
  const centerY = (span - BOARD_T) / 2;
  const totalH = span + BOARD_T;
  const outerW = CASE_OUTER_W;

  const mats = useMemo(() => caseMaterials(), []);
  const plate = useMemo(() => plateMaterial(name), [name]);

  return (
    <group>
      {/* shelf boards: one under each row + a top board */}
      {Array.from({ length: rows + 1 }).map((_, r) => (
        <mesh
          key={r}
          position={[0, r * ROW_H - BOARD_T / 2, 0]}
          material={mats.shelf}
          castShadow
          receiveShadow
        >
          <boxGeometry args={[width, BOARD_T, DEPTH]} />
        </mesh>
      ))}

      {/* back panel */}
      <mesh
        position={[0, centerY, -DEPTH / 2 - 0.03]}
        material={mats.back}
        receiveShadow
      >
        <boxGeometry args={[width, totalH, 0.06]} />
      </mesh>

      {/* side panels */}
      {[-1, 1].map((s) => (
        <mesh
          key={s}
          position={[s * (width / 2 + SIDE_T / 2), centerY, 0]}
          material={mats.side}
          castShadow
          receiveShadow
        >
          <boxGeometry args={[SIDE_T, totalH, DEPTH + 0.06]} />
        </mesh>
      ))}

      {/* crown molding (stepped) + plinth for furniture detail */}
      <group position={[0, span + BOARD_T, 0]}>
        <mesh material={mats.molding} castShadow receiveShadow>
          <boxGeometry args={[outerW + 0.04, BOARD_T * 0.9, DEPTH + 0.1]} />
        </mesh>
        <mesh position={[0, BOARD_T * 0.8, 0]} material={mats.molding} castShadow>
          <boxGeometry args={[outerW + 0.12, BOARD_T * 0.8, DEPTH + 0.18]} />
        </mesh>

        {/* brass nameplate on the crown — the case's identity */}
        <mesh position={[0, BOARD_T * 0.25, (DEPTH + 0.1) / 2 + 0.012]} castShadow>
          <boxGeometry args={[0.92, 0.2, 0.022]} />
          <meshStandardMaterial
            color="#8f6b28"
            metalness={0.7}
            roughness={0.35}
          />
        </mesh>
        <mesh
          position={[0, BOARD_T * 0.25, (DEPTH + 0.1) / 2 + 0.024]}
          material={plate}
        >
          <planeGeometry args={[0.88, 0.19]} />
        </mesh>
      </group>
      <mesh
        position={[0, -BOARD_T * 0.9, 0]}
        material={mats.molding}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[outerW + 0.12, BOARD_T * 1.6, DEPTH + 0.18]} />
      </mesh>
    </group>
  );
}

/** The whole wall: one named case per CASE_CAPACITY books. */
export function Bookcases({
  cases,
  names,
}: {
  cases: CasePlacement[];
  names: string[];
}) {
  return (
    <>
      {cases.map((c) => (
        <group key={c.index} position={[c.x, 0, 0]}>
          <Bookcase name={names[c.index] ?? `Shelf ${c.index + 1}`} />
        </group>
      ))}
    </>
  );
}
