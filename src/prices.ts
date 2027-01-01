// Currency prices from poe.ninja (public PoE2 economy API), fetched by the backend.
// Refreshed at most once an hour per league; the last prices are kept between launches.
import { reactive } from "vue";
import { invoke } from "@tauri-apps/api/core";
import { debugLog } from "./debug";
import type { Settings } from "./settings";

export interface PriceLeague {
  name: string;
  displayName: string;
  hardcore: boolean;
  indexed: boolean;
  /** The league in poe.ninja's page addresses ("conquerorsofwraeclast"). */
  url?: string;
}

export type PriceUnit = "exalted" | "chaos" | "divine";
export const PRICE_UNITS: { id: PriceUnit; name: string; short: string }[] = [
  { id: "exalted", name: "Exalted Orb", short: "ex" },
  { id: "chaos", name: "Chaos Orb", short: "c" },
  { id: "divine", name: "Divine Orb", short: "div" },
];

/** Overviews read: every category of poe.ninja's PoE2 economy (must match prices.rs). */
const CATEGORIES = ["Currency", "Fragments", "Abyss", "UncutGems", "LineageSupportGems", "Essences", "SoulCores", "Idols", "Runes", "Ritual", "Expedition", "Delirium", "Breach", "Verisium", "Forgemarks"];
/** Each category's part of poe.ninja's page addresses (Forgemarks: not known, no page). */
export const CATEGORY_PAGES: Record<string, string> = {
  Currency: "currency", Fragments: "fragments", Abyss: "abyssal-bones", UncutGems: "uncut-gems",
  LineageSupportGems: "lineage-support-gems", Essences: "essences", SoulCores: "soul-cores", Idols: "idols",
  Runes: "runes", Ritual: "omens", Expedition: "expedition", Delirium: "liquid-emotions",
  Breach: "breach-catalyst", Verisium: "verisium",
};
/** What each category holds, as shown (t()). */
export const CATEGORY_NAMES: Record<string, string> = {
  Currency: "Currency", Fragments: "Fragments", Abyss: "Abyssal Bones", UncutGems: "Uncut Gems", LineageSupportGems: "Lineage Support Gems",
  Essences: "Essences", SoulCores: "Soul Cores", Idols: "Idols", Runes: "Runes", Ritual: "Omens", Expedition: "Expedition",
  Delirium: "Liquid Emotions", Breach: "Catalysts", Verisium: "Verisium", Forgemarks: "Forgemarks",
};
const MAX_AGE = 60 * 60 * 1000;
const STORAGE_KEY = "lazypoe2-prices";

interface Overview {
  /** The rates, repeated in every category: how many of each for one of the primary currency. */
  core?: { primary?: string; rates?: Record<string, number> };
  items?: { id: string; name: string; detailsId?: string }[];
  lines?: {
    id: string;
    primaryValue: number;
    volumePrimaryValue?: number;
    sparkline?: { totalChange?: number; data?: (number | null)[] };
  }[];
}
interface Snapshot {
  league: string;
  fetchedAt: number;
  /** Value of each item, by English name, in the league's primary currency. */
  values: Record<string, number>;
  /** Value of each price unit in that same currency. */
  units: Partial<Record<PriceUnit, number>>;
  /** How many categories it was fetched from: fewer than now, it is fetched again. */
  categories?: number;
  /** The categories that never arrived: their items have no price here, which isn't a price of zero. */
  missing?: string[];
  /** The league's primary currency, all values are in ("divine"). */
  primary?: string;
  /** By name: the last 7 days (change in % each day, from the first known one) and the trade volume an hour. */
  trends?: Record<string, Trend>;
  /** The league in poe.ninja's page addresses. */
  leagueUrl?: string;
  /** By name: the item's page on poe.ninja, after the league ("currency/divine-orb"). */
  pages?: Record<string, string>;
}

export interface Trend {
  /** Change over the 7 days, in %. */
  change: number;
  /** Change each day, in % (null: no data that day). */
  days: (number | null)[];
  /** Traded an hour, in the league's primary currency. */
  volume?: number;
}

export const prices = reactive<{ snapshot: Snapshot | null; leagues: PriceLeague[]; error: string; /** Categories the last refresh didn't get. */ failed: string[] }>({
  snapshot: loadSnapshot(),
  leagues: [],
  error: "",
  failed: [],
});

function loadSnapshot(): Snapshot | null {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "null");
  } catch {
    return null;
  }
}

// Prices fetched in another window (the options' refresh button): shown here too.
window.addEventListener("storage", (e) => {
  if (e.key === STORAGE_KEY) prices.snapshot = loadSnapshot();
});

