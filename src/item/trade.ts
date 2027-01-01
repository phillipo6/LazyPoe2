// Price check: the item as rows you can tick (its modifiers, the totals the trade site adds up,
// its defences or weapon DPS), pre-ticked by tier, and the official trade site search they make.
// Here only the search is built: TradePanel.vue sends it (trade_search), or opens it in the browser.

import skillsEs from "../data/granted-skills-es.json";
import skillsFr from "../data/granted-skills-fr.json";
import tradeData from "../data/trade-data.json";
import { classLabel, englishOrder, knownStat, otherStats, statKey } from "./french";
import { bareLine, everyWord, WAYSTONE_STATS } from "./game-words";
import { readInstilled } from "./instilling";
import { grantedSkill, isDesecrated, type Defences, type ParsedItem } from "./parser";
import { findBaseName, isRelic, type ModData, type TradeStatIds } from "./possible-mods";
import { ELEMENTS, weaponDps, type Element, type Range } from "./weapon";
import type { SaleType } from "../settings";
import { gemQuery } from "./gem-trade";
import type { PossibleUnique } from "./possible-uniques";
import { isCraftingBase, normalQuality, normalSockets } from "./exceptional";
import { everyKind, itemKinds, remarkedKeys, siteKeys } from "./site-remarks";

export const TRADE_SITE = "https://www.pathofexile.com/trade2/search/poe2";

/** The search options (Options → Price check). */
export interface TradeOptions {
  /** Only the item's base, or any item of its kind ("Body Armour"…). */
  sameBase: boolean;
  /** Only items of this rarity (not uniques: "any"); set in the panel. */
  rarity?: SearchRarity;
  /** Corrupted, Mirrored…: with, without, or either; set in the panel (see startStates). */
  states?: ItemStates;
  /** The rarity searched at first: see RarityFilter. */
  rarityFilter: RarityFilter;
  /** Only items needing at most this character level (levelling gear); set in the panel. */
  maxRequiredLevel?: number;
  /** Optional minimum item level, independent of equip requirements. */
  minItemLevel?: number;
  /** Unidentified items only: the lowest tier shown on them; set in the panel. */
  minUnidentifiedTier?: number;
  /** An unidentified unique: identified copies of this unique instead; chosen in the panel. */
  asUnique?: PossibleUnique;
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
  /** The Corrupted state a unique is searched in at first: its own, or any. */
  uniqueCorrupted: UniqueCorrupted;
  /** What of a waystone is ticked at first. */
  waystoneTicks: WaystoneTicks;
  /** Rows ticked whatever the tiers of their modifiers. */
  alwaysTick: AlwaysTick[];
  /** Rows ticked at first: as the settings above say, or all / none of them (overriding them). */
  startTicks: StartTicks;
  /** The user's account ("Name#1234"): their own listings are left out of the prices. */
  account: string;
}

/** "item": corrupted copies for a corrupted unique, uncorrupted ones for another. */
export type UniqueCorrupted = "item" | "any";
export type TotalsMode = "total" | "mods" | "both";
/** "unique": only for an unidentified unique, whose name isn't known; the others are always searched as one. */
export type SearchRarity = "any" | "normal" | "magic" | "rare" | "unique";
/** "normal-magic": the item's own when it is Normal or Magic, else no filter. "none": every rarity but
 *  unique. "item": the item's own, Rare included. */
export type RarityFilter = "normal-magic" | "none" | "item";
/** The rarity searched at first, as the options say. */
export function startRarity(item: ParsedItem, filter: RarityFilter | undefined): SearchRarity {
  // Its modifiers are hidden: the rarity is, with the base, all that is known of it.
  if (item.unidentified) return item.rarity === "Unique" ? "unique" : itemRarity(item);
  if (filter === "item") return itemRarity(item);
  // Only for the kinds of items that come in several rarities: a key or a coin is searched as before.
  if (filter === "none" || !COPIED_CATEGORIES.has(item.itemClass)) return "any";
  return item.rarity === "Normal" || item.rarity === "Magic" ? itemRarity(item) : "any";
}
/** The item's own rarity. */
export const itemRarity = (item: ParsedItem): SearchRarity =>
  item.rarity === "Normal" ? "normal" : item.rarity === "Magic" ? "magic" : item.rarity === "Rare" ? "rare" : "any";

/** Only the item's base at first: as the options say, and always for an unidentified item, known by nothing else. */
export const startSameBase = (item: ParsedItem, sameBase: boolean) => sameBase || item.unidentified;
/** The options a search starts with, for an item just copied. */
export function startOptions(item: ParsedItem, options: Partial<TradeOptions> = {}): TradeOptions {
  const opts = { ...DEFAULT_TRADE_OPTIONS, ...options };
  return {
    ...opts,
    rarity: opts.rarity ?? startRarity(item, opts.rarityFilter),
    states: opts.states ?? startStates(item, opts.uniqueCorrupted),
    sameBase: startSameBase(item, opts.sameBase),
    minItemLevel: opts.minItemLevel ?? startItemLevel(item, opts.startTicks),
  };
}
/** The kinds whose modifiers depend on the item level. Not jewels, waystones nor tablets: all of theirs are
 *  open from item level 1 (mod data, December 2026). */
