// Advanced Trading: the official trade site's whole search form as a state the view edits, and the
// query it makes. The filters, their choices and the stats come from the site's own lists
// (src/data/trade-data.json, scripts/build-trade-data.mjs), never written by hand here.
// Which queries the site accepts was checked against its API on 22 December 2026.

import tradeData from "../data/trade-data.json";
import type { ParsedItem } from "./parser";
import type { ModData } from "./possible-mods";
import {
  DEFAULT_TRADE_OPTIONS, impliedTotals, presetPicks, startOptions, tradeQuery, tradeRows, tradeUrl,
  type Picks, type TradeOptions, type TradeRows,
} from "./trade";
import { adjustable, wholeValue, type Adjustable } from "./value-slider";
import { exchangeSearchUrl, payingWith } from "./market";
import { CDN } from "./currency";

/** Marks a text the view translates with t(), for the translation tests. */
const say = (text: string) => text;

// --- The site's lists --------------------------------------------------------------------------

export interface TradeFilterDef {
  id: string;
  text?: string;
  tip?: string;
  minMax?: boolean;
  /** Choices; the one with a null id is the site's default (sent as nothing). */
  option?: { options: { id: string | null; text: string }[] };
  /** A text to type (the seller's account). */
  input?: { placeholder?: string };
}
export interface TradeFilterGroup {
  id: string;
  title?: string;
  filters: TradeFilterDef[];
}
interface TradeData {
  fetchedAt: string;
  filters: TradeFilterGroup[];
  statGroups: { id: string; label: string }[];
  stats: [id: string, text: string, groups: number[]][];
  items: { id: string; label: string; entries: [type: string, name?: string, disc?: string][] }[];
  exchange: { id: string; label: string; entries: [id: string, name: string, icon: string][] }[];
}
export const TRADE_DATA = tradeData as unknown as TradeData;

/** The listing types ("Instant Buyout"…), the site's first filter, on its own in the query. */
export const STATUSES = TRADE_DATA.filters.find((g) => g.id === "status_filters")!.filters[0]!.option!.options as { id: string; text: string }[];
/** The sections of filters, in the site's order. */
export const SECTIONS = TRADE_DATA.filters.filter((g) => g.id !== "status_filters");
const filterDef = (section: string, id: string) => SECTIONS.find((g) => g.id === section)?.filters.find((f) => f.id === id);

// --- The search being edited -------------------------------------------------------------------

export interface FilterValue {
  min?: number;
  max?: number;
  option?: string;
  input?: string;
}
export type StatGroupType = "and" | "not" | "if" | "count" | "weight" | "weight2";
export interface StatRow {
  id: string;
  min?: number;
  max?: number;
  /** Weighted groups: how much the stat counts. */
  weight?: number;
  disabled?: boolean;
}
export interface StatGroup {
  type: StatGroupType;
  /** Count: how many of the rows; weighted: the sum. */
  min?: number;
  max?: number;
  disabled?: boolean;
  rows: StatRow[];
}
export interface AdvancedSearch {
  status: string;
  /** Free text, as typed in the site's search field. */
  term: string;
  name: string;
  type: string;
  /** Which version of the name ("legacy"). */
  disc: string;
  /** Section → filter → value; a filter with nothing asked isn't there. */
  filters: Record<string, Record<string, FilterValue>>;
  /** Sections switched off: kept, not applied. */
  off: string[];
  stats: StatGroup[];
  /** `listed`: a modifier chosen by clicking its line on a listing, sorted by even without a filter on it. */
  sort: { key: string; dir: "asc" | "desc"; listed?: true };
}

