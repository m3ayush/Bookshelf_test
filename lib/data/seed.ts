import type { Book, ShelfItem, ShelfStatus } from "@/lib/books/types";

/** Open Library cover by ISBN (no API key needed). */
const cover = (isbn: string, size: "M" | "L" = "L") =>
  `https://covers.openlibrary.org/b/isbn/${isbn}-${size}.jpg`;

type Spec = [
  title: string,
  author: string,
  isbn: string,
  genre: string,
  pages: number,
  year: string,
  status: ShelfStatus,
  rating: number | undefined,
  review: string | undefined,
  finished: string | undefined,
];

// 15 read (crosses the "Curator" level @ 15) + 2 reading + 1 want.
const SPECS: Spec[] = [
  ["The Hobbit", "J.R.R. Tolkien", "9780547928227", "Fantasy", 310, "1937", "read", 5, "The coziest adventure ever put to paper.", "2026-01-12"],
  ["Dune", "Frank Herbert", "9780441013593", "Science Fiction", 412, "1965", "read", 5, "World-building that swallows you whole.", "2026-02-03"],
  ["1984", "George Orwell", "9780451524935", "Classics", 328, "1949", "read", 4, "Bleak, brilliant, unforgettable.", "2026-02-20"],
  ["The Name of the Wind", "Patrick Rothfuss", "9780756404741", "Fantasy", 662, "2007", "read", 5, "Prose like music.", "2026-03-08"],
  ["Project Hail Mary", "Andy Weir", "9780593135204", "Science Fiction", 476, "2021", "read", 5, "Joyful, clever, hard to put down.", "2026-03-25"],
  ["The Midnight Library", "Matt Haig", "9780525559474", "Fiction", 304, "2020", "read", 4, "A gentle hug of a book.", "2026-04-04"],
  ["Educated", "Tara Westover", "9780399590504", "Memoir", 334, "2018", "read", 5, "Staggering and humane.", "2026-04-19"],
  ["Sapiens", "Yuval Noah Harari", "9780062316097", "Nonfiction", 443, "2011", "read", 4, "Reframed how I see history.", "2026-05-02"],
  ["The Song of Achilles", "Madeline Miller", "9780062060624", "Historical", 416, "2011", "read", 5, "Devastating in the best way.", "2026-05-15"],
  ["Circe", "Madeline Miller", "9780316556347", "Fantasy", 393, "2018", "read", 5, "Mythic and fierce.", "2026-05-28"],
  ["Pride and Prejudice", "Jane Austen", "9780141439518", "Classics", 432, "1813", "read", 4, "Wit that never ages.", "2026-06-01"],
  ["The Alchemist", "Paulo Coelho", "9780061122415", "Fiction", 197, "1988", "read", 3, "Simple, a little sweet.", "2026-06-05"],
  ["Atomic Habits", "James Clear", "9780735211292", "Nonfiction", 320, "2018", "read", 4, "Actually changed my routines.", "2026-06-09"],
  ["Where the Crawdads Sing", "Delia Owens", "9780735219090", "Mystery", 384, "2018", "read", 4, "Lyrical and lonely.", "2026-06-12"],
  ["The Three-Body Problem", "Liu Cixin", "9780765382030", "Science Fiction", 400, "2008", "read", 4, "Ideas that stretch your mind.", "2026-06-15"],
  ["A Gentleman in Moscow", "Amor Towles", "9780670026197", "Historical", 462, "2016", "reading", undefined, undefined, undefined],
  ["The Way of Kings", "Brandon Sanderson", "9780765326355", "Fantasy", 1007, "2010", "reading", undefined, undefined, undefined],
  ["Babel", "R.F. Kuang", "9780063021426", "Fantasy", 545, "2022", "want", undefined, undefined, undefined],
];

export const seedShelf: ShelfItem[] = SPECS.map((s, i) => {
  const [title, author, isbn, genre, pages, year, status, rating, review, finished] = s;
  const book: Book = {
    id: `seed:${isbn}`,
    source: "manual",
    isbn13: isbn,
    title,
    authors: [author],
    coverUrl: cover(isbn, "L"),
    thumbnailUrl: cover(isbn, "M"),
    pageCount: pages,
    publishedDate: year,
    categories: [genre],
  };
  return {
    id: `seed-item:${isbn}`,
    book,
    status,
    rating,
    review,
    shelfGenre: genre,
    position: i,
    finishedAt: finished,
  };
});