/** Prices another window saved more recently than ours. */
function adoptNewer() {
  const stored = loadSnapshot();
  if (stored && (!prices.snapshot || stored.fetchedAt > prices.snapshot.fetchedAt || (stored.league === prices.snapshot.league && stored.fetchedAt === prices.snapshot.fetchedAt && (stored.categories ?? 0) > (prices.snapshot.categories ?? 0)))) prices.snapshot = stored;
}

/** After a refusal, how long the leagues already known are kept before asking again. */
const LEAGUES_RETRY = 5 * 60 * 1000;
/** From when the leagues are asked again: a new one can start while the app runs. */
let leaguesUntil = Infinity;
let askingLeagues: Promise<PriceLeague[]> | null = null;
/** Trade leagues, without the leftovers of the game's Early Access. Asked at most once an hour. */
export async function loadLeagues(): Promise<PriceLeague[]> {
  if (prices.leagues.length && Date.now() < leaguesUntil) return prices.leagues;
  try {
    const all = await (askingLeagues ??= invoke<PriceLeague[]>("price_leagues").finally(() => (askingLeagues = null)));
    const leagues = all.filter((l) => !/early access/i.test(l.name));
    if (!leagues.length && prices.leagues.length) throw new Error("poe.ninja lists no league");
    prices.leagues = leagues;
    leaguesUntil = Date.now() + MAX_AGE;
  } catch (e) {
    if (!prices.leagues.length) throw e;
    leaguesUntil = Date.now() + LEAGUES_RETRY;
  }
  return prices.leagues;
}

/** The current softcore trade league: the first one poe.ninja actively follows ("": not known). */
export function currentLeague(leagues: PriceLeague[]): string {
  return (leagues.find((l) => !l.hardcore && l.indexed) ?? leagues.find((l) => !l.hardcore) ?? { name: "" }).name;
}

/** The league the settings point to; empty = the current softcore trade league. */
export async function resolveLeague(league: string): Promise<string> {
  const name = league || currentLeague(await loadLeagues());
  if (!name) throw new Error("poe.ninja lists no current league");
  return name;
}

/** After a failed refresh, how long before asking again: longer each time it fails, an hour at most. */
const RETRY_DELAYS = [2, 5, 15, 30, 60].map((minutes) => minutes * 60 * 1000);
const RETRY_KEY = "lazypoe2-prices-retry";
/** The failed refresh waiting for its next try, shared by the app's windows and kept between launches. */
interface Retry {
  league: string;
  fails: number;
  at: number;
}
function loadRetry(league: string): Retry | null {
  try {
    const r = JSON.parse(localStorage.getItem(RETRY_KEY) ?? "null");
    return r?.league === league && Number.isFinite(r.fails) && Number.isFinite(r.at) ? r : null;
  } catch {
    return null;
  }
}
const retryDelay = (fails: number) => RETRY_DELAYS[Math.min(fails, RETRY_DELAYS.length) - 1] ?? RETRY_DELAYS[0]!;
const saveRetry = (league: string, fails: number) =>
  localStorage.setItem(RETRY_KEY, JSON.stringify({ league, fails, at: Date.now() + retryDelay(fails) } satisfies Retry));

let asked: Settings["prices"] | undefined;
let timer: ReturnType<typeof setTimeout> | undefined;
/** Tries again on its own once the delay is over, with the settings of that moment. */
function retryIn(ms: number) {
  clearTimeout(timer);
  timer = setTimeout(() => {
    timer = undefined;
    void refreshPrices(asked);
  }, ms + 1000);
}
/** The league itself couldn't be found: nothing to attach a retry to but this window. */
let noLeague = { fails: 0, at: 0 };

/** What the categories received say, in the league's primary currency. */
function readOverviews(overviews: (Overview & { page?: string })[]): Pick<Snapshot, "values" | "units" | "primary"> & Required<Pick<Snapshot, "trends" | "pages">> {
  const pages: Record<string, string> = {};
  const values: Record<string, number> = {};
  const trends: Record<string, Trend> = {};
  const byId: Record<string, number> = {};
  for (const o of overviews) {
    const names = new Map((o.items ?? []).map((i) => [i.id, i.name]));
    for (const i of o.items ?? []) if (o.page && i.detailsId) pages[i.name] ??= `${o.page}/${i.detailsId}`;
    for (const line of o.lines ?? []) {
      if (!Number.isFinite(line.primaryValue) || line.primaryValue <= 0) continue;
      byId[line.id] ??= line.primaryValue;
      const name = names.get(line.id);
      if (name) values[name] = line.primaryValue;
      if (name && line.sparkline)
        trends[name] = { change: line.sparkline.totalChange ?? 0, days: line.sparkline.data ?? [], volume: line.volumePrimaryValue };
    }
  }
  // Every category repeats the rates: they do without the Currency one. "268 Exalted Orbs for one."
  const core = overviews.find((o) => o.core?.primary)?.core;
  const units: Snapshot["units"] = {};
  for (const u of PRICE_UNITS) {
    const rate = core?.rates?.[u.id];
    const value = byId[u.id] ?? (core?.primary === u.id ? 1 : rate && Number.isFinite(rate) && rate > 0 ? 1 / rate : undefined);
    if (value) units[u.id] = value;
  }
  return { values, units, trends, pages, primary: core?.primary };
}

