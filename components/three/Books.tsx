"use client";

import type { ShelfItem } from "@/lib/books/types";
import type { ShelfLayout } from "./layout";
import { Book } from "./Book";

/** Places every shelf item at its computed slot. */
export function Books({
  shelf,
  layout,
  presentY,
}: {
  shelf: ShelfItem[];
  layout: ShelfLayout;
  presentY: number;
}) {
  return (
    <group>
      {shelf.map((item, i) => {
        const slot = layout.slots[i];
        if (!slot) return null;
        return (
          <Book
            key={item.id}
            item={item}
            x={slot.x}
            baseY={slot.baseY}
            presentY={presentY}
          />
        );
      })}
    </group>
  );
}
