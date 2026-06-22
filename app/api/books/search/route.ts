import type { NextRequest } from "next/server";
import { searchGoogle } from "@/lib/books/google";
import { searchOpenLibrary } from "@/lib/books/openlibrary";
import type { Book } from "@/lib/books/types";

/**
 * GET /api/books/search?q=...
 * Google Books primary, Open Library fallback. Normalized + deduped.
 */
export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams.get("q")?.trim();
  if (!q || q.length < 2) {
    return Response.json({ results: [] });
  }

  let results: Book[] = [];
  let provider = "google";

  try {
    results = await searchGoogle(q);
  } catch {
    results = [];
  }

  if (results.length === 0) {
    provider = "openlibrary";
    try {
      results = await searchOpenLibrary(q);
    } catch {
      results = [];
    }
  }

  // de-dupe by isbn13 || title+first author
  const seen = new Set<string>();
  const deduped = results.filter((b) => {
    const k = b.isbn13 ?? `${b.title}|${b.authors[0] ?? ""}`.toLowerCase();
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });

  return Response.json({ results: deduped, provider });
}
