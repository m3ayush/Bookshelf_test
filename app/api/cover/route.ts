import type { NextRequest } from "next/server";

// Allowlisted cover hosts (prevents this from becoming an open proxy / SSRF).
const ALLOWED = new Set([
  "covers.openlibrary.org",
  "books.google.com",
  "books.googleusercontent.com",
  "lh3.googleusercontent.com",
]);

/**
 * GET /api/cover?url=...
 * Same-origin proxy for cover images so they can be used as WebGL textures
 * without cross-origin tainting. Cached aggressively.
 */
export async function GET(req: NextRequest) {
  const url = req.nextUrl.searchParams.get("url");
  if (!url) return new Response("missing url", { status: 400 });

  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return new Response("bad url", { status: 400 });
  }
  if (parsed.protocol !== "https:" || !ALLOWED.has(parsed.hostname)) {
    return new Response("forbidden host", { status: 403 });
  }

  let upstream: Response;
  try {
    upstream = await fetch(parsed.toString(), {
      next: { revalidate: 60 * 60 * 24 * 30 },
    });
  } catch {
    return new Response("upstream fetch failed", { status: 502 });
  }
  if (!upstream.ok) return new Response("upstream error", { status: 502 });

  const buf = await upstream.arrayBuffer();
  return new Response(buf, {
    headers: {
      "content-type": upstream.headers.get("content-type") ?? "image/jpeg",
      "cache-control": "public, max-age=2592000, immutable",
    },
  });
}
