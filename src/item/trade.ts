// Price check: the item as rows you can tick (its modifiers, the totals the trade site adds up,
// its defences or weapon DPS), pre-ticked by tier, and the official trade site search they make.
// Only a link: the browser runs the search, so LazyPoe2 sends no request to the trade site itself.

import { statKey } from "./french";
import type { Defences, ParsedItem } from "./parser";
import { findBaseName, type ModData, type TradeStatIds } from "./possible-mods";
import { weaponDps } from "./weapon";
import type { SaleType } from "../settings";

export const TRADE_SITE = "https://www.pathofexile.com/trade2/search/poe2";

/** The search options (Options → Price check). */
export interface TradeOptions {
  /** Only the item's base, or any item of its kind ("Body Armour"…). */
  sameBase: boolean;
  /** Only items of this rarity (not uniques: "any"); set in the panel. */
  rarity?: SearchRarity;
  /** The rarity searched at first: none (every rarity but unique) or the item's own. */
  rarityFilter: RarityFilter;
  /** Only items needing at most this character level (levelling gear); set in the panel. */
  maxRequiredLevel?: number;
  /** Each value is searched from this share of the item's, in percent: 100 = the exact value. */
  minPercent: number;
  /** Which listings (the trade site's "status"); Instant Buyout by default. */
  saleType: SaleType;
  /** Pre-ticked: the modifiers from tier `tickTierMin` to tier `tickTier` (T1–T2 by default)… */
  tickTierMin: number;
  tickTier: number;
  /** …or, when the item has none, the modifiers in its N best tiers. */
  bestTiers: number;
  /** Prices shown in the overlay: 10 or 20 cheapest. */
  listings: number;
  /** Totals (life, resistances…), defences and DPS: ticked as such, as the modifiers in them, or both. */
  totals: TotalsMode;
  /** A unique's lines ticked at first: the rolled ones (they tell copies apart), all of them, or none. */
  uniqueTicks: UniqueTicks;
  /** Rows ticked whatever the tiers of their modifiers. */
  alwaysTick: AlwaysTick[];
  /** Rows ticked at first: as the settings above say, or all / none of them (overriding them). */
  startTicks: StartTicks;
  /** The user's account ("Name#1234"): their own listings are left out of the prices. */
  account: string;
}

export type TotalsMode = "total" | "mods" | "both";
export type SearchRarity = "any" | "normal" | "magic" | "rare";
export type RarityFilter = "none" | "item";
/** The rarity searched at first, as the options say. */
export const startRarity = (item: ParsedItem, filter: RarityFilter | undefined): SearchRarity => (filter === "item" ? itemRarity(item) : "any");
/** The rarity searched at first: the item's own. */
export const itemRarity = (item: ParsedItem): SearchRarity =>
  item.rarity === "Normal" ? "normal" : item.rarity === "Magic" ? "magic" : item.rarity === "Rare" ? "rare" : "any";
export type UniqueTicks = "rolled" | "all" | "none";
export type StartTicks = "settings" | "all" | "none";
/** Defences (Armour, Evasion, Energy Shield), resistance, life and attribute totals, Total / Physical / Elemental DPS. */
export type AlwaysTick = "defences" | "resistances" | "life" | "attributes" | "dps" | "pdps" | "edps";

/** Whether a row is one of the kinds the user always ticks. */
export function alwaysTicked(r: TradeRow, kinds: readonly AlwaysTick[]): boolean {
  if (r.group === "defence") return kinds.includes("defences");
  if (r.group === "total") {
    if (/_resistance$/.test(r.target.id)) return kinds.includes("resistances");
    if (r.target.id === "pseudo.pseudo_total_life") return kinds.includes("life");
    if (/_(?:strength|dexterity|intelligence)$/.test(r.target.id)) return kinds.includes("attributes");
    return false;
  }
  if (r.group === "weapon") return kinds.includes(r.target.id as AlwaysTick);
  return false;
}

export const DEFAULT_TRADE_OPTIONS: TradeOptions = {
  sameBase: false,
  minPercent: 100,
  saleType: "securable",
  tickTierMin: 1,
  tickTier: 2,
  listings: 10,
  totals: "both",
  uniqueTicks: "rolled",
  alwaysTick: [],
  startTicks: "settings",
  account: "",
  bestTiers: 2,
  rarityFilter: "none",
};