const LEVELLED = /^(?:weapon|armour|accessory|flask)\.|^sanctum\.relic$/;
/** The lowest item level searched at first: the item's own, for a base still to be crafted. Undefined: not asked. */
export function startItemLevel(item: ParsedItem, startTicks?: StartTicks): number | undefined {
  if (startTicks === "none" || !isCraftingBase(item) || !LEVELLED.test(COPIED_CATEGORIES.get(item.itemClass) ?? "")) return undefined;
  return item.itemLevel;
}

/** Said with the prices of an unidentified item (texts for t()). `sameBase`: only its base is searched. */
export function unidentifiedNotes(item: ParsedItem, sameBase: boolean): string[] {
  return [
    sameBase
      ? "This item's modifiers are hidden: these are the prices of unidentified items of the same base."
      : "This item's modifiers are hidden: these are the prices of unidentified items of the same type, whatever their base.",
    ...(item.rarity === "Unique" ? ["Several uniques can share this base: the one you get may be worth much more, or much less."] : []),
  ];
}
export const NO_UNIDENTIFIED = "No unidentified item like this one is listed with these filters. Remove a filter, or choose another listing type in Options → Price check.";

/** What was done to an item for good, each a filter of the trade site ("misc_filters"). */
export type ItemState = "corrupted" | "mirrored" | "sanctified" | "fractured_item";
export type StateChoice = "any" | "true" | "false";
export type ItemStates = Record<ItemState, StateChoice>;
export const ITEM_STATES: { id: ItemState; label: string }[] = [
  { id: "corrupted", label: "Corrupted" },
  { id: "mirrored", label: "Mirrored" },
  { id: "sanctified", label: "Sanctified" },
  { id: "fractured_item", label: "Fractured" },
];
/** The states searched at first: no item is left out, whatever the state of the copied one, except for a
 *  unique (unidentified ones too): corrupted copies and the others don't sell at the same price, so it starts
 *  on its own Corrupted state. Only `uniqueCorrupted` decides it, not the rows ticked at first nor Base only. */
export const startStates = (item: ParsedItem, uniqueCorrupted: UniqueCorrupted = "item"): ItemStates => ({
  corrupted: item.rarity !== "Unique" || item.gem || uniqueCorrupted === "any" ? "any" : item.corrupted ? "true" : "false",
  mirrored: "any", sanctified: "any", fractured_item: "any",
});
/** The states a gem can be filtered by. */
export const GEM_STATES = ITEM_STATES.filter((s) => s.id === "corrupted");
export type UniqueTicks = "rolled" | "all" | "none";
/** "stats": its tier and all it shows (item rarity, pack size…); "tier": its tier; "mods": its modifiers, by their tiers as on other items. */
export type WaystoneTicks = "stats" | "tier" | "mods";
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
  uniqueCorrupted: "item",
  waystoneTicks: "stats",
  alwaysTick: [],
  startTicks: "settings",
  account: "",
  bestTiers: 2,
  rarityFilter: "normal-magic",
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
  Relic: "sanctum.relic",
};

/** The same categories by the item class as copied ("Boots", "Relics"), for a base the data doesn't know. */
const COPIED_CATEGORIES = new Map(Object.entries(CATEGORIES).map(([cls, category]) => [classLabel(cls), category]));

const EVERY_KIND = everyKind(CATEGORIES);
/** What the site's remarks ("(Jewel)") call an item, by its base or, for one the data doesn't know, its class. */
function kindsOf(item: ParsedItem, base: string, data: ModData): Set<string> {
  const known = data.bases[base]?.itemClass;
  return itemKinds(known ? CATEGORIES[known] : COPIED_CATEGORIES.get(item.itemClass), known ?? item.itemClass);
}

/** Shown instead of searching for an item whose base and kind are both unknown. */
export const UNKNOWN_BASE = "LazyPoe2 doesn't know this item's base type, so no search was sent.";

export type RowGroup = "map" | "weapon" | "defence" | "total" | "socket" | "implicit" | "prefix" | "suffix" | "unique" | "enchant" | "skill" | "rune";

/** One thing the search can ask for. */
export interface TradeRow {
  /** Original copied lines, including contributions merged into this row. */
  sourceKeys?: string[];
  key: string;
  group: RowGroup;
  /** What is shown: the modifier line as copied, or a total ("Evasion Rating", "total maximum Life"). */
  label: string;
  /** Trade filter: a stat id ("explicit.stat_…", "pseudo.…"), an equipment filter ("ev", "pdps"…) or a type one ("quality") or a waystone one ("map_iir"). */
  /** alts: the same text's other stat ids, searched with id as one ("at least one of them"). */
  target: { kind: "stat"; id: string; alts?: string[] } | { kind: "equipment"; id: string } | { kind: "type"; id: string } | { kind: "map"; id: string };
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
  /** Exceptional: what this kind of item normally stops at, the value being higher. */
  usual?: number;
  /** The value is a percentage, shown with its sign. */
  percent?: boolean;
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
  /** The base to search, or the copied name line when the base isn't known (`resolved` false: never searched). */
  base: string;
  resolved: boolean;
  /** Something to search by: the base or the kind of item (otherwise no search is sent). */
  searchable: boolean;
  /** Trade category of the base, when known (searching "any item of its kind"). */
  category?: string;
  unique: boolean;
  /** Its modifiers are hidden: nothing ticked by itself, and no total or DPS, which they would change. */
  unidentified: boolean;
  /** Known by its tier and what it shows rather than by its modifiers. */
  waystone: boolean;
  /** Normal or Magic and still to be crafted: what is Exceptional on it is ticked. */
  craftable: boolean;
}

