"use client";

import {
  Bloom,
  BrightnessContrast,
  EffectComposer,
  HueSaturation,
  Vignette,
} from "@react-three/postprocessing";

/** Soft warm bloom, a touch more contrast/saturation, and a gentle vignette
 *  to give the scene a graded, photographic finish. */
export function Effects() {
  return (
    <EffectComposer enableNormalPass={false} multisampling={4}>
      <Bloom
        intensity={0.42}
        luminanceThreshold={0.78}
        luminanceSmoothing={0.25}
        mipmapBlur
      />
      <HueSaturation saturation={0.1} />
      <BrightnessContrast brightness={0.0} contrast={0.08} />
      <Vignette offset={0.28} darkness={0.6} />
    </EffectComposer>
  );
}
