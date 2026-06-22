"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useBookshelf } from "@/lib/store";
import { levelForCount, type Level } from "@/lib/levels";
import { spinePalette } from "@/lib/theme";

/** Watches the read-count and throws a celebration when the level increases. */
export function LevelUp() {
  const shelf = useBookshelf((s) => s.shelf);
  const booksRead = useMemo(
    () => shelf.filter((i) => i.status === "read").length,
    [shelf],
  );
  const level = levelForCount(booksRead);
  const prevIndex = useRef<number | null>(null);
  const [celebrate, setCelebrate] = useState<Level | null>(null);

  useEffect(() => {
    if (prevIndex.current === null) {
      prevIndex.current = level.index; // first render — don't celebrate
      return;
    }
    if (level.index > prevIndex.current) {
      setCelebrate(level);
      const t = setTimeout(() => setCelebrate(null), 5500);
      prevIndex.current = level.index;
      return () => clearTimeout(t);
    }
    prevIndex.current = level.index;
  }, [level]);

  if (!celebrate) return null;

  return (
    <div
      className="pointer-events-auto fixed inset-0 z-[60] flex items-center justify-center overflow-hidden bg-wood-dark/30 backdrop-blur-sm"
      onClick={() => setCelebrate(null)}
    >
      <Confetti />
      <div className="animate-pop-in relative mx-6 max-w-sm rounded-card border border-line bg-paper-light px-8 py-9 text-center shadow-warm">
        <p className="text-5xl">🎉</p>
        <p className="mt-4 text-[11px] font-semibold uppercase tracking-[0.3em] text-brass">
          Level {celebrate.index} unlocked
        </p>
        <h2 className="mt-1 font-serif text-4xl font-semibold text-ink">
          {celebrate.name}
        </h2>
        {celebrate.perk && (
          <p className="mt-4 inline-block rounded-full bg-sage/15 px-4 py-1.5 text-sm font-medium text-sage">
            New: {celebrate.perk}
          </p>
        )}
        <p className="mt-6 text-xs text-ink-faint">Tap to continue</p>
      </div>
    </div>
  );
}

function Confetti() {
  const pieces = useMemo(
    () =>
      Array.from({ length: 44 }).map((_, i) => ({
        left: Math.random() * 100,
        delay: Math.random() * 0.8,
        duration: 2.4 + Math.random() * 1.8,
        color: spinePalette[i % spinePalette.length],
        size: 7 + Math.random() * 7,
      })),
    [],
  );
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0">
      {pieces.map((p, i) => (
        <span
          key={i}
          className="absolute top-0 rounded-[2px]"
          style={{
            left: `${p.left}%`,
            width: p.size,
            height: p.size * 1.4,
            background: p.color,
            animation: `confetti-fall ${p.duration}s linear ${p.delay}s forwards`,
          }}
        />
      ))}
    </div>
  );
}
