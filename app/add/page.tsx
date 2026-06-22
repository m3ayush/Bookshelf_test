"use client";

import { useEffect } from "react";
import { useBookshelf } from "@/lib/store";
import { SearchPanel } from "@/components/ui/SearchPanel";

export default function AddPage() {
  const setView = useBookshelf((s) => s.setView);
  useEffect(() => {
    setView("add");
    return () => setView("library");
  }, [setView]);

  return <SearchPanel />;
}
