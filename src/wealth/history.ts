// Wealth history, kept on this PC only. One point per Refresh: the tab just read, the latest
// reading of every other tab of the league, and the prices of that moment (never recomputed).
import type { Count } from "./count";
import type { ReadSlot } from "./reader";
import type { PlayedMark } from "./played";
import { migrateV1 } from "./migrate";
import { packArchive, unpackArchive } from "./archive-file";
import { setOwnItem } from "../storage-room";
import { CURRENCY, TAB_NAMES, type TabKind } from "./tab-kinds";

/** `kind`: which of the game's fixed tabs it is; none: a Currency tab, the only kind there was. There can be
 * several Currency tabs, named by the user, and one tab of each other kind in a league. */
export interface Tab { id: string; name: string; league: string; kind?: TabKind }
export interface Quote { league: string; fetchedAt: number; values: Record<string, number>; units: Partial<Record<"exalted" | "divine" | "chaos", number>> }
/** Counters by currency name. */
export interface Reading { at: number; counts: Record<string, Count> }
export interface Point {
  id: string;
  league: string;
  at: number;
  /** The tab read by this Refresh (null once that tab was removed). */
  tabId: string | null;
  readings: Record<string, Reading>;
  /** Prices in the league's primary currency, as they were; null: none were available. */
  quote: Omit<Quote, "league"> | null;
  played: PlayedMark | null;
}
export interface Archive { version: 2; tabs: Tab[]; points: Point[] }
type Store = Pick<Storage, "getItem" | "setItem" | "removeItem">;

export const STORAGE_KEY = "lazypoe2-wealth-v3";
/** The formats before: left untouched after the migration, as the copy of the old data. The second one is this archive, written whole. */
export const SECOND_KEY = "lazypoe2-wealth-v2";
export const OLD_KEY = "lazypoe2-wealth-v1";
/** Points kept in each league: the oldest ones of that league go first. A dozen tabs make a dozen points. */
export const RETENTION = 600;
/** Characters kept: the WebView refuses a little over 5 million in all (see storage-room.ts). Beyond, the oldest points go. */
const MAX_SIZE = 2_000_000;

export const latest = <T>(list: T[]): T | undefined => list[list.length - 1];
export const emptyArchive = (): Archive => ({ version: 2, tabs: [], points: [] });
export const sameLeague = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();
export const kindOf = (tab: Tab): TabKind => tab.kind ?? CURRENCY;
export const tabsOf = (archive: Archive, league: string) => archive.tabs.filter((t) => sameLeague(t.league, league));
export const pointsOf = (archive: Archive, league: string) => archive.points.filter((p) => sameLeague(p.league, league));

/** The quantity counted: an abbreviated counter ("21.6K") counts for its lower bound; null: unknown. */
export const quantity = (count: Count | undefined): number | null =>
  count?.kind === "exact" ? count.value : count?.kind === "approximate" ? count.lower : null;

const positive = (n: number | undefined): n is number => n !== undefined && Number.isFinite(n) && n > 0;

/** The price of one, in a unit, at the point's own rates; null: no price. */
export function unitPrice(point: Point, name: string, unit: "exalted" | "divine"): number | null {
  const price = point.quote?.values[name], rate = point.quote?.units[unit];
  return positive(price) && positive(rate) ? price / rate : null;
}

/** What a counter is worth in divines at the point's rates; null: unreadable, or no price. */
export function slotValue(point: Point, tabId: string, name: string): number | null {
  const n = quantity(point.readings[tabId]?.counts[name]);
  if (n === null) return null;
  if (n === 0) return 0;
  const each = unitPrice(point, name, "divine");
  return each === null ? null : n * each;
}

