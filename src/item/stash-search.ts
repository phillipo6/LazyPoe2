// Stash search: the active profile's map check rules as a short text for the search box of the game's stash.
// The player copies it and pastes it there; nothing is ever typed or clicked in the game.
//
// What the game's search knows (its own limit: 250 characters): "a|b" is a or b, "!a|b" is neither, blocks side by
// side must all be true, \d is a digit, [4-9] one of these, \+ a plus sign: nothing else is written, as only these were tried
// in the game. There is no "at least 40": only patterns of digits.
// In the game's language: English only, the other languages' texts of some lines are missing or were never seen on a real copy.

import type { MapProfile } from "../settings";
import { statKey } from "./french";
import { markOf } from "./map-check";
import type { ModData } from "./possible-mods";
import { marksOf, STATS, type WaystoneStat } from "./waystone-stats";

/** The game takes no more characters. */
export const SEARCH_LIMIT = 250;

export type RuleGroup = "brick" | "danger" | "good";
export interface SearchRule {
  group: RuleGroup;
  /** A modifier's line, numbers as "#"; or a waystone's stat, from and to these values (both in). */
  line?: string;
  stat?: WaystoneStat;
  from?: number;
  to?: number;
}
export interface StashSearch {
  /** The text to paste; "" when there is none. */
  text: string;
  /** Every rule of the profile for waystones, ticked or not. */
  rules: SearchRule[];
  /** Ticked, but the text would be too long with them. */
  tooLong: SearchRule[];
  /** Ticked, but they can't be written for the game. */
  unknown: SearchRule[];
  /** Good values that your own dangerous or brick limits refuse. */
  refused: SearchRule[];
  /** Rules that can't be told from another line: that line counts too. */
  confused: { rule: SearchRule; with: string[]; /** All from older patches: only the trade site still has them. */ older: boolean }[];
  /** No waystone at all can light up: the rules contradict each other. */
  impossible: boolean;
  /** Marks on lines only tablets have: not used. */
  tablets: number;
}

// ---- Numbers ----

const digit = (from: number, to: number) => (from === to ? `${from}` : from === 0 && to === 9 ? "\\d" : `[${from}-${to}]`);
const anyDigits = (n: number) => "\\d".repeat(n);
/** Their common last digits once: "[4-9]\d|\d\d\d" is "([4-9]|\d\d)\d". */
function either(patterns: string[]): string {
  if (patterns.length === 1) return patterns[0]!;
  let tail = 0;
  while (patterns.every((p) => p.length > 2 * (tail + 1) && p.endsWith(anyDigits(tail + 1)))) tail++;
  return `(${patterns.map((p) => p.slice(0, p.length - 2 * tail)).join("|")})${anyDigits(tail)}`;
}

/** The whole numbers from `from` up. Nothing has to follow: more digits are a higher number still. */
export function atLeast(from: number): string {
  if (from <= 0) return "\\d";
  const low = `${from}`;
  const last = low.replace(/0+$/, "").length - 1;
  const out: string[] = [];
  for (let i = last; i >= 0; i--) {
    const first = Number(low[i]) + (i === last ? 0 : 1);
    if (first <= 9) out.push(low.slice(0, i) + digit(first, 9) + anyDigits(low.length - 1 - i));
  }
  // 1, 10, 100…: the start of every longer number too.
  if (last === 0 && low[0] === "1") return out[0]!;
  return either([...out, anyDigits(low.length + 1)]);
}

