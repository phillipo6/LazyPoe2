// @vitest-environment view
// Alt + B on the Runeshape Combinations window: the labels the overlay really sends, its backend played by the test.
import { afterAll, beforeAll, beforeEach, expect, it, vi } from "vitest";
import { createViewApp, ViewNode } from "./components/view-nodes";
import type { ScreenLine } from "./item/screen-read";

const app = vi.hoisted(() => {
  const nothing = () => {};
  vi.stubGlobal("window", { addEventListener: nothing, removeEventListener: nothing, clearTimeout, setTimeout, setInterval, clearInterval, innerWidth: 460, innerHeight: 600, screen: { availWidth: 1920 }, matchMedia: () => ({ matches: false, addEventListener: nothing, removeEventListener: nothing }) });
  vi.stubGlobal("localStorage", { getItem: () => null, setItem: nothing, removeItem: nothing });
  vi.stubGlobal("getComputedStyle", () => ({ borderRightWidth: "0", paddingRight: "0" }));
  for (const name of ["MutationObserver", "ResizeObserver"]) vi.stubGlobal(name, class { observe() {} disconnect() {} });
  return { invoke: vi.fn(), listeners: new Map<string, Set<(e: { payload: unknown }) => void>>() };
});
vi.mock("@tauri-apps/api/core", () => ({ invoke: app.invoke }));
vi.mock("@tauri-apps/api/event", () => ({
  listen: async (name: string, f: (e: { payload: unknown }) => void) => {
    if (!app.listeners.has(name)) app.listeners.set(name, new Set());
    app.listeners.get(name)!.add(f);
    return () => app.listeners.get(name)!.delete(f);
  },
  emit: async () => {},
}));
vi.mock("@tauri-apps/api/app", () => ({ getVersion: async () => "0.0.0" }));
vi.mock("@tauri-apps/api/window", () => ({ getCurrentWindow: () => ({ label: "overlay", outerPosition: async () => ({ x: 0, y: 0 }), onResized: async () => () => {} }) }));
vi.mock("@tauri-apps/api/webviewWindow", () => ({ getCurrentWebviewWindow: () => ({ label: "overlay" }) }));
vi.mock("@tauri-apps/plugin-opener", () => ({ openUrl: vi.fn() }));
vi.mock("./hidden-beneath", () => ({ useHiddenBeneath: () => {} }));

const { default: OverlayView } = await import("./views/OverlayView.vue");
const { prices } = await import("./prices");
const { language } = await import("./i18n");

const flush = async () => { for (let i = 0; i < 5; i++) await new Promise((r) => setTimeout(r)); };
/** The eleven rows of a real capture, as Windows' OCR read them. */
const ROWS: ScreenLine[] = ([
  ["Skill Level 20: Conductive Runes", 525, 278, 548, 30],
  ["Skill Level 20: Repulsion", 664, 373, 407, 39],
  ["Skill Level 20: Frostflame Nova", 552, 468, 522, 30],
  ["Skill Level 20: Fragments Of The Past", 516, 564, 559, 35],
  ["Skill Level 20: Eternal March", 591, 658, 481, 30],
  ["Skill Level 20: Detonate Living", 564, 753, 510, 39],
  ["Verisium Pile", 848, 848, 225, 30],
  ["Support: Concussive Runes", 614, 945, 460, 37],
  ["Skill: Conductive Runes", 675, 1038, 399, 30],
  ["Skill: Repulsion", 814, 1133, 258, 39],
  ["Skill: Frostflame Nova", 702, 1228, 373, 30],
] as const).map(([text, x, y, width, height]) => ({ text, x, y, width, height }));
const NOTE = 1;

let close = () => {};
let chosen = "en";
let best = false;
async function open() {
  const mounted = createViewApp(OverlayView, {});
  mounted.config.warnHandler = () => {};
  mounted.config.errorHandler = (e) => { throw e; };
  mounted.mount(new ViewNode("root"));
  close = () => mounted.unmount();
  await flush();
}
/** The labels put for these lines, top to bottom, the experimental note left out. */
async function labels(lines: ScreenLine[]) {
  app.invoke.mockClear();
  for (const f of [...(app.listeners.get("screen-read") ?? [])]) f({ payload: { lines, error: null, window: "overlay", session: 1 } });
  await flush();
  const shown = app.invoke.mock.calls.find(([command]) => command === "show_labels")?.[1] as { labels: { x: number; y: number; text: string; muted: boolean }[] } | undefined;
  return shown?.labels.slice(0, -NOTE).sort((a, b) => a.y - b.y).map(({ y, text, muted }) => ({ y, text, muted }));
}
const expected = (quote: string, own: Record<number, string> = {}) =>
  ROWS.map(({ y }) => { const price = { 848: "0.027 ex", ...own }[y]; return { y, text: price ?? quote, muted: !price }; });

