// @vitest-environment view
// Alt + B at the Well of Souls: the column the overlay really sends, its backend played by the test.
import { afterAll, beforeAll, beforeEach, expect, it, vi } from "vitest";
import { createViewApp, overlayReady, ViewNode } from "./components/view-nodes";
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
const { language, languageReady } = await import("./i18n");

const flush = async () => { for (let i = 0; i < 5; i++) await new Promise((r) => setTimeout(r)); };
const line = (text: string, x: number, y: number, width: number): ScreenLine => ({ text, x, y, width, height: 28 });
const TOOLTIP = [line("CAVALRY BOOTS", 1270, 20, 296), line("EVASION RATING: 233", 1246, 138, 345), line("TAKE THIS ITEM TO THE WELL OF SOULS TO REVEAL THE DESECRATED MODIFIER", 797, 570, 1240)];
const OPTIONS = [line("42% INCREASED EVASION RATING", 380, 1003, 532), line("+153 TO EVASION RATING", 444, 1165, 405), line("41% INCREASED EVASION RATING", 380, 1303, 532), line("+98 TO STUN THRESHOLD", 444, 1348, 404)];

let close = () => {};
let chosen = "en";
/** What the backend answers; none: the image is gone. */
let answer: object | null = null;

interface Sent { labels: { x: number; y: number; height: number; text: string; detail?: string; muted: boolean; best: boolean }[]; column?: Record<string, unknown> }
async function read(lines: ScreenLine[]) {
  const mounted = createViewApp(OverlayView, {});
  mounted.config.warnHandler = () => {};
  mounted.config.errorHandler = (e) => { throw e; };
  mounted.mount(new ViewNode("root"));
  close = () => mounted.unmount();
  await overlayReady(app.invoke);
  await languageReady(); // Some languages are in a file of their own.
  await flush();
  app.invoke.mockClear();
  for (const f of [...app.listeners.get("screen-read")!]) f({ payload: { lines, error: null, window: "overlay", session: 4 } });
  await flush();
  const calls = app.invoke.mock.calls.filter(([command]) => command === "show_labels");
  expect(calls).toHaveLength(1);
  return calls[0]![1] as Sent;
}

beforeAll(() => {
  vi.stubGlobal("document", { activeElement: null, addEventListener: () => {}, removeEventListener: () => {}, documentElement: { style: { setProperty: () => {}, removeProperty: () => {} }, classList: { add: () => {}, remove: () => {}, toggle: () => {} } } });
});
beforeEach(() => {
  close(); close = () => {};
  app.listeners.clear();
  chosen = "en";
  answer = { reads: [OPTIONS], area: [86, 780, 1206, 1580], side: 1220 };
  app.invoke.mockReset();
  app.invoke.mockImplementation(async (command: string) => {
    if (command === "price_leagues") return new Promise(() => {});
    if (command === "get_settings") return { language: chosen, overlay: { scale: 1, opacity: 1 }, prices: { enabled: false, league: "", units: [] }, trade: {}, shortcuts: { modCheck: { code: "KeyV", label: "Alt + V" }, screenRead: { code: "KeyB", label: "Alt + B" } } };
    if (command === "overlay_room") return { width: 1900, height: 1000 };
    if (command === "well_options") { if (!answer) throw new Error("gone"); return answer; }
    return command === "supporter_status" ? true : null;
  });
});
afterAll(() => { close(); language.value = "en"; vi.unstubAllGlobals(); });

it("puts the tiers in a column past the window, level with the options, the best ones marked", async () => {
  // The first read missed one.
  const { labels, column } = await read([...TOOLTIP, OPTIONS[0]!, ...OPTIONS.slice(2)]);
  expect(labels.map((l) => [l.text, l.detail, l.best])).toEqual([["T6/7", "roll 100%", false], ["T1/7", "roll 21%", true], ["T1/6", "roll 67%", true]]);
  expect(labels.every((l) => l.x === 1220)).toBe(true);
  expect(labels.map((l) => Math.round(l.y + l.height / 2))).toEqual([1017, 1179, 1340]);
  expect(column).toEqual({ x: 1220, left: 82, before: false, row: 161, size: 31, title: "Cavalry Boots", note: "Tiers", tag: "Experimental", tagBelow: true });
});

it.each([
  ["en", "Item not recognised", "Hover it and press Alt + V, then press Alt + B again."],
  ["fr", "Objet non reconnu", "Survolez-le et appuyez sur Alt + V, puis de nouveau sur Alt + B."],
  ["zh-Hant", "無法辨識物品", "請將游標移到物品上並按 Alt + V，再按一次 Alt + B。"],
])("says what to do in the header when the item isn't known: %s", async (code, title, note) => {
  chosen = code;
  const { labels, column } = await read([...OPTIONS, line("CONFIRM", 580, 1490, 130)]);
  expect(labels.map((l) => l.text)).toEqual(["T?", "T?", "T1/6"]);
  expect(labels.some((l) => l.best)).toBe(false);
  expect(column).toMatchObject({ title, note, tag: "" });
});

it("goes back to a label beside each option when they can't be read again", async () => {
  answer = null;
  const { labels, column } = await read([...TOOLTIP, ...OPTIONS]);
  expect(column).toBeUndefined();
  expect(labels[0]).toMatchObject({ x: 912, text: "T6/7 · 100%" });
});

it("doesn't make a column of one modifier read anywhere", async () => {
  answer = { reads: [], area: [86, 780, 1206, 1580], side: 1220 };
  expect((await read([OPTIONS[1]!])).column).toBeUndefined();
  close();
  expect((await read([...TOOLTIP, OPTIONS[1]!])).column).toMatchObject({ title: "Cavalry Boots" });
});
