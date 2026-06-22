/**
 * Reading levels / gamification. Thresholds are by number of books *read*.
 * Tunable in one place — UI, 3D growth, and the Wrapped card all read from here.
 */
export interface Level {
  index: number;
  name: string;
  /** Minimum books read to reach this level. */
  min: number;
  /** Short description of the perk unlocked at this level. */
  perk?: string;
  unlocksGenreShelves?: boolean;
  unlocksSecondCase?: boolean;
}

export const LEVELS: Level[] = [
  { index: 0, name: "First Page", min: 0 },
  { index: 1, name: "Bookworm", min: 1 },
  { index: 2, name: "Page-Turner", min: 5 },
  { index: 3, name: "Bibliophile", min: 10 },
  {
    index: 4,
    name: "Curator",
    min: 15,
    perk: "Genre-sorted shelves",
    unlocksGenreShelves: true,
  },
  {
    index: 5,
    name: "Librarian",
    min: 20,
    perk: "A second bookcase",
    unlocksSecondCase: true,
  },
];

export function levelForCount(booksRead: number): Level {
  let current = LEVELS[0];
  for (const lvl of LEVELS) {
    if (booksRead >= lvl.min) current = lvl;
    else break;
  }
  return current;
}

export function nextLevel(booksRead: number): Level | null {
  const current = levelForCount(booksRead);
  return LEVELS[current.index + 1] ?? null;
}

/** Progress (0..1) from the current level toward the next. */
export function progressToNext(booksRead: number): number {
  const current = levelForCount(booksRead);
  const next = nextLevel(booksRead);
  if (!next) return 1;
  const span = next.min - current.min;
  if (span <= 0) return 1;
  return Math.min(1, Math.max(0, (booksRead - current.min) / span));
}

export function genreShelvesUnlocked(booksRead: number): boolean {
  return levelForCount(booksRead).index >= 4;
}

export function secondCaseUnlocked(booksRead: number): boolean {
  return levelForCount(booksRead).index >= 5;
}
