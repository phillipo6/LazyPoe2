// @vitest-environment view
// The price check's results: in a second panel at the right of the filters when the game has the width (overlay.rs
// keeps both on screen: its own tests), under them otherwise. The overlay's page, its backend played by the test.
import { afterAll, beforeAll, beforeEach, expect, it, vi } from "vitest";
import rareGloves from "./item/fixtures/rare-gloves.txt?raw";
import { click, createViewApp, overlayReady, ViewNode } from "./components/view-nodes";

const app = vi.hoisted(() => {
  vi.stubGlobal("requestAnimationFrame", (f: () => void) => setTimeout(f));
  for (const name of ["Document", "ShadowRoot"]) vi.stubGlobal(name, class {});
  vi.stubGlobal("cancelAnimationFrame", clearTimeout);
  const nothing = () => {};
  vi.stubGlobal("window", { addEventListener: nothing, removeEventListener: nothing, clearTimeout, setTimeout, setInterval, clearInterval, innerWidth: 520, innerHeight: 600, devicePixelRatio: 1, screen: { availWidth: 1920 }, matchMedia: () => ({ matches: false, addEventListener: nothing, removeEventListener: nothing }) });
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
vi.mock("@tauri-apps/api/window", () => ({ PhysicalPosition: class {}, PhysicalSize: class { constructor(public width: number, public height: number) {} }, getCurrentWindow: () => ({ label: "overlay", setSize: async (size: object) => { app.invoke("test_size", size); }, outerPosition: async () => ({ x: 0, y: 0 }), setPosition: async () => {}, onResized: async () => () => {} }) }));
vi.mock("@tauri-apps/api/webviewWindow", () => ({ getCurrentWebviewWindow: () => ({ label: "overlay" }) }));
vi.mock("@tauri-apps/plugin-opener", () => ({ openUrl: vi.fn() }));
vi.mock("./hidden-beneath", () => ({ useHiddenBeneath: () => {} }));
const { default: OverlayView } = await import("./views/OverlayView.vue");

const flush = async () => { for (let i = 0; i < 12; i++) await new Promise((r) => setTimeout(r)); };
const emit = async (name: string, payload: unknown) => { for (const f of [...(app.listeners.get(name) ?? [])]) f({ payload }); await flush(); };
const sent = (command: string) => app.invoke.mock.calls.filter(([c]) => c === command).map(([, args]) => args as Record<string, any>);
const all = (node: ViewNode): ViewNode[] => [node, ...node.children.flatMap(all)];
const byClass = (root: ViewNode, cls: string) => all(root).find((n) => String(n.props.class ?? "").split(/\s+/).includes(cls));
let width = 1900;
let twoColumns = true;
let answer: Promise<unknown> | null = null;
let view: string | undefined;
let close = () => {};
async function check(trade: "panel" | null = "panel") {
  const root = new ViewNode("root");
  const mounted = createViewApp(OverlayView, {});
  mounted.config.warnHandler = () => {};
  mounted.config.errorHandler = (e) => { throw e; };
  mounted.mount(root);
  close = () => mounted.unmount();
  await overlayReady(app.invoke);
  await flush();
  await emit("item-copy", { status: "copied", text: rareGloves, trade, window: "overlay" });
  // The first view: longer on a busy computer.
  await vi.waitFor(() => expect(sent("show_overlay").length).toBeGreaterThan(0), 10_000);
  await flush();
  return root;
}
const lastFit = () => sent("show_overlay").slice(-1)[0]!;
const inside = (root: ViewNode) => !!byClass(byClass(root, "prices-panel")!, "prices");
beforeAll(() => {
  vi.stubGlobal("document", { activeElement: null, addEventListener: () => {}, removeEventListener: () => {}, documentElement: { style: { setProperty: () => {}, removeProperty: () => {} }, classList: { add: () => {}, remove: () => {}, toggle: () => {} } } });
});
beforeEach(() => {
  close(); close = () => {};
  app.listeners.clear();
  [width, twoColumns, answer, view] = [1900, true, null, undefined];
  app.invoke.mockReset();
  app.invoke.mockImplementation(async (command: string, args: any) => {
    if (command === "price_leagues") return new Promise(() => {});
    if (command === "get_settings") return { language: "en", overlay: { scale: 1, opacity: 1, pinnedStays: true, twoColumns }, prices: { enabled: false, league: "Standard", units: [] }, trade: { view } };
    if (command === "save_settings") { view = args.changes?.trade?.view ?? view; return { language: "en", overlay: { scale: 1, opacity: 1, pinnedStays: true, twoColumns }, prices: { enabled: false, league: "Standard", units: [] }, trade: { view } }; }
    if (command === "overlay_room") return { width, height: 1000 };
    if (command === "trade_search") { await answer; return { id: "s", total: 1, result: ["a"] }; }
    if (command === "trade_fetch") return args.ids.map((id: string) => ({ id, listing: { price: { amount: 5, currency: "divine" }, account: { name: "Seller#1" }, indexed: "2026-12-22T00:00:00Z" }, item: { typeLine: "Gloves" } }));
    return command === "supporter_status";
  });
});
afterAll(() => { close(); vi.unstubAllGlobals(); });

it("keeps its width until the prices come, then opens them beside the filters", async () => {
  let come = (_: unknown) => {};
  answer = new Promise((r) => (come = r));
  const root = await check();
  // Placed at once for both columns: the filters don't move when the prices come.
  expect(lastFit()).toMatchObject({ contentWidth: 520, how: { hold: false, down: false, room: 1040 } });
  come(null);
  await flush();
  // The filters' own edge stays, the window grows past the other one, and only downwards.
  expect(lastFit()).toMatchObject({ contentWidth: 1040, how: { refit: true, inPlace: true, hold: true, down: true, room: 1040 } });
  expect(inside(root)).toBe(true);
  expect(byClass(root, "prices")!.text).toContain("Divine");
  // Back to the mods: one column again, from the same edge.
  await click(all(root).find((n) => n.tag === "button" && n.text === "Back to the mods")!);
  await flush();
  expect(lastFit()).toMatchObject({ contentWidth: 610, how: { hold: true, down: false } }); // With the currencies.
  expect(lastFit().how.room).toBeUndefined();
});
/** Drags the overlay by its title, and drops it. */
async function drag(root: ViewNode) {
  const panel = byClass(root, "panel")!, on = panel.props as Record<string, (e: object) => unknown>, title = { closest: () => null };
  Object.assign(panel, { setPointerCapture: () => {}, releasePointerCapture: () => {} });
  await on.onPointerdown({ button: 0, target: title, pointerId: 1, screenX: 0, screenY: 0 });
  await flush();
  on.onPointermove({ screenX: 300, screenY: 0 });
  await flush();
  expect(sent("prices_in_sight")).toEqual([]); // Not while it moves.
  on.onPointerup({ pointerId: 1 });
  await new Promise((r) => setTimeout(r, 80));
  await flush();
}
it("once dropped, keeps the user's place, then brings the prices back in sight", async () => {
  const root = await check();
  app.invoke.mockClear();
  await drag(root);
  expect(app.invoke.mock.calls.map(([c]) => c).filter((c) => /position|sight|show/.test(c))).toEqual(["remember_overlay_position", "prices_in_sight"]);
  expect(sent("prices_in_sight")).toEqual([{ contentWidth: 1040, pageScale: 1 }]);
  // Pinned with both columns: the same.
  await click(byClass(root, "pin")!);
  app.invoke.mockClear();
  await drag(root);
  expect(sent("prices_in_sight").length).toBe(1);
});
it("moves nothing by itself without a second column", async () => {
  twoColumns = false;
  const root = await check();
  await drag(root);
  expect(sent("remember_overlay_position").length).toBe(1);
  expect(sent("prices_in_sight")).toEqual([]);
});
it("keeps them under the filters when the game is too narrow, or with one column chosen in the options", async () => {
  for (const [game, columns] of [[1000, true], [1900, false]] as const) {
    [width, twoColumns] = [game, columns];
    app.invoke.mockClear();
    const root = await check();
    expect(sent("show_overlay").every((s) => s.contentWidth === 520 && !s.how.hold && !s.how.room)).toBe(true);
    expect(inside(root)).toBe(false);
    expect(byClass(root, "prices")!.text).toContain("Divine");
    close();
    app.listeners.clear();
  }
});
it("never widens a pinned window", async () => {
  const root = await check(null);
  await click(byClass(root, "pin")!);
  await flush();
  app.invoke.mockClear();
  await click(byClass(root, "trade")!);
  await flush();
  expect(byClass(root, "prices")!.text).toContain("Divine");
  expect(inside(root)).toBe(false);
  expect(sent("prices_in_sight").concat(sent("show_overlay"))).toEqual([]);
  expect(sent("fit_overlay_height").length).toBeGreaterThan(0);
});

const button = (root: ViewNode, text: string) => all(root).find((n) => n.tag === "button" && n.text.trim() === text)!;
it("the simple view is one column, at once and without a search when the view changes", async () => {
  view = "simple";
  const root = await check();
  expect(root.text).toContain("Suggested price");
  expect(lastFit()).toMatchObject({ contentWidth: 520 });
  expect(byClass(root, "craft-toggle")).toBeUndefined();
  expect(sent("trade_search")).toHaveLength(1);
  await click(button(root, "Full"));
  await flush();
  expect(view).toBe("full");
  expect(inside(root)).toBe(true);
  expect(lastFit()).toMatchObject({ contentWidth: 1040, how: { hold: true } });
  app.invoke.mockClear();
  await click(button(root, "Simple"));
  await flush();
  expect(view).toBe("simple");
  expect(root.text).toContain("Suggested price");
  // From the same edge.
  expect(sent("show_overlay")[0]).toMatchObject({ contentWidth: 520, how: { hold: true } });
  expect(lastFit()).toMatchObject({ contentWidth: 520, how: { inPlace: true } });
  expect(sent("trade_search")).toEqual([]);
});

it("a pinned window keeps its view when another one changes, and takes the width of its own", async () => {
  const root = await check();
  await click(byClass(root, "pin")!);
  await flush();
  const settings = (await app.invoke("get_settings")) as { trade: object };
  await emit("settings-changed", { ...settings, trade: { view: "simple" } });
  expect(root.text).not.toContain("Suggested price");
  app.invoke.mockClear();
  await click(button(root, "Simple"));
  await flush();
  expect(root.text).toContain("Suggested price");
  expect(sent("test_size").map((s) => s.width)).toEqual([520]);
  await click(button(root, "Full"));
  await flush();
  expect(sent("test_size").map((s) => s.width)).toEqual([520, 1040]);
  expect(sent("trade_search")).toEqual([]);
});