let loading: Promise<void> | null = null;
let loadingKey: string | null = null;
let generation = 0;
/**
 * Fetches the prices if they are missing, older than an hour or for another league (or now: force).
 * What arrived is kept when a category fails, and that category alone is asked for again later. An
 * incomplete answer never takes the place of complete prices of the same league.
 */
export function refreshPrices(settings: Settings["prices"] | undefined, force = false): Promise<void> {
  asked = settings;
  if (!settings?.enabled) return Promise.resolve();
  const key = settings.league ?? "";
  if (loading && loadingKey === key) return loading;
  const mine = ++generation;
  loadingKey = key;
  loading = (async () => {
    let league = "";
    let fails = 0;
    try {
      adoptNewer();
      if (!force && noLeague.at > Date.now()) return;
      league = await resolveLeague(settings.league ?? "");
      noLeague = { fails: 0, at: 0 };
      if (mine !== generation) return;
      // Never show quotes from the previous league while this league is loading.
      if (prices.snapshot && prices.snapshot.league !== league) {
        prices.snapshot = null;
        localStorage.removeItem(STORAGE_KEY);
      }
      const s = prices.snapshot;
      const fresh = !!s && Date.now() - s.fetchedAt < MAX_AGE;
      const complete = !!s && s.categories === CATEGORIES.length && !!s.trends && !!s.pages;
      if (!force && complete && fresh) {
        prices.failed = [];
        prices.error = "";
        return;
      }
      const retry = loadRetry(league);
      fails = retry?.fails ?? 0;
      if (retry && !force) {
        if (retry.at > Date.now()) {
          if (!timer) retryIn(retry.at - Date.now());
          return;
        }
        // Taken by this window: another one doesn't send the same requests meanwhile.
        saveRetry(league, fails);
      }
      // Recent but incomplete: only what is missing.
      const partial = !!s && !complete && !!s.missing?.length;
      const wanted = partial && fresh && !force ? CATEGORIES.filter((c) => s.missing!.includes(c)) : CATEGORIES;
      const failures: string[] = [];
      const answers = await Promise.all(
        wanted.map((category) =>
          invoke<Overview>("price_overview", { league, category }).then(
            (o) => [{ ...o, page: CATEGORY_PAGES[category] }],
            (e) => {
              debugLog(`prices: ${category} of ${league} failed: ${e}`);
              failures.push(category);
              return [];
            },
          ),
        ),
      );
      const leagueUrl = (await loadLeagues().catch(() => [] as PriceLeague[])).find((l) => l.name === league)?.url ?? s?.leagueUrl;
      if (mine !== generation) return;
      failures.sort();
      const got = readOverviews(answers.flat());
      if (!failures.length && !Object.keys(got.values).length && wanted === CATEGORIES) throw new Error("no prices for this league");
      const now = Date.now();
      // Completed or added to: the prices already there keep their age, the oldest one's.
      const merged = partial && (wanted !== CATEGORIES || failures.length > 0);
      const mixed = merged && !!s.primary && !!got.primary && s.primary !== got.primary;
      const missing = merged ? CATEGORIES.filter((c) => s.missing!.includes(c) && (failures.includes(c) || !wanted.includes(c))) : [...failures];
      const keep = mixed || (failures.length > 0 && ((!!s && !partial) || !Object.keys(got.values).length));
      if (!keep)
        prices.snapshot = {
          league, leagueUrl,
          fetchedAt: merged ? s.fetchedAt : now,
          ...(merged
            ? { values: { ...s.values, ...got.values }, units: { ...s.units, ...got.units }, trends: { ...s.trends, ...got.trends }, pages: { ...s.pages, ...got.pages }, primary: got.primary ?? s.primary }
            : got),
          categories: CATEGORIES.length - missing.length,
          ...(missing.length ? { missing } : {}),
        };
      if (!keep) localStorage.setItem(STORAGE_KEY, JSON.stringify(prices.snapshot));
      prices.failed = failures;
      prices.error = failures.length ? `Incomplete prices for ${league}: ${failures.join(", ")}` : "";
      if (failures.length || mixed) {
        saveRetry(league, fails + 1);
        retryIn(retryDelay(fails + 1));
      } else {
        clearTimeout(timer);
        timer = undefined;
        localStorage.removeItem(RETRY_KEY);
      }
      const units = prices.snapshot?.units ?? {};
      debugLog(`prices: ${Object.keys(got.values).length} prices of ${league} fetched, ${failures.length} categories missing (1 div = ${units.divine ? (units.divine / (units.exalted ?? 1)).toFixed(1) : "?"} ex)`);
    } catch (e) {
      if (mine !== generation) return;
      prices.failed = [];
      prices.error = e instanceof Error ? e.message : String(e);
      if (league) saveRetry(league, fails + 1);
      else noLeague = { fails: noLeague.fails + 1, at: Date.now() + retryDelay(noLeague.fails + 1) };
      retryIn(retryDelay(league ? fails + 1 : noLeague.fails));
      debugLog(`prices: failed: ${e}`);
    } finally {
      if (mine === generation) {
        loading = null;
        loadingKey = null;
      }
    }
  })();
  return loading;
}

