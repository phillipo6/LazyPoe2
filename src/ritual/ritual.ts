// src-tauri/src/ritual/mod.rs: what is written over the Ritual's "Favours" window. A price in the
// cell only when it is sure; anything else has a number, and the column says what to do.
import { language, short } from "../i18n";
import { formatPrice, PRICE_UNITS } from "../prices";
import { say } from "./words";

/** A reward the screen read found, in screen pixels (reader.rs). */
export interface Reward { x: number; y: number; width: number; height: number; kind: "unique" | "omen" | "stack" | null; name: string | null }
export interface Favours { state: "ready" | "missing"; right: number; top: number; bottom: number; cell: number; rewards: Reward[] }
/** One unique on one base, in the league's primary currency. */
export interface Quote { base: string; value: number; listings: number; corrupted: boolean; wide: boolean }
export interface Quotes { league: string; at: number; quotes: Record<string, Quote[]> }

export interface Band { x: number; y: number; width: number; height: number; text: string; number?: number; muted?: boolean; best?: boolean }
export interface Case { number: number; title: string; name?: string; text?: string }
export interface Layer { x: number; top: number; bottom: number; cell: number; note: string; bands: Band[]; best?: { text: string; name: string }; cases: Case[]; /** What to do with the numbered ones. */ hint?: string; line?: string }

/** What the labels' window is sent: where it is on the screen, and what it draws. */
export interface RitualShown { left: number; top: number; layer: Layer }

export interface Known {
  /** Omens and what stacks, by name (prices.ts). */
  values: Record<string, number>;
  /** What each unit is worth, in the primary currency. */
  worth: Record<string, number>;
  /** The units chosen in the options. */
  units: string[];
  /** Undefined: poe.ninja's uniques aren't there. */
  uniques: Record<string, Quote[]> | undefined;
  /** The Price check shortcut. */
  key: string;
  /** Options > Experimental: the best price stands out. */
  highlight: boolean;
  /** Where the prices are from, and their age. */
  note: string;
}

/** Bases whose prices are further apart than this: a range. */
const APART = 1.5;
/** Fewer listings: not a sure price. */
const FEW = 5;
/** Exalted Orbs from which the values of its modifiers matter. */
const DEAR = 20;

type Price = { sure: number } | { low: number; high: number } | { check: string } | { none: true };

function unit(value: number, { worth, units }: Known) {
  const known = PRICE_UNITS.filter((u) => worth[u.id]! > 0);
  const divine = known.find((u) => u.id === "divine");
  // As the Runeshape column: divines from one divine up, else the first of the other units chosen.
  return divine && value >= worth.divine! ? divine : (known.find((u) => u.id !== "divine" && units.includes(u.id)) ?? known.find((u) => u.id === "exalted") ?? divine);
}
function amount(value: number, known: Known, other = value) {
  const u = unit(value, known);
  if (!u) return "";
  const [a, b] = [Math.min(value, other), Math.max(value, other)].map((v) => formatPrice(v / known.worth[u.id]!));
  return `${a === b ? a : `${a}–${b}`} ${short(u.short)}`;
}

function uniquePrice(name: string, known: Known): Price {
  if (!known.uniques) return { check: say("noUniques") };
  const all = known.uniques[name] ?? [];
  // A corrupted one is another item: only when there is nothing else.
  const clean = all.filter((q) => !q.corrupted);
  const quotes = clean.length ? clean : all;
  if (!quotes.length) return { none: true };
  const values = quotes.map((q) => q.value);
  const [low, high] = [Math.min(...values), Math.max(...values)];
  if (high > low * APART) return { low, high };
  const price = amount(high, known);
  if (!clean.length) return { check: say("corrupted", { price }) };
  if (quotes.reduce((n, q) => n + q.listings, 0) < FEW) return { check: say("few", { price }) };
  if (quotes.some((q) => q.wide) && high >= DEAR * (known.worth.exalted ?? 0)) return { check: say("values", { price }) };
  return { sure: high };
}

