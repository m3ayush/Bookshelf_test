"use client";

import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { woodTextures } from "./textures";
import { BOARD_T, DEPTH, ROW_H, SIDE_T } from "./layout";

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
  return { material: m, textures: maps };
}

/** Wooden bookcase that grows a shelf board per row of books. */
export function Bookcase({ rows, width }: { rows: number; width: number }) {
  const span = rows * ROW_H; // top board sits at y = span
  const centerY = (span - BOARD_T) / 2;
  const totalH = span + BOARD_T;
  const outerW = width + SIDE_T * 2;

  const built = useMemo(() => {
    const tex = woodTextures();
    const shelf = makeWood(tex, { repeat: [width / 1.1, DEPTH / 1.1] });
    const side = makeWood(tex, {
      repeat: [DEPTH / 1.1, totalH / 1.3],
      rotate: true,
      tint: "#e7e1d6",
    });
    const back = makeWood(tex, {
      repeat: [width / 1.4, totalH / 1.4],
      rotate: true,
      tint: "#8c7d6b",
      roughness: 1,
      envMapIntensity: 0.18,
    });
    const molding = makeWood(tex, {
      repeat: [outerW / 1.0, 0.5],
      tint: "#b8a890",
      envMapIntensity: 0.4,
    });
    return { shelf, side, back, molding };
  }, [width, totalH, outerW]);

  useEffect(
    () => () => {
      for (const part of Object.values(built)) {
        part.material.dispose();
        for (const t of part.textures) t.dispose();
      }
    },
    [built],
  );

  return (
    <group>
      {/* shelf boards: one under each row + a top board */}
      {Array.from({ length: rows + 1 }).map((_, r) => (
        <mesh
          key={r}
          position={[0, r * ROW_H - BOARD_T / 2, 0]}
          material={built.shelf.material}
          castShadow
          receiveShadow
        >
          <boxGeometry args={[width, BOARD_T, DEPTH]} />
        </mesh>
      ))}

      {/* back panel */}
      <mesh
        position={[0, centerY, -DEPTH / 2 - 0.03]}
        material={built.back.material}
        receiveShadow
      >
        <boxGeometry args={[width, totalH, 0.06]} />
      </mesh>

      {/* side panels */}
      {[-1, 1].map((s) => (
        <mesh
          key={s}
          position={[s * (width / 2 + SIDE_T / 2), centerY, 0]}
          material={built.side.material}
          castShadow
          receiveShadow
        >
          <boxGeometry args={[SIDE_T, totalH, DEPTH + 0.06]} />
        </mesh>
      ))}

      {/* crown molding (stepped) + plinth for furniture detail */}
      <group position={[0, span + BOARD_T, 0]}>
        <mesh material={built.molding.material} castShadow receiveShadow>
          <boxGeometry args={[outerW + 0.04, BOARD_T * 0.9, DEPTH + 0.1]} />
        </mesh>
        <mesh
          position={[0, BOARD_T * 0.8, 0]}
          material={built.molding.material}
          castShadow
        >
          <boxGeometry args={[outerW + 0.12, BOARD_T * 0.8, DEPTH + 0.18]} />
        </mesh>
      </group>
      <mesh
        position={[0, -BOARD_T * 0.9, 0]}
        material={built.molding.material}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[outerW + 0.12, BOARD_T * 1.6, DEPTH + 0.18]} />
      </mesh>
    </group>
  );
}
