"use client";

import { useBookshelf } from "@/lib/store";
import { computeStats } from "@/lib/stats";
import { CASE_CAPACITY } from "@/components/three/layout";
import {
  LEVELS,
  levelForCount,
  nextLevel,
  progressToNext,
} from "@/lib/levels";

/** Left drawer with reading stats + the level ladder. */
export function StatsPanel() {
  const open = useBookshelf((s) => s.statsOpen);
  const setOpen = useBookshelf((s) => s.setStatsOpen);
  const shelf = useBookshelf((s) => s.shelf);

  if (!open) return null;

  const stats = computeStats(shelf);
  const bookcases = Math.max(1, Math.ceil(shelf.length / CASE_CAPACITY));
  const bestRating = shelf.reduce((m, i) => Math.max(m, i.rating ?? 0), 0);
  const level = levelForCount(stats.booksRead);
  const next = nextLevel(stats.booksRead);
  const progress = progressToNext(stats.booksRead);
  const maxGenre = Math.max(1, ...stats.topGenres.map((g) => g.count));

  return (
    <aside className="animate-slide-in-left pointer-events-auto fixed inset-y-0 left-0 z-40 flex w-full max-w-sm flex-col overflow-y-auto border-r border-line bg-paper-light/95 shadow-warm backdrop-blur-md">
      <div className="flex items-center justify-between p-5 pb-2">
        <h2 className="text-xl font-semibold text-ink">Reading stats</h2>
        <button
          onClick={() => setOpen(false)}
          aria-label="Close"
          className="rounded-full p-1.5 text-ink-soft transition-colors hover:bg-paper-muted hover:text-ink"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
            <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
        </button>
      </div>

      {/* level card */}
      <div className="mx-5 mt-1 rounded-card border border-line bg-paper p-4">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-brass">
          Level {level.index}
        </p>
        <p className="font-serif text-2xl font-semibold text-ink">
          {level.name}
        </p>
        {next ? (
          <>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-paper-muted">
              <div
                className="h-full rounded-full bg-brass transition-[width] duration-500"
                style={{ width: `${Math.round(progress * 100)}%` }}
              />
            </div>
            <p className="mt-2 text-xs text-ink-soft">
              {Math.max(0, next.min - stats.booksRead)} more to{" "}
              <span className="font-semibold text-leather">{next.name}</span>
              {next.perk ? ` — ${next.perk.toLowerCase()}` : ""}
            </p>
          </>
        ) : (
          <p className="mt-2 text-xs text-ink-soft">Top of the ladder. 🏆</p>
        )}
      </div>

      {/* number grid */}
      <div className="grid grid-cols-2 gap-3 p-5">
        <Stat n={stats.booksRead} label="Books read" big />
        <Stat n={stats.pagesRead.toLocaleString()} label="Pages read" big />
        <Stat n={stats.booksReading} label="Reading now" />
        <Stat n={stats.booksWant} label="Want to read" />
        <Stat
          n={stats.avgRating ? `${stats.avgRating.toFixed(1)}★` : "—"}
          label="Avg rating"
        />
        <Stat n={bestRating ? `${bestRating}★` : "—"} label="Top rating" />
        <Stat n={bookcases} label="Bookcases" />
        <Stat n={stats.topGenres.length} label="Genres" />
      </div>

      {/* genres */}
      {stats.topGenres.length > 0 && (
        <div className="px-5 pb-2">
          <p className="mb-3 text-[11px] font-semibold uppercase tracking-wide text-ink-faint">
            Top genres
          </p>
          <div className="space-y-2">
            {stats.topGenres.slice(0, 6).map((g) => (
              <div key={g.genre} className="flex items-center gap-3">
                <span className="w-28 shrink-0 truncate text-sm text-ink-soft">
                  {g.genre}
                </span>
                <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-paper-muted">
                  <div
                    className="h-full rounded-full bg-sage"
                    style={{ width: `${(g.count / maxGenre) * 100}%` }}
                  />
                </div>
                <span className="w-5 text-right text-xs tabular-nums text-ink-faint">
                  {g.count}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* level ladder */}
      <div className="border-t border-line p-5">
        <p className="mb-3 text-[11px] font-semibold uppercase tracking-wide text-ink-faint">
          Levels
        </p>
        <ol className="space-y-2">
          {LEVELS.map((l) => {
            const done = stats.booksRead >= l.min;
            const current = l.index === level.index;
            return (
              <li
                key={l.index}
                className={`flex items-center gap-3 text-sm ${
                  current ? "font-semibold text-ink" : "text-ink-soft"
                }`}
              >
                <span
                  className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] ${
                    done ? "bg-brass text-wood-dark" : "bg-paper-muted text-ink-faint"
                  }`}
                >
                  {done ? "✓" : l.index}
                </span>
                <span className="flex-1">{l.name}</span>
                <span className="text-xs text-ink-faint">{l.min}+</span>
              </li>
            );
          })}
        </ol>
      </div>
    </aside>
  );
}

function Stat({
  n,
  label,
  big,
}: {
  n: number | string;
  label: string;
  big?: boolean;
}) {
  return (
    <div className="rounded-xl border border-line bg-paper px-3 py-3">
      <p
        className={`font-serif font-semibold text-ink ${big ? "text-3xl" : "text-2xl"}`}
      >
        {n}
      </p>
      <p className="mt-0.5 text-xs text-ink-faint">{label}</p>
    </div>
  );
}