beforeAll(() => {
  vi.stubGlobal("document", { activeElement: null, addEventListener: () => {}, removeEventListener: () => {}, documentElement: { style: { setProperty: () => {}, removeProperty: () => {} }, classList: { add: () => {}, remove: () => {}, toggle: () => {} } } });
});
beforeEach(() => {
  close(); close = () => {};
  app.listeners.clear();
  chosen = "en";
  best = false;
  prices.leagues = [];
  // Runes with the names of two of the gems: never their price.
  prices.snapshot = { league: "New", fetchedAt: Date.now(), units: { exalted: 1 }, values: { "Verisium Pile": 0.027, "Conductive Runes": 5, "Concussive Runes": 7, "Repulsion (Level 19)": 9 } };
  app.invoke.mockReset();
  app.invoke.mockImplementation(async (command: string) => {
    if (command === "price_leagues") return new Promise(() => {});
    if (command === "get_settings") return { language: chosen, overlay: { scale: 1, opacity: 1 }, prices: { enabled: true, league: "New", units: ["exalted"] }, trade: {}, screenReadBest: best };
    if (command === "overlay_room") return { width: 1900, height: 1000 };
    return command === "supporter_status" ? true : null;
  });
});
afterAll(() => { close(); language.value = "en"; vi.unstubAllGlobals(); });

it("puts a label on each of the eleven rows", async () => {
  await open();
  expect(await labels(ROWS)).toEqual(expected("See the price"));
});
it("shows the price of a gem quoted at its level, on that row only", async () => {
  prices.snapshot!.values["Repulsion (Level 20)"] = 3;
  await open();
  expect(await labels(ROWS)).toEqual(expected("See the price", { 373: "3 ex" }));
});
it.each(["fr", "es", "ru", "ko", "zh-Hant"])("says it in the application's language: %s", async (code) => {
  chosen = code;
  await open();
  const texts = new Set((await labels(ROWS))!.filter((l) => l.muted).map((l) => l.text));
  expect(texts.size).toBe(1);
  expect([...texts][0]).not.toMatch(/price/);
});
// The Atlas' Uncharted Waters names a priced item (its Logbook): its panel, never a price over it.
it("opens the island rumours instead of labels, and labels the next Runeshape window as before", async () => {
  prices.snapshot!.values["Vorana's Logbook"] = 4;
  await open();
  const logbook: ScreenLine = { text: "Vorana's Logbook", x: 190, y: 404, width: 239, height: 27 };
  const read = (rumours: object | null, lines: ScreenLine[]) => { for (const f of [...app.listeners.get("screen-read")!]) f({ payload: { lines, error: null, window: "overlay", session: 2, rumours } }); };
  app.invoke.mockClear();
  read({ rows: [["Stardrinker..."]], sides: [60, 520] }, [logbook]);
  await flush();
  const sent = app.invoke.mock.calls.map(([command]) => command);
  expect(sent).not.toContain("show_labels");
  expect(sent).toContain("show_overlay");
  // Without the window's own texts, that line is priced as any other: the order of the two matters.
  app.invoke.mockClear();
  read(null, [logbook]);
  await flush();
  expect(app.invoke.mock.calls.map(([command]) => command)).toContain("show_labels");
  expect(await labels(ROWS)).toEqual(expected("See the price"));
});

/** The window found by the backend: its prices are in one column, level with the rewards, past its edge. */
it.each([1080, 1440, 2160])("puts the prices in a column past the window, never over it: a game %i px high", async (height) => {
  Object.assign(prices.snapshot!, { fetchedAt: Date.now() - 12 * 60_000, units: { exalted: 1, divine: 383 }, values: { "Verisium Pile": 0.027, "Orb of Annulment": 219, "Concussive Runes": 7 } });
  best = true;
  await open();
  const at = (n: number) => Math.round((n * height) / 2160);
  const rows = [...ROWS, { text: "2x Orb of Annulment", x: 700, y: 1323, width: 373, height: 30 }].map((l) => ({ ...l, x: at(l.x), y: at(l.y), width: at(l.width), height: at(30) }));
  app.invoke.mockClear();
  // The first read missed two rewards: another one has them.
  const reads = [rows.filter((_, i) => i !== 6 && i !== 11), rows.slice(5)];
  for (const f of [...app.listeners.get("screen-read")!]) f({ payload: { lines: reads[0], error: null, window: "overlay", session: 3, runeshape: { reads, row: at(95), side: at(1140), left: at(516) } } });
  await flush();
  const calls = app.invoke.mock.calls.filter(([command]) => command === "show_labels");
  expect(calls).toHaveLength(1);
  const { labels: shown, column } = calls[0]![1] as { labels: { x: number; y: number; text: string; best: boolean; icon: string; gem?: { name: string; level?: number; league: string } }[]; column: object };
  expect(shown.map((l) => l.y)).toEqual(rows.map((l) => l.y));
  expect(shown.every((l) => l.x > Math.max(...rows.map((r) => r.x + r.width)))).toBe(true);
  expect(shown.map((l) => l.text)).toEqual([...Array(6).fill("See the price"), "0.027 ex", ...Array(4).fill("See the price"), "1.14 div"]);
  expect(shown.map((l) => l.best)).toEqual([...Array(11).fill(false), true]);
  expect(shown.map((l) => l.icon !== "")).toEqual(shown.map((l) => l.text !== "See the price"));
  // A gem without a quote keeps its button, for that gem at the level of its line.
  expect(shown[1]!.gem).toEqual({ name: "Repulsion", level: 20, league: "New" });
  expect(shown[9]!.gem).toMatchObject({ name: "Repulsion" });
  expect(shown.map((l) => !!l.gem)).toEqual(shown.map((l) => l.text === "See the price"));
  expect(column).toEqual({ x: at(1140), left: at(516) - Math.round(at(95) / 8), row: at(95), title: "Price", tag: "Experimental", note: "poe.ninja · 12 min ago" });
});
