"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useBookshelf } from "@/lib/store";
import { buildWrappedData, encodeWrapped, type WrappedData } from "@/lib/wrapped";
import { WrappedCard } from "./WrappedCard";

export function WrappedView({ paramData }: { paramData: WrappedData | null }) {
  const shelf = useBookshelf((s) => s.shelf);
  const setView = useBookshelf((s) => s.setView);

  useEffect(() => {
    setView("wrapped");
    return () => setView("library");
  }, [setView]);

  const data = useMemo(
    () => paramData ?? buildWrappedData(shelf),
    [paramData, shelf],
  );
  const qs = useMemo(() => encodeWrapped(data), [data]);
  const imageUrl = `/api/og?${qs}`;

  const [downloading, setDownloading] = useState(false);
  const [copied, setCopied] = useState(false);

  async function download() {
    setDownloading(true);
    try {
      const res = await fetch(imageUrl);
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `my-bookshelf-${data.year}.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } finally {
      setDownloading(false);
    }
  }

  function shareLink() {
    return `${window.location.origin}/wrapped?${qs}`;
  }

  async function copyLink() {
    await navigator.clipboard.writeText(shareLink());
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  async function share() {
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({
          title: "My Bookshelf — Wrapped",
          text: `I read ${data.booksRead} books this year!`,
          url: shareLink(),
        });
      } catch {
        // user cancelled
      }
    } else {
      copyLink();
    }
  }

  return (
    <main className="pointer-events-auto fixed inset-0 z-30 flex flex-col items-center justify-center overflow-y-auto bg-paper/75 p-5 backdrop-blur-md sm:p-8">
      <div className="w-full max-w-3xl">
        <div className="mb-5 flex items-center justify-between">
          <h1 className="text-2xl font-semibold text-ink">
            Your reading, wrapped
          </h1>
          <Link
            href="/"
            className="rounded-full border border-wood/25 bg-paper-light px-4 py-2 text-xs font-semibold text-ink transition-colors hover:border-brass hover:text-leather"
          >
            Done
          </Link>
        </div>

        <WrappedCard data={data} />

        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <button
            onClick={download}
            disabled={downloading}
            className="rounded-full bg-wood px-6 py-3 text-sm font-semibold text-paper-light shadow-warm transition-transform duration-200 hover:-translate-y-0.5 hover:bg-wood-dark disabled:opacity-60"
          >
            {downloading ? "Preparing…" : "Download image"}
          </button>
          <button
            onClick={share}
            className="rounded-full border border-wood/25 bg-paper-light px-6 py-3 text-sm font-semibold text-ink transition-colors hover:border-brass hover:text-leather"
          >
            Share
          </button>
          <button
            onClick={copyLink}
            className="rounded-full border border-wood/25 bg-paper-light px-6 py-3 text-sm font-semibold text-ink transition-colors hover:border-brass hover:text-leather"
          >
            {copied ? "Link copied!" : "Copy link"}
          </button>
        </div>
      </div>
    </main>
  );
}
