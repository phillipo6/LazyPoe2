// @vitest-environment view
// The price check's simple view: the same search, ticks and prices as the full one, shown in one column. Changing
// view sends nothing to the trade site and loses nothing; what is searched without being shown is said.
import { afterAll, afterEach, beforeAll, beforeEach, expect, it, vi } from "vitest";
import { defineComponent, h, nextTick, reactive, type Component } from "vue";
import rareGloves from "../item/fixtures/rare-gloves.txt?raw";
import currencyDivine from "../item/fixtures/currency-divine.txt?raw";
import listings from "../item/fixtures/trade-sort-listings.json";
import { click, createViewApp, ViewNode } from "./view-nodes";

const calls = vi.hoisted(() => {
  vi.stubGlobal("window", { addEventListener() {}, removeEventListener() {} });
  vi.stubGlobal("localStorage", { getItem: () => null, setItem() {} });
  return { invoke: vi.fn() };
});
vi.mock("@tauri-apps/api/core", () => ({ invoke: calls.invoke }));
vi.mock("@tauri-apps/api/event", () => ({ listen: async () => () => {} }));
vi.mock("@tauri-apps/plugin-opener", () => ({ openUrl: vi.fn() }));

const { default: TradePanel } = await import("./TradePanel.vue");
const { default: MarketView } = await import("./MarketView.vue");
const { prices } = await import("../prices");
const { readItem } = await import("../mod-data");
const { NO_RULES } = await import("../item/item-rules");

const LEAGUE = "Standard";
const LEVELS = [{ min: null, label: "Low", color: "#cc4444" }, { min: 0, label: "Good", color: "#44cc66" }];
let search: () => unknown;
let answers: any[];
const priced = (...amounts: number[]) => amounts.map((amount, i) => ({ ...(listings as any[])[i % listings.length], id: `l${i}`, listing: { price: { amount, currency: "divine" }, account: { name: `Seller${i}#1` }, indexed: "2026-12-22T00:00:00Z" } }));
const sent = (command: string) => calls.invoke.mock.calls.filter(([c]) => c === command).length;
const flush = async () => { for (let i = 0; i < 40; i++) await Promise.resolve(); await nextTick(); };
beforeAll(() => { vi.stubGlobal("document", { activeElement: null }); });
afterAll(() => { vi.unstubAllGlobals(); });
beforeEach(() => {
  answers = priced(4, 4, 5, 5, 5, 6, 6, 6, 7, 7);
  search = () => ({ id: "s", total: 34, result: answers.map((a) => a.id) });
  calls.invoke.mockReset();
  calls.invoke.mockImplementation(async (command: string, args: any) => {
    if (command === "trade_search") return search();
    if (command === "trade_exchange") return { id: "x", total: 0, result: {} };
    if (command === "trade_fetch") return args.ids.map((id: string) => answers.find((a) => a.id === id));
    if (command === "price_leagues") return [];
    return false;
  });
  prices.snapshot = { league: LEAGUE, leagueUrl: "standard", fetchedAt: Date.now(), primary: "divine", categories: 15, values: { "Chaos Orb": 0.05, "Divine Orb": 1, "Exalted Orb": 0.003 }, units: { divine: 1, exalted: 0.003, chaos: 0.05 }, pages: {}, trends: {} } as never;
});
let close = () => {};
afterEach(() => { close(); close = () => {}; });

async function open(view: Component, props: Record<string, unknown>) {
  const state = reactive<Record<string, unknown>>({ league: LEAGUE, back: "Close", priceUnits: ["exalted", "chaos", "divine"], ...props });
  const root = new ViewNode("root"), problems: string[] = [];
  const app = createViewApp(defineComponent({ setup: () => () => h(view, { ...state, onView: (v: string) => { state.simple = v === "simple"; } }) }));
  app.config.warnHandler = (m) => problems.push(m);
  app.config.errorHandler = (e) => problems.push(String(e));
  app.mount(root);
  close = () => app.unmount();
  await flush();
  return { root, state, problems };
}
const panel = (more: object = {}, text = rareGloves) => open(TradePanel as Component, { item: readItem(text), rules: NO_RULES, scoreLevels: LEVELS, ...more });
const button = (root: ViewNode, text: string) => root.all("button").find((b) => b.text.trim() === text);
const boxes = (root: ViewNode) => root.all("input").filter((i) => i.props.type === "checkbox");
const change = async (box: ViewNode) => { (box.props.onChange as (e: object) => void)({ target: { checked: !box.props.checked } }); await flush(); };

it("shows the suggested price, what it is based on, a few lines and the 4 cheapest listings with their score", async () => {
  const { root, problems } = await panel({ simple: true });
  const text = root.text;
  expect(text).toContain("Suggested price");
  expect(text).toContain("Many similar listings");
  expect(text).toContain("34 for sale");
  expect(text).toContain("The 10 cheapest ask 4 to 7 Divine");
  expect(text).toContain("Asking prices, not sales");
  expect(text).not.toMatch(/reliable/i);
  expect(root.all("p", "price")[0]!.text).toContain("5");
  expect(boxes(root).length).toBeLessThanOrEqual(5);
  const scores = root.all("span").concat(root.all("td"), root.all("b")).filter((n) => n.hasClass("score"));
  expect(scores).toHaveLength(4);
  // The full view's own score and colour, on the same listings.
  const rows = () => root.all("tr").filter((r) => r.all("td", "score").length).slice(0, 4).map((r) => [r.all("td", "score")[0]!.text, r.props.style]);
  const here = rows();
  for (const [, style] of here) expect(JSON.stringify(style)).toContain("--verdict");
  // Neither sellers, travel nor the full view's own parts.
  expect(text).not.toContain("Seller0");
  expect(button(root, "Back to the mods")).toBeUndefined();
  expect(root.all("button").some((b) => b.text.includes("Search prices"))).toBe(true);
  await click(button(root, "Full")!);
  await flush();
  expect(rows()).toEqual(here);
  expect(problems).toEqual([]);
});

