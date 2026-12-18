// Item check: the user's rules on modifier tiers, by build profile. A rule on a modifier
// ("+# to maximum Life") colours its tier: a tier range for green (good), orange (fair) and red
// (low), each optional ("red T8–T9, green T1 only"), or every tier when the mark has no range; a
// tier in no range is not coloured.
// Rules are global, global with exceptions by item type, or by item type only (the user's choice).

import { classLabel } from "./french";
import { t } from "../i18n";
import { canSpawn, findBaseName, type ModData, type ModDef } from "./possible-mods";
import type { ParsedItem } from "./parser";

export type RuleMode = "global" | "exceptions" | "perType";

export interface ItemRule {
  /**
   * The modifier, by its English text with "#" for numbers ("# to accuracy rating"): mods with
   * the same text are one rule (a weapon's local accuracy and the gloves' global one).
   */
  type: string;
  /** Item type as the game names it ("Helmets"…), or "" for every item. */
  itemClass: string;
  /** Tier ranges [from, to], each optional. */
  good?: TierRange | null;
  fair?: TierRange | null;
  low?: TierRange | null;
  /** Gear score: points of the best tier (T1); each lower tier gets 10% of it less. */
  score?: number | null;
  /** Points typed for some tiers (index 0 = T1), over the automatic ones. */
  scores?: (number | null)[] | null;
}

/** [from, to], or [] for every tier. */
export type TierRange = [number, number] | [];
/** A rule's ranges, without what it applies to. */
export type RuleRanges = Pick<ItemRule, "good" | "fair" | "low" | "score" | "scores">;
export const GRADES: Grade[] = ["low", "fair", "good"];

export interface ItemRules {
  mode: RuleMode;
  rules: ItemRule[];
}

export type Grade = "good" | "fair" | "low";

export const NO_RULES: ItemRules = { mode: "global", rules: [] };

/** The rule that applies to a family on an item type, as the mode says. */
export function ruleFor(rules: ItemRules | undefined, type: string, itemClass: string): ItemRule | undefined {
  if (!rules) return undefined;
  const global = rules.rules.find((r) => r.type === type && r.itemClass === "");
  const own = rules.rules.find((r) => r.type === type && r.itemClass === itemClass);
  if (rules.mode === "global") return global;
  if (rules.mode === "perType") return own;
  return own ?? global;
}

/** Where a rule set from an item goes: the item type in "by type" mode, every item otherwise. */
export function defaultScope(mode: RuleMode, itemClass: string): string {
  return mode === "perType" ? itemClass : "";
}

export function gradeOf(rule: ItemRule | undefined, tier: number | undefined): Grade | undefined {
  if (!rule || !tier) return undefined;
  const has = (r: TierRange | null | undefined) => !!r && (r.length < 2 || (tier >= Math.min(...r) && tier <= Math.max(...r)));
  if (has(rule.good)) return "good";
  if (has(rule.fair)) return "fair";
  if (has(rule.low)) return "low";
  return undefined;
}

/** Automatic points of a tier: T1's points, 10% of them less for each tier below (never under 0). */
export function autoScore(score: number, tier: number): number {
  return Math.round(Math.max(0, score * (1 - 0.1 * (tier - 1))) * 10) / 10;
}

/** A tier's gear score by the rule: typed for that tier, else from T1's points (undefined: none). */
/** T1's points of a modifier without its own: 100, then 90, 80… down the tiers. */
export const DEFAULT_T1_POINTS = 100;

/**
 * A tier's gear score: typed for that tier, else from T1's points (the rule's, or 100 by default,
 * so every modifier counts from the start).
 */
export function tierScore(rule: ItemRule | undefined, tier: number | undefined): number | undefined {
  if (!tier) return undefined;
  const typed = rule?.scores?.[tier - 1];
  if (typeof typed === "number") return typed;
  return autoScore(typeof rule?.score === "number" ? rule.score : DEFAULT_T1_POINTS, tier);
}

/** Whether any rule gives points (the score is shown only then). */
/** Whether the score can be shown: every modifier has points (100 for T1 by default). */
export const hasScores = (rules: ItemRules | undefined) => !!rules;

