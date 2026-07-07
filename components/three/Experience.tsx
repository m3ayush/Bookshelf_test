"use client";

import { Suspense, useMemo } from "react";
import { Canvas } from "@react-three/fiber";
import {
  AdaptiveDpr,
  ContactShadows,
  Environment,
  Lightformer,
  OrbitControls,
  Sparkles,
} from "@react-three/drei";
import * as THREE from "three";
import { palette } from "@/lib/theme";
import { useBookshelf } from "@/lib/store";
import { genreShelvesUnlocked } from "@/lib/levels";
import { CASE_CAPACITY, computeLayout, framing } from "./layout";
import { Bookcases } from "./Bookcase";
import { Books } from "./Books";
import { CameraRig } from "./CameraRig";
import { Effects } from "./Effects";

const ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X"];

export default function Experience() {
  const shelf = useBookshelf((s) => s.shelf);
  const introDone = useBookshelf((s) => s.introDone);
  const selectedId = useBookshelf((s) => s.selectedId);
  const clearSelection = useBookshelf((s) => s.select);

  const layout = useMemo(() => computeLayout(shelf.length), [shelf.length]);
  const { targetY, distance } = useMemo(() => framing(layout), [layout]);

  // At the Curator level the shelf auto-organizes by genre.
  const booksRead = useMemo(
    () => shelf.filter((i) => i.status === "read").length,
    [shelf],
  );
  const ordered = useMemo(() => {
    if (!genreShelvesUnlocked(booksRead)) return shelf;
    const g = (i: (typeof shelf)[number]) =>
      i.shelfGenre ?? i.book.categories[0] ?? "~";
    return [...shelf].sort(
      (a, b) => g(a).localeCompare(g(b)) || (a.position ?? 0) - (b.position ?? 0),
    );
  }, [shelf, booksRead]);

  // Each case is named for its dominant genre once Curator unlocks;
  // before that they're numbered like library stacks.
  const caseNames = useMemo(() => {
    const genresOn = genreShelvesUnlocked(booksRead);
    return layout.cases.map((c) => {
      if (!genresOn) return `Shelf ${ROMAN[c.index] ?? c.index + 1}`;
      const items = ordered.slice(
        c.index * CASE_CAPACITY,
        (c.index + 1) * CASE_CAPACITY,
      );
      const counts = new Map<string, number>();
      for (const i of items) {
        const g = i.shelfGenre ?? i.book.categories[0];
        if (g) counts.set(g, (counts.get(g) ?? 0) + 1);
      }
      const top = [...counts.entries()].sort((a, b) => b[1] - a[1])[0];
      return top?.[0] ?? `Shelf ${ROMAN[c.index] ?? c.index + 1}`;
    });
  }, [layout.cases, ordered, booksRead]);

  const shadowSpan = layout.span / 2 + 2.5;

  return (
    <Canvas
      shadows="soft"
      dpr={[1, 1.75]}
      gl={{
        antialias: true,
        powerPreference: "high-performance",
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.05,
      }}
      camera={{ fov: 42, near: 0.1, far: 100, position: [0, targetY, distance] }}
      onPointerMissed={() => clearSelection(null)}
    >
      <color attach="background" args={[palette.paper]} />
      <fog attach="fog" args={[palette.paper, distance + 7, distance + 24]} />

      {/* Image-based lighting: soft warm "reading room" reflections on the
          wood + cloth. Built from lightformers so it stays on-theme without
          shipping an HDRI. frames={1} bakes it once. */}
      <Environment resolution={256} frames={1} environmentIntensity={0.55}>
        <color attach="background" args={["#3a2c20"]} />
        <Lightformer
          form="rect"
          intensity={3}
          color="#ffe7bf"
          position={[3, 4, 4]}
          scale={[6, 6, 1]}
          target={[0, 1, 0]}
        />
        <Lightformer
          form="rect"
          intensity={1.2}
          color="#fff6e8"
          position={[0, 6, 1]}
          rotation={[-Math.PI / 2, 0, 0]}
          scale={[10, 6, 1]}
        />
        <Lightformer
          form="rect"
          intensity={0.7}
          color="#9fb6c9"
          position={[-5, 2, 3]}
          scale={[4, 6, 1]}
          target={[0, 1, 0]}
        />
        <Lightformer
          form="ring"
          intensity={2}
          color="#e2b85f"
          position={[-3.2, 3, 3.2]}
          scale={2}
        />
      </Environment>

      {/* warm library key + fills (these carry the shadows) */}
      <ambientLight intensity={0.22} />
      <hemisphereLight
        intensity={0.24}
        color={palette.paperLight}
        groundColor={palette.wood}
      />
      <directionalLight
        position={[4.5, 7.5, 5]}
        intensity={1.45}
        color={"#ffe7c2"}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.0002}
        shadow-normalBias={0.02}
        shadow-radius={4}
        shadow-camera-near={1}
        shadow-camera-far={24}
        shadow-camera-left={-shadowSpan}
        shadow-camera-right={shadowSpan}
        shadow-camera-top={8}
        shadow-camera-bottom={-3}
      />
      {/* brass reading-lamp glow, slightly to the left */}
      <pointLight
        position={[-3.2, 3, 3.2]}
        intensity={7}
        color={palette.brassBright}
        distance={16}
        decay={2}
      />
      {/* cool rim from the right to separate the case from the haze */}
      <pointLight
        position={[4, 2.4, 2.5]}
        intensity={2.4}
        color={"#cfe0ef"}
        distance={14}
        decay={2}
      />

      <Suspense fallback={null}>
        <Bookcases cases={layout.cases} names={caseNames} />
        <Books shelf={ordered} layout={layout} />

        {/* floor to ground the scene */}
        <mesh rotation-x={-Math.PI / 2} position={[0, -0.1, 0]} receiveShadow>
          <planeGeometry args={[60, 60]} />
          <meshStandardMaterial
            color={palette.paperMuted}
            roughness={0.95}
            metalness={0}
            envMapIntensity={0.1}
          />
        </mesh>
        {/* baked once per wall size — re-rendering this every frame was one
            of the biggest costs in the old scene */}
        <ContactShadows
          key={layout.cases.length}
          frames={1}
          position={[0, -0.09, 0]}
          opacity={0.55}
          scale={Math.max(16, layout.span + 8)}
          blur={2.8}
          far={6}
          color={palette.woodDark}
        />

        {/* slow dust motes drifting in the lamp light */}
        <Sparkles
          count={36}
          scale={[layout.span + 4, Math.max(4, targetY * 2.4), 3]}
          position={[0, targetY, 1.6]}
          size={2.4}
          speed={0.18}
          opacity={0.35}
          color={palette.brassBright}
        />
      </Suspense>

      <CameraRig targetY={targetY} distance={distance} />
      <OrbitControls
        makeDefault
        enabled={introDone && selectedId === null}
        enablePan
        target={[0, targetY, 0]}
        minDistance={3.2}
        maxDistance={distance + 4}
        minPolarAngle={Math.PI * 0.08}
        maxPolarAngle={Math.PI * 0.55}
        minAzimuthAngle={-1.15}
        maxAzimuthAngle={1.15}
        enableDamping
        dampingFactor={0.08}
      />
      <Effects />
      <AdaptiveDpr pixelated />
    </Canvas>
  );
}
