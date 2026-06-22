"use client";

import { Suspense, useMemo } from "react";
import { Canvas } from "@react-three/fiber";
import { AdaptiveDpr, ContactShadows, OrbitControls } from "@react-three/drei";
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
      shadows="percentage"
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
      <fog attach="fog" args={[palette.paper, 13, 28]} />

      {/* warm library lighting */}
      <ambientLight intensity={0.5} />
      <hemisphereLight
        intensity={0.35}
        color={palette.paperLight}
        groundColor={palette.wood}
      />
      <directionalLight
        position={[4.5, 7.5, 5]}
        intensity={1.6}
        color={"#ffe7c2"}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0002}
        shadow-camera-near={1}
        shadow-camera-far={24}
        shadow-camera-left={-7}
        shadow-camera-right={7}
        shadow-camera-top={8}
        shadow-camera-bottom={-3}
      />
      <pointLight
        position={[-3.2, 3, 3.2]}
        intensity={9}
        color={palette.brassBright}
        distance={16}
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
          <meshStandardMaterial color={palette.paper} roughness={1} />
        </mesh>
        <ContactShadows
          position={[0, -0.09, 0]}
          opacity={0.5}
          scale={16}
          blur={2.6}
          far={6}
          color={palette.woodDark}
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
