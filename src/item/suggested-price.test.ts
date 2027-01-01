// The simple price check's suggested price: the middle of the 10 cheapest listings, one a seller, in one currency;
// none rather than a misleading one. The lists named "real" were read on the trade site on 31 December 2026.
import { beforeEach, expect, it, vi } from "vitest";

vi.hoisted(() => vi.stubGlobal("window", { addEventListener() {} }));
const { prices } = await import("../prices");
const { askingPrice } = await import("./suggested-price");

const LEAGUE = "Standard";
const RATES = { exalted: 1, chaos: 20, divine: 300 };
beforeEach(() => {
  prices.snapshot = { league: LEAGUE, fetchedAt: 0, trends: {}, lines: [], units: RATES, values: { "Exalted Orb": 1, "Chaos Orb": 20, "Divine Orb": 300 } } as never;
});
/** "3 divine", or "3 divine Seller": one seller each unless named. */
const list = (...asks: string[]) => asks.map((a, i) => { const [n, currency, account] = a.split(" "); return { amount: n === "-" ? undefined : Number(n), currency: currency!, account: account ?? `s${i}` }; });
const divine = (...n: number[]) => list(...n.map((x) => `${x} divine`));
const of = (asks: ReturnType<typeof list>, total = asks.length, known = true) => askingPrice(asks, total, LEAGUE, known);

it("is the middle one of the 10 cheapest, the lower of two: a price really asked", () => {
  expect(of(divine(1, 2, 3, 4, 5))).toMatchObject({ price: { amount: 3, currency: "divine" }, low: { amount: 1 }, high: { amount: 5 }, read: 5, sellers: 5 });
  expect(of(divine(4, 4, 5, 5, 5, 6, 6, 6, 7, 7, 90, 90), 34)).toMatchObject({ price: { amount: 5 }, high: { amount: 7 }, read: 10, look: "many" });
});

it("real: a unique's similar prices, and a jewel whose prices are far apart", () => {
  expect(of(list("3 chaos", ...Array(9).fill("4 chaos")), 2016)).toMatchObject({ price: { amount: 4, currency: "chaos" }, look: "many" });
  expect(of(divine(41, 42, 70, 150, 159, 160, 168, 175, 180, 200), 12)).toMatchObject({ price: { amount: 159 }, look: "apart" });
  const none = of(divine(2, 3, 5, 10, 13, 15, 80, 100));
  expect(none.price).toBeUndefined();
  expect(none).toMatchObject({ why: "apart", low: { amount: 2 }, high: { amount: 100 } });
});

it("one listing far below the others doesn't make the price", () => {
  expect(of(divine(0.01, 5, 5, 6, 6, 7, 7)).price).toEqual({ amount: 6, currency: "divine" });
  expect(of(divine(0.01, 5, 5, 6, 6, 7, 7)).low).toEqual({ amount: 0.01, currency: "divine" });
});

it("a seller counts once, by their cheapest listing", () => {
  const one = list("1 divine Bot", "1 divine Bot", "1 divine Bot", "1 divine Bot", "1 divine Bot", "1 divine Bot", "6 divine", "7 divine", "8 divine", "9 divine");
  expect(of(one, 40)).toMatchObject({ price: { amount: 7 }, read: 10, sellers: 5 });
  // Alone or nearly: no price at all.
  expect(of(list(...Array(10).fill("1 divine Bot")), 40)).toMatchObject({ why: "few", sellers: 1 });
});

it("too few sellers: the prices they ask, without a suggested one", () => {
  const few = of(divine(4, 5, 9), 3);
  expect(few.price).toBeUndefined();
  expect(few).toMatchObject({ why: "few", look: "few", low: { amount: 4 }, high: { amount: 9 } });
  expect(of([], 0)).toMatchObject({ why: "few", read: 0 });
});

it("currencies are compared by their rates", () => {
  expect(of(list("400 exalted", "1 divine", "30 chaos", "2 divine", "310 exalted"))).toMatchObject({
    price: { amount: 400, currency: "exalted" }, low: { amount: 1, currency: "divine" }, high: { amount: 2, currency: "divine" },
  });
});

it("an unknown rate is left out and counted, never guessed", () => {
  expect(of(list("1 divine", "2 divine", "3 divine", "4 divine", "5 divine", "9 mirror-shard"))).toMatchObject({ price: { amount: 3 }, read: 5, unrated: 1 });
  expect(of(list("1 divine", "9 mirror-shard", "9 mirror-shard", "9 mirror-shard", "9 mirror-shard", "2 divine"))).toMatchObject({ why: "rates", unrated: 4 });
  // All in the same one: no rate needed, even without any loaded.
  prices.snapshot = null as never;
  expect(of(divine(1, 2, 3, 4, 5)).price).toEqual({ amount: 3, currency: "divine" });
  expect(of(list("1 divine", "2 divine", "3 divine", "4 divine", "5 chaos"))).toMatchObject({ why: "rates" });
});

const exalted = (...n: number[]) => list(...n.map((x) => `${x} exalted`));
it("a rare item with more than 200 matches has its price and a warning, a unique or a waystone only its price", () => {
  // Seen in game on 1 January 2027: 599 found, the 10 cheapest from 2 to 7 Exalted.
  const seen = exalted(2, 3, 3, 4, 5, 5, 5, 6, 7, 7);
  const broad = of(seen, 599, false);
  expect(broad).toMatchObject({ price: { amount: 5, currency: "exalted" }, low: { amount: 2 }, high: { amount: 7 }, look: "broad" });
  expect(broad.why).toBeUndefined();
  expect(of(seen, 200, false)).toMatchObject({ price: { amount: 5 }, look: "many" });
  expect(of(seen, 201, false)).toMatchObject({ price: { amount: 5 }, look: "broad" });
  expect(of(seen, 99982, true)).toMatchObject({ price: { amount: 5 }, look: "many" });
});

it("a very broad search is refused a price for the same reasons as another", () => {
  const apart = of(exalted(1, 1, 2, 3, 10, 20, 40, 60, 80, 90), 599, false);
  expect(apart).toMatchObject({ why: "apart", look: "apart" });
  expect(apart.price).toBeUndefined();
  expect(of(list(...Array(10).fill("1 exalted Bot")), 599, false)).toMatchObject({ why: "few", look: "few" });
  expect(of(list("1 divine", ...Array(9).fill("9 mirror-shard")), 599, false)).toMatchObject({ why: "rates" });
});

it("a listing without a price is no price", () => {
  expect(of(list("- divine", "1 divine", "2 divine", "3 divine", "4 divine", "5 divine"))).toMatchObject({ price: { amount: 3 }, read: 5, unrated: 0 });
});
