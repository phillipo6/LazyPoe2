// BETA ONLY (src-tauri/src/ritual/mod.rs): what is written over the Ritual's "Favours" window. A price in the
// cell only when it is sure; anything else has a number, and the column says what to do.
import { formatPrice, PRICE_UNITS } from "../prices";

/** A reward the screen read found, in screen pixels (reader.rs). */
export interface Reward { x: number; y: number; width: number; height: number; kind: "unique" | "omen" | "stack" | null; name: string | null }
export interface Favours { state: "ready" | "off" | "missing"; right: number; top: number; bottom: number; cell: number; rewards: Reward[] }
/** One unique on one base, in the league's primary currency. */
export interface Quote { base: string; value: number; listings: number; corrupted: boolean; wide: boolean }
export interface Quotes { league: string; at: number; quotes: Record<string, Quote[]> }

export interface Band { x: number; y: number; width: number; height: number; text: string; number?: number; muted?: boolean; best?: boolean }
export interface Case { number: number; title: string; name?: string; text?: string }
export interface Layer { x: number; top: number; bottom: number; cell: number; note: string; bands: Band[]; best?: { text: string; name: string }; cases: Case[]; /** What to do with the numbered ones. */ hint?: string; line?: string }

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
  return `${a === b ? a : `${a}–${b}`} ${u.short}`;
}

function uniquePrice(name: string, known: Known): Price {
  if (!known.uniques) return { check: "poe.ninja's prices of uniques didn't arrive." };
  const all = known.uniques[name] ?? [];
  // A corrupted one is another item: only when there is nothing else.
  const clean = all.filter((q) => !q.corrupted);
  const quotes = clean.length ? clean : all;
  if (!quotes.length) return { none: true };
  const values = quotes.map((q) => q.value);
  const [low, high] = [Math.min(...values), Math.max(...values)];
  if (high > low * APART) return { low, high };
  const about = `About ${amount(high, known)}`;
  if (!clean.length) return { check: `${about}, for corrupted ones only.` };
  if (quotes.reduce((n, q) => n + q.listings, 0) < FEW) return { check: `${about}, from very few listings.` };
  if (quotes.some((q) => q.wide) && high >= DEAR * (known.worth.exalted ?? 0)) return { check: `${about}, but it depends on its values.` };
  return { sure: high };
}

function priceOf({ kind, name }: Reward, known: Known): Price {
  if (kind === "unique") return uniquePrice(name!, known);
  const value = known.values[name!];
  if (!(value! > 0)) return { none: true };
  // How many there are isn't read.
  return kind === "stack" ? { check: `${amount(value!, known)} each.` } : { sure: value! };
}

export function ritualLayer(favours: Favours, known: Known): Layer {
  const { cell, top, bottom, right } = favours;
  // Past the frame of the game's window.
  const layer: Layer = { x: Math.round(right + cell * 0.8), top, bottom, cell, note: known.note, bands: [], cases: [] };
  if (favours.state === "off") return { ...layer, line: "Ritual rewards are off: Options → Experimental." };
  if (favours.state === "missing") return { ...layer, line: "The pictures aren't downloaded: Options → Experimental → Ritual rewards." };
  if (!favours.rewards.length) return { ...layer, line: "No reward seen." };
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
      Object.assign(band, { muted: true, number: numbered("Not recognised") });
      continue;
    }
    const price = priceOf(reward, known);
    if ("sure" in price) {
      band.text = amount(price.sure, known);
      sure.push({ value: price.sure, band, name: reward.name });
    } else if ("low" in price) {
      band.text = amount(price.high, known, price.low);
      band.number = numbered(band.text, "Depends on its base.", reward.name);
    } else if ("check" in price) {
      Object.assign(band, { text: "check", number: numbered("Check its price", price.check, reward.name) });
    } else {
      Object.assign(band, { text: "no price", muted: true, number: numbered("No known price", undefined, reward.name) });
    }
  }
  if (layer.cases.length) layer.hint = `Numbered: hover it in the game, then press ${known.key}.`;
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

const count = (n: number) => n.toLocaleString("en-US");
export const megabytes = (bytes: number) => `${(bytes / 1e6).toFixed(1)} MB`;

export function progressText({ done, total, bytes }: NonNullable<Status["job"]>["progress"]) {
  return total ? `${count(done)} of ${count(total)} pictures · ${megabytes(bytes)} received` : "Getting the list of the pictures…";
}
export function setText({ at, count: n, bytes }: NonNullable<Status["set"]>) {
  const day = new Date(at * 1000).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
  return `${count(n)} pictures, downloaded on ${day}, ${megabytes(bytes)} on this computer.`;
}
export const waitText = (seconds: number) => (seconds > 90 ? `Try again in ${Math.ceil(seconds / 60)} minutes.` : `Try again in ${seconds} s.`);

/** Read again in full, at their source, on 31 December 2026. Never reworded: what GGG says is between quotes. */
export const WORDS = {
  name: "Ritual rewards",
  badge: "beta only",
  help: "On the Ritual's Favours window, the screen read key writes the price at the bottom of each reward, and what to check in a small column. The rewards are recognised by their pictures: a doubt gives “?”, never a guess. Nothing is sent to the game.",
  before: "Before you turn it on",
  what: "LazyPoe2 will download about 1,100 pictures of items (about 15 MB) from web.poecdn.com, the picture server of Grinding Gear Games (GGG). It takes about half a minute. The list comes from the official trade site and poe.ninja.",
  where: "They are made smaller and kept on this computer only (about 5 MB), to recognise the rewards on your screen. You can delete them at any time.",
  position: "GGG has not agreed to this. Its Terms of Use say: “Under no circumstances, without the prior written approval of Grinding Gear Games, may you: Adapt, reproduce, store, distribute […] any part of the Website, Materials or Services other than in accordance with the Licence. […] Utilise any automated software or ‘bots’ in relation to your access or use of the Website, Materials or Services.” LazyPoe2 does not have this written approval. You decide.",
  notice: "This product isn't affiliated with or endorsed by Grinding Gear Games in any way.",
  terms: "GGG's Terms of Use",
  download: "Download",
  cancel: "Cancel",
  retry: "Retry",
  resume: "Resume",
  again: "Redownload",
  againHelp: "Asks for the list and every picture again. The ones you have are used until the new ones are all there.",
  off: "Turn off Ritual rewards?",
  keep: "Turn off, keep the pictures",
  erase: "Turn off and delete the pictures",
  lost: "The pictures are missing or damaged.",
  needsRead: "It works with the screen read key, which is off above.",
};
export const TERMS = "https://www.pathofexile.com/legal/terms-of-use-and-privacy-policy";