/** The verdict of a score: the highest level it reaches ("Good gear"), and its rank (0 = lowest). */
/** A verdict's colour: its own, else red, orange or green by its place among the levels. */
export function verdictColor(v: { rank: number; of: number; color?: string }): string {
  if (v.color) return v.color;
  return ["#ff8a8a", "#f0a65a", "#8fd6a8"][Math.round((v.rank / Math.max(1, v.of - 1)) * 2)];
}

/** How a verdict's listings look: its own choice, else the best highlighted and the worst dimmed. */
export function listingLook(v: { rank: number; of: number; listing?: string }): "highlight" | "normal" | "dim" {
  if (v.listing === "highlight" || v.listing === "normal" || v.listing === "dim") return v.listing;
  if (v.of < 2) return "normal";
  return v.rank === v.of - 1 ? "highlight" : v.rank === 0 ? "dim" : "normal";
}

export function verdict(
  score: number,
  levels: { min: number | null; max?: number | null; label: string; color?: string; listing?: string }[],
): { label: string; rank: number; of: number; color: string; listing: "highlight" | "normal" | "dim" } | undefined {
  const named = levels.filter((l) => l.label.trim());
  // The levels whose range holds the score; on a shared bound (20 to 40, 40 and up), the higher one.
  let found: { label: string; rank: number; of: number; min: number; color?: string; listing?: string } | undefined;
  named.forEach((l, i) => {
    const min = l.min ?? -Infinity;
    if (score < min || (l.max != null && score > l.max)) return;
    if (!found || min >= found.min) found = { label: l.label, rank: i, of: named.length, min, color: l.color, listing: l.listing };
  });
  return found && { label: found.label, rank: found.rank, of: found.of, color: verdictColor(found), listing: listingLook(found) };
}

/** "all tiers", "T1", "T8–T9". */
export const rangeLabel = (r: TierRange) =>
  r.length < 2 ? t("all tiers") : r[0] === r[1] ? `T${r[0]}` : `T${Math.min(...r)}–T${Math.max(...r)}`;

/**
 * The rules with this one set (same modifier and item type replaced), or removed when `ranges` is
 * null or has no range left.
 */
export function withRule(rules: ItemRules, type: string, itemClass: string, ranges: RuleRanges | null): ItemRules {
  const others = rules.rules.filter((r) => !(r.type === type && r.itemClass === itemClass));
  const clean = (r: TierRange | null | undefined): TierRange | undefined => {
    if (!r) return undefined;
    if (r.length < 2) return [];
    const [a, b] = r.map((n) => Math.max(1, Math.round(n)));
    return [Math.min(a, b), Math.max(a, b)];
  };
  const rule: ItemRule = { type, itemClass };
  for (const g of GRADES) {
    const r = clean(ranges?.[g]);
    if (r) rule[g] = r;
  }
  const points = (n: number | null | undefined) => (typeof n === "number" && Number.isFinite(n) ? n : null);
  if (points(ranges?.score) !== null) rule.score = points(ranges?.score);
  const scores = (ranges?.scores ?? []).map(points);
  while (scores.length && scores[scores.length - 1] === null) scores.pop();
  if (scores.length) rule.scores = scores;
  if (!GRADES.some((g) => rule[g]) && rule.score == null && !rule.scores) return { ...rules, rules: others };
  return { ...rules, rules: [...others, rule] };
}

/** A modifier's rule key: its English text, lowercased, numbers as "#", lines joined by " / ". */
export function ruleKey(text: string): string {
  return displayText(text).toLowerCase();
}
const displayText = (text: string) => text.replace(/[+-]?\(?\d+(?:\.\d+)?(?:-\d+(?:\.\d+)?)?\)?/g, "#").replace(/\n/g, " / ");

