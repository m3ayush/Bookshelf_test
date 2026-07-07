"use client";

import { useEffect, useState } from "react";
import type { ShelfStatus } from "@/lib/books/types";
import { STATUS_LABELS } from "@/lib/books/types";
import { useBookshelf, useSelectedItem } from "@/lib/store";

const STATUSES: ShelfStatus[] = ["want", "reading", "read"];

/** Right-hand panel for the selected book: metadata + editable status/rating/review. */
export function DetailsPanel() {
  const item = useSelectedItem();
  const select = useBookshelf((s) => s.select);
  const patchItem = useBookshelf((s) => s.patchItem);
  const removeItem = useBookshelf((s) => s.removeItem);

  const itemId = item?.id;
  const [review, setReview] = useState("");
  const [coverFailed, setCoverFailed] = useState(false);

  useEffect(() => {
    setReview(item?.review ?? "");
    setCoverFailed(false);
  }, [itemId, item?.review]);

  // debounced review save
  useEffect(() => {
    if (!itemId) return;
    const t = setTimeout(() => patchItem(itemId, { review }), 600);
    return () => clearTimeout(t);
  }, [review, itemId, patchItem]);

  if (!item) return null;
  const { book } = item;
  const meta = [
    book.publishedDate?.slice(0, 4),
    book.pageCount ? `${book.pageCount} pages` : null,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <aside
      key={itemId}
      className="animate-slide-in-right pointer-events-auto fixed inset-y-0 right-0 z-40 flex w-full max-w-sm flex-col overflow-y-auto border-l border-line bg-paper-light/95 shadow-warm backdrop-blur-md"
    >
      <div className="flex items-start justify-between p-5 pb-0">
        <span className="rounded-full bg-paper-muted px-3 py-1 text-[11px] font-semibold uppercase tracking-wide text-ink-soft">
          {STATUS_LABELS[item.status]}
        </span>
        <button
          onClick={() => select(null)}
          aria-label="Close"
          className="rounded-full p-1.5 text-ink-soft transition-colors hover:bg-paper-muted hover:text-ink"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
            <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
        </button>
      </div>

      <div className="flex gap-4 px-5 pt-4">
        {book.coverUrl && !coverFailed ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={`/api/cover?url=${encodeURIComponent(book.coverUrl)}`}
            alt={book.title}
            onError={() => setCoverFailed(true)}
            className="h-40 w-28 shrink-0 rounded-md object-cover shadow-warm"
          />
        ) : (
          <div className="flex h-40 w-28 shrink-0 items-center justify-center rounded-md bg-paper-muted p-2 text-center text-xs font-medium text-ink-faint">
            {book.title}
          </div>
        )}
        <div className="min-w-0 flex-1">
          <h2 className="text-xl font-semibold leading-tight text-ink">
            {book.title}
          </h2>
          {book.subtitle && (
            <p className="mt-1 text-sm text-ink-soft">{book.subtitle}</p>
          )}
          <p className="mt-2 text-sm font-medium text-leather">
            {book.authors.join(", ") || "Unknown author"}
          </p>
          {meta && <p className="mt-1 text-xs text-ink-faint">{meta}</p>}
        </div>
      </div>

      {book.categories.length > 0 && (
        <div className="flex flex-wrap gap-1.5 px-5 pt-4">
          {book.categories.slice(0, 4).map((c) => (
            <span
              key={c}
              className="rounded-full border border-line px-2.5 py-0.5 text-[11px] text-ink-soft"
            >
              {c}
            </span>
          ))}
        </div>
      )}

      <div className="space-y-5 p-5">
        {/* status */}
        <Field label="Shelf">
          <div className="flex gap-1.5">
            {STATUSES.map((s) => {
              const active = item.status === s;
              return (
                <button
                  key={s}
                  onClick={() => patchItem(item.id, { status: s })}
                  className={`rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
                    active
                      ? "bg-wood text-paper-light"
                      : "border border-wood/25 text-ink hover:border-brass hover:text-leather"
                  }`}
                >
                  {STATUS_LABELS[s]}
                </button>
              );
            })}
          </div>
        </Field>

        {/* rating */}
        <Field label="Your rating">
          <Stars
            value={item.rating ?? 0}
            onChange={(r) => patchItem(item.id, { rating: r || undefined })}
          />
        </Field>

        {/* review */}
        <Field label="Your review">
          <textarea
            value={review}
            onChange={(e) => setReview(e.target.value)}
            placeholder="What did you think?"
            rows={5}
            className="w-full resize-none rounded-xl border border-line bg-paper p-3 text-sm text-ink placeholder:text-ink-faint focus:border-brass focus:outline-none"
          />
        </Field>

        {book.description && (
          <Field label="About">
            <p className="max-h-44 overflow-y-auto pr-1 text-sm leading-relaxed text-ink-soft">
              {book.description}
            </p>
          </Field>
        )}

        <button
          onClick={() => removeItem(item.id)}
          className="text-xs font-medium text-ink-faint transition-colors hover:text-leather"
        >
          Remove from shelf
        </button>
      </div>
    </aside>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-ink-faint">
        {label}
      </p>
      {children}
    </div>
  );
}

function Stars({
  value,
  onChange,
}: {
  value: number;
  onChange: (n: number) => void;
}) {
  return (
    <div className="flex gap-1">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          onClick={() => onChange(n === value ? 0 : n)}
          aria-label={`${n} star${n > 1 ? "s" : ""}`}
          className="transition-transform hover:scale-110"
        >
          <svg width="24" height="24" viewBox="0 0 24 24">
            <path
              d="M12 2.5l2.9 5.9 6.5.95-4.7 4.58 1.1 6.47L12 17.4l-5.8 3.05 1.1-6.47L2.6 9.35l6.5-.95L12 2.5z"
              fill={n <= value ? "var(--color-brass)" : "none"}
              stroke={n <= value ? "var(--color-brass)" : "var(--color-ink-faint)"}
              strokeWidth="1.5"
              strokeLinejoin="round"
            />
          </svg>
        </button>
      ))}
    </div>
  );
}
