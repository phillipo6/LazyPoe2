/**
 * Screen read: the lines Windows' OCR read on screen, matched to the modifiers the last item
 * checked can get (regular and desecrated), with the tier their values fall in. For what can't
 * be copied, like the Well of Souls' options.
 */
import type { ModFamily, ModTier } from "./possible-mods";

export interface ScreenLine {
  text: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface ScreenMatch {
  /** The text as read (its lines joined). */
  text: string;
  family: ModFamily;
  /** The tier the values read fall in; undefined when they fit none (a number misread). */
  tier?: ModTier;
  /** Its rank among every tier of the family, 1 = best. */
  rank?: number;
  /** How good the roll is within the tier, 0 to 1 (first value). */
  roll?: number;
  /** 0 to 1: how close the text read is to the modifier's. */
  score: number;
  /** Position on screen: the box of its lines (a label goes at their right). */
  x: number;
  y: number;
  width: number;
  height: number;
}

/** Numbers, with a "(min-max)" range or a "min-max" pair after them taken as part of them. */
const NUMBER = /[+-]?\d+(?:[.,]\d+)?/g;
const VALUE_GROUP = /[+-]?\(?\d+(?:[.,]\d+)?(?:\s*[-–]\s*\d+(?:[.,]\d+)?)?\)?/g;

/** "(110-134)% increased Physical Damage" → "#% increased physical damage". */
export function skeleton(text: string): string {
  return text
    .toLowerCase()
    .replace(/(\d)\s*\(\s*-?[\d.,]+\s*[-–]\s*-?[\d.,]+\s*\)/g, "$1") // "111(110-134)" → "111", "-13(-15--10)" → "-13"
    .replace(VALUE_GROUP, "#")
    .replace(/[^a-z#%+]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** OCR slips in words: digits read for letters ("lncreased", "Physlcal", "0f"). */
function cleanOcr(text: string): string {
  return text
    .replace(/[|]/g, "l")
    .replace(/(?<=[A-Za-z])[0](?=[A-Za-z])|(?<=\b)0(?=[a-z])/g, "o")
    .replace(/(?<=[A-Za-z])1(?=[A-Za-z])|(?<=[A-Za-z])1\b/g, "l")
    .replace(/(?<=[A-Za-z])5(?=[A-Za-z])/g, "s");
}

/** The values written in a line, in order: "111(110-134)%" gives 111. */
export function values(text: string): number[] {
  const out: number[] = [];
  const stripped = text.replace(/(\d)\s*\(\s*-?[\d.,]+\s*[-–]\s*-?[\d.,]+\s*\)/g, "$1");
  // A minus counts ("-13% to Cold Resistance"), not the dash of "10-20" after a digit.
  for (const m of stripped.matchAll(NUMBER)) {
    const n = Number(m[0].replace(",", "."));
    out.push(/\d/.test(stripped[(m.index ?? 0) - 1] ?? "") ? Math.abs(n) : n);
  }
  return out;
}

/** A tier's text as one range per value: "(10-20)% … +5 to …" → [[10,20],[5,5]]. */
export function ranges(text: string): [number, number][] {
  const out: [number, number][] = [];
  // Signed: "(-15--10)" is [-15, -10]; a "-" right after a digit is the range's dash.
  for (const m of text.matchAll(/\(\s*(-?[\d.]+)\s*[-–]\s*(-?[\d.]+)\s*\)|(?<![\d)])(-?[\d.]+)|([\d.]+)/g)) {
    if (m[4] !== undefined) {
      out.push([Number(m[4]), Number(m[4])]);
      continue;
    }
    if (m[1] !== undefined) out.push([Number(m[1]), Number(m[2])]);
    else out.push([Number(m[3]), Number(m[3])]);
  }
  return out;
}

/** 1 = same text, 0 = nothing alike (Levenshtein). */
export function similarity(a: string, b: string): number {
  if (a === b) return 1;
  if (!a.length || !b.length) return 0;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = cur;
  }
  return 1 - prev[b.length] / Math.max(a.length, b.length);
}

const MIN_SCORE = 0.8;

/**
 * The modifiers recognised among the lines read, best match per line, top to bottom. A
 * modifier of several lines (hybrids) needs them one under the other.
 */
export function matchScreen(lines: ScreenLine[], families: ModFamily[]): ScreenMatch[] {
  const read = [...lines]
    .sort((a, b) => a.y - b.y || a.x - b.x)
    .map((l) => ({ line: l, text: cleanOcr(l.text), shape: skeleton(cleanOcr(l.text)) }))
    .filter((l) => l.shape.replace(/[^a-z]/g, "").length >= 6);
  // Each family's text shape, line by line (from its best tier).
  const shapes = families.map((f) => ({ family: f, lines: (f.allTiers[0] ?? f.tiers[0]).text.split("\n").map(skeleton) }));

  const found: ScreenMatch[] = [];
  const used = new Set<number>();
  for (let i = 0; i < read.length; i++) {
    if (used.has(i)) continue;
    let best: { family: ModFamily; score: number; count: number } | undefined;
    for (const s of shapes) {
      if (i + s.lines.length > read.length) continue;
      let total = 0;
      for (let k = 0; k < s.lines.length; k++) total += similarity(read[i + k].shape, s.lines[k]);
      const score = total / s.lines.length;
      if (score >= MIN_SCORE && (!best || score > best.score || (score === best.score && s.lines.length > best.count)))
        best = { family: s.family, score, count: s.lines.length };
    }
    if (!best) continue;
    const parts = read.slice(i, i + best.count);
    parts.forEach((_, k) => used.add(i + k));
    const text = parts.map((p) => p.text).join("\n");
    const x = Math.min(...parts.map((p) => p.line.x));
    const right = Math.max(...parts.map((p) => p.line.x + p.line.width));
    const box = { x, y: parts[0].line.y, width: right - x, height: parts[0].line.height };
    found.push({ text, family: best.family, score: best.score, ...box, ...tierOf(best.family, values(text)) });
  }
  return found;
}

/** The tier whose ranges hold every value read, best tier first. */
function tierOf(family: ModFamily, read: number[]): Pick<ScreenMatch, "tier" | "rank" | "roll"> {
  const all = family.allTiers.length ? family.allTiers : family.tiers;
  for (let i = 0; i < all.length; i++) {
    const r = ranges(all[i].text);
    if (!r.length || r.length !== read.length) continue;
    if (r.every(([lo, hi], k) => read[k] >= lo - 1e-9 && read[k] <= hi + 1e-9)) {
      const [lo, hi] = r[0];
      return { tier: all[i], rank: i + 1, roll: hi > lo ? (read[0] - lo) / (hi - lo) : 1 };
    }
  }
  return {};
}

export interface NameMatch {
  /** The item's name, as priced. */
  name: string;
  /** The text as read. */
  text: string;
  /** A stack size read with it ("3x", "x3"), else 1. */
  count: number;
  score: number;
  /** The line's box on screen. */
  x: number;
  y: number;
  width: number;
  height: number;
}

/** "Greater Rune of Leadership" → "greater rune of leadership": letters only, for names. */
const nameShape = (s: string) =>
  s
    .toLowerCase()
    .replace(/[’']/g, "")
    .replace(/[^a-z]+/g, " ")
    .trim();

/**
 * The priced items named among the lines read (runes, currency, essences…), top to bottom.
 * A line holding a name with more text around it counts too; the longest name wins.
 */
/**
 * Where the "experimental" note goes: above the top line of the biggest column of labels (their
 * right edges lined up, as in a stash or reward list), not above a lone name read elsewhere on
 * screen (a minimap label…).
 */
export function noteAnchor<T extends { x: number; y: number; width: number; height: number }>(lines: T[]): T | undefined {
  return [...mainColumn(lines)].sort((a, b) => a.y - b.y)[0];
}

/** The biggest column of lines whose right edges line up (a stash or reward list). */
export function mainColumn<T extends { x: number; y: number; width: number; height: number }>(lines: T[]): T[] {
  const right = (l: T) => l.x + l.width;
  let best: T[] = [];
  for (const line of lines) {
    const column = lines.filter((l) => Math.abs(right(l) - right(line)) <= line.height * 3);
    if (column.length > best.length) best = column;
  }
  return best;
}

/**
 * The lines of a list only: with three lines or more lined up, a name read elsewhere on screen
 * (the minimap's "Verisium Anvil"…) is left out.
 */
export function inList<T extends { x: number; y: number; width: number; height: number }>(lines: T[]): T[] {
  const column = mainColumn(lines);
  return column.length >= 3 ? lines.filter((l) => column.includes(l)) : lines;
}

export function matchNames(lines: ScreenLine[], names: string[]): NameMatch[] {
  const numbers = (s: string): string[] => s.match(/\d+/g) ?? [];
  const known = names.map((name) => ({ name, shape: nameShape(name), numbers: numbers(name) })).filter((n) => n.shape.length >= 4);
  const found: NameMatch[] = [];
  for (const line of [...lines].sort((a, b) => a.y - b.y || a.x - b.x)) {
    const text = cleanOcr(line.text);
    const shape = nameShape(text);
    if (shape.length < 4) continue;
    const words = shape.split(" ");
    // Without the stack size ("1x"), which isn't part of a name.
    const inLine = numbers(text.replace(/\d+\s*[x×]\s|\b[x×]\s*\d+/gi, " "));
    let best: { name: string; score: number; rank: number } | undefined;
    for (const n of known) {
      // A number in the name (a gem's level) must be the line's: "Level 19" isn't "Level 12".
      if (n.numbers.some((d) => !inLine.includes(d))) continue;
      let score = similarity(shape, n.shape);
      // The name inside a longer line ("3x Greater Exalted Orb"): the line's words, as many as
      // the name's, compared with it (OCR slips included).
      const size = n.shape.split(" ").length;
      // Spaces left out: the OCR splits or joins words ("Myrk s", "RuneofSummer"), so windows of
      // one word more or less count too.
      if (score < 0.9 && n.shape.length >= 6) {
        const flat = n.shape.replace(/ /g, "");
        for (let w = Math.max(1, size - 1); w <= Math.min(words.length, size + 1); w++) {
          for (let i = 0; i + w <= words.length; i++) score = Math.max(score, similarity(words.slice(i, i + w).join(""), flat));
        }
      }
      if (score < 0.85) continue;
      // The longer name wins over one it contains ("Greater Exalted Orb" over "Exalted Orb"),
      // even with an OCR slip in its extra word.
      const rank = score * n.shape.length + n.numbers.length;
      if (!best || rank > best.rank) best = { name: n.name, score, rank };
    }
    if (!best) continue;
    const stack = /(\d+)\s*[x×]\b|\b[x×]\s*(\d+)/i.exec(text);
    found.push({
      name: best.name,
      text: line.text,
      count: stack ? Number(stack[1] ?? stack[2]) : 1,
      score: best.score,
      x: line.x,
      y: line.y,
      width: line.width,
      height: line.height,
    });
  }
  return found;
}

/**
 * Reward lines no price was found for, among the lines read: a stack ("1x Vorana's Saga") or a
 * gem ("Skill: Rain of Blades", "Support: Runic Infusion"), not one of the priced lines.
 */
export function unpricedRewards(lines: ScreenLine[], priced: NameMatch[]): ScreenLine[] {
  const pricedAt = new Set(priced.map((m) => `${m.x},${m.y}`));
  return lines.filter(
    (line) => !pricedAt.has(`${line.x},${line.y}`) && /^\s*([\dlI]+\s*[x×]\s+[a-z]{3}|(skill|support)\s*[:;]\s*[a-z]{3})/i.test(cleanOcr(line.text)),
  );
}
