/**
 * Shared shelf geometry. Bookcase + Books both read from here so the wood
 * boards and the books always line up. Books fill bottom-up so the case
 * grows a new "floor" as you read more (the GitCity analogy).
 */
export const DEPTH = 0.9; // book depth into the shelf (z)
export const SLOT_W = 0.28; // x spacing per book slot
export const ROW_H = 1.55; // vertical distance between shelf boards
export const BOARD_T = 0.09; // shelf board thickness
export const SIDE_T = 0.12; // side panel thickness
export const PER_ROW = 9; // books per shelf row
export const MARGIN_X = 0.28; // padding inside the case beyond the books
export const MIN_H = 0.95;
export const MAX_H = 1.45;

/** Map a page count to a believable book height. */
export function bookHeight(pages?: number): number {
  const p = Math.max(120, Math.min(1000, pages ?? 320));
  const t = (p - 120) / (1000 - 120);
  return MIN_H + t * (MAX_H - MIN_H);
}

export interface BookSlot {
  x: number;
  /** y of the book's bottom (sits on the board). */
  baseY: number;
  row: number;
  col: number;
}

export interface ShelfLayout {
  slots: BookSlot[];
  rows: number;
  perRow: number;
  rowWidth: number;
  /** interior width spanned by the case */
  width: number;
}

export function computeLayout(count: number): ShelfLayout {
  const perRow = PER_ROW;
  const rows = Math.max(2, Math.ceil(count / perRow));
  const rowWidth = perRow * SLOT_W;
  const width = rowWidth + 2 * MARGIN_X;

  const slots: BookSlot[] = [];
  for (let i = 0; i < count; i++) {
    const row = Math.floor(i / perRow);
    const col = i % perRow;
    const x = -rowWidth / 2 + SLOT_W / 2 + col * SLOT_W;
    const baseY = row * ROW_H;
    slots.push({ x, baseY, row, col });
  }
  return { slots, rows, perRow, rowWidth, width };
}

/** Total height of the case for a given number of rows. */
export function caseHeight(rows: number): number {
  return rows * ROW_H + BOARD_T;
}

/** Camera framing that keeps the whole case in view as it grows taller. */
export function framing(rows: number): { targetY: number; distance: number } {
  const h = caseHeight(rows);
  return {
    targetY: Math.max(1.4, h / 2),
    distance: Math.min(12, Math.max(5.6, h * 1.5 + 1.6)),
  };
}