/** The whole numbers from `from` to `to`, all their digits: something else has to follow. */
export function between(from: number, to: number): string[] {
  const out: string[] = [];
  const same = (low: string, high: string, before: string) => {
    if (!low) return void out.push(before);
    const [a, b] = [Number(low[0]), Number(high[0])];
    const [restLow, restHigh] = [low.slice(1), high.slice(1)];
    const n = restLow.length;
    if (a === b) return same(restLow, restHigh, before + a);
    const fullLow = /^0*$/.test(restLow), fullHigh = /^9*$/.test(restHigh);
    if (!fullLow) same(restLow, "9".repeat(n), before + a);
    const [first, last] = [fullLow ? a : a + 1, fullHigh ? b : b - 1];
    if (first <= last) out.push(before + digit(first, last) + anyDigits(n));
    if (!fullHigh) same("0".repeat(n), restHigh, before + b);
  };
  for (let n = `${from}`.length; n <= `${to}`.length; n++) {
    same(`${Math.max(from, n === 1 ? 0 : 10 ** (n - 1))}`, `${Math.min(to, 10 ** n - 1)}`, "");
  }
  return out;
}

/** Each stat's line up to its number. */
const statText = (stat: WaystoneStat) => `${STATS.find((s) => s.key === stat)!.name.toLowerCase()}: `;
/** Those without a %: nothing follows their number, so how many digits it has must be known. */
const PLAIN: Partial<Record<WaystoneStat, [min: number, max: number]>> = { monsterLevel: [10, 99], revives: [0, 9] };

/** A stat's line with a value in the rule; undefined: no waystone has one. */
export function statPattern({ stat, from, to }: SearchRule): string | undefined {
  const text = statText(stat!);
  const plain = PLAIN[stat!];
  if (plain) {
    const [low, high] = [Math.max(from ?? 0, plain[0]), Math.min(to ?? Infinity, plain[1])];
    return low > high ? undefined : text + either(between(low, high));
  }
  if (to === undefined) return `${text}\\+${atLeast(from ?? 0)}`;
  // Always whole numbers on a waystone (sums of whole numbers in waystone-stats.json). No lower limit: below zero too.
  const values = `${either(between(from ?? 0, to))}%`;
  return from === undefined ? `${text}(-|\\+${values})` : `${text}\\+${values}`;
}

// ---- Lines ----

const NUMBER = /[+-]?\(?\d+(?:\.\d+)?(?:-\d+(?:\.\d+)?)?\)?/g;
/** What a waystone shows besides its modifiers, in English: its own lines, and those around its modifiers. */
const FIXED = [
  "Waystone (Tier #)", "Item Class: Waystones", "Rarity: Normal", "Rarity: Magic", "Rarity: Rare", "Waystone Tier: #", "Item Level: #",
  ...STATS.map((s) => `${s.name}: ${s.percent ? "+#%" : "#"}`), "Monster Pack Size: +#%", "Magic Monsters: +#%", "Rare Monsters: +#%",
  "Can be used in a Map Device, allowing you to enter a Map. Waystones can only be used once.",
  "Corrupted", "Unidentified", "Mirrored", "Unscalable Value", "Note: ~price # exalted", "Note: ~b/o # divine",
  "Implicit Modifier", "Enchant Modifier", "Desecrated Prefix Modifier (Tier: #)", "Desecrated Suffix Modifier (Tier: #)", "Crafted Modifier", "Fractured Modifier",
  "Damage, Elemental, Fire", "Damage, Elemental, Cold", "Damage, Elemental, Lightning", "Damage, Chaos", "Damage, Physical", "Damage, Critical", "Attack, Caster, Speed", "Life, Energy Shield, Mana", "Defences, Armour, Evasion", "Caster, Curse", "Elemental, Resistance", "Ailment, Bleed, Poison",
].map(statKey);
/** Trade site texts a waystone can have, from this patch or an older one. */
const AREA_LINE = /^(?:players|monsters?|areas?|natural|abyss\w*|rare monsters|magic monsters|unique monsters)\b|\bin (?:this )?area\b|\bon monsters\b|\bmonster (?:life|damage)\b/;

