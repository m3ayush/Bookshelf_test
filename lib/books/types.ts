/** Core domain types shared across the app (UI, 3D, data layer). */

export type ShelfStatus = "want" | "reading" | "read";

export type BookSource = "google" | "openlibrary" | "manual";

/** A book's metadata, normalized across providers. */
export interface Book {
  /** Our stable id (uuid when persisted, else `${source}:${sourceId}`). */
  id: string;
  source: BookSource;
  sourceId?: string;
  isbn13?: string;
  title: string;
  subtitle?: string;
  authors: string[];
  /** Large cover, preferred for 3D textures. */
  coverUrl?: string;
  /** Small cover for lists/search results. */
  thumbnailUrl?: string;
  pageCount?: number;
  publishedDate?: string;
  categories: string[];
  description?: string;
}

/** A user's relationship to a book — the actual item on their shelf. */
export interface ShelfItem {
  id: string;
  book: Book;
  status: ShelfStatus;
  /** 1..5 */
  rating?: number;
  review?: string;
  /** Genre bucket used when genre-sorted shelves are unlocked. */
  shelfGenre?: string;
  /** Order on the shelf. */
  position?: number;
  startedAt?: string;
  finishedAt?: string;
  createdAt?: string;
}

export interface ReadingStats {
  booksRead: number;
  booksReading: number;
  booksWant: number;
  pagesRead: number;
  avgRating: number;
  topGenres: { genre: string; count: number }[];
}

export interface Profile {
  id: string;
  username?: string;
  displayName?: string;
  avatarUrl?: string;
  level: number;
}

export const STATUS_LABELS: Record<ShelfStatus, string> = {
  want: "Want to read",
  reading: "Reading",
  read: "Read",
};