/** The kinds of stat groups, with what each asks. Weighted ones: refused by the site without a login. */
export const GROUP_TYPES: { id: StatGroupType; name: string; help: string }[] = [
  { id: "and", name: say("And"), help: say("Every modifier ticked here.") },
  { id: "not", name: say("Not"), help: say("None of the modifiers ticked here.") },
  { id: "if", name: say("If"), help: say("Modifiers that must be in range when the item has them; an item without them stays in.") },
  { id: "count", name: say("Count"), help: say("At least min (and at most max) of the modifiers ticked here.") },
  { id: "weight", name: say("Weighted Sum"), help: say("Each modifier's value times its weight, added up: the sum must be between min and max.") },
  { id: "weight2", name: say("Weighted Sum v2"), help: say("The site's second version of the weighted sum.") },
];
export const isWeighted = (type: StatGroupType) => type === "weight" || type === "weight2";
/** Weighted sums switched on: the site answers them only with a login. */
export const needsLogin = (search: AdvancedSearch) => search.stats.some((g) => isWeighted(g.type) && !g.disabled && g.rows.some((r) => !r.disabled));
export const newGroup = (type: StatGroupType = "and"): StatGroup => ({ type, rows: [], ...(type === "count" ? { min: 1 } : {}) });

export const emptySearch = (status: string = DEFAULT_TRADE_OPTIONS.saleType): AdvancedSearch => ({
  status, term: "", name: "", type: "", disc: "", filters: {}, off: [], stats: [newGroup()], sort: { key: "price", dir: "asc" },
});

/** Sets one filter; a value that asks for nothing removes it. */
export function setFilter(search: AdvancedSearch, section: string, id: string, change: FilterValue) {
  const values = { ...search.filters[section] };
  const next = { ...values[id], ...change };
  for (const k of Object.keys(next) as (keyof FilterValue)[]) if (next[k] === undefined || next[k] === "") delete next[k];
  if (Object.keys(next).length) values[id] = next;
  else delete values[id];
  search.filters = { ...search.filters, [section]: values };
}

// --- The query ---------------------------------------------------------------------------------

const range = (v: { min?: number; max?: number }) => ({
  ...(v.min !== undefined && Number.isFinite(v.min) ? { min: v.min } : {}),
  ...(v.max !== undefined && Number.isFinite(v.max) ? { max: v.max } : {}),
});

/**
 * The search as the trade site takes it. `all`: what is switched off is kept too, switched off, for
 * the site's page; without it (the app's own request) it is left out: the results are the same.
 */
export function buildQuery(search: AdvancedSearch, all = false): { query: Record<string, any>; sort: Record<string, string> } {
  const filters: Record<string, any> = {};
  for (const section of SECTIONS) {
    const values = search.filters[section.id] ?? {};
    const off = search.off.includes(section.id);
    if (!Object.keys(values).length || (off && !all)) continue;
    filters[section.id] = {
      ...(off ? { disabled: true } : {}),
      filters: Object.fromEntries(
        section.filters
          .filter((f) => values[f.id])
          .map((f) => {
            const v = values[f.id]!;
            return [f.id, { ...(f.minMax ? range(v) : {}), ...(f.option && v.option !== undefined ? { option: v.option } : {}), ...(f.input && v.input ? { input: v.input } : {}) }];
          }),
      ),
    };
  }
  // A group keeps its place even when switched off or empty: the sort may name it by number.
  const stats = search.stats.map((g) => ({
    type: g.type,
    filters: g.rows
      .filter((r) => all || !(r.disabled || g.disabled))
      .map((r) => ({
        id: r.id,
        value: { ...(isWeighted(g.type) ? { weight: r.weight ?? 1 } : range(r)) },
        disabled: !!r.disabled,
      })),
    ...(Object.keys(range(g)).length && (g.type === "count" || isWeighted(g.type)) ? { value: range(g) } : {}),
    ...(g.disabled ? { disabled: true } : {}),
  }));
  const named = (option: string) => (search.disc ? { option, discriminator: search.disc } : option);
  return {
    query: {
      status: { option: search.status },
      ...(search.term.trim() ? { term: search.term.trim() } : {}),
      ...(search.name ? { name: named(search.name) } : {}),
      ...(search.type ? { type: search.name ? search.type : named(search.type) } : {}),
      stats: stats.length ? stats : [{ type: "and", filters: [] }],
      ...(Object.keys(filters).length ? { filters } : {}),
    },
    sort: { [search.sort.key]: search.sort.dir },
  };
}

