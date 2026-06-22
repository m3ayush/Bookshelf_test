import type { Book } from "./types";
import { bigGoogleCover, cleanGoogleCover, olCoverByIsbn } from "./covers";

interface GoogleVolume {
  id: string;
  volumeInfo?: {
    title?: string;
    subtitle?: string;
    authors?: string[];
    publishedDate?: string;
    description?: string;
    pageCount?: number;
    categories?: string[];
    imageLinks?: { thumbnail?: string; smallThumbnail?: string };
    industryIdentifiers?: { type: string; identifier: string }[];
  };
}

function normalize(v: GoogleVolume): Book {
  const info = v.volumeInfo ?? {};
  const isbn13 = info.industryIdentifiers?.find(
    (i) => i.type === "ISBN_13",
  )?.identifier;
  const thumb = cleanGoogleCover(
    info.imageLinks?.thumbnail ?? info.imageLinks?.smallThumbnail,
  );
  const cover =
    bigGoogleCover(info.imageLinks?.thumbnail) ??
    (isbn13 ? olCoverByIsbn(isbn13, "L") : undefined);

  return {
    id: `google:${v.id}`,
    source: "google",
    sourceId: v.id,
    isbn13,
    title: info.title ?? "Untitled",
    subtitle: info.subtitle,
    authors: info.authors ?? [],
    coverUrl: cover ?? thumb,
    thumbnailUrl: thumb ?? cover,
    pageCount: info.pageCount,
    publishedDate: info.publishedDate,
    categories: info.categories ?? [],
    description: info.description,
  };
}

/** Search Google Books. Works keyless (lower quota); uses a key if present. */
export async function searchGoogle(q: string): Promise<Book[]> {
  const key = process.env.GOOGLE_BOOKS_API_KEY;
  const url = new URL("https://www.googleapis.com/books/v1/volumes");
  url.searchParams.set("q", q);
  url.searchParams.set("maxResults", "16");
  url.searchParams.set("printType", "books");
  url.searchParams.set("orderBy", "relevance");
  if (key) url.searchParams.set("key", key);

  const res = await fetch(url, { next: { revalidate: 86400 } });
  if (!res.ok) throw new Error(`google ${res.status}`);
  const data = (await res.json()) as { items?: GoogleVolume[] };
  return (data.items ?? [])
    .map(normalize)
    .filter((b) => b.title && b.authors.length > 0);
}
