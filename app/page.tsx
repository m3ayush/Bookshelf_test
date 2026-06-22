"use client";

import { useEffect, useState } from "react";
import { useBookshelf } from "@/lib/store";

/** The home route is the library itself; show a brief, auto-hiding hint. */
export default function Home() {
  const ready = useBookshelf((s) => s.ready);
  const view = useBookshelf((s) => s.view);
  const [show, setShow] = useState(true);

  useEffect(() => {
    if (!ready) return;
    const t = setTimeout(() => setShow(false), 5200);
    return () => clearTimeout(t);
  }, [ready]);

  if (!ready || !show || view !== "library") return null;

  return (
    <div className="fixed inset-x-0 bottom-7 z-20 flex justify-center px-6">
      <p className="rounded-full border border-line bg-paper-light/75 px-4 py-2 text-xs text-ink-soft shadow-warm backdrop-blur-sm">
        Drag to look around · click a book to open it
      </p>
    </div>
  );
}
