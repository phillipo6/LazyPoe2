// Stack-count glyph segmentation and matching. The method follows poe2-stash-tracker by
// Payton (turlockmike), MIT License: https://github.com/turlockmike/poe2-stash-tracker
// (license text in StashReader.ts; details in THIRD_PARTY_NOTICES.md).

export interface ImageData {
  width: number;
  height: number;
  data: Uint8Array;
  /** The game window, when the image is only its top-left part (see wealth.rs). */
  game?: { width: number; height: number };
}

export const DIGIT_W = 14;
export const DIGIT_H = 22;
/**
 * The in-game text size setting also scales stack counts: up to ~1.27x at "large" and
 * "very large". Upper size limits allow for that, lower ones stay at the default size, so
 * every text size is read without knowing the setting.
 */
export const MAX_TEXT_SCALE = 1.3;

/** Stands for the decimal point in abbreviated counts such as "21.6K". */
export const DECIMAL_POINT = ".";
export type Glyph = Uint8Array | typeof DECIMAL_POINT;

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
  area: number;
  /** share of the pixels around the glyph that are dark (digits have a black outline) */
  outline?: number;
}

/**
 * Segment the bright white stack-count glyphs inside a region of a BGRA image, left to
 * right, each normalised to DIGIT_W x DIGIT_H, with DECIMAL_POINT where one is drawn.
 * Returns [] when no count is drawn.
 * `scale` is the screen scale relative to 2560x1440; size limits are multiplied by it.
 */
export function extractGlyphs(
  image: ImageData,
  rx: number,
  ry: number,
  rw: number,
  rh: number,
  debug?: Box[],
  scale = 1,
): Glyph[] {
  const w = Math.min(rw, image.width - rx);
  const h = Math.min(rh, image.height - ry);
  if (w <= 0 || h <= 0) return [];
  const white = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const j = ((ry + y) * image.width + rx + x) * 4;
      const b = image.data[j];
      const g = image.data[j + 1];
      const r = image.data[j + 2];
      if (r > 190 && g > 190 && b > 190) white[y * w + x] = 255;
    }
  }

  const big = scale * MAX_TEXT_SCALE;
  const label = new Int32Array(w * h);
  const all = connectedBoxes(white, w, h, label);
  const boxes = all.filter(
    (b) => b.h >= 12 * scale && b.h <= 32 * big && b.area >= 20 * scale * scale,
  );
  // the decimal point: a small blob, too small for the filter above
  const dots = all.filter(
    (b) => b.w <= 5 * big && b.h <= 5 * big && b.area >= 3 * scale * scale,
  );
  for (const b of boxes) {
    b.outline = outlineRatio(image, rx, ry, w, h, label, b);
  }
  boxes.sort((a, b) => a.x - b.x || a.y - b.y);
  if (debug) debug.push(...boxes);

  // The count is left-aligned and digits sit ~2 px apart; icon highlights appear further
  // right. Keep the contiguous run of glyphs from the left edge and stop at the first gap.
  // Bright icon art touching the count (e.g. white busts) is rejected by shape: digits are
  // at most MAX_DIGIT_W wide and share the first digit's top edge and height. Art without
  // the black outline is skipped while looking for the first digit. One decimal point may
  // sit in a wider gap between digits, on their baseline.
  // The count is drawn at the top of the cell, and item art below it can reach further
  // left than the first digit. So the topmost outlined glyph near the left edge sets the
  // text line, the first digit is the leftmost glyph whose top is on that line (not the
  // topmost: 6 and 8 rise above 1-4; art below can reach up into the line, as under the
  // "18" of an Orb of Annulment), and glyphs wholly above or below the line are passed over.
  const run: Box[] = [];
  let point = -1; // number of digits before the decimal point
  const near = boxes.filter(
    (b) => b.x <= 22 * big && b.outline! >= MIN_OUTLINE,
  );
  const top = near.reduce<Box | undefined>(
    (t, b) => (t && t.y <= b.y ? t : b),
    undefined,
  );
  const start = top && near.find((b) => b.y <= top.y + 3 * big);
  // nothing digit-shaped near the left edge: no count drawn
  if (!start || !digitShaped(start, big)) return [];
  run.push(start);
  for (const b of boxes) {
    if (b === start || b.x < start.x) continue;
    if (b.y >= start.y + start.h || b.y + b.h <= start.y) continue;
    const last = run[run.length - 1];
    const end = last.x + last.w;
    const fits =
      digitShaped(b, big) &&
      b.outline! >= MIN_OUTLINE &&
      Math.abs(b.y - run[0].y) <= 3 * big &&
      Math.abs(b.h - run[0].h) <= 3 * big;
    if (!fits) break;
    // Look for the point before taking b as the next digit: in tight kerning ("30.2K") the
    // digit after the point can sit within normal digit spacing of the one before it. At
    // that spacing the point must stand clear of both digits, so that a speck of item art
    // or a detached piece of a digit (the curl of a "5") in the gap isn't taken for one.
    const adjacent = b.x <= end + 6 * big;
    const clear = adjacent ? 1 : -1;
    const baseline = run[0].y + run[0].h;
    const dot =
      point < 0
        ? dots.find(
            (d) =>
              d.x >= end + clear &&
              d.x <= end + 6 * big &&
              d.x + d.w <= b.x - clear &&
              b.x <= d.x + d.w + 6 * big &&
              Math.abs(d.y + d.h - baseline) <= 2 * big &&
              outlineRatio(image, rx, ry, w, h, label, d) >= MIN_OUTLINE,
          )
        : undefined;
    if (dot) point = run.length;
    else if (!adjacent) break;
    run.push(b);
  }

  const glyphs: Glyph[] = run.map((b) => {
    const out = new Uint8Array(DIGIT_W * DIGIT_H);
    // Area resampling preserves small white strokes without an OpenCV runtime.
    for (let y = 0; y < DIGIT_H; y++) for (let x = 0; x < DIGIT_W; x++) {
      const x0 = x * b.w / DIGIT_W, x1 = (x + 1) * b.w / DIGIT_W;
      const y0 = y * b.h / DIGIT_H, y1 = (y + 1) * b.h / DIGIT_H;
      let sum = 0;
      for (let sy = Math.floor(y0); sy < Math.ceil(y1); sy++)
        for (let sx = Math.floor(x0); sx < Math.ceil(x1); sx++)
          sum += white[(b.y + sy) * w + b.x + sx] *
            (Math.min(x1, sx + 1) - Math.max(x0, sx)) *
            (Math.min(y1, sy + 1) - Math.max(y0, sy));
      out[y * DIGIT_W + x] = Math.round(sum / ((x1 - x0) * (y1 - y0)));
    }
    return out;
  });
  if (point > 0) glyphs.splice(point, 0, DECIMAL_POINT);
  return glyphs;
}

