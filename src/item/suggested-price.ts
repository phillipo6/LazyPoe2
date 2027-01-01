// The price check's simple view: one price to start from, out of the cheapest listings of a search already
// answered. What sellers ask, never what the item sold for. No request here.
import { worth } from "./gem-asking-price";

/** Marks a text shown through t(). */
const say = (text: string) => text;

export interface Ask { amount: number; currency: string }
export interface AskingPrice {
  /** The middle one of the cheapest sellers' prices; undefined: `why`. */
  price?: Ask;
  /** Why there is none: too few sellers, prices too far apart, or listings that can't be compared. */
  why?: "few" | "apart" | "rates";
  /** The cheapest and the dearest of the listings read (undefined: none can be compared). */
  low?: Ask;
  high?: Ask;
  /** How many listings these are, and from how many sellers. */
  read: number;
  sellers: number;
  /** Left out: their currency has no rate here. */
  unrated: number;
  /** What the listings look like. "broad": a price all the same, with BROAD_NOTE. */
  look: "many" | "some" | "few" | "apart" | "broad";
}

/** The listings it is taken from: the cheapest ones. */
export const READ = 10;
/** Fewer sellers than that don't make a price. */
export const LEAST_SELLERS = 5;
/** Listings for sale from which there are "many". */
const MANY = 20;
/** The middle half of the prices: from this ratio they are far apart, and from the next one no price stands for them. */
const APART = 2;
const TOO_FAR = 5;
/**
 * Listings for sale above which the cheapest ones say little of a rare item: they only have the lines ticked, and
 * nothing else of worth. Their price comes with a warning. Real answers of 31 December 2026: the same gloves ask
 * 1 Exalted with 3 lines ticked (19,738 found) and 2 to 28 Divine with 8 (19 found).
 */
const BROAD = 200;

type Priced = { amount?: number; currency: string; account: string };

/**
 * `listings`: by price, as the trade site sorts them. `total`: how many it found. `known`: its name or its tier
 * says what the item is (a unique, a waystone), however many there are.
 * One price a seller, their cheapest: the same one with ten listings counts once. The middle price is a real
 * one of the list; between two, the lower. One listing far below the others moves it by one place at most.
 */
export function askingPrice(listings: readonly Priced[], total: number, league: string, known: boolean): AskingPrice {
  const read = listings.filter((l): l is Priced & { amount: number } => l.amount !== undefined).slice(0, READ);
  // All in one currency: compared as they are, whatever is known of its rate.
  const same = read.every((l) => l.currency === read[0]!.currency);
  const rated = read.flatMap((l) => {
    const value = same ? l.amount : worth({ amount: l.amount, currency: l.currency }, league);
    return value === undefined ? [] : [{ amount: l.amount, currency: l.currency, account: l.account, value }];
  }).sort((a, b) => a.value - b.value);
  const seen = new Set<string>();
  const sellers = rated.filter((l) => !seen.has(l.account) && seen.add(l.account));
  const ask = (l: Ask | undefined): Ask | undefined => l && { amount: l.amount, currency: l.currency };
  const last = sellers.length - 1;
  const spread = last < 1 ? 1 : sellers[Math.ceil(last * 0.75)]!.value / sellers[Math.floor(last * 0.25)]!.value;
  const few = sellers.length < LEAST_SELLERS;
  const why = few ? (read.length - rated.length > 0 && read.length >= LEAST_SELLERS ? "rates" : "few") : spread > TOO_FAR ? "apart" : undefined;
  return {
    ...(why ? { why } : { price: ask(sellers[last >> 1]) }),
    low: ask(rated[0]), high: ask(rated[rated.length - 1]),
    read: rated.length, sellers: sellers.length, unrated: read.length - rated.length,
    look: few || total < READ ? "few" : !why && !known && total > BROAD ? "broad" : spread > APART ? "apart" : total >= MANY ? "many" : "some",
  };
}

/** What the listings look like, in words: never a promise about the price. */
export const LOOKS: Record<AskingPrice["look"], string> = {
  many: say("Many similar listings"),
  some: say("Some similar listings"),
  few: say("Few listings"),
  apart: say("Prices far apart"),
  broad: say("Very broad search"),
};
/** Beside the price of a very broad search: how many match, not how far apart they ask. */
export const BROAD_NOTE = say("{n} listings match the ticked lines, so your item may be worth more. Tick more lines for a more accurate price.");
/** Without a price: what is said in its place, and why. */
export const NO_PRICE: Record<NonNullable<AskingPrice["why"]>, [title: string, text: string]> = {
  few: [say("Too few sellers"), say("With fewer than 5 sellers, a price would be a guess.")],
  apart: [say("Prices too far apart"), say("No single price stands for these listings: compare them with your item.")],
  rates: [say("Can't be compared"), say("Most of these listings ask for currencies whose rate isn't known.")],
};
