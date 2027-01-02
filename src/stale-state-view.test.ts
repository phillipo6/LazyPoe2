// @vitest-environment view
// Issue #18: what a view waits for can be out of date when it arrives. Both windows are mounted whole,
// the app's backend and poe.ninja played by the test.
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { ref, type Component } from "vue";
import rareGloves from "./item/fixtures/rare-gloves.txt?raw";
import { createViewApp, overlayReady, ViewNode } from "./components/view-nodes";

const app = vi.hoisted(() => {
  const nothing = () => {};
  vi.stubGlobal("window", { addEventListener: nothing, removeEventListener: nothing, clearTimeout, setTimeout, setInterval, clearInterval, innerWidth: 460, innerHeight: 600, screen: { availWidth: 1920 }, matchMedia: () => ({ matches: false, addEventListener: nothing, removeEventListener: nothing }) });
  vi.stubGlobal("localStorage", { getItem: () => null, setItem: nothing, removeItem: nothing });
  vi.stubGlobal("getComputedStyle", () => ({ borderRightWidth: "0", paddingRight: "0" }));
  for (const name of ["MutationObserver", "ResizeObserver"]) vi.stubGlobal(name, class { observe() {} disconnect() {} });
  return { invoke: vi.fn(), openUrl: vi.fn(), listeners: new Map<string, Set<(e: { payload: unknown }) => void>>() };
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
vi.mock("@tauri-apps/plugin-opener", () => ({ openUrl: app.openUrl }));
// Measures the page: there is none here.
vi.mock("./hidden-beneath", () => ({ useHiddenBeneath: () => {} }));

const { default: OverlayView } = await import("./views/OverlayView.vue");
const { default: MainView } = await import("./views/MainView.vue");
const { prices } = await import("./prices");

const LEAGUES = [{ name: "New", hardcore: false, indexed: true }, { name: "Standard", hardcore: false, indexed: false }];
const DIVINE = "Item Class: Stackable Currency\nRarity: Currency\nDivine Orb\n--------\nStack Size: 1/10\n--------\nRandomises the numeric values of modifiers on an item";
const settings = ref<Record<string, unknown>>({});
/** poe.ninja's list of leagues, answered when the test says so. */
let answer!: () => void;

const flush = async () => { for (let i = 0; i < 5; i++) await new Promise((r) => setTimeout(r)); };
const emit = async (name: string, payload: unknown) => { for (const f of [...(app.listeners.get(name) ?? [])]) f({ payload }); await flush(); };
const copy = (text: string, trade = "site") => emit("item-copy", { status: "copied", text, trade, window: "overlay" });
let close = () => {};
async function open(view: Component) {
  const root = new ViewNode("root");
  const mounted = createViewApp(view, {});
  mounted.config.warnHandler = () => {};
  mounted.config.errorHandler = (e) => { throw e; };
  mounted.mount(root);
  close = () => mounted.unmount();
  if (view === OverlayView) await overlayReady(app.invoke);
  await flush();
  return root;
}
// After Vue is loaded: it would take it for a browser's.
beforeAll(() => {
  vi.stubGlobal("document", { activeElement: null, addEventListener: () => {}, removeEventListener: () => {}, documentElement: { style: { setProperty: () => {}, removeProperty: () => {} }, classList: { add: () => {}, remove: () => {}, toggle: () => {} } } });
});
beforeEach(() => {
  close(); close = () => {};
  app.listeners.clear();
  app.openUrl.mockReset();
  prices.leagues = [];
  prices.snapshot = null;
  prices.error = "";
  settings.value = { language: "en", setupDone: true, overlay: { scale: 1, opacity: 1 }, prices: { enabled: false, league: "", units: ["exalted", "divine"] }, trade: {} };
  const leagues = new Promise((resolve) => { answer = () => resolve(LEAGUES); });
  app.invoke.mockReset();
  app.invoke.mockImplementation(async (command: string) => {
    if (command === "price_leagues") return leagues;
    if (command === "get_settings") return settings.value;
    if (command === "overlay_room") return { width: 1900, height: 1000 };
    return command === "supporter_status" ? true : null;
  });
});
afterAll(() => { close(); vi.unstubAllGlobals(); });

describe("a search that waited for the league", () => {
  const opened = () => app.openUrl.mock.calls.map(([url]) => decodeURIComponent(url as string));

  for (const [what, text] of [["item", rareGloves], ["currency", DIVINE]] as const) {
    it(`Alt + T, overlay not on screen yet: opens the ${what}'s once the league is known`, async () => {
      await open(OverlayView);
      await copy(text);
      expect(opened()).toEqual([]);
      answer(); await flush();
      expect(opened()).toHaveLength(1);
      expect(opened()[0]).toContain("/New?q=");
    });
    it(`${what}: nothing opens when the overlay was closed meanwhile`, async () => {
      await open(OverlayView);
      await copy(text);
      await emit("overlay-hidden", "overlay");
      answer(); await flush();
      expect(opened()).toEqual([]);
    });
    it(`${what}: nothing opens for another item checked meanwhile, nor for the first one`, async () => {
      await open(OverlayView);
      await copy(text);
      await copy(text === DIVINE ? DIVINE.replace("Divine", "Exalted") : text.replace("Rarity: Rare", "Rarity: Rare\n"), "panel");
      answer(); await flush();
      expect(opened()).toEqual([]);
    });
  }
  it("Alt + T twice: one page, the second item's", async () => {
    await open(OverlayView);
    await copy(rareGloves);
    await copy(DIVINE);
    answer(); await flush();
    expect(opened()).toHaveLength(1);
    expect(opened()[0]).toContain("/exchange/");
  });
  it("Alt + T again after closing: opens", async () => {
    await open(OverlayView);
    await copy(rareGloves);
    await emit("overlay-hidden", "overlay");
    await copy(rareGloves);
    answer(); await flush();
    expect(opened()).toHaveLength(1);
  });
  it("a league chosen by hand meanwhile is the one searched", async () => {
    await open(OverlayView);
    await copy(rareGloves);
    await emit("settings-changed", { ...settings.value, prices: { ...(settings.value.prices as object), league: "Standard" } });
    answer(); await flush();
    expect(opened()).toHaveLength(1);
    expect(opened()[0]).toContain("/Standard?q=");
  });
});

describe("the league of the prices shown", () => {
  const stored = (league: string) => {
    prices.snapshot = { league, fetchedAt: Date.now(), primary: "divine", categories: 15, values: { "Divine Orb": 1, "Exalted Orb": 0.01 }, units: { divine: 1, exalted: 0.01 }, trends: {}, pages: {} };
  };
  const PRICE = "100 ex", NONE = "No poe.ninja price for this item yet.";
  for (const [name, view] of [["main window", MainView], ["overlay", OverlayView]] as const) {
    const show = async (league: string) => {
      (settings.value.prices as { league: string }).league = league;
      const root = await open(view);
      await copy(DIVINE, "");
      return root;
    };
    it(`${name}: the league chosen, and its prices`, async () => {
      stored("Standard");
      const root = await show("Standard");
      expect(root.text).toContain(PRICE);
      expect(root.text).toContain("Price on poe.ninja (Standard)");
      expect(app.invoke.mock.calls.filter(([c]) => c === "price_leagues")).toEqual([]);
    });
    it(`${name}: prices off, those kept from another league aren't shown`, async () => {
      stored("Old");
      const root = await show("Standard");
      expect(root.text).toContain(NONE);
      expect(root.text).not.toContain(PRICE);
    });
    it(`${name}: a league not known yet is said, never guessed`, async () => {
      stored("Standard");
      const root = await show("");
      expect(root.text).toContain("Current league not known yet");
      expect(root.text).not.toContain(PRICE);
      expect(root.text).not.toContain("Exchange on the trade site");
      answer(); await flush();
      expect(root.text).toContain(NONE);
      const link = root.all("button").find((b) => b.text.includes("Exchange on the trade site"))!;
      (link.props.onClick as (e: object) => void)({});
      expect(app.openUrl.mock.calls.flat().join()).toContain("/New?q=");
    });
  }
});
