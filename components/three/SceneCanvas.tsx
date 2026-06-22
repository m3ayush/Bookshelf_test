"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import Link from "next/link";

// Three.js needs the browser/WebGL — load the scene client-side only.
const Experience = dynamic(() => import("./Experience"), {
  ssr: false,
  loading: () => null,
});

function webglSupported(): boolean {
  try {
    const canvas = document.createElement("canvas");
    return (
      !!window.WebGLRenderingContext &&
      !!(canvas.getContext("webgl") || canvas.getContext("experimental-webgl"))
    );
  } catch {
    return false;
  }
}

/** Full-viewport, persistent 3D canvas that lives behind the UI overlays. */
export default function SceneCanvas() {
  const [ok, setOk] = useState<boolean | null>(null);
  useEffect(() => setOk(webglSupported()), []);

  if (ok === null) return null; // brief: deciding (loader covers this)

  if (!ok) {
    return (
      <div className="fixed inset-0 z-0 flex flex-col items-center justify-center gap-4 p-8 text-center">
        <p className="text-5xl">📚</p>
        <h1 className="text-2xl font-semibold text-ink">My Bookshelf</h1>
        <p className="max-w-sm text-ink-soft">
          Your browser doesn&apos;t support the 3D library. You can still add
          books and view your reading recap.
        </p>
        <div className="flex gap-3">
          <Link
            href="/add"
            className="rounded-full bg-wood px-5 py-2.5 text-sm font-semibold text-paper-light"
          >
            Add a book
          </Link>
          <Link
            href="/wrapped"
            className="rounded-full border border-wood/25 px-5 py-2.5 text-sm font-semibold text-ink"
          >
            Your Wrapped
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-0 h-dvh w-screen">
      <Experience />
    </div>
  );
}
