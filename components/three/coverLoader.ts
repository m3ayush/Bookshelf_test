/**
 * Shared cover-art loader. Every book requests its cover as soon as it
 * mounts, but a small concurrency gate keeps the burst from janking the
 * first render, and results are cached so re-mounts are free.
 * Images go through the same-origin /api/cover proxy so the canvas that
 * composites them stays untainted.
 */
const cache = new Map<string, Promise<HTMLImageElement>>();

const MAX_ACTIVE = 4;
let active = 0;
const waiting: (() => void)[] = [];

function acquire(): Promise<void> {
  if (active < MAX_ACTIVE) {
    active++;
    return Promise.resolve();
  }
  return new Promise((resolve) => waiting.push(() => resolve()));
}

function release() {
  const next = waiting.shift();
  if (next) next();
  else active--;
}

export function loadCover(url: string): Promise<HTMLImageElement> {
  const hit = cache.get(url);
  if (hit) return hit;

  const p = (async () => {
    await acquire();
    try {
      const img = new Image();
      img.src = `/api/cover?url=${encodeURIComponent(url)}`;
      await img.decode();
      return img;
    } finally {
      release();
    }
  })();

  cache.set(url, p);
  // let a failed cover retry on the next mount instead of caching the error
  p.catch(() => cache.delete(url));
  return p;
}