function priceOf({ kind, name }: Reward, known: Known): Price {
  if (kind === "unique") return uniquePrice(name!, known);
  const value = known.values[name!];
  if (!(value! > 0)) return { none: true };
  // How many there are isn't read.
  return kind === "stack" ? { check: say("each", { price: amount(value!, known) }) } : { sure: value! };
}

export function ritualLayer(favours: Favours, known: Known): Layer {
  const { cell, top, bottom, right } = favours;
  // Past the frame of the game's window.
  const layer: Layer = { x: Math.round(right + cell * 0.8), top, bottom, cell, note: known.note, bands: [], cases: [] };
  if (favours.state === "missing") return { ...layer, line: say("missing") };
  if (!favours.rewards.length) return { ...layer, line: say("none") };
  /** The same case twice has one number. */
  const numbered = (title: string, text?: string, name?: string) => {
    let found = layer.cases.find((c) => c.title === title && c.name === name);
    if (!found) layer.cases.push((found = { number: layer.cases.length + 1, title, name, text }));
    return found.number;
  };
  const sure: { value: number; band: Band; name: string }[] = [];
  for (const reward of favours.rewards) {
    const band: Band = { x: reward.x, y: reward.y, width: reward.width, height: reward.height, text: "?" };
    layer.bands.push(band);
    if (!reward.name) {
      Object.assign(band, { muted: true, number: numbered(say("unknown")) });
      continue;
    }
    const price = priceOf(reward, known);
    if ("sure" in price) {
      band.text = amount(price.sure, known);
      sure.push({ value: price.sure, band, name: reward.name });
    } else if ("low" in price) {
      band.text = amount(price.high, known, price.low);
      band.number = numbered(band.text, say("base"), reward.name);
    } else if ("check" in price) {
      Object.assign(band, { text: say("check"), number: numbered(say("checkIt"), price.check, reward.name) });
    } else {
      Object.assign(band, { text: say("noPrice"), muted: true, number: numbered(say("noKnown"), undefined, reward.name) });
    }
  }
  if (layer.cases.length) layer.hint = say("hint", { key: known.key });
  const best = sure.sort((a, b) => b.value - a.value)[0];
  if (best) {
    layer.best = { text: best.band.text, name: best.name };
    if (known.highlight && sure.length > 1) best.band.best = true;
  }
  return layer;
}

// ---------- The option (RitualSettings.vue)

export interface Status {
  on: boolean;
  set: { at: number; count: number; bytes: number } | null;
  job: { running: boolean; again: boolean; progress: { done: number; total: number; bytes: number }; error: string | null; wait: number | null } | null;
  /** Pictures already there, and how many are wanted. */
  unfinished: [number, number] | null;
  folder: string;
}

const count = (n: number) => n.toLocaleString(language.value);
const megabytes = (bytes: number) => say("size", { n: (bytes / 1e6).toLocaleString(language.value, { minimumFractionDigits: 1, maximumFractionDigits: 1 }) });

export const someText = (done: number, total: number) => say("some", { done: count(done), total: count(total) });

export function progressText({ done, total, bytes }: NonNullable<Status["job"]>["progress"]) {
  return total ? `${someText(done, total)} · ${say("received", { size: megabytes(bytes) })}` : say("list");
}
export function setText({ at, count: n, bytes }: NonNullable<Status["set"]>) {
  const day = new Date(at * 1000).toLocaleDateString(language.value === "en" ? "en-GB" : language.value, { day: "numeric", month: "long", year: "numeric" });
  return say("set", { count: count(n), day, size: megabytes(bytes) });
}
export const waitText = (seconds: number) => (seconds > 90 ? say("minutes", { n: Math.ceil(seconds / 60) }) : say("seconds", { n: seconds }));

export const TERMS = "https://www.pathofexile.com/legal/terms-of-use-and-privacy-policy";
