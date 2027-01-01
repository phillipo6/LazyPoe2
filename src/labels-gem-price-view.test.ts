// @vitest-environment view
// A gem's label over the game: its button, one search a click, and what each answer reads. The backend is played by the test.
import { afterEach, beforeAll, beforeEach, expect, it, vi } from "vitest";
import { createViewApp, ViewNode } from "./components/view-nodes";

const app = vi.hoisted(() => {
  const nothing = () => {};
  vi.stubGlobal("window", { devicePixelRatio: 1.5, addEventListener: nothing, removeEventListener: nothing });
  vi.stubGlobal("localStorage", { getItem: () => null, setItem: nothing, removeItem: nothing });
  return { invoke: vi.fn(), listeners: new Map<string, (e: { payload: unknown }) => void>() };
});
vi.mock("@tauri-apps/api/core", () => ({ invoke: app.invoke }));
vi.mock("@tauri-apps/api/event", () => ({ listen: async (name: string, f: (e: { payload: unknown }) => void) => { app.listeners.set(name, f); return () => {}; }, emit: async () => {} }));

const { default: LabelsView } = await import("./views/LabelsView.vue");
const { prices } = await import("./prices");
const { askedPrice, knownGem, KEPT_FOR } = await import("./item/gem-asking-price");

Object.assign(ViewNode.prototype, { getBoundingClientRect: () => ({ left: 100, top: 40, width: 80, height: 20 }) });
const flush = async () => { for (let i = 0; i < 30; i++) await Promise.resolve(); };
const listing = (amount: number, currency: string, seller: string) => ({ id: seller, listing: { price: { amount, currency }, account: { name: `${seller}#1` } }, item: {} });
const SKYFALL = [listing(1, "transmute", "a"), ...["b", "c", "d", "e", "f", "g", "h", "i", "j"].map((s) => listing(1, "regal", s))];
let search: () => Promise<unknown>;
let fetched: unknown[] = SKYFALL;
let league = 0;
let root: ViewNode;
let close = () => {};
const calls = (command: string) => app.invoke.mock.calls.filter(([c]) => c === command).map(([, args]) => args as any);
const send = (name: string, payload: unknown) => app.listeners.get(name)!({ payload });
const gem = (level?: number, name = "Skyfall") => ({ name, level: level ?? null, league: `L${league}` });
async function show(...gems: object[]) {
  send("labels", { session: 7, names: [], labels: gems.map((g, i) => ({ x: 900, y: 100 * i, height: 30, text: "See the price", muted: true, gem: g })) });
  await flush();
  await vi.dynamicImportSettled(); // What searches a gem comes with the first one.
  await flush();
}
const texts = () => root.all("span", "tag").map((n) => n.text);
const press = async (id = "0") => { send("label-press", id); await flush(); };

beforeAll(() => { vi.stubGlobal("document", { documentElement: { style: { setProperty: () => {}, removeProperty: () => {} }, classList: { add: () => {} } } }); });
beforeEach(async () => {
  vi.useFakeTimers({ toFake: ["Date", "setInterval", "clearInterval"] });
  league++;
  fetched = SKYFALL;
  search = async () => ({ id: "q", total: 3341, result: Array.from({ length: 100 }, (_, i) => `id${i}`) });
  prices.snapshot = { league: `L${league}`, fetchedAt: Date.now(), units: { exalted: 1, divine: 300 }, values: { "Regal Orb": 0.02, "Orb of Transmutation": 0.001 } };
  app.invoke.mockReset();
  app.invoke.mockImplementation(async (command: string) => {
    if (command === "get_settings") return { language: "en", screenRead: true, prices: { enabled: true, units: ["exalted"] }, trade: { saleType: "securable", account: "" } };
    if (command === "trade_search") return search();
    if (command === "trade_fetch") return fetched;
    return null;
  });
  const mounted = createViewApp(LabelsView, {});
  mounted.config.errorHandler = (e) => { throw e; };
  mounted.mount((root = new ViewNode("root")));
  close = () => mounted.unmount();
  await flush();
});
afterEach(() => { close(); vi.useRealTimers(); });

it("searches nothing by itself, and says where its button is, in screen pixels", async () => {
  await show(gem(20), gem());
  expect(texts()).toEqual(["See the price", "See the price · all levels"]);
  expect(calls("trade_search")).toEqual([]);
  expect(calls("label_buttons").pop()).toEqual({ session: 7, busy: false, buttons: ["0", "1"].map((id) => ({ id, x: 150, y: 60, width: 120, height: 30 })) });
});

