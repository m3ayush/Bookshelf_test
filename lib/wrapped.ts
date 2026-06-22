import type { ShelfItem } from "@/lib/books/types";
import { computeStats } from "@/lib/stats";
import { levelForCount } from "@/lib/levels";

export interface WrappedData {
  year: number;
  booksRead: number;
  pagesRead: number;
  topGenres: string[];
  heroTitle?: string;
  heroAuthor?: string;
  heroCover?: string;
  levelName: string;
}

/** Compute the year-in-review summary from a shelf. */
export function buildWrappedData(
  shelf: ShelfItem[],
  year = new Date().getFullYear(),
): WrappedData {
  const stats = computeStats(shelf);
  const read = shelf.filter((i) => i.status === "read");
  const hero = [...read].sort(
    (a, b) =>
      (b.rating ?? 0) - (a.rating ?? 0) ||
      (b.book.pageCount ?? 0) - (a.book.pageCount ?? 0),
  )[0];

  return {
    year,
    booksRead: stats.booksRead,
    pagesRead: stats.pagesRead,
    topGenres: stats.topGenres.slice(0, 3).map((g) => g.genre),
    heroTitle: hero?.book.title,
    heroAuthor: hero?.book.authors[0],
    heroCover: hero?.book.coverUrl,
    levelName: levelForCount(stats.booksRead).name,
  };
}

/** Serialize to compact query params (so the card can be shared by URL). */
export function encodeWrapped(d: WrappedData): string {
  const p = new URLSearchParams();
  p.set("y", String(d.year));
  p.set("r", String(d.booksRead));
  p.set("p", String(d.pagesRead));
  if (d.topGenres.length) p.set("g", d.topGenres.join("|"));
  if (d.heroTitle) p.set("ht", d.heroTitle);
  if (d.heroAuthor) p.set("ha", d.heroAuthor);
  if (d.heroCover) p.set("hc", d.heroCover);
  p.set("lvl", d.levelName);
  return p.toString();
}

export function decodeWrapped(sp: URLSearchParams): WrappedData | null {
  if (!sp.get("r")) return null;
  return {
    year: Number(sp.get("y")) || new Date().getFullYear(),
    booksRead: Number(sp.get("r")) || 0,
    pagesRead: Number(sp.get("p")) || 0,
    topGenres: (sp.get("g") ?? "").split("|").filter(Boolean),
    heroTitle: sp.get("ht") ?? undefined,
    heroAuthor: sp.get("ha") ?? undefined,
    heroCover: sp.get("hc") ?? undefined,
    levelName: sp.get("lvl") ?? "Reader",
  };
}
