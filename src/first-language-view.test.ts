// @vitest-environment view
// The first item in a language whose words aren't read yet (item/local-data.ts), on the overlay's page: its backend,
// and the time the file takes, are played by the test.
import { afterAll, beforeAll, beforeEach, expect, it, vi } from "vitest";
import rareGloves from "./item/fixtures/rare-gloves.txt?raw";
import russian from "./item/fixtures/ru/pairs/rare-crossbow.ru.txt?raw";
import korean from "./item/fixtures/ko/pairs/rare-crossbow.ko.txt?raw";
import chinese from "./item/fixtures/zh-Hant/pairs/rare-crossbow.zh-Hant.txt?raw";
import type { LateLanguage } from "./item/local-data";
import { createViewApp, overlayReady, ViewNode } from "./components/view-nodes";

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
/** What holds a language's file, what makes it fail, what takes it as not read yet, and the reads asked for. */
const file = vi.hoisted(() => ({ wait: Promise.resolve() as Promise<void>, broken: false, unread: false, reads: [] as Promise<unknown>[] }));
vi.mock("./item/local-data", async (original) => {
  const real = await original<typeof import("./item/local-data")>();
  const late = (read: () => Promise<unknown>) => {
    const done = file.wait.then(() => { if (file.broken) throw real.NOT_LOADED; return read(); });
    file.reads.push(done);
    return done;
  };
  return { ...real, canRead: (text: string) => !file.unread && real.canRead(text), loadLanguage: (l: LateLanguage) => late(() => real.loadLanguage(l)), loadLanguages: (l: LateLanguage[]) => late(() => real.loadLanguages(l)) };
});
const { default: OverlayView } = await import("./views/OverlayView.vue");

const flush = async () => { for (let i = 0; i < 5; i++) await new Promise((r) => setTimeout(r)); };
const emit = async (name: string, payload: unknown) => { for (const f of [...(app.listeners.get(name) ?? [])]) f({ payload }); await flush(); };
const sent = (command: string) => app.invoke.mock.calls.filter(([c]) => c === command).map(([, args]) => args as Record<string, any>);
let close = () => {};
let root: ViewNode;
const copy = (text: string, more: object = {}) => emit("item-copy", { status: "copied", text, window: "overlay", ...more });
/** Holds the files until the returned function is called. */
function hold(): () => Promise<void> {
  let release = () => {};
  file.wait = new Promise((r) => (release = r));
  return async () => { release(); await Promise.allSettled(file.reads); await flush(); };
}
beforeAll(() => {
  vi.stubGlobal("document", { activeElement: null, addEventListener: () => {}, removeEventListener: () => {}, documentElement: { style: { setProperty: () => {}, removeProperty: () => {} }, classList: { add: () => {}, remove: () => {}, toggle: () => {} } } });
});
beforeEach(async () => {
  close();
  app.listeners.clear();
  Object.assign(file, { wait: Promise.resolve(), broken: false, unread: false, reads: [] });
  app.invoke.mockReset();
  app.invoke.mockImplementation(async (command: string) => {
    if (command === "price_leagues") return new Promise(() => {});
    if (command === "get_settings") return { language: "en", overlay: { scale: 1, opacity: 1 }, prices: { enabled: false, league: "", units: [] }, trade: {} };
    if (command === "overlay_room") return { width: 1900, height: 1000 };
    return command === "supporter_status";
  });
  root = new ViewNode("root");
  const mounted = createViewApp(OverlayView, {});
  mounted.config.warnHandler = () => {};
  mounted.config.errorHandler = (e) => { throw e; };
  mounted.mount(root);
  close = () => mounted.unmount();
  await overlayReady(app.invoke);
  await flush();
}, 30_000);
afterAll(() => { close(); vi.unstubAllGlobals(); });

// In this order: each file is read once for the whole test.
it("nothing changes on screen until the first item's words are there, then the item as it is", async () => {
  await copy(rareGloves);
  const before = root.text;
  app.invoke.mockClear();
  const release = hold();
  await copy(russian);
  expect(root.text).toBe(before);
  expect(sent("show_overlay")).toEqual([]);
  await release();
  expect(sent("show_overlay")).toHaveLength(1);
  expect(root.text).toMatch(/\p{Script=Cyrillic}/u);
  expect(root.text).not.toContain("Vortex Grip");
});
it("two copies in a row: only the last one, whichever language is there first", async () => {
  const release = hold();
  await copy(korean);
  await copy(rareGloves);
  await release();
  expect(root.text).toContain("Vortex Grip");
  expect(root.text).not.toMatch(/\p{Script=Hangul}/u);
  expect(sent("show_overlay")).toHaveLength(1);
});
it("closed meanwhile: it doesn't come back by itself", async () => {
  await copy(rareGloves);
  app.invoke.mockClear();
  const release = hold();
  await copy(chinese);
  await emit("overlay-hidden", "overlay");
  await release();
  expect(sent("show_overlay")).toEqual([]);
  expect(root.text).not.toMatch(/\p{Script=Han}/u);
});
it("a file that can't be read: says so, then the same item copied again is shown", async () => {
  Object.assign(file, { broken: true, unread: true });
  await copy(chinese);
  expect(root.text).toContain("couldn't be loaded. Please try again.");
  file.broken = false;
  const release = hold();
  await copy(chinese);
  await release();
  expect(root.text).toMatch(/\p{Script=Han}/u);
  expect(root.text).not.toContain("couldn't be loaded");
});
