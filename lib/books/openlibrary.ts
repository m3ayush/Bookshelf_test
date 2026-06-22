import type { Book } from "./types";
import { olCoverById, olCoverByIsbn } from "./covers";

interface OLDoc {
  key: string;
  title?: string;
  author_name?: string[];
  first_publish_year?: number;
  cover_i?: number;
  isbn?: string[];
  number_of_pages_median?: number;
  subject?: string[];
}

function normalize(d: OLDoc): Book {
  const isbn13 = d.isbn?.find((i) => i.length === 13);
  const cover = d.cover_i
    ? olCoverById(d.cover_i, "L")
    : isbn13
      ? olCoverByIsbn(isbn13, "L")
      : undefined;
  const thumb = d.cover_i ? olCoverById(d.cover_i, "M") : cover;

  return {
    id: `openlibrary:${d.key}`,
    source: "openlibrary",
    sourceId: d.key,
    isbn13,
    title: d.title ?? "Untitled",
    authors: d.author_name ?? [],
    coverUrl: cover,
    thumbnailUrl: thumb,
    pageCount: d.number_of_pages_median,
    publishedDate: d.first_publish_year ? String(d.first_publish_year) : undefined,
    categories: (d.subject ?? []).slice(0, 4),
  };
}

/** Search Open Library (free, no key). Used as the fallback provider. */
export async function searchOpenLibrary(q: string): Promise<Book[]> {
  const url = new URL("https://openlibrary.org/search.json");
  url.searchParams.set("q", q);
  url.searchParams.set("limit", "16");
  url.searchParams.set(
    "fields",
    "key,title,author_name,first_publish_year,cover_i,isbn,number_of_pages_median,subject",
  );

  const res = await fetch(url, { next: { revalidate: 86400 } });
  if (!res.ok) throw new Error(`openlibrary ${res.status}`);
  const data = (await res.json()) as { docs?: OLDoc[] };
  return (data.docs ?? [])
    .map(normalize)
    .filter((b) => b.title && b.authors.length > 0 && b.coverUrl);
}
