"use client";

import { Bloom, EffectComposer, Vignette } from "@react-three/postprocessing";

/** Warm bloom on the brass + a gentle vignette to frame the scene. */
export function Effects() {
  return (
    <EffectComposer enableNormalPass={false}>
      <Bloom
        intensity={0.34}
        luminanceThreshold={0.82}
        luminanceSmoothing={0.22}
        mipmapBlur
      />
      <Vignette offset={0.26} darkness={0.62} />
    </EffectComposer>
  );
}