/** The listing types, in the trade site's order, with its names. */
export const SALE_TYPES: { id: SaleType; label: string }[] = [
  { id: "available", label: "Instant Buyout and In Person" },
  { id: "securable", label: "Instant Buyout" },
  { id: "onlineleague", label: "In Person (Online in League)" },
  { id: "online", label: "In Person (Online)" },
  { id: "any", label: "Any" },
];

/** Trade site category of each item class (the mod data's classes). */
const CATEGORIES: Record<string, string> = {
  "One Hand Sword": "weapon.onesword",
  "Two Hand Sword": "weapon.twosword",
  "One Hand Axe": "weapon.oneaxe",
  "Two Hand Axe": "weapon.twoaxe",
  "One Hand Mace": "weapon.onemace",
  "Two Hand Mace": "weapon.twomace",
  Spear: "weapon.spear",
  Claw: "weapon.claw",
  Dagger: "weapon.dagger",
  Warstaff: "weapon.warstaff",
  Flail: "weapon.flail",
  Wand: "weapon.wand",
  Staff: "weapon.staff",
  Bow: "weapon.bow",
  Crossbow: "weapon.crossbow",
  Sceptre: "weapon.sceptre",
  TrapTool: "weapon.trap",
  Talisman: "weapon.talisman",
  "Body Armour": "armour.chest",
  Helmet: "armour.helmet",
  Gloves: "armour.gloves",
  Boots: "armour.boots",
  TowerShield: "armour.shield",
  Targe: "armour.shield",
  CrestShield: "armour.shield",
  Buckler: "armour.buckler",
  Focus: "armour.focus",
  Quiver: "armour.quiver",
  Amulet: "accessory.amulet",
  Ring: "accessory.ring",
  Belt: "accessory.belt",
  Jewel: "jewel",
  LifeFlask: "flask.life",
  ManaFlask: "flask.mana",
  UtilityFlask: "flask.charm",
  Map: "map.waystone",
  TowerAugmentation: "map.tablet",
};

export type RowGroup = "weapon" | "defence" | "total" | "implicit" | "prefix" | "suffix" | "unique" | "skill" | "rune";

/** One thing the search can ask for. */
export interface TradeRow {
  key: string;
  group: RowGroup;
  /** What is shown: the modifier line as copied, or a total ("Evasion Rating", "total maximum Life"). */
  label: string;
  /** Trade filter: a stat id ("explicit.stat_…", "pseudo.…") or an equipment filter ("ev", "pdps"…). */
  /** alts: the same text's other stat ids, searched with id as one ("at least one of them"). */
  target: { kind: "stat"; id: string; alts?: string[] } | { kind: "equipment"; id: string };
  /** The item's value (negative for a "reduced" line searched as "increased"). */
  value: number;
  /** Negative as written on the item ("-13% to Cold Resistance"): searched as a minimum. */
  negative?: boolean;
  /** The tier's roll range, for a modifier from the advanced copy. */
  range?: [number, number];
  tier?: number;
  /** Totals: the rows they add up. Modifiers: the totals they are counted in. */
  parts?: string[];
  partOf?: string[];
  /** Shown next to the value, e.g. "Q20" when the value is the one at 20% quality. */
  note?: string;
  /** With "Q20": the value on the item as it is now (less quality). */
  now?: number;
  /** No value to compare ("You are Immune to Bleeding"): searched as present or not. */
  flag?: boolean;
}

/** What the user picked on a row. */
export interface RowPick {
  checked: boolean;
  min?: number;
  max?: number;
}
export type Picks = Record<string, RowPick>;

export interface TradeRows {
  rows: TradeRow[];
  /** Modifier lines the trade site doesn't know (left out). */
  unknown: string[];
  base: string;
  /** Trade category of the base, when known (searching "any item of its kind"). */
  category?: string;
  unique: boolean;
}

// --- Values ------------------------------------------------------------------------------------

const NUM = String.raw`[+-]?\d+(?:[.,]\d+)?`;
const VALUE = new RegExp(String.raw`(${NUM})(?:\((${NUM})-(${NUM})\))?`, "g");
const num = (s: string) => Number(s.replace(",", "."));

/**
 * The value the trade site compares (the average for "Adds X to Y") and the tier's roll range.
 * A minus sign counts ("-13% to Cold Resistance"), but not the dash of "1-3" after a digit.
 */