/** The rule key of each of the item's modifiers, when its name is known (advanced copy). */
export function modTypes(item: ParsedItem, data: ModData): (string | undefined)[] {
  const baseName = findBaseName(item, data);
  const base = baseName ? data.bases[baseName] : undefined;
  const pool = base ? data.mods.filter((d) => canSpawn(d, base)) : data.mods;
  return item.mods.map((mod) => {
    if (mod.kind !== "prefix" && mod.kind !== "suffix") return undefined;
    const def = pool.find((d) => d.kind === mod.kind && d.name === mod.name) ?? data.desecrated.find((d) => d.kind === mod.kind && d.name === mod.name);
    return def ? ruleKey(def.text) : undefined;
  });
}

/** Each modifier's points on this item, by the profile's rules (undefined: no points), and their sum. */
export function itemScore(item: ParsedItem, data: ModData, rules: ItemRules | undefined): { total: number; parts: (number | undefined)[] } {
  const types = modTypes(item, data);
  const parts = item.mods.map((mod, i) => {
    const type = types[i];
    return type ? tierScore(ruleFor(rules, type, item.itemClass), mod.tier) : undefined;
  });
  return { total: Math.round(parts.reduce<number>((a, b) => a + (b ?? 0), 0) * 10) / 10, parts };
}

type ListingSections = { kind: string; lines: { text: string; tier?: string }[] }[];

/**
 * Each line's points on a trade listing (same shape as its sections; undefined: none). The rule
 * comes from the line's text (numbers as "#"), the tier from the trade site ("P6", "S3"). A hybrid
 * modifier's two lines are tried together too.
 */
export function listingLinePoints(sections: ListingSections, itemClass: string, rules: ItemRules | undefined): (number | undefined)[][] {
  return sections.map((s) => {
    if (s.kind !== "explicit" && s.kind !== "fractured" && s.kind !== "desecrated") return s.lines.map(() => undefined);
    return s.lines.map((line, i) => {
      const tier = Number(/\d+/.exec(line.tier ?? "")?.[0]);
      if (!tier) return undefined;
      const next = s.lines[i + 1];
      const keys = [ruleKey(line.text), ...(next && !next.tier ? [ruleKey(`${line.text}\n${next.text}`)] : [])];
      for (const key of keys) {
        const points = tierScore(ruleFor(rules, key, itemClass), tier);
        if (points !== undefined) return points;
      }
      return undefined;
    });
  });
}

/** A trade listing's score: its lines' points added up (0 when none has points; undefined: no rule has points). */
export function listingScore(sections: ListingSections, itemClass: string, rules: ItemRules | undefined): number | undefined {
  if (!hasScores(rules)) return undefined;
  const total = listingLinePoints(sections, itemClass, rules)
    .flat()
    .reduce<number>((a, b) => a + (b ?? 0), 0);
  return Math.round(total * 10) / 10;
}

/** The colours of the tier marks (★ good, ⚠ fair, ⛔ low). */
export const GRADE_COLOURS = { good: "#8fd6a8", fair: "#f0a65a", low: "#ff7a6b" } as const;

/** The most frequent tier mark's colour (a tie goes to the worse mark; undefined: no mark). */
export function gradeColourOf(grades: (Grade | undefined)[]): string | undefined {
  const count = (g: Grade) => grades.filter((x) => x === g).length;
  let best: Grade | undefined;
  for (const g of ["low", "fair", "good"] as const) {
    if (count(g) && (!best || count(g) > count(best))) best = g;
  }
  return best && GRADE_COLOURS[best];
}

/**
 * An item's gear score with its verdict (undefined: not scored, as a unique or an item without
 * known tiers), as the item view shows it.
 */
/** Unique items, in the lists of item types left out of the gear score. */
export const UNIQUE_TYPE = "Unique";

/** Item types left out by default: uniques (hard to scale), charms and flasks (always looking bad). */
export const DEFAULT_SKIP = [UNIQUE_TYPE, "Charms", "Life Flasks", "Mana Flasks", "Coins", "Tablets"];

/** Whether this item's type is left out (undefined list: the default one). */
export function scoreSkipped(item: { itemClass: string; rarity: string }, skip: string[] | undefined): boolean {
  // The game may name a type in the singular ("Coin"; the list says "Coins").
  const cls = item.itemClass;
  return (skip ?? DEFAULT_SKIP).some((s) => (s === UNIQUE_TYPE ? item.rarity === "Unique" : s === cls || s === `${cls}s`));
}

