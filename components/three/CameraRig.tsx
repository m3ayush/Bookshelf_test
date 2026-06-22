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

  // initial pose (held behind the loading screen)
  useEffect(() => {
    camera.position.set(0, targetY + 1.3, distance + 3.1);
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

    const tl = gsap.timeline();
    tl.to(camera.position, {
      x: 0,
      y: targetY,
      z: distance,
      duration: 2.4,
      ease: "power3.out",
      onUpdate: look,
      onComplete: () => setIntroDone(true),
    });

    return () => {
      tl.kill();
    };
  }, [ready, camera, targetY, distance, setIntroDone]);

  return null;
}