function lineValue(line: string): { value?: number; range?: [number, number] } {
  const found = [...line.matchAll(VALUE)].map((m) => {
    const afterDigit = /\d/.test(line[(m.index ?? 0) - 1] ?? "");
    return {
      v: afterDigit ? Math.abs(num(m[1])) : num(m[1]),
      lo: m[2] !== undefined ? num(m[2]) : undefined,
      hi: m[3] !== undefined ? num(m[3]) : undefined,
    };
  });
  if (!found.length) return {};
  const pick = found.length >= 2 && /\badds\b|ajoute/i.test(line) ? found.slice(0, 2) : found.slice(0, 1);
  const avg = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
  const value = avg(pick.map((f) => f.v));
  const ranged = pick.every((f) => f.lo !== undefined && f.hi !== undefined);
  const range: [number, number] | undefined = ranged ? [avg(pick.map((f) => f.lo!)), avg(pick.map((f) => f.hi!))] : undefined;
  return { value, range };
}

/** Lowest value to search: the item's, or a share of it (whole numbers unless the value is small). */
export function minimum(value: number, percent: number, negative = false): number {
  if (Math.abs(value) < 10) return Math.round(value * 100) / 100;
  // A negative roll ("-13% to Cold Resistance"): as bad or better, with the share's margin below.
  if (negative) return percent >= 100 ? Math.trunc(value) : Math.floor(value * (2 - percent / 100));
  // Whole numbers from 10 up (83.22 DPS → 83), toward zero so the item itself still matches.
  if (percent >= 100) return Math.trunc(value);
  return Math.floor(value * (percent / 100));
}

const round = (n: number) => Math.round(n * 100) / 100;

// --- Rows ------------------------------------------------------------------------------------

interface StatLine {
  key: string;
  line: string;
  english: string;
  group: RowGroup;
  id?: string;
  alts?: string[];
  value: number;
  flag: boolean;
  range?: [number, number];
  tier?: number;
  /** A "reduced" line searched as a negative "increased". */
  reduced?: boolean;
}

function statId(english: string, kind: "explicit" | "implicit" | "rune", local: boolean, data: ModData): { id?: string; sign: number; alts?: string[] } {
  const trade = data.trade ?? {};
  let ids: TradeStatIds | undefined = trade[english];
  let sign = 1;
  if (!ids) {
    // The trade site lists "#% increased X" only: a "reduced" line is a negative "increased".
    const opposite = english.replace(/\breduced\b/, "increased").replace(/\bless\b/, "more");
    if (opposite !== english && trade[opposite]) {
      ids = trade[opposite];
      sign = -1;
    }
  }
  // "Grants Skill: Level # X": the skill's own filter. Runes: the explicit stat, as an augment.
  if (ids?.s) return { id: ids.s, sign };
  if (kind === "rune") {
    // A rune's local stat has the same number as the explicit one ("rune.stat_210067635").
    const rune = (local && ids?.el) || ids?.e;
    return { id: rune && !rune.includes(".") ? `rune.stat_${rune}` : undefined, sign };
  }
  const short = kind === "explicit" ? (local && ids?.el) || ids?.e : (local && ids?.il) || ids?.i;
  // The same text with other ids: any of them may be the item's, so all are searched.
  const alts = kind === "explicit" && short === ids?.e && ids?.ex?.length ? ids.ex.map((x) => `explicit.stat_${x}`) : undefined;
  return { id: short ? (short.includes(".") ? short : `${kind}.stat_${short}`) : undefined, sign, ...(alts ? { alts } : {}) };
}

const DEFENCES: { key: keyof Defences; filter: string; label: string; word: RegExp }[] = [
  { key: "armour", filter: "ar", label: "Armour", word: /\barmour\b/ },
  { key: "evasion", filter: "ev", label: "Evasion Rating", word: /\bevasion\b/ },
  { key: "energyShield", filter: "es", label: "Energy Shield", word: /\benergy shield\b/ },
];

const ELEMENTS = ["fire", "cold", "lightning"] as const;
const ATTRIBUTES = ["strength", "dexterity", "intelligence"] as const;

/** A base the trade site knows in a magic item's name line ("Prospero's Coin - Kelari's Malediction"). */
function tradeBaseName(nameLine: string, data: ModData): string | undefined {
  let best: string | undefined;
  for (const b of data.tradeBases ?? []) if (nameLine.includes(b) && (!best || b.length > best.length)) best = b;
  return best;
}

