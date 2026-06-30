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
import { computeLayout, framing } from "./layout";
import { Bookcase } from "./Bookcase";
import { Books } from "./Books";
import { CameraRig } from "./CameraRig";
import { Effects } from "./Effects";

export default function Experience() {
  const shelf = useBookshelf((s) => s.shelf);
  const introDone = useBookshelf((s) => s.introDone);
  const selectedId = useBookshelf((s) => s.selectedId);
  const clearSelection = useBookshelf((s) => s.select);

  const layout = useMemo(() => computeLayout(shelf.length), [shelf.length]);
  const { targetY, distance } = useMemo(
    () => framing(layout.rows),
    [layout.rows],
  );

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

  return (
    <Canvas
      shadows="soft"
      dpr={[1, 2]}
      gl={{
        antialias: true,
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.05,
      }}
      camera={{ fov: 42, near: 0.1, far: 100, position: [0, targetY, distance] }}
      onPointerMissed={() => clearSelection(null)}
    >
      <color attach="background" args={[palette.paper]} />
      <fog attach="fog" args={[palette.paper, 14, 30]} />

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
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0002}
        shadow-normalBias={0.02}
        shadow-radius={4}
        shadow-camera-near={1}
        shadow-camera-far={24}
        shadow-camera-left={-7}
        shadow-camera-right={7}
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
        <Bookcase rows={layout.rows} width={layout.width} />
        <Books shelf={ordered} layout={layout} presentY={targetY} />

        {/* floor to ground the scene */}
        <mesh
          rotation-x={-Math.PI / 2}
          position={[0, -0.1, 0]}
          receiveShadow
        >
          <planeGeometry args={[50, 50]} />
          <meshStandardMaterial
            color={palette.paperMuted}
            roughness={0.95}
            metalness={0}
            envMapIntensity={0.1}
          />
        </mesh>
        <ContactShadows
          position={[0, -0.09, 0]}
          opacity={0.55}
          scale={16}
          blur={2.8}
          far={6}
          color={palette.woodDark}
        />

        {/* slow dust motes drifting in the lamp light */}
        <Sparkles
          count={36}
          scale={[7, Math.max(4, targetY * 2.4), 3]}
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
        enablePan={false}
        target={[0, targetY, 0]}
        minDistance={4}
        maxDistance={distance + 3}
        minPolarAngle={Math.PI * 0.16}
        maxPolarAngle={Math.PI * 0.52}
        minAzimuthAngle={-0.62}
        maxAzimuthAngle={0.62}
        enableDamping
        dampingFactor={0.08}
      />
      <Effects />
      <AdaptiveDpr pixelated />
    </Canvas>
  );
}
