/**
 * The base of the item a screen read is about, from the lines read: its tooltip names it. Small
 * caps, OCR slips, affix names around it (Magic), Runeforged variants, a name on two lines, and
 * the French and Spanish clients are handled. Only what is sure is returned: see ScreenBase.
 */
import type { ModData } from "./possible-mods";
import { charCounts, similarity, similarityBound, type CharCounts, type ScreenLine } from "./screen-read";

export type ScreenBase =
  /** `tooltip`: read in an item's tooltip, not on a lone line (a drop's name on the ground…). */
  | { kind: "one"; base: string; tooltip: boolean }
  /** Bases with different modifiers, and nothing says which one the screen read is about. */
  | { kind: "several"; bases: string[]; tooltip: boolean }
  | { kind: "none" };

/** Letters the OCR takes for another ("1RON", "B00TS") count as one, accents and case don't. */
const fold = (text: string) =>
  text
    .normalize("NFD")
    .replace(/\p{M}|[’'`´]/gu, "")
    .toLowerCase()
    .replace(/[1|!l]/g, "i")
    .replace(/0/g, "o")
    .replace(/5/g, "s")
    .replace(/8/g, "b");
const wordsOf = (text: string) => fold(text).split(/[^a-z0-9]+/).filter(Boolean);

const tagsUsed = new WeakMap<ModData["mods"], Set<string>>();
/** Bases with the same key get the same modifiers, with the same tiers. */
export function poolKey(base: string, data: ModData): string {
  let used = tagsUsed.get(data.mods);
  if (!used) tagsUsed.set(data.mods, (used = new Set([...data.mods, ...data.desecrated].flatMap((m) => m.spawn.map(([tag]) => tag)))));
  const def = data.bases[base];
  return def ? `${def.domain}|${def.tags.filter((t) => used.has(t)).sort()}` : base;
}

interface Name { flat: string; letters: number; counts: CharCounts; bases: string[] }
const letterSet = (flat: string) => {
  let set = 0;
  for (let i = 0; i < flat.length; i++) set |= 1 << (flat.charCodeAt(i) - 97) % 26;
  return set;
};
const bitCount = (n: number) => {
  let count = 0;
  for (; n; n &= n - 1) count++;
  return count;
};

const nameIndex = new WeakMap<ModData["bases"], Map<number, Name[]>>();
/** Every base name (every language) without its spaces, by length. */
function namesByLength(data: ModData): Map<number, Name[]> {
  let index = nameIndex.get(data.bases);
  if (index) return index;
  const names = new Map<string, Set<string>>();
  const add = (label: string, base: string) => {
    const flat = wordsOf(label).join("");
    if (flat.length < 4 || !data.bases[base]) return;
    names.set(flat, (names.get(flat) ?? new Set()).add(base));
  };
  for (const base of Object.keys(data.bases)) add(base, base);
  for (const texts of [data.fr, data.es]) for (const [label, base] of Object.entries(texts?.bases ?? {})) add(label, base);
  index = new Map();
  for (const [flat, bases] of names) index.set(flat.length, [...(index.get(flat.length) ?? []), { flat, letters: letterSet(flat), counts: charCounts(flat), bases: [...bases] }]);
  nameIndex.set(data.bases, index);
  return index;
}

/** OCR slips allowed in a name of this length; none in a short one, too close to other words. */
const slips = (length: number) => (length < 8 ? 0 : Math.min(3, Math.floor(length / 6)));

/** The bases these words may name; several when the slips leave a doubt. */
function lookUp(flat: string, names: Map<number, Name[]>, data: ModData): { bases: string[]; slips: number } | undefined {
  const most = slips(flat.length);
  const letters = letterSet(flat);
  const counts = charCounts(flat);
  const near: { bases: string[]; slips: number }[] = [];
  for (let length = flat.length - most; length <= flat.length + most; length++) {
    for (const name of names.get(length) ?? []) {
      if (name.flat === flat) return { bases: name.bases, slips: 0 };
      if (!most || bitCount(name.letters ^ letters) > 2 * most) continue;
      if ((1 - similarityBound(flat, counts, name.flat, name.counts)) * Math.max(flat.length, length) > most + 1e-9) continue;
      const distance = Math.round((1 - similarity(flat, name.flat)) * Math.max(flat.length, length));
      if (distance <= most) near.push({ bases: name.bases, slips: distance });
    }
  }
  if (!near.length) return undefined;
  const best = Math.min(...near.map((n) => n.slips));
  const closest = near.filter((n) => n.slips === best).flatMap((n) => n.bases);
  // Another base one slip further, with other modifiers: it could be the one on screen.
  const doubt = near.filter((n) => n.slips === best + 1).flatMap((n) => n.bases);
  const same = doubt.every((base) => poolKey(base, data) === poolKey(closest[0], data));
  return { bases: same ? closest : [...closest, ...doubt], slips: best };
}

/** A line that can hold an item's name: no modifier, property or requirement (they have numbers). */
export const nameLike = (text: string) => /\((tier|palier|grado)\s*\d+/i.test(text) || !/[%+:]|(?:^|[\s(])\d+(?:[.,]\d+)?(?=$|[\s)])/.test(text);

interface Found { bases: string[]; /** The line is the name, nothing around it. */ whole: boolean; words: number; line: ScreenLine }

/** The bases named in a line: the longest names, side by side when two tooltips' lines were joined. */
function inLine(line: ScreenLine, names: Map<number, Name[]>, data: ModData): Found[] {
  if (!nameLike(line.text)) return [];
  const words = wordsOf(line.text);
  if (words.length > 16) return [];
  const hits: { from: number; to: number; score: number; bases: string[] }[] = [];
  for (let from = 0; from < words.length; from++) {
    let flat = "";
    for (let to = from + 1; to <= Math.min(words.length, from + 9); to++) {
      flat += words[to - 1];
      const hit = lookUp(flat, names, data);
      if (hit) hits.push({ from, to, score: flat.length - 2 * hit.slips, bases: hit.bases });
    }
  }
  const kept: typeof hits = [];
  for (const hit of hits.sort((a, b) => b.score - a.score)) if (kept.every((k) => hit.to <= k.from || hit.from >= k.to)) kept.push(hit);
  return kept.map((h) => ({ bases: h.bases, whole: h.from === 0 && h.to === words.length, words: h.to - h.from, line }));
}

const centre = (l: ScreenLine) => l.x + l.width / 2;
/** Another line right under this one, in the same column. */
const under = (top: ScreenLine, line: ScreenLine) =>
  line.y > top.y + top.height / 2 && line.y - top.y <= 2.5 * Math.max(top.height, line.height) && line.x < top.x + top.width && top.x < line.x + line.width;

/** "Take this item to the Well of Souls to reveal the Desecrated modifier", in the client's language. */
const NOTE_CLUES = [["takethisitem", "wellofsouls", "toreveal", "desecrat"], ["puitsdesames", "reveler", "profane"], ["pozodelasalmas", "revelar", "profanad"]].map((clues) => clues.map(fold));
const isNote = (text: string) => {
  const flat = wordsOf(text).join("");
  return NOTE_CLUES.some((clues) => clues.filter((clue) => flat.includes(clue)).length >= 2);
};

/** The notes at the bottom of the tooltips of items still to reveal: the item in the Well of Souls has one. */
export const wellNotes = (lines: ScreenLine[]): ScreenLine[] => lines.filter((l) => isNote(l.text));

/** Close enough to this text, its spaces and accents aside. */
const isText = (line: ScreenLine, text: string) => similarity(wordsOf(line.text).join(""), wordsOf(text).join("")) >= 0.85;
/** The Well of Souls' own title is on screen, in the client's language. */
export const onWellScreen = (lines: ScreenLine[]): boolean => lines.some((l) => ["The Well of Souls", "Le Puits des Âmes", "Puits des Âmes", "El Pozo de las Almas", "Pozo de las Almas"].some((title) => isText(l, title)));
/** One of these names is a line on screen. */
export const namedOnScreen = (lines: ScreenLine[], names: string[]): boolean => lines.some((l) => names.some((name) => isText(l, name)));

/** A line of the tooltip this note ends. */
export const inTooltip = (line: ScreenLine, note: ScreenLine) => line.y < note.y && centre(line) >= note.x && centre(line) <= note.x + note.width;

/** A name with properties under it (its tooltip), not a lone one (a drop, the chat…). */
const hasProperties = (name: ScreenLine, lines: ScreenLine[]) =>
  lines.some((l) => l.y > name.y && l.y - name.y <= 8 * Math.max(name.height, l.height) && Math.abs(centre(l) - centre(name)) <= 3 * name.height && /\d/.test(l.text) && !nameLike(l.text));

/** The names split over two lines. */
const joined = (lines: ScreenLine[], names: Map<number, Name[]>, data: ModData): Found[] =>
  lines.flatMap((top) =>
    lines
      .filter((l) => under(top, l) && nameLike(top.text) && nameLike(l.text))
      .flatMap((l) => {
        const y = Math.min(top.y, l.y);
        const x = Math.min(top.x, l.x);
        return inLine({ text: `${top.text} ${l.text}`, x, y, width: Math.max(top.x + top.width, l.x + l.width) - x, height: l.y + l.height - y }, names, data);
      }),
  ).filter((f) => f.words > 1);

export function readBase(lines: ScreenLine[], data: ModData): ScreenBase {
  const names = namesByLength(data);
  const settle = (bases: string[], tooltip: boolean): ScreenBase => {
    const distinct = [...new Map(bases.map((base) => [poolKey(base, data), base])).values()];
    // The name read first, not another base with the same modifiers.
    if (distinct.length === 1) return { kind: "one", base: bases[0], tooltip };
    return distinct.length ? { kind: "several", bases: [...new Set(bases)], tooltip } : { kind: "none" };
  };

  const notes = wellNotes(lines);
  if (notes.length) {
    // The tooltip of an item to reveal: its name is the nearest above the note.
    const bases = notes.flatMap((note) => {
      const above = lines.filter((l) => inTooltip(l, note));
      let found = above.flatMap((l) => inLine(l, names, data));
      if (!found.length) found = joined(above, names, data);
      // "Ring" may be the item class under the name, not the base.
      if (found.some((f) => f.words > 1)) found = found.filter((f) => f.words > 1);
      if (found.some((f) => f.whole)) found = found.filter((f) => f.whole);
      const y = Math.max(...found.map((f) => f.line.y));
      return found.filter((f) => f.line.y === y).flatMap((f) => f.bases);
    });
    return settle(bases, true);
  }
  // A word alone ("Ring", "Emerald") only counts as a whole line: it may be any sentence's.
  let found = lines.flatMap((l) => inLine(l, names, data)).filter((f) => f.whole || f.words > 1);
  if (!found.length) found = joined(lines, names, data);
  const tooltips = found.filter((f) => hasProperties(f.line, lines));
  return tooltips.length ? settle(tooltips.flatMap((f) => f.bases), true) : settle(found.flatMap((f) => f.bases), false);
}
