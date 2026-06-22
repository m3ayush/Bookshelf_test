import type { ReadingStats, ShelfItem } from "@/lib/books/types";

/** Compute reading stats from a shelf (used in local mode + Wrapped card). */
export function computeStats(items: ShelfItem[]): ReadingStats {
  const read = items.filter((i) => i.status === "read");
  const reading = items.filter((i) => i.status === "reading");
  const want = items.filter((i) => i.status === "want");

  const pagesRead = read.reduce((sum, i) => sum + (i.book.pageCount ?? 0), 0);

  const ratings = items
    .map((i) => i.rating)
    .filter((r): r is number => typeof r === "number");
  const avgRating = ratings.length
    ? ratings.reduce((a, b) => a + b, 0) / ratings.length
    : 0;

  const genreCounts = new Map<string, number>();
  for (const i of read) {
    const g = i.shelfGenre ?? i.book.categories[0];
    if (!g) continue;
    genreCounts.set(g, (genreCounts.get(g) ?? 0) + 1);
  }
  const topGenres = [...genreCounts.entries()]
    .map(([genre, count]) => ({ genre, count }))
    .sort((a, b) => b.count - a.count);

  return {
    booksRead: read.length,
    booksReading: reading.length,
    booksWant: want.length,
    pagesRead,
    avgRating: Math.round(avgRating * 100) / 100,
    topGenres,
  };
}

/** Distinct genres present among read books, ordered by frequency. */
export function genresInShelf(items: ShelfItem[]): string[] {
  return computeStats(items).topGenres.map((g) => g.genre);
}
