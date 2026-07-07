"use client";

import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import type { ShelfItem } from "@/lib/books/types";
import { useBookshelf } from "@/lib/store";
import { bookHeight, DEPTH } from "./layout";
import { jitter, spineColor } from "./spineTexture";
import { clothNormalMap, paperTextures } from "./textures";
import {
  getCaseGeometry,
  getHitGeometry,
  getPageGeometry,
  pageBlock,
} from "./caseGeometry";
import { createJacket } from "./jacketTexture";
import { loadCover } from "./coverLoader";

// The whole book pivots around its bottom-front edge (where it meets the
// shelf lip) so hovering tips it out like a finger pulling the headcap.
const PIVOT_Z = DEPTH / 2;
const TILT = 0.38; // hover tip-out angle (rad)

// A selected book floats to a point *in front of the camera* (not a fixed
// world spot), so presenting works from any orbit angle. Shifted left to
// clear the details panel on the right.
const PRESENT_DIST = 3.2;
const PRESENT_SHIFT = -0.55;

const _fwd = new THREE.Vector3();
const _right = new THREE.Vector3();
const _center = new THREE.Vector3();
const _toCam = new THREE.Vector3();
const UP = new THREE.Vector3(0, 1, 0);

const noRaycast = () => null;

/* shared, lazily-built materials — one instance across every book */
let pageMatCache: THREE.MeshStandardMaterial | null = null;
function sharedPageMaterial() {
  if (pageMatCache) return pageMatCache;
  const { map, normalMap } = paperTextures();
  pageMatCache = new THREE.MeshStandardMaterial({
    map,
    normalMap,
    roughness: 0.92,
    metalness: 0,
    envMapIntensity: 0.15,
  });
  pageMatCache.normalScale.set(0.6, 0.6);
  return pageMatCache;
}

let innerMatCache: THREE.MeshStandardMaterial | null = null;
function sharedInnerMaterial() {
  if (innerMatCache) return innerMatCache;
  innerMatCache = new THREE.MeshStandardMaterial({
    color: "#e8dfc9",
    roughness: 0.85,
    metalness: 0,
    envMapIntensity: 0.15,
  });
  return innerMatCache;
}

/** A single hardback on the shelf; tips out on hover, floats out to present
 *  its cover when selected. */
export function Book({
  item,
  x,
  baseY,
}: {
  item: ShelfItem;
  x: number;
  baseY: number;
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
    return `#${c.getHexString()}`;
  }, [item.shelfGenre, item.book.categories, item.book.id]);

  const jacket = useMemo(
    () =>
      createJacket(item.book.title, item.book.authors[0] ?? "", clothColor),
    [item.book.title, item.book.authors, clothColor],
  );
  useEffect(() => () => jacket.dispose(), [jacket]);

  // pull the real cover art in as soon as we exist (queued, cached)
  useEffect(() => {
    const url = item.book.coverUrl;
    if (!url) return;
    let on = true;
    loadCover(url)
      .then((img) => {
        if (on) jacket.applyCover(img);
      })
      .catch(() => {});
    return () => {
      on = false;
    };
  }, [jacket, item.book.coverUrl]);

  const jacketMat = useMemo(() => {
    const m = new THREE.MeshStandardMaterial({
      map: jacket.texture,
      normalMap: clothNormalMap(),
      roughness: 0.55,
      metalness: 0.05,
      envMapIntensity: 0.55,
    });
    m.normalScale.set(0.28, 0.28);
    return m;
  }, [jacket]);
  useEffect(() => () => jacketMat.dispose(), [jacketMat]);

  const caseMaterials = useMemo(
    () => [jacketMat, sharedInnerMaterial()],
    [jacketMat],
  );

  const caseGeo = useMemo(() => getCaseGeometry(h), [h]);
  const pageGeo = useMemo(() => getPageGeometry(h), [h]);
  const hitGeo = useMemo(() => getHitGeometry(h), [h]);
  const pagesZ = useMemo(() => pageBlock(h).z, [h]);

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
      const cam = state.camera;
      cam.getWorldDirection(_fwd);
      _right.crossVectors(_fwd, UP).normalize();
      _center
        .copy(cam.position)
        .addScaledVector(_fwd, PRESENT_DIST)
        .addScaledVector(_right, PRESENT_SHIFT);
      _center.y = Math.max(_center.y, h * 0.7) + Math.sin(t * 0.7) * 0.012;

      // yaw the front cover (+x locally) toward the camera, with a slow sway
      _toCam.subVectors(cam.position, _center);
      ry = Math.atan2(-_toCam.z, _toCam.x) + Math.sin(t * 0.45) * 0.12;
      rx = -0.05 + Math.sin(t * 0.6) * 0.015;
      rz = 0;

      // land the book's *center* on the present point, accounting for the
      // bottom-front pivot rotated by the present yaw.
      px = _center.x - x + PIVOT_Z * Math.sin(ry);
      py = _center.y - h / 2 - baseY;
      pz = _center.z - PIVOT_Z + PIVOT_Z * Math.cos(ry);
      scale = 1.16;
      lam = 6;
    } else if (isHovered) {
      // tip out of the row around the bottom-front edge
      rx = TILT;
      pz = rest.z + 0.02;
      ry = rest.ry * 0.2;
      rz = rest.rz * 0.2;
      scale = 1.02;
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

  return (
    <group position={[x, baseY, PIVOT_Z]}>
      <group ref={inner}>
        {/* book centered relative to the bottom-front pivot */}
        <group position={[0, h / 2, -PIVOT_Z]}>
          {/* the case: one bent slab, jacket outside / endpaper inside */}
          <mesh
            geometry={caseGeo}
            material={caseMaterials}
            raycast={noRaycast}
            castShadow
            receiveShadow
          />

          {/* page block, recessed inside the boards */}
          <mesh
            geometry={pageGeo}
            material={sharedPageMaterial()}
            position={[0, 0, pagesZ]}
            raycast={noRaycast}
            receiveShadow
          />

          {/* invisible hit proxy — keeps hover/click on one clean target */}
          <mesh
            geometry={hitGeo}
            visible={false}
            onPointerOver={onOver}
            onPointerOut={onOut}
            onClick={onClick}
          />
        </group>
      </group>
    </group>
  );
}
