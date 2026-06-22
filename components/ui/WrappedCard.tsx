"use client";

import { useState } from "react";
import { spinePalette } from "@/lib/theme";
import type { WrappedData } from "@/lib/wrapped";

/** On-screen preview of the shareable card (the canonical PNG comes from /api/og). */
export function WrappedCard({ data }: { data: WrappedData }) {
  const spines = Math.min(Math.max(data.booksRead, 6), 30);
  const [coverFailed, setCoverFailed] = useState(false);

  return (
    <div className="relative mx-auto aspect-[1200/630] w-full max-w-3xl overflow-hidden rounded-2xl border border-line bg-paper-light shadow-warm">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(70% 65% at 82% 6%, rgba(226,184,95,0.28), transparent 60%)",
        }}
      />

      <div className="relative flex h-full flex-col justify-between p-[4.5%]">
        {/* header */}
        <div className="flex items-center justify-between">
          <span className="text-[clamp(0.6rem,1.6vw,0.9rem)] font-semibold uppercase tracking-[0.22em] text-ink-soft">
            My Bookshelf
          </span>
          <span className="rounded-full bg-wood px-[1.4em] py-[0.5em] text-[clamp(0.6rem,1.4vw,0.85rem)] font-semibold text-paper-light">
            {data.year} Wrapped
          </span>
        </div>

        {/* main */}
        <div className="flex items-end justify-between gap-[4%]">
          <div className="min-w-0">
            <p className="font-serif text-[clamp(2.4rem,9.5vw,6rem)] font-semibold leading-[0.9] text-ink">
              {data.booksRead}
            </p>
            <p className="mt-[0.4em] text-[clamp(0.8rem,2.1vw,1.25rem)] text-ink-soft">
              books read · {data.pagesRead.toLocaleString()} pages
            </p>
            <div className="mt-[0.7em] flex flex-wrap gap-[0.5em]">
              {data.topGenres.map((g) => (
                <span
                  key={g}
                  className="rounded-full border border-line bg-paper px-[0.9em] py-[0.3em] text-[clamp(0.6rem,1.5vw,0.8rem)] text-ink-soft"
                >
                  {g}
                </span>
              ))}
            </div>
          </div>

          {data.heroCover && !coverFailed && (
            <div className="shrink-0 text-right">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={data.heroCover}
                alt=""
                onError={() => setCoverFailed(true)}
                className="ml-auto aspect-[2/3] h-[clamp(5rem,20vw,11rem)] rounded object-cover shadow-warm"
              />
              <p className="mt-[0.5em] max-w-[14ch] truncate text-[clamp(0.55rem,1.4vw,0.8rem)] text-ink-faint">
                Top: {data.heroTitle}
              </p>
            </div>
          )}
        </div>

        {/* mini shelf + level */}
        <div>
          <div className="flex items-end gap-[0.35%]">
            {Array.from({ length: spines }).map((_, i) => {
              const h = 40 + ((i * 53) % 38);
              return (
                <span
                  key={i}
                  className="flex-1 rounded-t-[2px]"
                  style={{
                    height: `${h}%`,
                    maxHeight: 70,
                    minHeight: 22,
                    background: spinePalette[i % spinePalette.length],
                  }}
                />
              );
            })}
          </div>
          <div className="mt-[0.5%] h-[3px] w-full rounded bg-wood-dark/70" />
          <p className="mt-[0.8em] text-[clamp(0.7rem,1.7vw,1rem)] text-ink-soft">
            Level:{" "}
            <span className="font-semibold text-leather">{data.levelName}</span>
          </p>
        </div>
      </div>
    </div>
  );
}