const MAX_DIGIT_W = 12;
// Stack counts are drawn white with a black outline; white highlights in item art (e.g.
// the sparkles on unique runes) are surrounded by bright colour instead.
const MIN_OUTLINE = 0.35; // digits measure 0.55-0.85, art sparkles under 0.15
const DARK = 110;

/** Share of the non-white pixels touching component `b` that are dark. */
function outlineRatio(
  image: ImageData,
  rx: number,
  ry: number,
  w: number,
  h: number,
  label: Int32Array,
  b: Box & { id: number },
): number {
  let dark = 0;
  let total = 0;
  for (let y = Math.max(0, b.y - 1); y <= Math.min(h - 1, b.y + b.h); y++) {
    for (let x = Math.max(0, b.x - 1); x <= Math.min(w - 1, b.x + b.w); x++) {
      if (label[y * w + x]) continue; // white: this or another component
      let touches = false;
      for (let dy = -1; dy <= 1 && !touches; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const nx = x + dx;
          const ny = y + dy;
          if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
          if (label[ny * w + nx] === b.id) {
            touches = true;
            break;
          }
        }
      }
      if (!touches) continue;
      const j = ((ry + y) * image.width + rx + x) * 4;
      total++;
      const max = Math.max(image.data[j], image.data[j + 1], image.data[j + 2]);
      if (max < DARK) dark++;
    }
  }
  return total ? dark / total : 0;
}
const MAX_DIGIT_H = 20;
// Share of a glyph's box that is white. Digits measure 0.29 ("7" at the largest text size)
// to 0.55; thin strands of item art next to a count about 0.16.
const MIN_FILL = 0.2;

/** `big`: screen scale times MAX_TEXT_SCALE */
function digitShaped(b: Box, big: number): boolean {
  return (
    b.w <= MAX_DIGIT_W * big &&
    b.h <= MAX_DIGIT_H * big &&
    b.area >= MIN_FILL * b.w * b.h
  );
}

/** 8-connected components of non-zero pixels, as bounding boxes with pixel area. */
function connectedBoxes(
  mask: Uint8Array,
  w: number,
  h: number,
  label: Int32Array,
): Array<Box & { id: number }> {
  const boxes: Array<Box & { id: number }> = [];
  const stack: number[] = [];
  for (let start = 0; start < mask.length; start++) {
    if (!mask[start] || label[start]) continue;
    const id = boxes.length + 1;
    let x0 = w;
    let y0 = h;
    let x1 = -1;
    let y1 = -1;
    let area = 0;
    label[start] = id;
    stack.push(start);
    while (stack.length) {
      const p = stack.pop()!;
      const px = p % w;
      const py = (p - px) / w;
      area++;
      if (px < x0) x0 = px;
      if (px > x1) x1 = px;
      if (py < y0) y0 = py;
      if (py > y1) y1 = py;
      for (let dy = -1; dy <= 1; dy++) {
        const ny = py + dy;
        if (ny < 0 || ny >= h) continue;
        for (let dx = -1; dx <= 1; dx++) {
          const nx = px + dx;
          if (nx < 0 || nx >= w) continue;
          const q = ny * w + nx;
          if (mask[q] && !label[q]) {
            label[q] = id;
            stack.push(q);
          }
        }
      }
    }
    boxes.push({ id, x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1, area });
  }
  return boxes;
}

/** Pearson correlation; equals OpenCV TM_CCOEFF_NORMED for same-sized images. */
export function correlation(a: Uint8Array, b: Uint8Array): number {
  const n = a.length;
  let ma = 0;
  let mb = 0;
  for (let i = 0; i < n; i++) {
    ma += a[i];
    mb += b[i];
  }
  ma /= n;
  mb /= n;
  let sab = 0;
  let saa = 0;
  let sbb = 0;
  for (let i = 0; i < n; i++) {
    const da = a[i] - ma;
    const db = b[i] - mb;
    sab += da * db;
    saa += da * da;
    sbb += db * db;
  }
  const den = Math.sqrt(saa * sbb);
  return den > 0 ? sab / den : 0;
}