// --- Values ------------------------------------------------------------------------------------

const NUM = String.raw`[+-]?\d+(?:[.,]\d+)?`;
const VALUE = new RegExp(String.raw`(${NUM})(?:\((${NUM})-(${NUM})\))?`, "g");
const num = (s: string) => Number(s.replace(",", "."));

/**
 * The value the trade site compares (the average for "Adds X to Y") and the tier's roll range.
 * A minus sign counts ("-13% to Cold Resistance"), but not the dash of "1-3" after a digit.
 */
const ADDS = everyWord((w) => w.adds), QUALITY = everyWord((w) => w.quality);
function lineValue(line: string, data: ModData, english?: string): { value?: number; range?: [number, number] } {
  const found = englishOrder(line, [...line.matchAll(VALUE)], data, english).map((m) => {
    const afterDigit = /\d/.test(line[(m.index ?? 0) - 1] ?? "");
    return {
      v: afterDigit ? Math.abs(num(m[1])) : num(m[1]),
      lo: m[2] !== undefined ? num(m[2]) : undefined,
      hi: m[3] !== undefined ? num(m[3]) : undefined,
    };
  });
  if (!found.length) return {};
  const pick = found.length >= 2 && ADDS.some((re) => re.test(line)) ? found.slice(0, 2) : found.slice(0, 1);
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
  if (negative) return percent >= 100 ? Math.trunc(value) : Math.floor((value * (200 - percent)) / 100);
  // Whole numbers from 10 up (83.22 DPS → 83), toward zero so the item itself still matches.
  if (percent >= 100) return Math.trunc(value);
  // Multiplied first: 57% of 100 is 57, not the 56.99… of 100 × 0.57.
  return Math.floor((value * percent) / 100);
}

const round = (n: number) => Math.round(n * 100) / 100;

// --- Rows ------------------------------------------------------------------------------------

