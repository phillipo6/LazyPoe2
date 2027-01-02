// @vitest-environment view
// Issue: a pinned overlay kept by the options was replaced. The overlay's page, its backend played by the test
// (overlay.rs chooses the window: its own tests).
import { afterAll, beforeAll, beforeEach, expect, it, vi } from "vitest";
import rareGloves from "./item/fixtures/rare-gloves.txt?raw";
import { click, createViewApp, overlayReady, ViewNode } from "./components/view-nodes";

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

const flush = async () => { for (let i = 0; i < 5; i++) await new Promise((r) => setTimeout(r)); };
const emit = async (name: string, payload: unknown) => { for (const f of [...(app.listeners.get(name) ?? [])]) f({ payload }); await flush(); };
const sent = (command: string) => app.invoke.mock.calls.filter(([c]) => c === command).map(([, args]) => args as Record<string, any>);
let stays = true;
let close = () => {};
async function openPinned() {
  const root = new ViewNode("root");
  const mounted = createViewApp(OverlayView, {});
  mounted.config.warnHandler = () => {};
  mounted.config.errorHandler = (e) => { throw e; };
  mounted.mount(root);
  close = () => mounted.unmount();
  await overlayReady(app.invoke);
  await flush();
  await emit("item-copy", { status: "copied", text: rareGloves, window: "overlay" });
  const all = (node: ViewNode): ViewNode[] => [node, ...node.children.flatMap(all)];
  await click(all(root).find((n) => /\bpin\b/.test(String(n.props.class ?? "")) && n.props.onClick)!);
  await flush();
  expect(sent("set_overlay_pinned")).toEqual([{ pinned: true }]);
  app.invoke.mockClear();
  return root;
}
const read = (more: object = {}) => emit("screen-read", { lines: [{ text: "Nothing known", x: 0, y: 0, width: 90, height: 20 }], error: null, window: "overlay", session: 4, ...more });
beforeAll(() => {
  vi.stubGlobal("document", { activeElement: null, addEventListener: () => {}, removeEventListener: () => {}, documentElement: { style: { setProperty: () => {}, removeProperty: () => {} }, classList: { add: () => {}, remove: () => {}, toggle: () => {} } } });
});
beforeEach(() => {
  close(); close = () => {};
  app.listeners.clear();
  stays = true;
  app.invoke.mockReset();
  app.invoke.mockImplementation(async (command: string) => {
    if (command === "price_leagues") return new Promise(() => {});
    if (command === "get_settings") return { language: "en", overlay: { scale: 1, opacity: 1, pinnedStays: stays }, prices: { enabled: false, league: "", units: [] }, trade: {} };
    if (command === "overlay_room") return { width: 1900, height: 1000 };
    return command === "supporter_status" || command === "show_elsewhere";
  });
});
afterAll(() => { close(); vi.unstubAllGlobals(); });

it("sends a screen read to another window, with the item its tiers are for", async () => {
  const root = await openPinned();
  await read();
  expect(sent("show_elsewhere")).toEqual([{ event: "screen-read-here", payload: { read: { lines: [expect.anything()], error: null }, session: 4, sides: undefined, text: rareGloves } }]);
  expect(sent("show_overlay")).toEqual([]);
  expect(root.text).toContain("Vortex Grip");
  // Island rumours too.
  app.invoke.mockClear();
  await read({ rumours: { rows: [["Stardrinker..."]], sides: [60, 520] } });
  expect(sent("show_elsewhere").map((s) => s.payload.sides)).toEqual([[60, 520]]);
});
it("opens Advanced Crafting and Trading in another window when nothing was copied, on the pinned item", async () => {
  await openPinned();
  for (const trade of ["craft", "advanced"]) {
    app.invoke.mockClear();
    await emit("item-copy", { status: "failed", error: "nothing", trade, window: "overlay" });
    expect(sent("show_elsewhere")).toEqual([{ event: "item-copy", payload: { status: "copied", text: rareGloves, trade } }]);
  }
  app.invoke.mockClear();
  await emit("item-copy", { status: "failed", error: "nothing", window: "overlay" });
  expect(sent("show_elsewhere").concat(sent("show_overlay"))).toEqual([]);
});
it("uses the pinned window itself with the option that replaces it", async () => {
  stays = false;
  await openPinned();
  await read();
  expect(sent("show_elsewhere")).toEqual([]);
  expect(sent("show_overlay")).toHaveLength(1);
});
it("shows a screen read another pinned window was asked for", async () => {
  await openPinned();
  await emit("screen-read-here", { window: "overlay-1", read: { lines: [], error: null }, session: 4, text: "" });
  expect(sent("show_overlay")).toEqual([]);
  await emit("screen-read-here", { window: "overlay", read: { lines: [], error: null }, session: 4, text: "" });
  expect(sent("show_overlay")).toHaveLength(1);
});