export interface Total { divine: number | null; unreadable: number; unpriced: number }
/** One tab of the point, or all of them. `divine` is null when the point has no divine rate. */
export function totalOf(point: Point, tabId?: string): Total {
  const total: Total = { divine: positive(point.quote?.units.divine) ? 0 : null, unreadable: 0, unpriced: 0 };
  for (const id of tabId ? [tabId] : Object.keys(point.readings)) {
    for (const [name, count] of Object.entries(point.readings[id]?.counts ?? {})) {
      const value = slotValue(point, id, name);
      if (count.kind === "unknown") total.unreadable++;
      else if (value === null) total.unpriced++;
      else if (total.divine !== null) total.divine += value;
    }
  }
  return total;
}

/** The currencies left out of the total, by reason, each named once whatever the number of tabs. */
export function uncounted(point: Point, tabId?: string): { unreadable: string[]; unpriced: string[] } {
  const unreadable = new Set<string>(), unpriced = new Set<string>();
  for (const id of tabId ? [tabId] : Object.keys(point.readings))
    for (const [name, count] of Object.entries(point.readings[id]?.counts ?? {}))
      if (count.kind === "unknown") unreadable.add(name);
      else if (slotValue(point, id, name) === null) unpriced.add(name);
  return { unreadable: [...unreadable], unpriced: [...unpriced] };
}

/** The first names, then how many more: "A, B, C +2". */
export const firstNames = (names: string[], most = 3): string =>
  names.slice(0, most).join(", ") + (names.length > most ? ` +${names.length - most}` : "");

/** The league's curve, in divines at each point's archived rates (points without a rate are left out). */
export const series = (archive: Archive, league: string) =>
  pointsOf(archive, league).flatMap((p) => {
    const { divine } = totalOf(p);
    return divine === null ? [] : [{ id: p.id, at: p.at, value: divine }];
  });

export function addTab(archive: Archive, name: string, league: string): { archive: Archive; id: string } {
  const clean = name.trim();
  if (!clean) throw new Error("Give the tab a name.");
  if (tabsOf(archive, league).some((t) => sameLeague(t.name, clean))) throw new Error("A tab already has this name.");
  const id = crypto.randomUUID();
  return { id, archive: { ...archive, tabs: [...archive.tabs, { id, name: clean, league }] } };
}

/** The tab of this kind: the chosen one among the Currency tabs, else the league's only one, added the first time it is read. */
export function tabFor(archive: Archive, league: string, kind: TabKind, chosen: string): { archive: Archive; id: string } {
  const tabs = tabsOf(archive, league).filter((t) => kindOf(t) === kind);
  const tab = tabs.find((t) => t.id === chosen) ?? tabs[0];
  if (tab) return { archive, id: tab.id };
  const id = crypto.randomUUID();
  const added: Tab = { id, name: TAB_NAMES[kind], league, ...(kind === CURRENCY ? {} : { kind }) };
  return { id, archive: { ...archive, tabs: [...archive.tabs, added] } };
}

/** Removes the tab and all it read. Points that held nothing else go with it. */
export function removeTab(archive: Archive, tabId: string): Archive {
  return {
    ...archive,
    tabs: archive.tabs.filter((t) => t.id !== tabId),
    points: archive.points.flatMap((p) => {
      if (!(tabId in p.readings)) return [p];
      const { [tabId]: _removed, ...readings } = p.readings;
      return Object.keys(readings).length ? [{ ...p, readings, tabId: p.tabId === tabId ? null : p.tabId }] : [];
    }),
  };
}

