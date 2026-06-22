import { create } from "zustand";
import type { Book, ShelfItem, ShelfStatus } from "@/lib/books/types";
import { seedShelf } from "@/lib/data/seed";

/** Which "scene" the persistent Canvas + overlays are showing. */
export type View = "loading" | "library" | "book" | "add" | "wrapped";

interface BookshelfState {
  /* view / camera choreography */
  view: View;
  setView: (v: View) => void;

  /* loader gone (assets ready) */
  ready: boolean;
  setReady: (r: boolean) => void;

  /* cinematic intro finished → orbit controls may take over */
  introDone: boolean;
  setIntroDone: (v: boolean) => void;

  /* the library */
  shelf: ShelfItem[];
  setShelf: (items: ShelfItem[]) => void;
  /** Add a book (or update its status if already shelved). Returns nothing. */
  addBook: (book: Book, status: ShelfStatus) => void;
  upsertItem: (item: ShelfItem) => void;
  patchItem: (id: string, patch: Partial<ShelfItem>) => void;
  removeItem: (id: string) => void;

  /* selection */
  selectedId: string | null;
  select: (id: string | null) => void;

  /* hover (3D <-> UI sync) */
  hoveredId: string | null;
  hover: (id: string | null) => void;

  /* stats drawer */
  statsOpen: boolean;
  setStatsOpen: (v: boolean) => void;
}

export const useBookshelf = create<BookshelfState>((set) => ({
  view: "loading",
  setView: (view) => set({ view }),

  ready: false,
  setReady: (ready) => set({ ready }),

  introDone: false,
  setIntroDone: (introDone) => set({ introDone }),

  shelf: seedShelf,
  setShelf: (shelf) => set({ shelf }),
  addBook: (book, status) =>
    set((s) => {
      const existing = s.shelf.find(
        (i) =>
          i.book.id === book.id ||
          (!!book.isbn13 && i.book.isbn13 === book.isbn13),
      );
      if (existing) {
        return {
          shelf: s.shelf.map((i) =>
            i.id === existing.id ? { ...i, status } : i,
          ),
        };
      }
      const item: ShelfItem = {
        id:
          typeof crypto !== "undefined" && crypto.randomUUID
            ? crypto.randomUUID()
            : `item-${Date.now()}`,
        book,
        status,
        shelfGenre: book.categories[0],
        position: s.shelf.length,
        createdAt: new Date().toISOString(),
      };
      return { shelf: [...s.shelf, item] };
    }),
  upsertItem: (item) =>
    set((s) => {
      const idx = s.shelf.findIndex((i) => i.id === item.id);
      if (idx === -1) return { shelf: [...s.shelf, item] };
      const next = s.shelf.slice();
      next[idx] = item;
      return { shelf: next };
    }),
  patchItem: (id, patch) =>
    set((s) => ({
      shelf: s.shelf.map((i) => (i.id === id ? { ...i, ...patch } : i)),
    })),
  removeItem: (id) =>
    set((s) => ({
      shelf: s.shelf.filter((i) => i.id !== id),
      selectedId: s.selectedId === id ? null : s.selectedId,
    })),

  selectedId: null,
  select: (selectedId) =>
    set({ selectedId, view: selectedId ? "book" : "library" }),

  hoveredId: null,
  hover: (hoveredId) => set({ hoveredId }),

  statsOpen: false,
  setStatsOpen: (statsOpen) => set({ statsOpen }),
}));

/** Convenience selector for the currently selected shelf item. */
export function useSelectedItem(): ShelfItem | null {
  return useBookshelf(
    (s) => s.shelf.find((i) => i.id === s.selectedId) ?? null,
  );
}

export type { Book, ShelfStatus };
