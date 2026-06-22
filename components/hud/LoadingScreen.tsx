"use client";

import { useEffect, useRef, useState } from "react";
import { useProgress } from "@react-three/drei";
import gsap from "gsap";
import { useBookshelf } from "@/lib/store";

const MIN_MS = 1700; // keep the booky moment on screen at least this long
const SPINES = ["bg-leather", "bg-brass", "bg-sage", "bg-wood", "bg-ink/70"];

/** Cozy book-themed loading screen; fades away once assets + min-time elapse. */
export function LoadingScreen() {
  const { progress, active } = useProgress();
  const setReady = useBookshelf((s) => s.setReady);
  const setView = useBookshelf((s) => s.setView);

  const root = useRef<HTMLDivElement>(null);
  const [gone, setGone] = useState(false);
  const start = useRef<number>(Date.now());
  const [pct, setPct] = useState(0);

  useEffect(() => {
    let raf = 0;
    const tick = () => {
      const elapsed = Date.now() - start.current;
      const timePct = Math.min(100, (elapsed / MIN_MS) * 100);
      const shown = Math.max(timePct, progress);
      setPct(Math.round(shown));

      if (elapsed >= MIN_MS && !active) {
        gsap.to(root.current, {
          autoAlpha: 0,
          duration: 0.9,
          ease: "power2.inOut",
          onComplete: () => {
            setReady(true);
            setView("library");
            setGone(true);
          },
        });
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [active, progress, setReady, setView]);

  if (gone) return null;

  return (
    <div
      ref={root}
      className="pointer-events-auto fixed inset-0 z-50 flex flex-col items-center justify-center bg-paper"
    >
      <div className="flex flex-col items-center">
        <p className="mb-8 text-xs font-medium uppercase tracking-[0.32em] text-ink-faint">
          My Bookshelf
        </p>

        {/* book-spine equalizer */}
        <div className="flex h-16 items-end gap-1.5">
          {SPINES.map((tone, i) => (
            <span
              key={i}
              className={`h-14 w-2.5 rounded-sm ${tone} animate-spine-rise`}
              style={{ animationDelay: `${i * 0.12}s` }}
            />
          ))}
        </div>

        <h2 className="mt-9 max-w-sm text-balance text-center text-2xl font-medium text-ink">
          Dusting off the shelves…
        </h2>

        {/* progress line */}
        <div className="mt-6 h-[3px] w-56 overflow-hidden rounded-full bg-paper-muted">
          <div
            className="h-full rounded-full bg-brass transition-[width] duration-200 ease-out"
            style={{ width: `${pct}%` }}
          />
        </div>
        <p className="mt-3 font-mono text-xs tabular-nums text-ink-faint">
          {pct}%
        </p>
      </div>
    </div>
  );
}
