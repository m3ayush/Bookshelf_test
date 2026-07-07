/**
 * Shared shelf geometry. Bookcase + Books both read from here so the wood
 * boards and the books always line up.
 *
 * The library is a row of bookcases: each case holds CASE_CAPACITY books
 * (CASE_ROWS rows of PER_ROW). When a case fills up, the next book gets a
 * brand-new case beside it — the wall of shelves grows with your reading.
 */
export const DEPTH = 0.9; // book depth into the shelf (z)
export const SLOT_W = 0.28; // x spacing per book slot
export const ROW_H = 1.55; // vertical distance between shelf boards
export const BOARD_T = 0.09; // shelf board thickness
export const SIDE_T = 0.12; // side panel thickness
export const PER_ROW = 5; // books per shelf row
export const CASE_ROWS = 2; // rows per bookcase
export const CASE_CAPACITY = PER_ROW * CASE_ROWS; // books per bookcase
export const CASE_GAP = 0.5; // breathing room between neighboring cases
export const MARGIN_X = 0.24; // padding inside the case beyond the books
export const MIN_H = 0.95;
export const MAX_H = 1.45;

/** Interior width of one case. */
export const CASE_INNER_W = PER_ROW * SLOT_W + 2 * MARGIN_X;
/** Outer width of one case including side panels. */
export const CASE_OUTER_W = CASE_INNER_W + 2 * SIDE_T;

/** Map a page count to a believable book height. */
export function bookHeight(pages?: number): number {
  const p = Math.max(120, Math.min(1000, pages ?? 320));
  const t = (p - 120) / (1000 - 120);
  return MIN_H + t * (MAX_H - MIN_H);
}

export interface BookSlot {
  /** world x of the slot (already offset by its case). */
  x: number;
  /** y of the book's bottom (sits on the board). */
  baseY: number;
  caseIndex: number;
  row: number;
  col: number;
}

export interface CasePlacement {
  /** world x of the case center. */
  x: number;
  index: number;
}

export interface ShelfLayout {
  slots: BookSlot[];
  cases: CasePlacement[];
  rows: number;
  /** interior width of one case */
  width: number;
  /** full x span of the wall of cases (outer edge to outer edge) */
  span: number;
}

export function computeLayout(count: number): ShelfLayout {
  const caseCount = Math.max(1, Math.ceil(count / CASE_CAPACITY));
  const pitch = CASE_OUTER_W + CASE_GAP;
  const span = caseCount * CASE_OUTER_W + (caseCount - 1) * CASE_GAP;

  const cases: CasePlacement[] = [];
  for (let c = 0; c < caseCount; c++) {
    cases.push({ index: c, x: -span / 2 + CASE_OUTER_W / 2 + c * pitch });
  }

  const rowWidth = PER_ROW * SLOT_W;
  const slots: BookSlot[] = [];
  for (let i = 0; i < count; i++) {
    const caseIndex = Math.floor(i / CASE_CAPACITY);
    const k = i % CASE_CAPACITY;
    const row = Math.floor(k / PER_ROW);
    const col = k % PER_ROW;
    const x =
      cases[caseIndex].x - rowWidth / 2 + SLOT_W / 2 + col * SLOT_W;
    const baseY = row * ROW_H;
    slots.push({ x, baseY, caseIndex, row, col });
  }
  return { slots, cases, rows: CASE_ROWS, width: CASE_INNER_W, span };
}

/** Total height of a case. */
export function caseHeight(rows: number): number {
  return rows * ROW_H + BOARD_T;
}

/** Camera framing that keeps the whole wall in view as it grows wider. */
export function framing(layout: ShelfLayout): {
  targetY: number;
  distance: number;
} {
  const h = caseHeight(layout.rows);
  const byHeight = h * 1.6 + 1.4;
  const byWidth = layout.span * 0.82 + 2.2;
  return {
    targetY: Math.max(1.4, h / 2),
    distance: Math.min(18, Math.max(6.2, byHeight, byWidth)),
  };
}
