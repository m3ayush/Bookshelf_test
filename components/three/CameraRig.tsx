"use client";

import { useEffect } from "react";
import { useThree } from "@react-three/fiber";
import gsap from "gsap";
import { useBookshelf } from "@/lib/store";

/** Cinematic intro: hold a high wide shot, then glide down to the shelf
 *  once the loader reveals. Hands control to OrbitControls when done. */
export function CameraRig({
  targetY = 1.55,
  distance = 6.3,
}: {
  targetY?: number;
  distance?: number;
}) {
  const camera = useThree((s) => s.camera);
  const ready = useBookshelf((s) => s.ready);
  const setIntroDone = useBookshelf((s) => s.setIntroDone);

  // initial pose (held behind the loading screen): high, wide, slightly off-axis
  useEffect(() => {
    camera.position.set(-1.4, targetY + 1.7, distance + 3.4);
    camera.lookAt(0, targetY, 0);
  }, [camera, targetY, distance]);

  // run the sweep when the loader reveals the scene
  useEffect(() => {
    if (!ready) return;
    const look = () => camera.lookAt(0, targetY, 0);

    const reduce =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    if (reduce) {
      camera.position.set(0, targetY, distance);
      look();
      setIntroDone(true);
      return;
    }

    // glide down through a gentle arc (via a mid waypoint) and settle in close,
    // then ease back a hair for a cinematic "breath" at the end.
    const tl = gsap.timeline({ onComplete: () => setIntroDone(true) });
    tl.to(camera.position, {
      x: 0.6,
      y: targetY + 0.35,
      z: distance - 0.6,
      duration: 1.7,
      ease: "power2.inOut",
      onUpdate: look,
    }).to(camera.position, {
      x: 0,
      y: targetY,
      z: distance,
      duration: 1.2,
      ease: "power2.out",
      onUpdate: look,
    });

    return () => {
      tl.kill();
    };
  }, [ready, camera, targetY, distance, setIntroDone]);

  return null;
}
