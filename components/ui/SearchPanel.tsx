"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import type { Book, ShelfStatus } from "@/lib/books/types";
import { STATUS_LABELS } from "@/lib/books/types";
import { useBookshelf } from "@/lib/store";

const STATUSES: ShelfStatus[] = ["want", "reading", "read"];

export function SearchPanel() {
  const [q, setQ] = useState("");
  const [results, setResults] = useState<Book[]>([]);
  const [loading, setLoading] = useState(false);
  const [provider, setProvider] = useState<string>();
  const [touched, setTouched] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const addBook = useBookshelf((s) => s.addBook);
  const shelf = useBookshelf((s) => s.shelf);

  const statusByBook = useMemo(
    () => new Map(shelf.map((i) => [i.book.id, i.status] as const)),
    [shelf],
  );

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  useEffect(() => {
    const query = q.trim();
    if (query.length < 2) {
      setResults([]);
      setProvider(undefined);
      setLoading(false);
      return;
    }
    setLoading(true);
    setTouched(true);
    const ctrl = new AbortController();
    const t = setTimeout(async () => {
      try {
        const res = await fetch(
          `/api/books/search?q=${encodeURIComponent(query)}`,
          { signal: ctrl.signal },
        );
        const data = await res.json();
        setResults(data.results ?? []);
        setProvider(data.provider);
      } catch {
        if (!ctrl.signal.aborted) setResults([]);
      } finally {
        if (!ctrl.signal.aborted) setLoading(false);
      }
    }, 350);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [q]);

  return (
    <div className="pointer-events-auto fixed inset-0 z-30 flex items-start justify-center overflow-y-auto p-4 sm:p-8">
      <Link
        href="/"
        aria-label="Close search"
        className="fixed inset-0 bg-wood-dark/25 backdrop-blur-[2px]"
      />

      <div className="relative z-10 my-4 flex w-full max-w-2xl flex-col rounded-card border border-line bg-paper-light/95 shadow-warm">
        {/* header */}
        <div className="flex items-center justify-between gap-4 border-b border-line px-6 py-5">
          <div>
            <h1 className="text-2xl font-semibold text-ink">Add a book</h1>
            <p className="mt-0.5 text-sm text-ink-soft">
              Search millions of titles and place them on your shelf.
            </p>
          </div>
          <Link
            href="/"
            className="shrink-0 rounded-full border border-wood/25 bg-paper px-4 py-2 text-xs font-semibold text-ink transition-colors hover:border-brass hover:text-leather"
          >
            Done
          </Link>
        </div>

        {/* search field */}
        <div className="px-6 pt-5">
          <div className="flex items-center gap-3 rounded-full border border-line bg-paper px-4 py-2.5 focus-within:border-brass">
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              className="shrink-0 text-ink-faint"
            >
              <circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="2" />
              <path d="m20 20-3-3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
            <input
              ref={inputRef}
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Title, author, ISBN…"
              className="w-full bg-transparent text-ink placeholder:text-ink-faint focus:outline-none"
            />
            {loading && (
              <span className="h-4 w-4 shrink-0 animate-spin rounded-full border-2 border-line border-t-brass" />
            )}
          </div>
          {provider === "openlibrary" && (
            <p className="mt-2 px-1 text-[11px] text-ink-faint">
              Results from Open Library.
            </p>
          )}
        </div>

        {/* results */}
        <div className="flex flex-col gap-2 p-4">
          {!touched && (
            <EmptyHint text="Try “Project Hail Mary”, “Tolkien”, or an ISBN." />
          )}
          {touched && !loading && results.length === 0 && q.trim().length >= 2 && (
            <EmptyHint text="No matches. Try a different spelling." />
          )}
          {results.map((book) => (
            <ResultRow
              key={book.id}
              book={book}
              current={statusByBook.get(book.id)}
              onAdd={(status) => addBook(book, status)}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

function EmptyHint({ text }: { text: string }) {
  return (
    <div className="flex flex-col items-center gap-2 py-12 text-center">
      <span className="text-3xl">📚</span>
      <p className="max-w-xs text-sm text-ink-soft">{text}</p>
    </div>
  );
}

function ResultRow({
  book,
  current,
  onAdd,
}: {
  book: Book;
  current?: ShelfStatus;
  onAdd: (status: ShelfStatus) => void;
}) {
  const meta = [book.publishedDate?.slice(0, 4), book.pageCount ? `${book.pageCount} pp` : null]
    .filter(Boolean)
    .join(" · ");

  return (
    <div className="flex gap-4 rounded-xl border border-transparent p-2.5 transition-colors hover:border-line hover:bg-paper">
      <Cover book={book} />
      <div className="flex min-w-0 flex-1 flex-col">
        <p className="truncate font-medium text-ink" title={book.title}>
          {book.title}
        </p>
        <p className="truncate text-sm text-ink-soft">
          {book.authors.join(", ") || "Unknown author"}
        </p>
        {meta && <p className="mt-0.5 text-xs text-ink-faint">{meta}</p>}

        <div className="mt-2 flex flex-wrap gap-1.5">
          {STATUSES.map((s) => {
            const active = current === s;
            return (
              <button
                key={s}
                onClick={() => onAdd(s)}
                className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                  active
                    ? "bg-wood text-paper-light"
                    : "border border-wood/25 text-ink hover:border-brass hover:text-leather"
                }`}
              >
                {active ? `✓ ${STATUS_LABELS[s]}` : STATUS_LABELS[s]}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function Cover({ book }: { book: Book }) {
  const [failed, setFailed] = useState(false);
  const src = book.thumbnailUrl ?? book.coverUrl;

  if (!src || failed) {
    return (
      <div className="flex h-[72px] w-12 shrink-0 items-center justify-center rounded bg-paper-muted text-center text-[9px] font-medium text-ink-faint">
        {book.title.slice(0, 14)}
      </div>
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt=""
      loading="lazy"
      onError={() => setFailed(true)}
      className="h-[72px] w-12 shrink-0 rounded object-cover shadow-warm"
    />
  );
}
