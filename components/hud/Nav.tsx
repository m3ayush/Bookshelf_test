"use client";

import Link from "next/link";
import { useBookshelf } from "@/lib/store";
import { computeStats } from "@/lib/stats";
import { levelForCount } from "@/lib/levels";

/** Floating top bar — wordmark, level badge, and primary links. */
export function Nav() {
  const ready = useBookshelf((s) => s.ready);
  const shelf = useBookshelf((s) => s.shelf);
  const setStatsOpen = useBookshelf((s) => s.setStatsOpen);

  if (!ready) return null;

  const stats = computeStats(shelf);
  const level = levelForCount(stats.booksRead);

  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-40 flex items-center justify-between gap-3 px-5 py-4 sm:px-8">
      <Link
        href="/"
        className="pointer-events-auto font-serif text-lg font-semibold tracking-tight text-ink transition-colors hover:text-leather"
      >
        My Bookshelf
      </Link>

      <nav className="pointer-events-auto flex items-center gap-1.5">
        <button
          onClick={() => setStatsOpen(true)}
          title={`${stats.booksRead} books read — view stats`}
          className="mr-1 inline-flex items-center gap-2 rounded-full border border-line bg-paper-light/80 px-3 py-1.5 text-xs font-medium text-ink-soft shadow-warm backdrop-blur-sm transition-colors hover:border-brass hover:text-leather"
        >
          <span className="h-1.5 w-1.5 rounded-full bg-brass" />
          <span className="hidden sm:inline">Lv {level.index} · </span>
          {level.name}
        </button>
        <Link
          href="/add"
          className="rounded-full bg-wood px-4 py-2 text-xs font-semibold text-paper-light shadow-warm transition-transform duration-200 hover:-translate-y-0.5 hover:bg-wood-dark"
        >
          Add book
        </Link>
        <Link
          href="/wrapped"
          className="rounded-full border border-wood/25 bg-paper-light/80 px-4 py-2 text-xs font-semibold text-ink backdrop-blur-sm transition-colors hover:border-brass hover:text-leather"
        >
          Wrapped
        </Link>
      </nav>
    </header>
  );
}