/** Every item type that can have a gear score, for the options (equipment, jewels, flasks, charms). */
export function scoreTypes(data: ModData): string[] {
  const domains = new Set(["item", "flask", "misc"]);
  // Coins (Prospero's Coin) and Tablets aren't in the mod data's bases: added by hand.
  const types = Object.values(data.bases).filter((b) => domains.has(b.domain)).map((b) => classLabel(b.itemClass));
  return [...new Set([...types, "Coins", "Tablets"])].sort();
}

export function itemVerdict(
  item: ParsedItem,
  data: ModData,
  rules: ItemRules | undefined,
  levels: { min: number | null; max?: number | null; label: string; color?: string; listing?: string }[],
) {
  if (!rules) return undefined;
  const result = itemScore(item, data, rules);
  if (!result.parts.some((p) => p !== undefined)) return undefined;
  return { total: result.total, verdict: verdict(result.total, levels) };
}

/** Each modifier's grade on this item, by the profile's rules (undefined: no rule, or no tier). */
export function itemGrades(item: ParsedItem, data: ModData, rules: ItemRules | undefined): (Grade | undefined)[] {
  const types = modTypes(item, data);
  return item.mods.map((mod, i) => {
    const type = types[i];
    return type ? gradeOf(ruleFor(rules, type, item.itemClass), mod.tier) : undefined;
  });
}

export interface RuleFamily {
  /** The rule key (see `ruleKey`). */
  type: string;
  kind: "prefix" | "suffix";
  /** The best tier's text, numbers as "#". */
  text: string;
  /** Highest tier number (worst) on the item types it rolls on. */
  tiers: number;
  /** Item types it rolls on ("Helmets"…). */
  classes: string[];
}

let familiesCache: { data: ModData; list: RuleFamily[] } | undefined;

/** Every equipment modifier family, with the item types it rolls on (for the options' list). */
export function ruleFamilies(data: ModData): RuleFamily[] {
  if (familiesCache?.data === data) return familiesCache.list;
  const bases = Object.values(data.bases).filter((b) => b.domain === "item");
  // One entry per text: same-text families (local and global accuracy…) are one rule.
  const byKey = new Map<string, { defs: ModDef[]; classes: Set<string> }>();
  for (const mod of data.mods) {
    if (mod.domain !== "item" || (mod.kind !== "prefix" && mod.kind !== "suffix")) continue;
    const classes = new Set(bases.filter((b) => canSpawn(mod, b)).map((b) => classLabel(b.itemClass)));
    if (!classes.size) continue;
    const key = ruleKey(mod.text);
    const entry = byKey.get(key) ?? { defs: [], classes: new Set<string>() };
    entry.defs.push(mod);
    classes.forEach((c) => entry.classes.add(c));
    byKey.set(key, entry);
  }
  const list = [...byKey.entries()].map(([key, { defs, classes }]) => {
    const best = [...defs].sort((a, b) => b.level - a.level)[0];
    // Tiers on one item type (one family there): the most any item type has.
    const counts = [...classes].map((c) => {
      const here = defs.filter((d) => bases.some((b) => classLabel(b.itemClass) === c && canSpawn(d, b)));
      return Math.max(...[...new Set(here.map((d) => d.type))].map((type) => here.filter((d) => d.type === type).length));
    });
    return {
      type: key,
      kind: best.kind as "prefix" | "suffix",
      text: displayText(best.text),
      tiers: Math.max(...counts),
      classes: [...classes].sort(),
    };
  });
  list.sort((a, b) => a.text.localeCompare(b.text));
  familiesCache = { data, list };
  return list;
}

/** Every equipment item type ("Body Armours", "Helmets"…). */
export function ruleClasses(data: ModData): string[] {
  return [...new Set(Object.values(data.bases).filter((b) => b.domain === "item").map((b) => classLabel(b.itemClass)))].sort();
}
