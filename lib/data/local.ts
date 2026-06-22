import type { ShelfItem } from "@/lib/books/types";

const KEY = "mybookshelf:shelf:v1";

/** Load the saved shelf from localStorage (local / no-backend mode). */
export function loadLocalShelf(): ShelfItem[] | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as ShelfItem[]) : null;
  } catch {
    return null;
  }
}

export function saveLocalShelf(items: ShelfItem[]): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(KEY, JSON.stringify(items));
  } catch {
    // quota / private mode — ignore
  }
}

export function clearLocalShelf(): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem(KEY);
  } catch {
    // ignore
  }
}