interface StatLine {
  sourceKeys?: string[];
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

/** A stat with a choice: the site has one entry for each, "<stat>|<option>" ("Grants Lesser Molten Affinity"). */
const isChoice = (id: string | undefined) => !!id?.includes("|");
/** Whether a line has a value to compare. The number of a jewel that conquers its passives is a seed: neither
 *  more nor less is better. */
const hasValue = (value: number | undefined, id: string | undefined, english: string) => value !== undefined && !(isChoice(id) && /\bconquered by\b/.test(english));
/** A tablet's "10 uses remaining", a belt's "Has 2 Charm Slots": the trade site lists the singular text only. */
const oneUse = (key: string) => key.replace(/# uses remaining$/, "# use remaining").replace(/# charm slots$/, "# charm slot");
/** The numbers the site lists as Desecrated ("stat_1604736568"). */
let desecratedStats: Set<string> | undefined;
function listedDesecrated(ids: TradeStatIds | undefined): boolean {
  if (!desecratedStats) {
    const group = tradeData.statGroups.findIndex((g) => g.id === "desecrated");
    desecratedStats = new Set((tradeData.stats as [string, string, number[]][]).filter(([, , groups]) => groups.includes(group)).map(([id]) => id));
  }
  return !!ids?.e && desecratedStats.has(`stat_${ids.e}`);
}

/** What tells apart the site's entries with one text: the item's kinds (see site-remarks.ts), and whether the modifier is Desecrated. */
interface StatPlace { kinds: ReadonlySet<string>; local: boolean; desecrated?: boolean }

/** The site's entries a stat can be, the right one first, and -1 when it is listed as its opposite. */
function siteEntries(table: Record<string, TradeStatIds>, english: string, place: StatPlace): { entries: TradeStatIds[]; sign: number } {
  const find = (key: string) => siteKeys(table, key, place.kinds, EVERY_KIND);
  let keys = find(english);
  if (!keys.length) keys = find(oneUse(english));
  let sign = 1;
  if (!keys.length) {
    // The trade site lists "#% increased X" only: a "reduced" line is a negative "increased".
    const opposite = english.replace(/\breduced\b/, "increased").replace(/\bless\b/, "more");
    if (opposite !== english) {
      keys = find(opposite);
      sign = -1;
    }
  }
  // The remark isn't always the item's: an amulet's Desecrated "Recover #% of maximum Mana on Kill" is the one
  // marked "(Jewel)", the only one listed as Desecrated (checked against the site's answers, 29 December 2026).
  if (place.desecrated && keys[0] && !listedDesecrated(table[keys[0]])) {
    const own = remarkedKeys(table, keys[0]).filter((k) => listedDesecrated(table[k]));
    if (own.length === 1) keys = [own[0]!, ...keys];
  }
  return { entries: keys.map((k) => table[k]!), sign };
}

function statId(english: string, kind: "explicit" | "implicit" | "rune", place: StatPlace, data: ModData): { id?: string; sign: number; alts?: string[] } {
  const { entries, sign } = siteEntries(data.trade ?? {}, english, place);
  // "Grants Skill: Level # X": the skill's own filter. Runes: the explicit stat, as an augment.
  const skill = entries.find((ids) => ids.s)?.s;
  if (skill) return { id: skill, sign };
  if (kind === "rune") {
    // A rune's local stat has the same number as the explicit one ("rune.stat_210067635").
    const rune = entries.map((ids) => (place.local && ids.el) || ids.e).find(Boolean);
    return { id: rune && !rune.includes(".") ? `rune.stat_${rune}` : undefined, sign };
  }
  for (const ids of entries) {
    const short = kind === "explicit" ? (place.local && ids.el) || ids.e : (place.local && ids.il) || ids.i;
    if (!short) continue;
    // The same text with other ids: any of them may be the item's, so all are searched.
    const alts = kind === "explicit" && short === ids.e && ids.ex?.length ? ids.ex.map((x) => `explicit.stat_${x}`) : undefined;
    return { id: short.includes(".") ? short : `${kind}.stat_${short}`, sign, ...(alts ? { alts } : {}) };
  }
  return { sign };
}

/** The trade site's enchantments by text (see statKey), without the passives, whole ids; `el`: its "(Local)" ones. */
let enchantStats: Record<string, TradeStatIds> | undefined;
function readEnchantStats() {
  const group = tradeData.statGroups.findIndex((g) => g.id === "enchant");
  const found: Record<string, TradeStatIds> = {};
  for (const [id, text, groups] of tradeData.stats as [string, string, number[]][]) {
    if (!groups.includes(group) || id.includes("|")) continue;
    (found[statKey(text.replace(/ \(Local\)$/, ""))] ??= {})[/ \(Local\)$/.test(text) ? "el" : "e"] = `enchant.${id}`;
  }
  return found;
}
/** Enchantments the trade site lists under their other number only. */
const ENCHANT_NUMBER: Record<string, string> = {
  "bow attacks fire an additional arrow": "bow attacks fire # additional arrows",
  "charms gain # charges per second": "charms gain # charge per second",
};
/** An enchantment's stat: an instilled passive (by its number in the tree), or a corruption's. */
function enchantId(line: string, english: string, place: StatPlace): { id?: string; sign: number; alts?: string[] } {
  const instilled = readInstilled(line);
  if (instilled) {
    // Two passives can have the same name: either one may be the item's.
    const [id, ...alts] = instilled.passives.map((p) => `enchant.stat_2954116742|${p.skill}`);
    return { id, sign: 1, ...(alts.length ? { alts } : {}) };
  }
  const { entries, sign } = siteEntries((enchantStats ??= readEnchantStats()), ENCHANT_NUMBER[english] ?? english, place);
  return { id: place.local ? entries[0]?.el ?? entries[0]?.e : entries[0]?.e ?? entries[0]?.el, sign };
}

/** Relic lines the trade site lists under their singular text only. */
const RELIC_SINGULAR: Record<string, string> = {
  "# additional rooms are revealed on the trial map": "an additional room is revealed on the trial map",
  "# metres to dodge roll distance": "# metre to dodge roll distance",
};

/** A relic's stat, in the trade site's own relic group. */
function relicStatId(english: string, data: ModData): { id?: string; sign: number; alts?: string[] } {
  const relics = data.tradeRelics ?? {};
  const key = RELIC_SINGULAR[english] ?? english;
  if (relics[key]) return { id: relics[key], sign: 1 };
  return { id: relics[key.replace(/\breduced\b/, "increased").replace(/\bless\b/, "more")], sign: -1 };
}

const DEFENCES: { key: keyof Defences; filter: string; label: string; word: RegExp }[] = [
  { key: "armour", filter: "ar", label: "Armour", word: /\barmour\b/ },
  { key: "evasion", filter: "ev", label: "Evasion Rating", word: /\bevasion\b/ },
  { key: "energyShield", filter: "es", label: "Energy Shield", word: /\benergy shield\b/ },
];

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

export const RESISTANCES = [...ELEMENTS, "chaos"] as const;
export type Resistance = (typeof RESISTANCES)[number];

/** A line's stat in English, without its numbers nor what the game adds after it ("(rune)"…). */
function englishStat(line: string, data: ModData): string {
  const bare = bareLine(line);
  return knownStat(bare, data) ?? statKey(bare);
}

/** The elemental hits an item's lines add ("Adds 9 to 15 Fire Damage"), summed by element. */
export function addedElemental(item: ParsedItem, data: ModData): Partial<Record<Element, Range>> {
  const out: Partial<Record<Element, Range>> = {};
  for (const line of [...item.mods.flatMap((m) => m.lines), ...item.runes, ...item.enchants]) {
    const element = /^adds # to # (fire|cold|lightning) damage$/.exec(englishStat(line, data))?.[1] as Element | undefined;
    // The values, without their ranges: "Adds 9(5-9) to 9(9-15) Fire Damage".
    const [low, high] = (line.replace(/\([^)]*\)/g, "").match(/\d+/g) ?? []).map(Number);
    if (element && high !== undefined) out[element] = [(out[element]?.[0] ?? 0) + low, (out[element]?.[1] ?? 0) + high];
  }
  return out;
}

/** The resistances a line gives ("all Elemental Resistances": the three elements), none for any other line. */
export function lineResistances(line: string, data: ModData): { resistance: Resistance; value: number }[] {
  const ids = pseudoTargets(englishStat(line, data), false).map((p) => p.id);
  const value = lineValue(line, data).value ?? 0;
  return RESISTANCES.filter((r) => ids.includes(`pseudo.pseudo_total_${r}_resistance`)).map((resistance) => ({ resistance, value }));
}

/** Local name of a granted skill, in small letters, to its English one: from the official site's lists. */
const SKILL_NAMES: Partial<Record<string, Record<string, string>>> = { fr: skillsFr.skills, es: skillsEs.skills };
/** The English stat key of a granted skill's line, for the languages with a list of names; undefined for an unknown name. */
function skillStat(line: string, item: ParsedItem, data: ModData): string | undefined {
  const skill = grantedSkill(line);
  const name = skill?.name.toLowerCase().replace(/’/g, "'").replace(/ \((?:augmented|augmenté|aumentado)\)$/, "");
  const english = name && SKILL_NAMES[item.language ?? "en"]?.[name]?.toLowerCase();
  if (!english) return undefined;
  // A few skills have a stat without a level too.
  const bare = `grants skill: ${english}`;
  return item.language === "es" && skill!.level === undefined && data.trade?.[bare] ? bare : `grants skill: level # ${english}`;
}

/** The item as rows to tick, nothing ticked yet (see `preTick`). */
export function tradeRows(item: ParsedItem, data: ModData): TradeRows {
  // A magic item's name line wraps its base ("Swift Urn Relic of Saturating"): never searched as a
  // base. On the others, that line is the base itself, even one the data doesn't know yet.
  const known = findBaseName(item, data) ?? tradeBaseName(item.baseType, data);
  // An unidentified one has no affix name yet: its line is the base alone.
  const plain = (item.rarity !== "Magic" || item.unidentified) && (item.language === "en" || item.baseLabel) ? item.baseType.replace(item.rarity === "Normal" ? /^(?:Superior|Exceptional) / : /^Superior /, "") : "";
  const base = known ?? (plain || item.baseType);
  const resolved = !!(known || plain);
  const relic = isRelic(item, data);
  const category = CATEGORIES[data.bases[base]?.itemClass ?? ""] ?? (data.bases[base] ? undefined : COPIED_CATEGORIES.get(item.itemClass));
  const kinds = kindsOf(item, base, data);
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
    const joined = mod.lines.join(" ");
    const whole = bareLine(joined);
    const modLines = knownStat(whole, data) || siteEntries(data.trade ?? {}, statKey(whole), { kinds, local: false }).entries.length ? [joined] : mod.lines;
    modLines.forEach((line, l) => {
      // "(implicit)", "(rune)"…, and " — Unscalable Value" (a unique's fixed line): added by the game.
      const bare = bareLine(line);
      const english = knownStat(bare, data, item) ?? statKey(bare).replace(/\u2019/g, "'");
      const idOf = (key: string) => (relic ? relicStatId(key, data) : statId(key, /^allocates /.test(key) ? "explicit" : group === "implicit" ? "implicit" : "explicit", { kinds, local: localStat(key), desecrated: isDesecrated(mod) }, data));
      const { id, sign, alts: own } = idOf(english);
      // The same text for several stats, and nothing on the item to tell them apart: any of them.
      const others = relic ? [] : otherStats(bare, data, item).map(idOf).filter((x) => x.id && x.id !== id && x.sign === sign).map((x) => x.id!);
      const alts = others.length ? [...new Set([...(own ?? []), ...others])] : own;
      const { value, range } = lineValue(line, data, english);
      if (!id) unknown.push(line);
      const same = id ? lines.find((x) => x.id === id && x.group === group) : undefined;
      if (same && value !== undefined) {
        same.sourceKeys = [...(same.sourceKeys ?? [same.key]), `m${m}l${l}`];
        same.value = round(same.value + value * sign);
        same.line += ` + ${line}`;
        same.range = same.range && range ? [same.range[0] + range[0], same.range[1] + range[1]] : undefined;
        same.tier = Math.min(same.tier ?? 99, mod.tier ?? 99);
        return;
      }
      lines.push({ key: `m${m}l${l}`, line, english, group, id, alts, value: (value ?? 0) * sign, flag: !hasValue(value, id, english), range, tier: mod.tier, reduced: sign < 0 });
    });
  });

  // Granted skills (their level) and socketed runes: shown with the modifiers, searched if ticked.
  // Keys: the line's place in its own list (compare-effects.ts finds the lines again with them).
  const extra = (prefix: string, group: "skill" | "rune" | "enchant", list: string[] | undefined, kind: "explicit" | "rune" | "enchant") =>
    (list ?? []).forEach((line, l) => {
      const allocated = prefix === "alloc" ? readInstilled(line)?.passives : undefined;
      const english = (allocated?.length === 1 && statKey(`Allocates ${allocated[0]!.name}`)) || (group === "skill" && skillStat(line, item, data)) || (knownStat(bareLine(line), data, item) ?? statKey(bareLine(line)).replace(/’/g, "'"));
      const { id, sign, alts } = kind === "enchant" ? enchantId(line, english, { kinds, local: localStat(english) }) : relic ? relicStatId(english, data) : statId(english, kind, { kinds, local: localStat(english) }, data);
      const { value, range } = lineValue(line, data, english);
      if (!id) return unknown.push(line);
      const more = kind === "enchant" ? { range, alts, reduced: sign < 0 } : {};
      lines.push({ key: `${prefix}${l}`, line, english, group, id, value: (value ?? 0) * sign, flag: !hasValue(value, id, english), ...more });
    });
  // Allocations use the official explicit stat with a discrete option, never an invented ID.
  extra("alloc", "skill", item.allocations, "explicit");
  extra("ench", "enchant", item.enchants, "enchant");
  extra("skill", "skill", item.grantedSkills, "explicit");
  extra("rune", "rune", item.runes, "rune");

  const rows: TradeRow[] = [];
  // A waystone's tier, then what it shows, by the name in the copy. Unidentified, it shows nothing and its base
  // is searched, which says the tier. Its Monster Level is left out: the tier gives it.
  const waystone = category === "map.waystone" && !item.unidentified;
  if (waystone) {
    const tier = /[(（]\D*(\d+)\D*[)）]\s*$/.exec(base)?.[1];
    if (tier) rows.push({ key: "p-map_tier", group: "map", label: "Waystone Tier", target: { kind: "map", id: "map_tier" }, value: Number(tier) });
    for (const line of item.properties ?? []) {
      const [, label, value, percent] = /^(.+?)\s*[:：]\s*([+-]?\d+)(%?)(?:\s|\(|$)/.exec(line.trim()) ?? [];
      const id = label && WAYSTONE_STATS.get(label);
      if (id && !rows.some((r) => r.target.id === id)) rows.push({ key: `p-${id}`, group: "map", label, target: { kind: "map", id }, value: Number(value), ...(percent ? { percent: true } : {}) });
      else if (!id && percent && !QUALITY.some((re) => re.test(line))) unknown.push(line.replace(/\s*\([^)]*\)$/, ""));
    }
  }
  const modRows: TradeRow[] = lines
    .filter((x) => x.id)
    .map((x) => ({
      key: x.key,
      sourceKeys: x.sourceKeys ?? [x.key],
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
  // Not for an unidentified item: its hidden modifiers count in them, so the values shown aren't its own.
  const dps = isWeapon && !item.unidentified ? weaponDps(item) : undefined;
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
  if (isArmour && item.defences && !item.unidentified) {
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
    if (!x.id || relic || item.unidentified) continue;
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

  // Quality and sockets, with what is Exceptional on them. A finished item's ordinary quality has no row:
  // its defences and DPS are already searched at 20%.
  const cap = /^(?:weapon|armour)\.(?!quiver)/.test(category ?? "") && item.quality && !item.qualityType ? normalQuality(item, base) : undefined;
  const craftable = isCraftingBase(item);
  if (cap !== undefined && (craftable || item.quality! > cap))
    rows.push({ key: "s-quality", group: "socket", label: "Item Quality", target: { kind: "type", id: "quality" }, value: item.quality!, ...(item.quality! > cap ? { usual: cap } : {}) });
  // The copy counts the sockets without saying which hold a Socket-Bound augment: only the site's
  // total counts those, so both filters are offered with the same number. The sockets still open to any
  // augment are what a base is bought for: they are the ones marked, and ticked on a base.
  if (item.augmentSockets) {
    const usual = normalSockets(item, base, data);
    for (const [id, label] of [["total_augment_sockets", "Total Augment Sockets"], ["rune_sockets", "Augmentable Sockets"]] as const)
      rows.push({ key: `s-${id}`, group: "socket", label, target: { kind: "equipment", id }, value: item.augmentSockets,
        ...(id === "rune_sockets" && usual !== undefined && item.augmentSockets > usual ? { usual } : {}) });
  }

  rows.push(...modRows);
  return { rows, unknown, base, resolved, searchable: resolved || !!category || !!item.gem, category, unique, unidentified: item.unidentified, waystone, craftable };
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

/** The lowest share of the item's values the price check's slider goes down to, as in the options. */
export const LOWEST_PERCENT = 50;

/** The share a preset starts with: the exact values, or the options' share. */
export const startPercent = (preset: Preset, options: Pick<TradeOptions, "minPercent">) =>
  preset === "exact" ? 100 : Math.min(100, Math.max(1, options.minPercent));

/** What a row is searched from, at this share of the item's value. */
export function boundsAt(r: TradeRow, percent: number): Pick<RowPick, "min" | "max"> {
  if (r.flag) return {};
  // Another tier is another waystone: this one alone.
  if (r.target.id === "map_tier") return { min: r.value, max: r.value };
  // An Exceptional value lowered by a share would be an ordinary one.
  const min = r.group === "socket" ? r.value : minimum(r.value, percent, r.negative);
  return min < 0 && !r.negative ? { max: min } : { min };
}

/** Whether the share changes what a row is searched from (not a small value, a waystone's tier, sockets…). */
export function followsPercent(r: TradeRow): boolean {
  const low = boundsAt(r, LOWEST_PERCENT), exact = boundsAt(r, 100);
  return low.min !== exact.min || low.max !== exact.max;
}

/** The same ticks, every value searched from this share of the item's, except on the rows set by hand. */
export function picksAt(rows: TradeRow[], picks: Picks, percent: number, byHand: ReadonlySet<string>): Picks {
  const next: Picks = { ...picks };
  for (const r of rows) if (!byHand.has(r.key)) next[r.key] = { checked: !!picks[r.key]?.checked, ...boundsAt(r, percent) };
  return next;
}

/** The picks of a preset: similar (by tier, values a bit lowered), exact (all, exact values) or base only. */
export function presetPicks(found: TradeRows, preset: Preset, options: TradeOptions): Picks {
  const picks: Picks = {};
  const percent = startPercent(preset, options);
  const tiers = tickedTiers(found.rows, options);
  const wanted = (r: TradeRow) => (preset === "exact" ? true : r.tier !== undefined && tiers.has(r.tier));
  const totals = options.totals ?? "total";
  /** A modifier is ticked itself when it counts in nothing, or when the user wants the modifiers too. */
  const ownRow = (r: TradeRow) => !r.partOf?.length || totals !== "total";
  const ticksOf = options.waystoneTicks ?? "stats";
  const byKey = new Map(found.rows.map((r) => [r.key, r]));
  /** A total, a defence or a DPS: ticked when one of its modifiers is, unless the user searches the modifiers alone. */
  const totalTicked = (r: TradeRow, partTicked: (part: TradeRow) => boolean) =>
    totals !== "mods" && !!r.parts?.some((k) => {
      const part = byKey.get(k);
      return !!part && partTicked(part);
    });
  for (const r of found.rows) {
    let checked = false;
    if (found.unidentified) {
      // Its base says what is visible on it (its implicits): up to the user.
      checked = false;
    } else if (r.group === "map") {
      // No revive left: a minimum of 0 would ask nothing.
      checked = preset !== "base" && (ticksOf === "tier" ? r.target.id === "map_tier" : ticksOf === "stats" && (r.target.id !== "map_revives" || r.value > 0));
    } else if (preset === "similar" && found.waystone && ticksOf !== "mods") {
      // They are what these values come from: up to the user.
      checked = false;
    } else if (preset !== "base" && found.unique) {
      // A unique: its name fixes the item, so the lines whose value was rolled are what tell copies apart.
      // Granted skills and runes stay unticked (runes can be swapped).
      const ticks = preset === "exact" ? "all" : (options.uniqueTicks ?? "rolled");
      // Drawn from a list ("Grants Lesser Molten Affinity"): rolled too, though it has no range.
      // Its implicits too: a unique's implicit can be rolled ("Has 1(1-2) Charm Slot").
      const line = (x: TradeRow) =>
        (x.group === "unique" || x.group === "implicit" || (x.group === "enchant" && preset === "exact")) &&
        (ticks === "all" || (ticks === "rolled" && (isChoice(x.target.id) || (!!x.range && x.range[0] !== x.range[1]))));
      // Totals, defences and DPS follow the same option as on other items.
      checked = r.parts ? totalTicked(r, line) : line(r) && ownRow(r);
    } else if (preset !== "base") {
      if (r.parts) {
        checked = totalTicked(r, (part) => isMod(part) && wanted(part));
      } else if (isMod(r)) {
        checked = ownRow(r) && wanted(r);
      } else if (r.group === "skill" && isChoice(r.target.id)) {
        checked = true;
      } else if (r.group === "enchant") {
        // Added to the item after it dropped, and few share it: up to the user, unless everything is asked.
        checked = preset === "exact" && ownRow(r);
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
    // Quality and sockets: up to the user, but for what is Exceptional on a base still to be crafted.
    if (r.group === "socket") checked = found.craftable && r.usual !== undefined && preset !== "base" && options.startTicks !== "none";
    picks[r.key] = { checked, ...boundsAt(r, percent) };
  }
  return picks;
}

// --- Search ------------------------------------------------------------------------------------

/** Ticked totals that ask nothing more than a ticked modifier: a total made of one line, both from the same
 *  value ("total maximum Mana: 276" and "+276 to maximum Mana"). Whatever has the modifier has the total, so
 *  only the modifier is sent: the trade site refuses searches with too many filters. */
export function impliedTotals(rows: TradeRow[], picks: Picks): Set<string> {
  const implied = new Set<string>();
  for (const total of rows) {
    const pick = picks[total.key];
    if (total.group !== "total" || !pick?.checked || pick.min === undefined || pick.max !== undefined || total.parts?.length !== 1) continue;
    const part = rows.find((r) => r.key === total.parts![0]);
    const own = part && picks[part.key];
    // Counted once in it (not Strength for Life, nor "all Elemental Resistances"), and a gain.
    if (!part || part.value !== total.value || part.value <= 0 || (part.target.kind === "stat" && part.target.alts)) continue;
    if (own?.checked && own.min !== undefined && own.min >= pick.min) implied.add(total.key);
  }
  return implied;
}

/** The trade site search for the ticked rows. */
export function tradeQuery(found: TradeRows, picks: Picks, options: TradeOptions, item: ParsedItem): object {
  if(item.gem)return gemQuery(item,SALE_TYPES.some(s=>s.id===options.saleType)?options.saleType:DEFAULT_TRADE_OPTIONS.saleType,options.states?.corrupted);
  const filters: object[] = [];
  /** A stat with a choice ("Allocates …") is asked by the site's whole id, "<stat>|<option>". With the option as
   *  the value, the site finds nothing (28 December 2026: 0 listings, against 990 for Lesser Molten Affinity). */
  const statFilter = (id: string, value: object) => ({ id, value, disabled: false });
  const either: object[] = [];
  const equipment: Record<string, { min?: number; max?: number }> = {};
  const byType: typeof equipment = {}, byMap: typeof equipment = {};
  const implied = impliedTotals(found.rows, picks);
  for (const r of found.rows) {
    const p = picks[r.key];
    if (!p?.checked || implied.has(r.key)) continue;
    const value: { min?: number; max?: number } = {};
    if (p.min !== undefined && Number.isFinite(p.min)) value.min = p.min;
    if (p.max !== undefined && Number.isFinite(p.max)) value.max = p.max;
    if (r.target.kind === "equipment") equipment[r.target.id] = value;
    else if (r.target.kind === "type") byType[r.target.id] = value;
    else if (r.target.kind === "map") byMap[r.target.id] = value;
    else if (r.target.alts)
      either.push({ type: "count", value: { min: 1 }, filters: [r.target.id, ...r.target.alts].map((id) => statFilter(id, value)) });
    else filters.push(statFilter(r.target.id, value));
  }
  const asUnique = item.unidentified && found.unique && found.resolved ? options.asUnique : undefined;
  const byCategory = !!found.category && (!found.resolved || (!found.unique && !options.sameBase));
  // An unidentified item: its own rarity unless another is asked for, uniques included.
  const wanted = options.rarity ?? (item.unidentified ? startRarity(item, options.rarityFilter) : "any");
  const rarity = asUnique || (found.unique && !item.unidentified) ? "unique" : wanted !== "any" ? wanted : found.unique ? undefined : "nonunique";
  const typeFilters: Record<string, unknown> = rarity ? { rarity: { option: rarity } } : {};
  if (byCategory) typeFilters.category = { option: found.category };
  const status = SALE_TYPES.some((s) => s.id === options.saleType) ? options.saleType : DEFAULT_TRADE_OPTIONS.saleType;
  const states = options.states ?? startStates(item, options.uniqueCorrupted);
  const asked: [string, object][] = ITEM_STATES.filter((s) => states[s.id] !== "any").map((s) => [s.id, { option: states[s.id] }]);
  // Said in the search too, so that every price shown is really of an identified copy.
  if (asUnique) asked.push(["identified", { option: "true" }]);
  else if (item.unidentified) {
    asked.push(["identified", { option: "false" }]);
    if (options.minUnidentifiedTier) asked.push(["unidentified_tier", { min: options.minUnidentifiedTier }]);
  }
  const query: Record<string, unknown> = {
    status: { option: status },
    stats: [{ type: "and", filters }, ...either],
    filters: {
      type_filters: { filters: { ...typeFilters, ...(Number.isInteger(options.minItemLevel) && options.minItemLevel! >= 1 && options.minItemLevel! <= 100 ? { ilvl: { min: options.minItemLevel } } : {}), ...byType } },
      ...(asked.length ? { misc_filters: { filters: Object.fromEntries(asked) } } : {}),
      ...(options.maxRequiredLevel ? { req_filters: { filters: { lvl: { max: options.maxRequiredLevel } } } } : {}),
      ...(Object.keys(equipment).length ? { equipment_filters: { filters: equipment } } : {}),
      ...(Object.keys(byMap).length ? { map_filters: { filters: byMap } } : {}),
    },
  };
  if (!byCategory && found.resolved) query.type = found.base;
  if (asUnique) query.name = asUnique.disc ? { option: asUnique.name, discriminator: asUnique.disc } : asUnique.name;
  // An unidentified unique's name isn't known: whatever the copy has there is never sent as one.
  if (found.unique && item.name && !item.unidentified) query.name = item.englishName ?? item.name;
  return { query, sort: { price: "asc" } };
}

/** The search with the "similar" preset (Alt + F before the panel, tests). */
export function tradeSearch(item: ParsedItem, data: ModData, options: Partial<TradeOptions> = {}): { query: object; found: TradeRows } {
  const opts = startOptions(item, options);
  const found = tradeRows(item, data);
  return { query: tradeQuery(found, presetPicks(found, "similar", opts), opts, item), found };
}

/** Address opening a search on the official trade site, for a league ("Standard"…). */
export function tradeUrl(query: object, league: string): string {
  return `${TRADE_SITE}/${encodeURIComponent(league)}?q=${encodeURIComponent(JSON.stringify(query))}`;
}