/** The pseudo totals (trade site) an English stat key counts in, with how much of its value. */
function pseudoTargets(english: string, local: boolean): { id: string; label: string; times?: number }[] {
  const out: { id: string; label: string; times?: number }[] = [];
  if (/^# to maximum life$/.test(english)) out.push({ id: "pseudo.pseudo_total_life", label: "total maximum Life" });
  if (/^# to maximum mana$/.test(english)) out.push({ id: "pseudo.pseudo_total_mana", label: "total maximum Mana" });
  if (!local && /^# to maximum energy shield$/.test(english))
    out.push({ id: "pseudo.pseudo_total_energy_shield", label: "total maximum Energy Shield" });
  if (/^#% to (?:all )?.*resistances?$/.test(english) && !/maximum/.test(english)) {
    const all = /all elemental resistances/.test(english);
    for (const e of ELEMENTS) {
      if (all || new RegExp(`\\b${e}\\b`).test(english))
        out.push({ id: `pseudo.pseudo_total_${e}_resistance`, label: `total to ${e[0].toUpperCase()}${e.slice(1)} Resistance` });
    }
    if (/\bchaos\b/.test(english)) out.push({ id: "pseudo.pseudo_total_chaos_resistance", label: "total to Chaos Resistance" });
  }
  if (/^# to (?:all attributes|strength|dexterity|intelligence)/.test(english)) {
    const all = /all attributes/.test(english);
    for (const a of ATTRIBUTES) {
      if (all || new RegExp(`\\b${a}\\b`).test(english))
        out.push({ id: `pseudo.pseudo_total_${a}`, label: `total to ${a[0].toUpperCase()}${a.slice(1)}` });
    }
    // The trade site counts 2 Life per Strength in the total Life, 2 Mana per Intelligence in the
    // total Mana (checked against its searches, December 2026).
    if (all || /\bstrength\b/.test(english)) out.push({ id: "pseudo.pseudo_total_life", label: "total maximum Life", times: 2 });
    if (all || /\bintelligence\b/.test(english)) out.push({ id: "pseudo.pseudo_total_mana", label: "total maximum Mana", times: 2 });
  }
  return out;
}

/** The item as rows to tick, nothing ticked yet (see `preTick`). */
export function tradeRows(item: ParsedItem, data: ModData): TradeRows {
  const base = findBaseName(item, data) ?? tradeBaseName(item.baseType, data) ?? item.baseType;
  const tags = data.bases[base]?.tags ?? [];
  const isArmour = tags.includes("armour");
  const isWeapon = tags.includes("weapon");
  // Local stats are the item's own (the trade site's "(Local)" ones, checked against its list,
  // December 2026): a weapon's accuracy and attack speed, an armour's defences, a shield's
  // block. Elsewhere they're global: attack speed or accuracy on gloves, armour on a weapon.
  const localStat = (english: string) =>
    (isWeapon && /\b(accuracy rating|attack speed|culling strike)\b/.test(english)) ||
    (isArmour && /\b(armour|evasion rating|energy shield)\b/.test(english)) ||
    (tags.includes("shield") && /\bblock chance\b/.test(english));
  const unique = item.rarity === "Unique";
  const unknown: string[] = [];

  // Every stat line; the same stat on several modifiers (a hybrid and a pure one) is one row.
  const lines: StatLine[] = [];
  item.mods.forEach((mod, m) => {
    const group: RowGroup | undefined =
      mod.kind === "implicit" ? "implicit" : mod.kind === "prefix" || mod.kind === "suffix" || mod.kind === "unique" ? mod.kind : undefined;
    if (!group) return;
    mod.lines.forEach((line, l) => {
      // "(implicit)", "(rune)"…, and " — Unscalable Value" (a unique's fixed line): added by the game.
      const bare = line
        .replace(/\s*[—–-]\s*(?:Unscalable Value|Valeur non modulable)$/i, "")
        .replace(/\s*\((?:implicit|implicite|rune|enchant|crafted|fractured|desecrated|augmented)\)$/i, "");
      const english = data.fr?.toEnglish[statKey(bare)] ?? statKey(bare);
      const { id, sign, alts } = statId(english, group === "implicit" ? "implicit" : "explicit", localStat(english), data);
      const { value, range } = lineValue(line);
      if (!id) unknown.push(line);
      const same = id ? lines.find((x) => x.id === id && x.group === group) : undefined;
      if (same && value !== undefined) {
        same.value = round(same.value + value * sign);
        same.line += ` + ${line}`;
        same.range = same.range && range ? [same.range[0] + range[0], same.range[1] + range[1]] : undefined;
        same.tier = Math.min(same.tier ?? 99, mod.tier ?? 99);
        return;
      }
      lines.push({ key: `m${m}l${l}`, line, english, group, id, alts, value: (value ?? 0) * sign, flag: value === undefined, range, tier: mod.tier, reduced: sign < 0 });
    });
  });

  // Granted skills (their level) and socketed runes: shown with the modifiers, searched if ticked.
  const extra = (group: "skill" | "rune", list: string[] | undefined, kind: "explicit" | "rune") =>
    (list ?? []).forEach((line, l) => {
      const english = data.fr?.toEnglish[statKey(line)] ?? statKey(line);
      const { id, sign } = statId(english, kind, localStat(english), data);
      const { value } = lineValue(line);
      if (!id) return unknown.push(line);
      lines.push({ key: `${group}${l}`, line, english, group, id, value: (value ?? 0) * sign, flag: value === undefined });
    });
  extra("skill", item.grantedSkills, "explicit");
  extra("rune", item.runes, "rune");

  const rows: TradeRow[] = [];
  const modRows: TradeRow[] = lines
    .filter((x) => x.id)
    .map((x) => ({
      key: x.key,
      group: x.group,
      label: x.line,
      target: { kind: "stat", id: x.id!, ...(x.alts ? { alts: x.alts } : {}) },
      value: x.value,
      range: x.range,
      tier: x.tier,
      flag: x.flag || undefined,
      negative: (x.value < 0 && !x.reduced) || undefined,
    }));
  const linkTo = (total: TradeRow, parts: StatLine[]) => {
    total.parts = parts.map((p) => p.key);
    for (const p of parts) {
      const row = modRows.find((r) => r.key === p.key);
      if (row) row.partOf = [...(row.partOf ?? []), total.key];
    }
  };

  // Weapon: DPS (physical at 20% quality), from the damage and attack speed modifiers.
  const dps = isWeapon ? weaponDps(item) : undefined;
  if (dps) {
    const dmg = (re: RegExp) => lines.filter((x) => x.group !== "implicit" && x.id && re.test(x.english));
    const speed = dmg(/^#% increased attack speed$/);
    const physical = [...dmg(/^(?:#% increased physical damage|adds # to # physical damage)$/), ...speed];
    const elemental = [...dmg(/^adds # to # (?:fire|cold|lightning) damage$/), ...speed];
    const q20 = dps.physicalAtQ20 !== undefined;
    const add = (id: string, label: string, value: number, parts: StatLine[], now?: number) => {
      if (value <= 0) return;
      const row: TradeRow = { key: `w-${id}`, group: "weapon", label, target: { kind: "equipment", id }, value: round(value) };
      if (now !== undefined) Object.assign(row, { note: "Q20", now: round(now) });
      linkTo(row, parts);
      rows.push(row);
    };
    add("pdps", "Physical DPS", dps.physicalAtQ20 ?? dps.physical, physical, q20 ? dps.physical : undefined);
    add("edps", "Elemental DPS", dps.elemental, elemental);
    add("dps", "Total DPS", dps.total - dps.physical + (dps.physicalAtQ20 ?? dps.physical), [...new Set([...physical, ...elemental])], q20 ? dps.total : undefined);
  }

  // Armour pieces: the defence values (at 20% quality, as the trade site counts them), from the
  // item's local defence modifiers.
  if (isArmour && item.defences) {
    const quality = item.quality ?? 0;
    const canQuality = quality < 20 && !item.corrupted && !item.mirrored && !item.sanctified;
    for (const d of DEFENCES) {
      const shown = item.defences[d.key];
      if (!shown) continue;
      const parts = lines.filter((x) => x.group !== "implicit" && x.id && d.word.test(x.english) && !/^#% to/.test(x.english));
      // Quality is its own multiplier in PoE2, not added to the local "increased" (checked
      // against the trade site's ar / ev / es, December 2026).
      const value = canQuality ? (shown * 120) / (100 + quality) : shown;
      const row: TradeRow = {
        key: `d-${d.filter}`,
        group: "defence",
        label: d.label,
        target: { kind: "equipment", id: d.filter },
        value: Math.round(value),
        ...(canQuality ? { note: "Q20", now: Math.round(shown) } : {}),
      };
      linkTo(row, parts);
      rows.push(row);
    }
  }

  // Totals the trade site adds up (life, resistances, attributes…), implicits included.
  const totals = new Map<string, { label: string; parts: StatLine[]; value: number; direct?: boolean }>();
  for (const x of lines) {
    if (!x.id) continue;
    const isLocalDefence = isArmour && DEFENCES.some((d) => d.word.test(x.english)) && !/^#% to/.test(x.english);
    for (const p of pseudoTargets(x.english, isLocalDefence)) {
      const t = totals.get(p.id) ?? { label: p.label, parts: [], value: 0 };
      t.parts.push(x);
      t.value += x.value * (p.times ?? 1);
      if (!p.times) t.direct = true;
      totals.set(p.id, t);
    }
  }
  // Life or Mana from attributes alone: no total row, the item has no Life or Mana of its own.
  for (const [id, t] of totals) if (!t.direct) totals.delete(id);
  // Two elements or more: one "total Elemental Resistance" row instead of one per element.
  const elementIds = ELEMENTS.map((e) => `pseudo.pseudo_total_${e}_resistance`).filter((id) => totals.has(id));
  if (elementIds.length >= 2) {
    const parts = [...new Set(elementIds.flatMap((id) => totals.get(id)!.parts))];
    const value = elementIds.reduce((a, id) => a + totals.get(id)!.value, 0);
    elementIds.forEach((id) => totals.delete(id));
    totals.set("pseudo.pseudo_total_elemental_resistance", { label: "total Elemental Resistance", parts, value });
  }
  for (const [id, t] of totals) {
    const row: TradeRow = { key: `t-${id}`, group: "total", label: t.label, target: { kind: "stat", id }, value: round(t.value) };
    linkTo(row, t.parts);
    rows.push(row);
  }

  rows.push(...modRows);
  return { rows, unknown, base, category: CATEGORIES[data.bases[base]?.itemClass ?? ""], unique };
}

// --- Picks ------------------------------------------------------------------------------------

export type Preset = "similar" | "exact" | "base";

const isMod = (r: TradeRow) => r.group === "prefix" || r.group === "suffix";

/** The tiers ticked by "similar": T`tickTierMin` to T`tickTier`, or the item's `bestTiers` best tiers when it has none of those. */
export function tickedTiers(rows: TradeRow[], options: TradeOptions): Set<number> {
  const tiers = [...new Set(rows.filter(isMod).map((r) => r.tier).filter((t): t is number => !!t))].sort((a, b) => a - b);
  const min = Math.min(options.tickTierMin ?? 1, options.tickTier);
  const good = tiers.filter((t) => t >= min && t <= options.tickTier);
  return new Set(good.length ? good : tiers.slice(0, Math.max(0, options.bestTiers)));
}

/** The picks of a preset: similar (by tier, values a bit lowered), exact (all, exact values) or base only. */
export function presetPicks(found: TradeRows, preset: Preset, options: TradeOptions): Picks {
  const picks: Picks = {};
  const percent = preset === "exact" ? 100 : Math.min(100, Math.max(1, options.minPercent));
  const tiers = tickedTiers(found.rows, options);
  const wanted = (r: TradeRow) => (preset === "exact" ? true : r.tier !== undefined && tiers.has(r.tier));
  const totals = options.totals ?? "total";
  /** A modifier is ticked itself when it counts in nothing, or when the user wants the modifiers too. */
  const ownRow = (r: TradeRow) => !r.partOf?.length || totals !== "total";
  const byKey = new Map(found.rows.map((r) => [r.key, r]));
  /** A total, a defence or a DPS: ticked when one of its modifiers is, unless the user searches the modifiers alone. */
  const totalTicked = (r: TradeRow, partTicked: (part: TradeRow) => boolean) =>
    totals !== "mods" && !!r.parts?.some((k) => {
      const part = byKey.get(k);
      return !!part && partTicked(part);
    });
  for (const r of found.rows) {
    let checked = false;
    if (preset !== "base" && found.unique) {
      // A unique: its name fixes the item, so the lines whose value was rolled are what tell copies apart.
      // Granted skills and runes stay unticked (runes can be swapped).
      const ticks = preset === "exact" ? "all" : (options.uniqueTicks ?? "rolled");
      // Its implicits too: a unique's implicit can be rolled ("Has 1(1-2) Charm Slot").
      const line = (x: TradeRow) =>
        (x.group === "unique" || x.group === "implicit") &&
        (ticks === "all" || (ticks === "rolled" && !!x.range && x.range[0] !== x.range[1]));
      // Totals, defences and DPS follow the same option as on other items.
      checked = r.parts ? totalTicked(r, line) : line(r) && ownRow(r);
    } else if (preset !== "base") {
      if (r.parts) {
        checked = totalTicked(r, (part) => isMod(part) && wanted(part));
      } else if (isMod(r)) {
        checked = ownRow(r) && wanted(r);
      } else if (r.group === "implicit") {
        // With any base of its kind, the implicit tells items apart (Immune to Bleeding…).
        checked = ownRow(r) && !options.sameBase;
      }
    }
    if (preset !== "base") {
      if (alwaysTicked(r, options.alwaysTick ?? [])) checked = true;
      // "All" or "none" overrides every other setting (Similar and Exact; Base only stays the base).
      if (options.startTicks === "all") checked = true;
      if (options.startTicks === "none") checked = false;
    }
    if (r.flag) {
      picks[r.key] = { checked };
      continue;
    }
    const min = minimum(r.value, percent, r.negative);
    picks[r.key] = min < 0 && !r.negative ? { checked, max: min } : { checked, min };
  }
  return picks;
}

// --- Search ------------------------------------------------------------------------------------

/** The trade site search for the ticked rows. */
export function tradeQuery(found: TradeRows, picks: Picks, options: TradeOptions, item: ParsedItem): object {
  const filters: object[] = [];
  const either: object[] = [];
  const equipment: Record<string, { min?: number; max?: number }> = {};
  for (const r of found.rows) {
    const p = picks[r.key];
    if (!p?.checked) continue;
    const value: { min?: number; max?: number } = {};
    if (p.min !== undefined && Number.isFinite(p.min)) value.min = p.min;
    if (p.max !== undefined && Number.isFinite(p.max)) value.max = p.max;
    if (r.target.kind === "equipment") equipment[r.target.id] = value;
    else if (r.target.alts)
      either.push({ type: "count", value: { min: 1 }, filters: [r.target.id, ...r.target.alts].map((id) => ({ id, value, disabled: false })) });
    else filters.push({ id: r.target.id, value, disabled: false });
  }
  const byCategory = !found.unique && !options.sameBase && !!found.category;
  const rarity = found.unique ? "unique" : options.rarity && options.rarity !== "any" ? options.rarity : "nonunique";
  const typeFilters: Record<string, unknown> = { rarity: { option: rarity } };
  if (byCategory) typeFilters.category = { option: found.category };
  const status = SALE_TYPES.some((s) => s.id === options.saleType) ? options.saleType : DEFAULT_TRADE_OPTIONS.saleType;
  const query: Record<string, unknown> = {
    status: { option: status },
    stats: [{ type: "and", filters }, ...either],
    filters: {
      type_filters: { filters: typeFilters },
      // Corruption changes what an item can still become: search the same state.
      misc_filters: { filters: { corrupted: { option: item.corrupted ? "true" : "false" } } },
      ...(options.maxRequiredLevel ? { req_filters: { filters: { lvl: { max: options.maxRequiredLevel } } } } : {}),
      ...(Object.keys(equipment).length ? { equipment_filters: { filters: equipment } } : {}),
    },
  };
  if (!byCategory) query.type = found.base;
  if (found.unique && item.name) query.name = item.name;
  return { query, sort: { price: "asc" } };
}

/** The search with the "similar" preset (Alt + F before the panel, tests). */
export function tradeSearch(item: ParsedItem, data: ModData, options: Partial<TradeOptions> = {}): { query: object; found: TradeRows } {
  const opts = { ...DEFAULT_TRADE_OPTIONS, ...options };
  opts.rarity ??= startRarity(item, opts.rarityFilter);
  const found = tradeRows(item, data);
  return { query: tradeQuery(found, presetPicks(found, "similar", opts), opts, item), found };
}

/** Address opening a search on the official trade site, for a league ("Standard"…). */
export function tradeUrl(query: object, league: string): string {
  return `${TRADE_SITE}/${encodeURIComponent(league)}?q=${encodeURIComponent(JSON.stringify(query))}`;
}