/** The other way: a query (the price check's) as a search to edit. */
export function searchFromQuery(source: object): AdvancedSearch {
  const { query, sort } = source as { query: Record<string, any>; sort?: Record<string, "asc" | "desc"> };
  const search = emptySearch(query.status?.option);
  const text = (v: any): string => (typeof v === "string" ? v : (v?.option ?? ""));
  search.term = query.term ?? "";
  search.name = text(query.name);
  search.type = text(query.type);
  search.disc = query.name?.discriminator ?? query.type?.discriminator ?? "";
  for (const [section, group] of Object.entries<any>(query.filters ?? {})) {
    if (group.disabled) search.off.push(section);
    for (const [id, value] of Object.entries<any>(group.filters ?? {})) setFilter(search, section, id, { ...value });
  }
  if (query.stats?.length)
    search.stats = query.stats.map((g: any): StatGroup => ({
      type: g.type,
      ...range(g.value ?? {}),
      ...(g.disabled ? { disabled: true } : {}),
      rows: g.filters.map((f: any): StatRow => ({
        id: f.id,
        ...range(f.value ?? {}),
        ...(f.value?.weight !== undefined ? { weight: f.value.weight } : {}),
        ...(f.disabled ? { disabled: true } : {}),
      })),
    }));
  const [key, dir] = Object.entries(sort ?? { price: "asc" as const })[0]!;
  search.sort = { key, dir };
  return search;
}

/** Longest address given to the browser with everything in it: past that, what is switched off is left out. */
const URL_MAX = 7000;
export function siteUrl(search: AdvancedSearch, league: string): string {
  const url = tradeUrl(buildQuery(search, true), league);
  return url.length <= URL_MAX ? url : tradeUrl(buildQuery(search), league);
}

// --- Sort orders -------------------------------------------------------------------------------

/** The orders the API takes, each tried once (an unknown one is refused). */
export const SORTS: { key: string; name: string }[] = [
  { key: "price", name: say("Price") },
  { key: "indexed", name: say("Listing date") },
  { key: "ilvl", name: say("Item Level") },
  { key: "quality", name: say("Item Quality") },
  { key: "dps", name: say("Damage per Second") },
  { key: "pdps", name: say("Physical DPS") },
  { key: "edps", name: say("Elemental DPS") },
  { key: "aps", name: say("Attacks per Second") },
  { key: "crit", name: say("Critical Chance") },
  { key: "ar", name: say("Armour") },
  { key: "ev", name: say("Evasion") },
  { key: "es", name: say("Energy Shield") },
  { key: "lvl", name: say("Required Level") },
  { key: "gem_level", name: say("Gem Level") },
  { key: "map_tier", name: say("Waystone Tier") },
];

/** The orders for this search: the fixed ones, then its own modifiers and weighted sums, and the
 *  modifier of a listing clicked to sort by it (the site sorts by any modifier, checked 27 December 2026). */
export function sortChoices(search: AdvancedSearch): { key: string; name: string; stat?: string; group?: number }[] {
  const stats = new Set(search.stats.filter((g) => !g.disabled && g.type !== "not").flatMap((g) => g.rows.filter((r) => !r.disabled).map((r) => r.id)));
  const listed = search.sort.listed && /^stat\./.test(search.sort.key) ? search.sort.key.slice(5) : undefined;
  if (listed) stats.add(listed);
  return [
    ...SORTS,
    ...[...stats].map((id) => ({ key: `stat.${id}`, name: say("Modifier: {stat}"), stat: statText(id) })),
    ...search.stats.flatMap((g, i) => (isWeighted(g.type) && !g.disabled ? [{ key: `statgroup.${i}`, name: say("Weighted sum of group {n}"), group: i + 1 }] : [])),
  ];
}
/** Sorts by `key` (null: by price), as a click on a listing's line asks; `listed` when no filter of the search names it. */
export function sortByListing(search: AdvancedSearch, sort: { key: string; dir: "asc" | "desc" } | null) {
  if (!sort) return void (search.sort = { key: "price", dir: "asc" });
  const own = sortChoices({ ...search, sort: { key: "price", dir: "asc" } }).some((c) => c.key === sort.key);
  search.sort = { ...sort, ...(own ? {} : { listed: true }) };
}
/** After an edit: an order that named a removed row goes back to the price. */
export function checkSort(search: AdvancedSearch) {
  if (!sortChoices(search).some((s) => s.key === search.sort.key)) search.sort = { key: "price", dir: "asc" };
}

