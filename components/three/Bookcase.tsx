"use client";

import { useMemo } from "react";
import * as THREE from "three";
import { palette } from "@/lib/theme";
import { BOARD_T, DEPTH, ROW_H, SIDE_T } from "./layout";

/** Wooden bookcase that grows a shelf board per row of books. */
export function Bookcase({ rows, width }: { rows: number; width: number }) {
  const wood = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: palette.wood,
        roughness: 0.72,
        metalness: 0.04,
      }),
    [],
  );
  const woodDark = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: palette.woodDark,
        roughness: 0.82,
        metalness: 0.03,
      }),
    [],
  );

  const span = rows * ROW_H; // top board sits at y = span
  const centerY = (span - BOARD_T) / 2;
  const totalH = span + BOARD_T;
  const outerW = width + SIDE_T * 2;

  return (
    <group>
      {/* shelf boards: one under each row + a top board */}
      {Array.from({ length: rows + 1 }).map((_, r) => (
        <mesh
          key={r}
          position={[0, r * ROW_H - BOARD_T / 2, 0]}
          material={wood}
          castShadow
          receiveShadow
        >
          <boxGeometry args={[width, BOARD_T, DEPTH]} />
        </mesh>
      ))}

      {/* back panel */}
      <mesh
        position={[0, centerY, -DEPTH / 2 - 0.03]}
        material={woodDark}
        receiveShadow
      >
        <boxGeometry args={[width, totalH, 0.06]} />
      </mesh>

      {/* side panels */}
      {[-1, 1].map((s) => (
        <mesh
          key={s}
          position={[s * (width / 2 + SIDE_T / 2), centerY, 0]}
          material={wood}
          castShadow
          receiveShadow
        >
          <boxGeometry args={[SIDE_T, totalH, DEPTH + 0.06]} />
        </mesh>
      ))}

      {/* crown + plinth for a touch of furniture detail */}
      <mesh position={[0, span + BOARD_T, 0]} material={woodDark} castShadow>
        <boxGeometry args={[outerW + 0.06, BOARD_T * 1.1, DEPTH + 0.16]} />
      </mesh>
      <mesh position={[0, -BOARD_T, 0]} material={woodDark} castShadow receiveShadow>
        <boxGeometry args={[outerW + 0.06, BOARD_T * 1.4, DEPTH + 0.16]} />
      </mesh>
    </group>
  );
}