it("one click: one search, at the level of the line, and one page of listings", async () => {
  await show(gem(20), gem(20, "Leylines"));
  await press();
  expect(calls("trade_search")).toHaveLength(1);
  const { league: asked, query, fresh } = calls("trade_search")[0];
  expect([asked, fresh, query.query.type, query.query.status, query.query.filters.misc_filters.filters]).toEqual([`L${league}`, false, "Skyfall", { option: "securable" }, { gem_level: { min: 20, max: 20 } }]);
  expect(calls("trade_fetch")).toEqual([{ searchId: "q", ids: Array.from({ length: 10 }, (_, i) => `id${i}`), instant: true }]);
  // The lone listing at 1 Transmute isn't the price: it is only said.
  expect(texts()).toEqual(["asked ≈ 1 Regal (0.02 ex) · from 1 Transmute · 3,341 listings", "See the price"]);
  // The price is no button anymore: the game gets the clicks made on it.
  expect(calls("label_buttons").pop()).toMatchObject({ busy: false, buttons: [{ id: "1" }] });
});

it("searches every level, and says so, when the line has none", async () => {
  await show(gem());
  await press();
  expect(calls("trade_search")[0].query.query.filters.misc_filters.filters).toEqual({});
  expect(texts()[0]).toMatch(/3,341 listings · all levels$/);
});

it("a second click while it searches sends nothing, and still isn't for the game", async () => {
  let answer = (_: unknown) => {};
  search = () => new Promise((r) => (answer = r));
  await show(gem(20));
  await press();
  expect(texts()).toEqual(["Searching…"]);
  expect(calls("label_buttons").pop()).toMatchObject({ busy: true, buttons: [{ id: "0" }] });
  await press();
  expect(calls("trade_search")).toHaveLength(1);
  answer({ id: "q", total: 0, result: [] });
  await flush();
  expect(texts()).toEqual(["no listing"]);
  expect(calls("trade_fetch")).toEqual([]);
});

it("keeps a price for a while by gem and level, the labels closed and opened again", async () => {
  await show(gem(20));
  await press();
  await show();
  await show(gem(20), gem(19));
  expect(texts()).toEqual([expect.stringMatching(/^asked/), "See the price"]);
  vi.setSystemTime(Date.now() + KEPT_FOR);
  await show(gem(20));
  expect(texts()).toEqual(["See the price"]);
  expect(calls("trade_search")).toHaveLength(1);
});

it("counts down the wait the trade site asks for, then only gives the button back", async () => {
  search = async () => { throw "wait:42"; };
  await show(gem(20));
  await press();
  expect(texts()).toEqual(["trade site limit: wait 42 s"]);
  await press();
  vi.advanceTimersByTime(2000);
  await flush();
  expect(texts()).toEqual(["trade site limit: wait 40 s"]);
  vi.advanceTimersByTime(41_000);
  await flush();
  expect(texts()).toEqual(["See the price"]);
  expect(calls("trade_search")).toHaveLength(1);
});

it("says a failure, a login asked for, and searches again on a click only", async () => {
  search = async () => { throw "error sending request"; };
  await show(gem(20));
  await press();
  expect(texts()).toEqual(["search failed: try again"]);
  search = async () => { throw "heavy:visitor"; };
  await press();
  expect(texts()[0]).toMatch(/your login/);
  expect(calls("trade_search")).toHaveLength(2);
});

it("takes the middle of the five cheapest sellers", () => {
  const none = () => undefined;
  const of = (...l: [number, string][]) => askedPrice(l.map(([amount, seller]) => ({ amount, currency: "exalted", seller })), none)!;
  expect(of([1, "a"], [40, "b"], [45, "c"], [50, "d"], [60, "e"], [90, "f"])).toEqual({ price: { amount: 45, currency: "exalted" }, lowest: { amount: 1, currency: "exalted" } });
  // Ten listings of one seller are one.
  expect(of([1, "a"], [1, "a"], [1, "a"], [1, "a"], [30, "b"], [32, "c"]).price.amount).toBe(30);
  expect(of([3, "a"]).price.amount).toBe(3);
  expect(askedPrice([], none)).toBeUndefined();
  // By today's rates when they are known, whatever the site's order.
  const mixed = [{ amount: 1, currency: "divine", seller: "a" }, { amount: 50, currency: "exalted", seller: "b" }];
  expect(askedPrice(mixed, (p) => p.amount * (p.currency === "divine" ? 300 : 1))!.lowest.currency).toBe("exalted");
});

it("knows the gems of the user's screen by the trade site's names, never a near one", () => {
  for (const name of ["Skyfall", "Triskelion Cascade", "Runic Reprieve", "Leylines", "Animus Exchange", "Healing Runes"]) expect(knownGem(name)).toBe(name);
  expect(knownGem("Fragments of the Past")).toBe("Fragments Of The Past");
  expect(knownGem("SkyfaII")).toBe("Skyfall");
  expect(knownGem("Skyfal")).toBeUndefined();
  expect(knownGem("Skyfall II")).toBeUndefined();
});