// --- Finding a stat, a name, a filter ----------------------------------------------------------

export interface StatChoice {
  id: string;
  text: string;
  /** The site's group ("Explicit", "Pseudo"…). */
  group: string;
}
/** In small letters, "ё" as "е": players write either. */
const fold = (text: string) => text.toLowerCase().replace(/ё/g, "е");
const words = (text: string) => fold(text).split(/\s+/).filter(Boolean);
const hasAll = (text: string, wanted: string[]) => wanted.every((w) => text.includes(w));

/** Every stat of the site, in its order of groups. */
export const STATS: readonly StatChoice[] = TRADE_DATA.statGroups.flatMap((g, i) =>
  TRADE_DATA.stats.filter((s) => s[2].includes(i)).map(([id, text]) => ({ id: `${g.id}.${id}`, text, group: g.label })),
);
const STAT_TEXT = new Map<string, string>();
const STAT_GROUP = new Map(TRADE_DATA.statGroups.map((g) => [g.id, g.label]));
for (const s of STATS) if (!STAT_TEXT.has(s.id)) STAT_TEXT.set(s.id, s.text);
/** How the site's texts and names read in the interface language: both are searched, English and shown. */
export interface Shown {
  language: string;
  text: (english: string) => string;
}
/** Prepared once for each language: thousands of texts, searched on each key typed. */
const prepared = new Map<string, string[]>();
function searched(list: string, english: readonly { search: string; parts: string[] }[], shown?: Shown): string[] {
  const key = `${list} ${shown?.language ?? "en"}`;
  let texts = prepared.get(key);
  if (!texts) prepared.set(key, (texts = english.map((e) => (shown ? `${e.search} ${fold(e.parts.map(shown.text).join(" "))}` : e.search))));
  return texts;
}
const STAT_SEARCH = STATS.map((s) => ({ search: s.text.toLowerCase(), parts: [s.text] }));

export function statText(id: string): string {
  return STAT_TEXT.get(id) ?? id;
}
export const statGroupName = (id: string) => STAT_GROUP.get(id.slice(0, id.indexOf("."))) ?? "";