interface Known {
  /** The lines waystones have, numbers as "#", in small letters; the value: as the game writes them. */
  lines: Map<string, string>;
  /** Lines only tablets have. */
  tablets: Set<string>;
  /** Every text a waystone can show: a piece must only be found in the lines it is for. */
  others: string[];
  /** Among them, those only the trade site knows. */
  older: Set<string>;
}
const cache = new WeakMap<object, Known>();
const shownLine = (line: string) => line.replace(NUMBER, "#");
/** The lines of every waystone modifier the data knows. */
export function waystoneLines(data: ModData): Known {
  const known = cache.get(data.mods);
  if (known) return known;
  const lines = new Map<string, string>(), tablets = new Set<string>(), names = new Set<string>();
  /** Modifiers of several lines, as the trade site writes them: on one. */
  const whole = new Set<string>();
  const waystone = (tags: [string, number][]) => tags.some(([tag, weight]) => tag === "map" && weight > 0);
  for (const m of [...data.mods, ...data.corruptions, ...data.desecrated, ...(data.bloodforged ?? [])]) {
    if (m.domain !== "area" && !waystone(m.spawn)) continue;
    whole.add(statKey(m.text));
    if (m.name) names.add(m.name.toLowerCase());
    for (const text of [m.text, m.was ?? ""]) for (const line of text.split("\n")) if (line) lines.set(statKey(line), lines.get(statKey(line)) ?? shownLine(line));
  }
  for (const m of data.mods) if (m.domain === "tablet") for (const line of m.text.split("\n")) if (!lines.has(statKey(line))) tablets.add(statKey(line));
  // "Players are cursed with…", before it was "periodically": the same modifier, a piece may be found in both.
  const shorter = new Set([...lines.keys()].flatMap((line) => line.split(" ").map((_, i, words) => words.filter((_, j) => j !== i).join(" "))));
  const older = Object.keys(data.trade ?? {}).filter((key) => AREA_LINE.test(key) && !lines.has(key) && !tablets.has(key) && !whole.has(key) && !shorter.has(key));
  const others = [...lines.keys(), ...older, ...names, ...FIXED, "players in area are #% delirious"];
  const result = { lines, tablets, others, older: new Set(older) };
  cache.set(data.mods, result);
  return result;
}

/** A piece of text that stands for some lines. */
interface Piece {
  text: string;
  /** The rules' lines it is found in. */
  lines: string[];
  /** Lines no rule is about that have it too: only when a rule's line has no piece of its own. */
  extra: string[];
}
/** Nothing the search reads as something else, nor a sign the game may write another way ("they've"). */
const PLAIN_PIECE = /^[a-z][a-z ,-]*$/;

/** Every run of whole words of a line, between its numbers. Two words at least where it can: a Rare waystone's
 *  name is made of words this data doesn't know. */
