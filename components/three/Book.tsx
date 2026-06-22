"use client";

import { useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import type { ShelfItem } from "@/lib/books/types";
import { useBookshelf } from "@/lib/store";
import { bookHeight, DEPTH, SLOT_W } from "./layout";
import { makeSpineTexture, PAGE_COLOR, spineColor } from "./spineTexture";
import { useCoverTexture } from "./useCoverTexture";

const WIDTH = SLOT_W * 0.82;

// Where a selected book floats to (in front of the case, left of the panel).
const PRESENT_X = -0.7;
const PRESENT_Z = 2.6;
const PRESENT_ROT_Y = -1.12;
const PRESENT_ROT_X = -0.08;

/** A single book standing on the shelf; floats out to present its cover when selected. */
export function Book({
  item,
  x,
  baseY,
  presentY,
}: {
  item: ShelfItem;
  x: number;
  baseY: number;
  presentY: number;
}) {
  const hover = useBookshelf((s) => s.hover);
  const select = useBookshelf((s) => s.select);
  const isHovered = useBookshelf((s) => s.hoveredId === item.id);
  const isSelected = useBookshelf((s) => s.selectedId === item.id);

  const h = bookHeight(item.book.pageCount);
  const color = useMemo(
    () => spineColor(item.shelfGenre ?? item.book.categories[0], item.book.id),
    [item.shelfGenre, item.book.categories, item.book.id],
  );
  const spineTex = useMemo(
    () => makeSpineTexture(item.book.title, item.book.authors[0] ?? "", color),
    [item.book.title, item.book.authors, color],
  );
  const coverTex = useCoverTexture(item.book.coverUrl, isHovered || isSelected);

  // face order: [+x(cover), -x, +y, -y, +z(spine), -z]
  const materials = useMemo(() => {
    const edge = new THREE.MeshStandardMaterial({ color, roughness: 0.62 });
    const page = new THREE.MeshStandardMaterial({
      color: PAGE_COLOR,
      roughness: 0.95,
    });
    const spine = new THREE.MeshStandardMaterial({ map: spineTex, roughness: 0.5 });
    const cover = new THREE.MeshStandardMaterial({
      color,
      roughness: 0.55,
      map: coverTex ?? undefined,
    });
    return [cover, edge, page, edge, spine, page];
  }, [color, spineTex, coverTex]);

  const mesh = useRef<THREE.Mesh>(null);
  useFrame(() => {
    const m = mesh.current;
    if (!m) return;
    const k = 0.13;
    if (isSelected) {
      m.position.x += (PRESENT_X - x - m.position.x) * k;
      m.position.y += (presentY - (baseY + h / 2) - m.position.y) * k;
      m.position.z += (PRESENT_Z - m.position.z) * k;
      m.rotation.y += (PRESENT_ROT_Y - m.rotation.y) * k;
      m.rotation.x += (PRESENT_ROT_X - m.rotation.x) * k;
      const s = 1.18;
      m.scale.x += (s - m.scale.x) * k;
      m.scale.y += (s - m.scale.y) * k;
      m.scale.z += (s - m.scale.z) * k;
    } else {
      const lift = isHovered ? 0.16 : 0;
      const rise = isHovered ? 0.03 : 0;
      m.position.x += (0 - m.position.x) * 0.16;
      m.position.y += (rise - m.position.y) * 0.16;
      m.position.z += (lift - m.position.z) * 0.16;
      m.rotation.y += (0 - m.rotation.y) * 0.16;
      m.rotation.x += (0 - m.rotation.x) * 0.16;
      m.scale.x += (1 - m.scale.x) * 0.16;
      m.scale.y += (1 - m.scale.y) * 0.16;
      m.scale.z += (1 - m.scale.z) * 0.16;
    }
  });

  const onOver = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    hover(item.id);
    document.body.style.cursor = "pointer";
  };
  const onOut = () => {
    hover(null);
    document.body.style.cursor = "auto";
  };
  const onClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    select(isSelected ? null : item.id);
  };

  return (
    <group position={[x, baseY + h / 2, 0]}>
      <mesh
        ref={mesh}
        material={materials}
        renderOrder={isSelected ? 10 : 0}
        castShadow
        receiveShadow
        onPointerOver={onOver}
        onPointerOut={onOut}
        onClick={onClick}
      >
        <boxGeometry args={[WIDTH, h, DEPTH]} />
      </mesh>
    </group>
  );
}