/** The stats whose text has every word typed ("fire res"); a number typed counts as the "#" of the text. */
export function findStats(text: string, group = "", limit = 40, shown?: Shown): { found: StatChoice[]; total: number } {
  const wanted = words(text.replace(/[+-]?\d+(?:[.,]\d+)?/g, "#"));
  if (!wanted.length && !group) return { found: [], total: 0 };
  const start = wanted.join(" ");
  const texts = searched("stats", STAT_SEARCH, shown);
  const found = STATS.filter((s, i) => (!group || s.group === group) && hasAll(texts[i]!, wanted));
  // What starts as typed first, then the shortest texts: the plain stat before its variants.
  const begins = (text: string) => fold(text).replace(/^[+#% ]+/, "").startsWith(start);
  const rank = (s: StatChoice) => (begins(s.text) || (shown && begins(shown.text(s.text))) ? 0 : 1000) + s.text.length;
  found.sort((a, b) => rank(a) - rank(b));
  return { found: found.slice(0, limit), total: found.length };
}

export interface NameChoice {
  type: string;
  name: string;
  disc: string;
  /** The site's list it is in ("Armour"…). */
  group: string;
}
const NAMES: readonly (NameChoice & { search: string; parts: string[] })[] = TRADE_DATA.items.flatMap((g) =>
  g.entries.map(([type, name = "", disc = ""]) => ({ type, name, disc, group: g.label, search: `${name} ${type} ${disc}`.toLowerCase(), parts: [name, type] })),
);
/** Item names of the site (bases, uniques, gems…) having every word typed; the shortest first. */
export function findNames(text: string, limit = 30, shown?: Shown): { found: NameChoice[]; total: number } {
  const wanted = words(text);
  if (!wanted.length) return { found: [], total: 0 };
  const texts = searched("names", NAMES, shown);
  const found = NAMES.filter((_, i) => hasAll(texts[i]!, wanted));
  const rank = (n: (typeof NAMES)[number]) => (n.search.trim().startsWith(wanted.join(" ")) ? 0 : 1000) + n.search.length;
  return { found: [...found].sort((a, b) => rank(a) - rank(b)).slice(0, limit), total: found.length };
}

/** Whether a filter answers what is typed: its name, its section's, or one of its choices, in English or translated. */
export function filterMatches(section: TradeFilterGroup, filter: TradeFilterDef, text: string, translate: (text: string) => string = (s) => s): boolean {
  const wanted = words(text);
  const choices = filter.option && !filter.option.options.some((o) => o.text === "Yes") ? filter.option.options.map((o) => o.text) : [];
  const said = [section.title, filter.text, filter.tip, ...choices].filter((s): s is string => !!s);
  // In English and as shown: a French player types the French name they see.
  return hasAll([...said, ...said.map((s) => translate(s))].join(" ").toLowerCase(), wanted);
}

// --- What is asked, in one list ----------------------------------------------------------------

export interface ActiveFilter {
  key: string;
  /** Site texts, for t(). */
  label: string;
  value: string;
  /** The whole modifier of the site the label comes from; the item names the value is made of. */
  stat?: string;
  names?: string[];
  /** Kept but not applied (its section, group or row is switched off). */
  off?: boolean;
  clear: (search: AdvancedSearch) => void;
}
const rangeText = (v: { min?: number; max?: number }) =>
  v.min !== undefined && v.max !== undefined ? (v.min === v.max ? `${v.min}` : `${v.min}–${v.max}`) : v.min !== undefined ? `≥ ${v.min}` : v.max !== undefined ? `≤ ${v.max}` : "";

/** Every filter asked for, but the listing type and the order, always shown on their own. */
export function activeFilters(search: AdvancedSearch): ActiveFilter[] {
  const out: ActiveFilter[] = [];
  if (search.term.trim()) out.push({ key: "term", label: say("Text"), value: search.term.trim(), clear: (s) => { s.term = ""; } });
  if (search.name || search.type) out.push({ key: "name", label: say("Item"), value: [search.name, search.type, search.disc && `(${search.disc})`].filter(Boolean).join(" "), names: [search.name, search.type, search.disc && `(${search.disc})`].filter(Boolean), clear: (s) => { s.name = s.type = s.disc = ""; } });
  for (const section of SECTIONS)
    for (const f of section.filters) {
      const v = search.filters[section.id]?.[f.id];
      if (!v) continue;
      const option = v.option !== undefined ? (filterDef(section.id, f.id)?.option?.options.find((o) => o.id === v.option)?.text ?? v.option) : "";
      out.push({
        key: `${section.id}.${f.id}`, label: f.text ?? f.id, value: [rangeText(v), option, v.input].filter(Boolean).join(" "), off: search.off.includes(section.id),
        clear: (s) => setFilter(s, section.id, f.id, { min: undefined, max: undefined, option: undefined, input: undefined }),
      });
    }
  search.stats.forEach((g, gi) => g.rows.forEach((r, ri) => {
    if (r.disabled) return;
    out.push({
      key: `stat.${gi}.${ri}`, label: statText(r.id).split("\n")[0]!, stat: statText(r.id), value: isWeighted(g.type) ? `× ${r.weight ?? 1}` : rangeText(r), off: g.disabled,
      clear: (s) => { s.stats[gi]!.rows = s.stats[gi]!.rows.filter((_, i) => i !== ri); checkSort(s); },
    });
  }));
  return out;
}

// --- From an item ------------------------------------------------------------------------------

/** The item's own values, shown beside the filters they belong to: "section.filter" → value. */
export type ItemHints = Record<string, number>;
/** What the item's values can be adjusted over: "section.filter" or a stat → its sliders. */
export type ItemSliders = Record<string, Adjustable[]>;
export interface ItemStart {
  sliders: ItemSliders;
  search: AdvancedSearch;
  hints: ItemHints;
}

/** The price check's search, its unticked modifiers added switched off, ready to be ticked. */
export function startFromPriceCheck(item: ParsedItem, found: TradeRows, picks: Picks, query: object): ItemStart {
  const search = searchFromQuery(query);
  const hints: ItemHints = {};
  const sliders: ItemSliders = {};
  const slide = (key: string, a: Adjustable | undefined) => { if (a) (sliders[key] ??= []).push(a); };
  const first = search.stats[0]!;
  // Left out of the search, their modifier already asks for them: there, but switched off.
  const implied = impliedTotals(found.rows, picks);
  for (const r of found.rows) {
    // The item's quality, with its other plain values below.
    if (r.target.kind === "type") continue;
    const filter = r.target.kind === "equipment" ? `equipment_filters.${r.target.id}` : r.target.kind === "map" ? `map_filters.${r.target.id}` : undefined;
    for (const key of filter ? [filter] : [r.target.id, ...(r.target.kind === "stat" ? r.target.alts ?? [] : [])]) slide(key, adjustable(r));
    if (filter) hints[filter] = r.value;
    else if ((!picks[r.key]?.checked || implied.has(r.key)) && !item.gem) {
      first.rows.push({ id: r.target.id, disabled: true, ...range(picks[r.key] ?? {}) });
    }
  }
  const hint = (key: string, value: number | undefined) => {
    if (value === undefined || !Number.isFinite(value)) return;
    hints[key] = value;
    slide(key, wholeValue(value));
  };
  hint("type_filters.ilvl", item.itemLevel);
  hint("type_filters.quality", item.quality);
  hint("req_filters.lvl", item.requiredLevel);
  hint("misc_filters.gem_level", item.gem?.level);
  hint("misc_filters.gem_sockets", item.gem?.supportSockets);
  hint("misc_filters.stack_size", item.stackSize);
  hint("misc_filters.unidentified_tier", item.unidentifiedTier);
  return { search, hints, sliders };
}

/** The search the price check opens with, for an item just copied. */
export function startFromItem(item: ParsedItem, data: ModData, options: Partial<TradeOptions> = {}): ItemStart {
  const opts = startOptions(item, options);
  const found = tradeRows(item, data);
  const picks = presetPicks(found, "similar", opts);
  return startFromPriceCheck(item, found, picks, tradeQuery(found, picks, opts, item));
}

// --- The bulk exchange -------------------------------------------------------------------------

export interface ExchangeSearch {
  status: string;
  /** Exchange ids: what I pay with, what I want. */
  have: string[];
  want: string[];
  minimum?: number;
  /** Only offers the seller has the stock for. */
  fulfillable: boolean;
  account: string;
  collapse: boolean;
}
export const emptyExchange = (status: string = DEFAULT_TRADE_OPTIONS.saleType): ExchangeSearch => ({
  status, have: ["exalted", "divine", "chaos"], want: [], fulfillable: false, account: "", collapse: false,
});
const EXCHANGE_ITEMS = new Map(TRADE_DATA.exchange.flatMap((g) => g.entries).map((e) => [e[0], e]));
export const exchangeName = (id: string) => EXCHANGE_ITEMS.get(id)?.[1] ?? id;
export const exchangeIcon = (id: string) => (EXCHANGE_ITEMS.get(id)?.[2] ? CDN + EXCHANGE_ITEMS.get(id)![2] : undefined);

export function exchangeFilters(x: ExchangeSearch): Record<string, unknown> {
  return {
    status: { option: x.status }, have: payingWith(x.have, x.want), want: x.want,
    ...(x.minimum ? { minimum: x.minimum } : {}),
    ...(x.fulfillable ? { fulfillable: true } : {}),
    ...(x.account.trim() ? { account: x.account.trim() } : {}),
    ...(x.collapse ? { collapse: true } : {}),
  };
}
export const buildExchangeQuery = (x: ExchangeSearch) => ({ query: exchangeFilters(x), sort: { have: "asc" }, engine: "new" });
export const exchangeSiteUrl = (x: ExchangeSearch, league: string) => exchangeSearchUrl(exchangeFilters(x), league);

/** A search as written in a problem recording: it says that a seller was asked for, never who. */
export const loggedQuery = (query: object): string =>
  JSON.stringify(query, (key, value) => (key === "account" ? "(a seller)" : value));