function runs(line: string): string[] {
  const out = new Set<string>();
  for (const part of line.split(/#%?/)) {
    const words = part.trim().split(" ").filter(Boolean);
    for (let i = 0; i < words.length; i++) for (let j = i + 1; j <= words.length; j++) out.add(words.slice(i, j).join(" ").replace(/[.,]+$/, ""));
  }
  const plain = [...out].filter((run) => PLAIN_PIECE.test(run));
  const pairs = plain.filter((run) => run.includes(" "));
  // "by the" says nothing: a word of five letters at least.
  const telling = pairs.filter((run) => /[a-z]{5}/.test(run));
  return telling.length ? telling : pairs.length ? pairs : plain;
}

/** The pieces for these lines; `none`: the lines that can't be told from what every waystone shows, or not written. */
function piecesFor(lines: string[], known: Known): { pieces: Piece[]; none: string[] } {
  const texts = [...new Set([...known.others, ...lines])];
  const pieces = new Map<string, Piece>();
  const none: string[] = [];
  for (const line of lines) {
    const own = runs(line).map((text): Piece => {
      const found = texts.filter((t) => t.includes(text));
      return { text, lines: found.filter((t) => lines.includes(t)), extra: found.filter((t) => !lines.includes(t)) };
    }).filter((p) => !p.extra.some((t) => FIXED.includes(t)));
    const alone = own.filter((p) => !p.extra.length);
    // No piece of its own: the one that takes the fewest others with it, of today's first.
    const today = (p: Piece) => p.extra.filter((t) => !known.older.has(t)).length;
    const closest = [...own].sort((a, b) => today(a) - today(b) || a.extra.length - b.extra.length || a.text.length - b.text.length).slice(0, 1);
    for (const p of alone.length ? alone : closest) pieces.set(p.text, p);
    if (!own.length) none.push(line);
  }
  return { pieces: [...pieces.values()], none };
}

/** A short set of pieces for these lines: each time the one that costs least by line, then without those not needed.
 *  Unless the room is short (`tight`), words that say something come before "with" or "of". */
function cover(lines: string[], pieces: Piece[], tight: boolean): Piece[] {
  const length = (p: Piece) => p.text.length + 1 + (tight ? 0 : 4 * p.text.split(" ").filter((word) => word.length < 5).length);
  const left = new Set(lines);
  let out: Piece[] = [];
  let useful = pieces.map((piece) => ({ piece, length: length(piece) }));
  while (left.size) {
    let best: Piece | undefined, least = Infinity;
    useful = useful.filter(({ piece, length }) => {
      let n = 0;
      for (const l of piece.lines) if (left.has(l)) n++;
      if (n && length / n < least) [best, least] = [piece, length / n];
      return n > 0;
    });
    if (!best) break;
    out.push(best);
    for (const l of best.lines) left.delete(l);
  }
  for (const p of [...out]) {
    const rest = out.filter((q) => q !== p);
    if (p.lines.every((l) => !lines.includes(l) || rest.some((q) => q.lines.includes(l)))) out = rest;
  }
  return out;
}

// ---- The text ----

/** The profile's rules for waystones, in the order the text keeps them: brick, dangerous, then good. */
export function searchRules(profile: MapProfile, statsOn: boolean, data: ModData): { rules: SearchRule[]; tablets: number } {
  const known = waystoneLines(data);
  const rules: SearchRule[] = [];
  let tablets = 0;
  for (const group of ["brick", "danger", "good"] as const) {
    if (statsOn) for (const { key: stat } of STATS) {
      const marks = marksOf(profile, stat);
      if (group === "good") {
        const limits = [marks.good, marks.best].filter((n): n is number => !!n);
        if (limits.length) rules.push({ group, stat, from: Math.ceil(Math.min(...limits)) });
        continue;
      }
      const range = marks[group];
      if (range?.from == null && range?.to == null) continue;
      // In any order, as in the map check; an empty one: no limit.
      const [a, b] = [range.from ?? -Infinity, range.to ?? Infinity];
      const [from, to] = [Math.ceil(Math.min(a, b)), Math.floor(Math.max(a, b))];
      rules.push({ group, stat, ...(from > -Infinity && { from }), ...(to < Infinity && { to }) });
    }
    const mark = group === "good" ? "wanted" : group;
    for (const line of new Set((group === "good" ? profile.wanted : profile[group]) ?? [])) {
      // Marked twice: the first of brick, dangerous, wanted counts, as in the map check.
      if (markOf(profile, line) !== mark) continue;
      if (known.tablets.has(line)) tablets++;
      else rules.push({ group, line });
    }
  }
  return { rules, tablets };
}

const inRange = (value: number, r: SearchRule) => value >= (r.from ?? 0) && value <= (r.to ?? Infinity);
/** The values a stat can have, for what the rules leave of them. */
const valuesOf = (stat: WaystoneStat) => {
  const [min, max] = PLAIN[stat] ?? [0, 1000];
  return Array.from({ length: max - min + 1 }, (_, i) => min + i);
};

export function stashSearch(profile: MapProfile, statsOn: boolean, data: ModData, ticked: Record<RuleGroup, boolean> = { brick: true, danger: true, good: true }): StashSearch {
  const known = waystoneLines(data);
  const { rules, tablets } = searchRules(profile, statsOn, data);
  const used = rules.filter((r) => ticked[r.group]);
  const out: StashSearch = { text: "", rules, tooLong: [], unknown: [], refused: [], confused: [], impossible: false, tablets };

  const avoided = used.filter((r) => r.group !== "good");
  const refuses = (stat: WaystoneStat, value: number) => avoided.some((r) => r.stat === stat && inRange(value, r));
  out.refused = used.filter((r) => r.group === "good" && r.stat && valuesOf(r.stat).every((v) => !inRange(v, r) || refuses(r.stat!, v)));
  const good = used.filter((r) => r.group === "good");
  // Every waystone shows its revives: all of them refused, or no good value left, nothing can light up.
  if (valuesOf("revives").every((v) => refuses("revives", v)) || (good.length > 0 && good.length === out.refused.length)) {
    out.impossible = true;
    return out;
  }

  const lineOf = (r: SearchRule) => r.line!;
  const bad = piecesFor(avoided.filter((r) => r.line).map(lineOf), known);
  const nice = piecesFor(good.filter((r) => r.line).map(lineOf), known);
  const written = used.filter((r) => {
    if (out.refused.includes(r)) return false;
    const ok = r.stat ? statPattern(r) !== undefined : !(r.group === "good" ? nice : bad).none.includes(r.line!);
    // A stat with no value it can have: no waystone is concerned.
    if (!ok && !r.stat) out.unknown.push(r);
    return ok;
  });

  const block = (group: SearchRule[], pieces: Piece[], tight: boolean) => {
    const chosen = cover(group.filter((r) => r.line).map(lineOf), pieces, tight);
    return { chosen, parts: [...group.filter((r) => r.stat).map((r) => statPattern(r)!), ...chosen.map((p) => p.text)] };
  };
  const compose = (chosen: SearchRule[], tight: boolean) => {
    const no = block(chosen.filter((r) => r.group !== "good"), bad.pieces, tight);
    const yes = block(chosen.filter((r) => r.group === "good"), nice.pieces, tight);
    const parts = [no.parts.length ? `"!${no.parts.join("|")}"` : "", yes.parts.length ? `"${yes.parts.join("|")}"` : ""];
    // Only waystones have the good stats; a modifier, or nothing good at all, could be another item's.
    if (chosen.length && !(yes.parts.length && !yes.chosen.length)) parts.push(ONLY_WAYSTONES);
    return { text: parts.filter(Boolean).join(" "), no: no.chosen, yes: yes.chosen };
  };

  /** With words that say something when they fit, else the shorter of the two. */
  const write = (chosen: SearchRule[]) => {
    const clear = compose(chosen, false);
    if (clear.text.length <= SEARCH_LIMIT) return clear;
    const short = compose(chosen, true);
    return short.text.length < clear.text.length ? short : clear;
  };

  let kept = written;
  let result = write(kept);
  if (result.text.length > SEARCH_LIMIT) {
    // One rule after the other, the most important first; one that is too long leaves its place to the next.
    kept = [];
    for (const rule of written) if (write([...kept, rule]).text.length <= SEARCH_LIMIT) kept.push(rule);
    result = write(kept);
    // A line another rule's piece has too isn't left out.
    const caught = (r: SearchRule) => (r.group === "good" ? result.yes : result.no).some((p) => p.lines.includes(r.line!));
    out.tooLong = written.filter((r) => !kept.includes(r) && !caught(r));
  }
  out.text = result.text;
  for (const rule of kept) {
    const others = (rule.group === "good" ? result.yes : result.no).filter((p) => p.lines.includes(rule.line!)).flatMap((p) => p.extra);
    if (others.length) out.confused.push({ rule, with: [...new Set(others)], older: others.every((t) => known.older.has(t)) });
  }
  return out;
}
/** "Waystone (Tier 15)", its name on every waystone. Both words: a tablet speaks of waystones, unidentified gear can
 *  have a tier. Without the bracket, never tried in the game's search. */
const ONLY_WAYSTONES = '"waystone" "tier \\d"';
/** As the game writes a line, for the player. */
export const shownRule = (line: string, data: ModData): string => waystoneLines(data).lines.get(line) ?? line.charAt(0).toUpperCase() + line.slice(1);
