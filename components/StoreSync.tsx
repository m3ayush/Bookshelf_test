"use client";

import { useEffect } from "react";
import { useBookshelf } from "@/lib/store";
import { loadLocalShelf, saveLocalShelf } from "@/lib/data/local";
import { isSupabaseConfigured } from "@/lib/supabase/config";

/**
 * Local-mode persistence: hydrate the shelf from localStorage on mount and
 * save it whenever it changes. When Supabase is configured this is skipped —
 * the database becomes the source of truth (wired in a later step).
 */
export function StoreSync() {
  const setShelf = useBookshelf((s) => s.setShelf);

  useEffect(() => {
    // dev-only: expose the store for debugging in the console
    if (process.env.NODE_ENV !== "production") {
      (window as unknown as { __bookshelf?: typeof useBookshelf }).__bookshelf =
        useBookshelf;
    }

    if (isSupabaseConfigured) return;

    const saved = loadLocalShelf();
    if (saved && saved.length) setShelf(saved);

    const unsub = useBookshelf.subscribe((state, prev) => {
      if (state.shelf !== prev.shelf) saveLocalShelf(state.shelf);
    });
    return unsub;
  }, [setShelf]);

  return null;
}
