/** Cover-image URL helpers shared by the book providers. */

export const olCoverByIsbn = (isbn: string, size: "M" | "L" = "L") =>
  `https://covers.openlibrary.org/b/isbn/${isbn}-${size}.jpg`;

export const olCoverById = (id: number, size: "M" | "L" = "L") =>
  `https://covers.openlibrary.org/b/id/${id}-${size}.jpg`;

/** Google thumbnails are http + low-res; force https and drop the page curl. */
export function cleanGoogleCover(url?: string): string | undefined {
  if (!url) return undefined;
  return url.replace(/^http:/, "https:").replace("&edge=curl", "");
}

/** A larger Google cover variant for 3D textures. */
export function bigGoogleCover(url?: string): string | undefined {
  const clean = cleanGoogleCover(url);
  if (!clean) return undefined;
  return clean.replace(/zoom=\d/, "zoom=3");
}