/** The prices kept, only if they are this league's ("": not known): never another league's instead. */
export const pricesOf = (league: string): Snapshot | null => (league && prices.snapshot?.league === league ? prices.snapshot : null);

/** The gem poe.ninja has a price for, in the league searched: Lineage Support Gems only. Another
 *  gem can have the name of a rune ("Concussive Runes"), whose price isn't its own. */
export function quotedGem(item: { gem?: unknown; baseType: string }, league: string): string | undefined {
  const s = pricesOf(league);
  if (!item.gem || !s || !(s.values[item.baseType]! > 0)) return undefined;
  return s.pages?.[item.baseType]?.startsWith(`${CATEGORY_PAGES.LineageSupportGems}/`) ? item.baseType : undefined;
}

/** The item's page on poe.ninja, in the prices' league (undefined: no known page). */
export function ninjaUrl(name: string): string | undefined {
  const s = prices.snapshot;
  const page = s?.pages?.[name];
  return s?.leagueUrl && page ? `https://poe.ninja/poe2/economy/${s.leagueUrl}/${page}` : undefined;
}

/** "0.17 ex · 0.03 div": the price of an item (English name) in the chosen units, or "" (count: a stack). */
export function priceLabel(name: string, units: string[], count = 1): string {
  const s = prices.snapshot;
  const value = s?.values[name];
  if (!s || value === undefined || !Number.isFinite(value) || value <= 0 || !Number.isSafeInteger(count) || count <= 0) return "";
  return PRICE_UNITS.filter((u) => units.includes(u.id) && Number.isFinite(s.units[u.id]) && s.units[u.id]! > 0)
    .map((u) => `${formatPrice((value * count) / s.units[u.id]!)} ${u.short}`)
    .join(" · ");
}

/** The same price in one unit, the one it reads best in: the smallest number that isn't under 1, else the largest.
 *  Never a currency in itself, when there is another. */
export function unitPrice(name: string, units: string[], count = 1): { amount: number; unit: PriceUnit } | undefined {
  const s = prices.snapshot, value = s?.values[name];
  if (!s || value === undefined || !Number.isFinite(value) || value <= 0) return undefined;
  const each = PRICE_UNITS.filter((u) => units.includes(u.id) && Number.isFinite(s.units[u.id]) && s.units[u.id]! > 0)
    .filter((u, _, all) => u.name !== name || all.length === 1)
    .map((u) => ({ amount: (value * count) / s.units[u.id]!, unit: u.id })).sort((a, b) => a.amount - b.amount);
  return each.find((p) => p.amount >= 1) ?? each[each.length - 1];
}

export function formatPrice(v: number): string {
  if (v >= 100) return String(Math.round(v));
  if (v >= 10) return v.toFixed(1).replace(/\.0$/, "");
  if (v >= 1) return v.toFixed(2).replace(/\.?0+$/, "");
  return v.toPrecision(2).replace(/\.?0+$/, "");
}

/** "722 ex": an amount of the league's primary currency, in the first of the chosen units. */
export function valueLabel(value: number, units: string[]): string {
  const s = prices.snapshot;
  if (!Number.isFinite(value) || value <= 0) return "";
  const u = PRICE_UNITS.find((x) => units.includes(x.id) && Number.isFinite(s?.units[x.id]) && s!.units[x.id]! > 0);
  return s && u ? `${formatPrice(value / s.units[u.id]!)} ${u.short}` : "";
}
