"use client";

import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import type { ShelfItem } from "@/lib/books/types";
import { useBookshelf } from "@/lib/store";
import { bookHeight, DEPTH, SLOT_W } from "./layout";
import { jitter, makeSpineArt, spineColor } from "./spineTexture";
import { clothNormalMap, paperTextures } from "./textures";
import { useCoverTexture } from "./useCoverTexture";

const WIDTH = SLOT_W * 0.82; // book thickness (x)
const BOARD_T = WIDTH * 0.11; // front/back cover board thickness
const SPINE_T = DEPTH * 0.04; // spine bridge thickness (z)
const SQUARE = 0.014; // cover overhang past the page block ("the square")

// Where a selected book floats to (in front of the case, left of the panel).
const PRESENT_X = -0.7;
const PRESENT_Z = 2.6;
const PRESENT_ROT_Y = -1.12;
const PRESENT_ROT_X = -0.08;

const noRaycast = () => null;

/** A single hardback on the shelf; floats out to present its cover when selected. */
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

  // cloth color (genre-driven) with a touch of per-book drift so a shelf of
  // one genre still reads as many individual volumes.
  const clothColor = useMemo(() => {
    const c = new THREE.Color(
      spineColor(item.shelfGenre ?? item.book.categories[0], item.book.id),
    );
    const j = jitter(item.book.id, 9);
    c.offsetHSL((j - 0.5) * 0.02, (j - 0.5) * 0.05, (j - 0.5) * 0.07);
    return c;
  }, [item.shelfGenre, item.book.categories, item.book.id]);

  const spineArt = useMemo(
    () => makeSpineArt(item.book.title, item.book.authors[0] ?? ""),
    [item.book.title, item.book.authors],
  );
  const coverTex = useCoverTexture(item.book.coverUrl, isHovered || isSelected);

  // materials ------------------------------------------------------------
  const clothMat = useMemo(() => {
    const m = new THREE.MeshStandardMaterial({
      color: clothColor,
      roughness: 0.64,
      metalness: 0.0,
      normalMap: clothNormalMap(),
      envMapIntensity: 0.5,
    });
    m.normalScale.set(0.45, 0.45);
    return m;
  }, [clothColor]);

  const pageMat = useMemo(() => {
    const { map, normalMap } = paperTextures();
    const m = new THREE.MeshStandardMaterial({
      map,
      normalMap,
      roughness: 0.92,
      metalness: 0.0,
      envMapIntensity: 0.15,
    });
    m.normalScale.set(0.6, 0.6);
    return m;
  }, []);

  const spineMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        map: spineArt,
        transparent: true,
        alphaTest: 0.04,
        roughness: 0.42,
        metalness: 0.35,
        envMapIntensity: 0.8,
      }),
    [spineArt],
  );

  const coverMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        map: coverTex ?? undefined,
        roughness: 0.46,
        metalness: 0.0,
        envMapIntensity: 0.55,
        side: THREE.DoubleSide,
      }),
    [coverTex],
  );

  // dispose each resource when it's replaced (or on unmount), but never a
  // resource that's still in use — these guards are intentionally separate.
  useEffect(() => () => clothMat.dispose(), [clothMat]);
  useEffect(() => () => pageMat.dispose(), [pageMat]);
  useEffect(() => {
    return () => {
      spineMat.dispose();
      spineArt.dispose();
    };
  }, [spineMat, spineArt]);
  useEffect(() => () => coverMat.dispose(), [coverMat]);

  // shelf micro-variation: a small lean, a hint of yaw, a few books set back.
  const rest = useMemo(() => {
    const lean = (jitter(item.id, 1) - 0.5) * 0.05;
    const yaw = (jitter(item.id, 3) - 0.5) * 0.04;
    const back = jitter(item.id, 2) < 0.22 ? -0.05 : 0;
    const phase = jitter(item.id, 5) * Math.PI * 2;
    return { z: back, ry: yaw, rz: lean, phase };
  }, [item.id]);

  // physics state -------------------------------------------------------
  const inner = useRef<THREE.Group>(null);
  const scaleRef = useRef(1);
  const scaleVel = useRef(0);

  useFrame((state, dl) => {
    const g = inner.current;
    if (!g) return;
    const delta = Math.min(dl, 1 / 30);
    const t = state.clock.elapsedTime;
    const damp = THREE.MathUtils.damp;

    let px = 0;
    let py = 0;
    let pz = rest.z;
    let rx = 0;
    let ry = rest.ry;
    let rz = rest.rz;
    let scale = 1;
    let lam = 9;

    if (isSelected) {
      px = PRESENT_X - x;
      py = presentY - (baseY + h / 2) + Math.sin(t * 0.7) * 0.012;
      pz = PRESENT_Z;
      ry = PRESENT_ROT_Y + Math.sin(t * 0.45) * 0.12; // slow turn to the cover
      rx = PRESENT_ROT_X + Math.sin(t * 0.6) * 0.015;
      rz = 0;
      scale = 1.16;
      lam = 6;
    } else if (isHovered) {
      pz = rest.z + 0.16;
      py = 0.02;
      ry = rest.ry * 0.3;
      rz = rest.rz * 0.3;
      scale = 1.05;
      lam = 12;
    } else {
      py = Math.sin(t * 0.6 + rest.phase) * 0.004; // idle breathing
      rz = rest.rz + Math.sin(t * 0.5 + rest.phase) * 0.004;
    }

    g.position.x = damp(g.position.x, px, lam, delta);
    g.position.y = damp(g.position.y, py, lam, delta);
    g.position.z = damp(g.position.z, pz, lam, delta);
    g.rotation.x = damp(g.rotation.x, rx, lam, delta);
    g.rotation.y = damp(g.rotation.y, ry, lam, delta);
    g.rotation.z = damp(g.rotation.z, rz, lam, delta);

    // critically-ish damped spring for scale → a small physical "pop".
    const stiff = isSelected ? 130 : 190;
    const a = (scale - scaleRef.current) * stiff - scaleVel.current * 17;
    scaleVel.current += a * delta;
    scaleRef.current += scaleVel.current * delta;
    g.scale.setScalar(scaleRef.current);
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

  // page block: recessed inside the cover squares
  const pagesW = WIDTH - 2 * BOARD_T - 0.005;
  const pagesH = h - 2 * SQUARE;
  const pagesD = DEPTH - SPINE_T - 2 * SQUARE;
  const pagesZ = -DEPTH / 2 + SQUARE + pagesD / 2;

  return (
    <group
      position={[x, baseY + h / 2, 0]}
      renderOrder={isSelected ? 10 : 0}
    >
      <group
        ref={inner}
        position={[0, 0, rest.z]}
        rotation={[0, rest.ry, rest.rz]}
      >
        {/* page block (cream, striated) */}
        <RoundedBox
          args={[pagesW, pagesH, pagesD]}
          radius={0.01}
          smoothness={3}
          position={[0, 0, pagesZ]}
          material={pageMat}
          raycast={noRaycast}
          castShadow
          receiveShadow
        />

        {/* cover boards (front / back) + spine bridge — the cloth case */}
        <RoundedBox
          args={[BOARD_T, h, DEPTH]}
          radius={0.006}
          smoothness={3}
          position={[WIDTH / 2 - BOARD_T / 2, 0, 0]}
          material={clothMat}
          raycast={noRaycast}
          castShadow
          receiveShadow
        />
        <RoundedBox
          args={[BOARD_T, h, DEPTH]}
          radius={0.006}
          smoothness={3}
          position={[-WIDTH / 2 + BOARD_T / 2, 0, 0]}
          material={clothMat}
          raycast={noRaycast}
          castShadow
          receiveShadow
        />
        <RoundedBox
          args={[WIDTH, h, SPINE_T]}
          radius={0.01}
          smoothness={3}
          position={[0, 0, DEPTH / 2 - SPINE_T / 2]}
          material={clothMat}
          raycast={noRaycast}
          castShadow
          receiveShadow
        />

        {/* foil title decal, sitting just proud of the cloth spine */}
        <mesh
          position={[0, 0, DEPTH / 2 + 0.004]}
          material={spineMat}
          raycast={noRaycast}
        >
          <planeGeometry args={[WIDTH * 0.84, h * 0.82]} />
        </mesh>

        {/* real cover art, shown on the front board once loaded */}
        {coverTex && (
          <mesh
            position={[WIDTH / 2 + 0.004, 0, 0]}
            rotation={[0, Math.PI / 2, 0]}
            material={coverMat}
            raycast={noRaycast}
          >
            <planeGeometry args={[DEPTH * 0.86, h * 0.86]} />
          </mesh>
        )}

        {/* invisible hit proxy — keeps hover/click on one clean target */}
        <mesh
          visible={false}
          onPointerOver={onOver}
          onPointerOut={onOut}
          onClick={onClick}
        >
          <boxGeometry args={[WIDTH, h, DEPTH]} />
        </mesh>
      </group>
    </group>
  );
}