/** Adds the reading of one tab; the league's other tabs keep their latest one. */
export function addReading(archive: Archive, tabId: string, rows: ReadSlot[], quote: Quote, at: number, played: PlayedMark | null): Archive {
  const tab = archive.tabs.find((t) => t.id === tabId);
  if (!tab) throw new Error("Choose the tab open in the game.");
  if (!sameLeague(tab.league, quote.league)) throw new Error("These prices are for another league.");
  const known = new Set(tabsOf(archive, tab.league).map((t) => t.id));
  const before: Record<string, Reading> = latest(pointsOf(archive, tab.league))?.readings ?? {};
  const counts = Object.fromEntries(rows.flatMap((r) => (r.name ? [[r.name, r.count] as const] : [])));
  // Copies: a later price refresh never changes a saved point. The other tabs' readings are shared with the point before.
  const copy = <T>(value: T) => JSON.parse(JSON.stringify(value)) as T;
  const readings = { ...Object.fromEntries(Object.entries(before).filter(([id]) => known.has(id))), [tabId]: copy({ at, counts }) };
  const names = new Set(Object.values(readings).flatMap((r) => Object.keys(r.counts)));
  const point: Point = {
    id: crypto.randomUUID(), league: tab.league, at, tabId, readings, played,
    quote: copy({ fetchedAt: quote.fetchedAt, units: quote.units, values: Object.fromEntries(Object.entries(quote.values).filter(([n]) => names.has(n))) }),
  };
  const next = { ...archive, points: [...archive.points, point] };
  const dropped = new Set(pointsOf(next, tab.league).slice(0, -RETENTION));
  return { ...next, points: next.points.filter((p) => !dropped.has(p)) };
}

const isCount = (c: Count | null) => !!c && (c.kind === "unknown" || (c.kind === "exact" && Number.isFinite(c.value)) ||
  (c.kind === "approximate" && Number.isFinite(c.lower) && Number.isFinite(c.upperExclusive)));
const isArchive = (a: Archive | null): a is Archive =>
  a?.version === 2 && Array.isArray(a.tabs) && Array.isArray(a.points) &&
  a.tabs.every((t) => t && [t.id, t.name, t.league, t.kind ?? ""].every((v) => typeof v === "string")) &&
  a.points.every((p) => p && typeof p.id === "string" && typeof p.league === "string" && Number.isFinite(p.at) && !!p.readings &&
    (p.quote === null || (!!p.quote?.values && !!p.quote.units)) &&
    Object.values(p.readings).every((r) => r && Number.isFinite(r.at) && !!r.counts && Object.values(r.counts).every(isCount)));

/** Reads the archive. The first time, an older format is converted; its own entry is never written to. */
export function loadArchive(storage: Store): Archive {
  const raw = storage.getItem(STORAGE_KEY);
  const second = raw === null ? storage.getItem(SECOND_KEY) : null;
  const first = raw === null && second === null ? storage.getItem(OLD_KEY) : null;
  if (raw === null && second === null && first === null) return emptyArchive();
  let archive: Archive | null = null;
  try {
    archive = raw !== null ? unpackArchive(raw) : second !== null ? (JSON.parse(second) as Archive) : migrateV1(JSON.parse(first!));
  } catch {
    // Reported below.
  }
  if (!isArchive(archive)) throw new Error("The saved Wealth data is damaged. Export it, then delete it to start again.");
  return raw === null ? saveArchive(storage, archive) : archive;
}

/** What was saved: the archive, without its oldest points if it was too large. */
export function saveArchive(storage: Store, archive: Archive): Archive {
  let text = packArchive(archive);
  while (text.length > MAX_SIZE && archive.points.length > 1) {
    archive = { ...archive, points: archive.points.slice(Math.ceil(archive.points.length / 20)) };
    text = packArchive(archive);
  }
  setOwnItem(storage, STORAGE_KEY, text);
  return archive;
}

/** The saved text, whatever its format: for an export when it can't be read. */
export const savedText = (storage: Pick<Store, "getItem">) => storage.getItem(STORAGE_KEY) ?? storage.getItem(SECOND_KEY) ?? storage.getItem(OLD_KEY) ?? "";

/** Everything, the old formats' copies included (otherwise they would come back at the next start). */
export function deleteAll(storage: Store): Archive {
  for (const key of [STORAGE_KEY, SECOND_KEY, OLD_KEY]) storage.removeItem(key);
  return emptyArchive();
}
