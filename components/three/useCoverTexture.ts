import { useEffect, useState } from "react";
import * as THREE from "three";

/**
 * Lazily load a book cover as a texture (via the same-origin proxy).
 * Only fetches when `enabled` so we don't pull every cover on the shelf —
 * pass `isHovered || isSelected`. Returns null until loaded / on failure.
 */
export function useCoverTexture(
  url: string | undefined,
  enabled: boolean,
): THREE.Texture | null {
  const [tex, setTex] = useState<THREE.Texture | null>(null);

  useEffect(() => {
    if (!enabled || !url) return;
    let active = true;
    const proxied = `/api/cover?url=${encodeURIComponent(url)}`;
    const loader = new THREE.TextureLoader();
    loader.load(
      proxied,
      (t) => {
        if (!active) {
          t.dispose();
          return;
        }
        t.colorSpace = THREE.SRGBColorSpace;
        t.anisotropy = 8;
        setTex(t);
      },
      undefined,
      () => {
        if (active) setTex(null);
      },
    );
    return () => {
      active = false;
    };
  }, [url, enabled]);

  return tex;
}