it("no score is made up when the full view has none", async () => {
  const { root } = await panel({ simple: true, rules: undefined, scoreLevels: undefined });
  expect(root.all("span").concat(root.all("td"), root.all("b")).filter((n) => n.hasClass("score"))).toHaveLength(0);
  expect(root.text).toContain("Cheapest listings");
});

it("changing view sends nothing and keeps the ticks and the prices", async () => {
  const { root, state, problems } = await panel({ simple: false });
  const before = boxes(root).map((b) => b.props.checked);
  expect([sent("trade_search"), sent("trade_fetch")]).toEqual([1, 1]);
  await click(button(root, "Simple")!);
  await flush();
  expect(state.simple).toBe(true);
  expect(root.text).toContain("Suggested price");
  // Saved: the settings come back as a new object.
  state.options = { saleType: "securable" };
  await flush();
  const box = boxes(root).find((b) => b.props.checked)!;
  await change(box);
  expect(root.text).toContain("The ticks changed: press Search prices for a new price.");
  await change(boxes(root)[boxes(root).indexOf(box)]!);
  expect(root.text).not.toContain("The ticks changed");
  await click(button(root, "Full")!);
  await flush();
  expect(boxes(root).map((b) => b.props.checked)).toEqual(before);
  expect(root.text).toContain("Seller0");
  expect([sent("trade_search"), sent("trade_fetch")]).toEqual([1, 1]);
  expect(problems).toEqual([]);
});

it("says what is searched without being shown", async () => {
  const { root } = await panel({ simple: true, options: { rarityFilter: "item" } });
  expect(root.text).toMatch(/Also searched with: .*Rarity: Rare.*Full shows them\./);
});

it("a rare item with more than 200 matches: its price, and a warning about their number", async () => {
  answers = priced(2, 3, 3, 4, 5, 5, 5, 6, 7, 7);
  for (const a of answers) a.listing.price.currency = "exalted";
  search = () => ({ id: "s", total: 599, result: answers.map((a) => a.id) });
  let { root } = await panel({ simple: true });
  expect(root.all("p", "price")[0]!.text).toMatch(/5\s*Exalted/);
  expect(root.text).toContain("Very broad search");
  expect(root.text).toContain("599 listings match the ticked lines, so your item may be worth more. Tick more lines for a more accurate price.");
  expect(root.text).toContain("The 10 cheapest ask 2 to 7 Exalted");
  close();
  search = () => ({ id: "s", total: 200, result: answers.map((a) => a.id) });
  ({ root } = await panel({ simple: true }));
  expect(root.all("p", "price")).toHaveLength(1);
  expect(root.text).not.toContain("Very broad search");
  expect(root.text).not.toContain("listings match the ticked lines");
});

it("few sellers: their prices, no suggested one; none: what to do", async () => {
  answers = priced(4, 9);
  search = () => ({ id: "s", total: 2, result: ["l0", "l1"] });
  let { root } = await panel({ simple: true });
  expect(root.text).toContain("Too few sellers");
  expect(root.text).toContain("The 2 for sale ask 4 to 9 Divine");
  close();
  search = () => ({ id: "s", total: 0, result: [] });
  ({ root } = await panel({ simple: true }));
  expect(root.text).toContain("Nothing like it for sale");
  expect(root.text).toContain("Untick one, then press Search prices.");
});

it("searching, the site's wait, and a search it refuses without an account", async () => {
  let come = (_: unknown) => {};
  search = () => new Promise((r) => (come = r));
  let { root } = await panel({ simple: true });
  expect(root.text).toContain("Asking the trade site for similar items.");
  come({ id: "s", total: 0, result: [] });
  await flush();
  close();
  search = () => { throw "wait:60"; };
  ({ root } = await panel({ simple: true }));
  expect(root.text).toMatch(/wait|again in/i);
  expect(root.text).not.toContain("Suggested price");
  close();
  search = () => { throw "heavy:visitor"; };
  ({ root } = await panel({ simple: true }));
  expect(root.text).toContain("Or keep one or two lines ticked below, then press Search prices.");
  expect(button(root, "Trade site") ?? root.all("button").find((b) => b.text.includes("Trade site"))).toBeDefined();
});

it("a currency: poe.ninja's price, and the sellers only on a click, one search", async () => {
  const { root, state, problems } = await open(MarketView as Component, { name: "Divine Orb", units: ["exalted", "chaos", "divine"], sellers: true, simple: true, options: { saleType: "securable" }, item: readItem(currencyDivine) });
  expect(root.text).toContain("Price of one");
  expect(root.text).toContain("The stack (");
  expect(sent("trade_exchange")).toBe(0);
  await click(button(root, "Full")!);
  await flush();
  state.options = { saleType: "securable" };
  await flush();
  expect(sent("trade_exchange")).toBe(0);
  await click(button(root, "Show the sellers")!);
  await flush();
  expect(calls.invoke.mock.calls.filter(([c]) => /^trade_/.test(c))).toHaveLength(1);
  await click(button(root, "Simple")!);
  await flush();
  expect(calls.invoke.mock.calls.filter(([c]) => /^trade_/.test(c))).toHaveLength(1);
  expect(problems).toEqual([]);
});
