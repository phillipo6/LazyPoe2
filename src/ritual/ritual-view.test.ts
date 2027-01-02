// @vitest-environment view
// The Ritual's prices over the game, then its option: what is shown, and what each button asks.
import { beforeAll, beforeEach, expect, it, vi } from "vitest";
import { createViewApp, ViewNode } from "../components/view-nodes";
import type { Layer, Status } from "./ritual";

const app = vi.hoisted(() => {
  const nothing = () => {};
  vi.stubGlobal("window", { devicePixelRatio: 1, innerWidth: 2560, innerHeight: 1440, addEventListener: nothing, removeEventListener: nothing });
  vi.stubGlobal("localStorage", { getItem: () => null, setItem: nothing, removeItem: nothing });
  vi.stubGlobal("getComputedStyle", () => ({ getPropertyValue: () => "#ffd257" }));
    return { invoke: vi.fn(), listeners: new Map<string, (e: { payload: unknown }) => void>(), glass: new Map<string, string>() };
});
vi.mock("@tauri-apps/api/core", () => ({ invoke: app.invoke }));
vi.mock("@tauri-apps/api/event", () => ({ listen: async (name: string, f: (e: { payload: unknown }) => void) => { app.listeners.set(name, f); return () => {}; }, emit: async () => {} }));
vi.mock("@tauri-apps/plugin-opener", () => ({ openUrl: vi.fn() }));
vi.mock("../prices", async (original) => ({ ...(await original<object>()), resolveLeague: async () => "League" }));

const { default: LabelsView } = await import("../views/LabelsView.vue");
const { default: RitualSettings } = await import("./RitualSettings.vue");
const flush = async () => { for (let i = 0; i < 40; i++) await Promise.resolve(); await vi.dynamicImportSettled(); for (let i = 0; i < 40; i++) await Promise.resolve(); };
const send = async (name: string, payload: unknown) => { app.listeners.get(name)!({ payload }); await flush(); };
const calls = () => app.invoke.mock.calls.filter(([c]) => String(c).startsWith("ritual_") && c !== "ritual_status");
const SETTINGS = { language: "en", screenRead: true, overlay: { opacity: 0.6 }, prices: { league: "" } };
let status: Status;
async function mount(component: object, props?: object) {
  const root = new ViewNode("div");
  createViewApp(component, props as never).mount(root as never);
  await flush();
  return root;
}
beforeAll(() => { vi.stubGlobal("document", { documentElement: { style: { setProperty: (k: string, v: string) => void app.glass.set(k, v), removeProperty: (k: string) => void app.glass.delete(k) }, classList: { add() {} } } }); });
beforeEach(() => {
  app.invoke.mockReset();
  app.glass.clear();
  status = { on: false, set: null, job: null, unfinished: null, folder: "F" };
  app.invoke.mockImplementation(async (command: string) => (command === "get_settings" ? SETTINGS : command.startsWith("ritual_") ? status : null));
});

const LAYER: Layer = {
  x: 1306, top: 356, bottom: 1057, cell: 70, note: "poe.ninja", hint: "Hover", best: { text: "3 div", name: "Omen" }, cases: [{ number: 1, title: "Not recognised" }],
  bands: [{ x: 409, y: 706, width: 70, height: 70, text: "3 div", best: true }, { x: 479, y: 706, width: 70, height: 70, text: "?", number: 1, muted: true }],
};
it("the prices are at their places, hide under the mouse, and leave with the labels", async () => {
  const root = await mount(LabelsView);
  await send("ritual", { session: 3, left: 100, top: 0, layer: LAYER });
  const [best, other] = root.all("div", "reward");
  expect(best!.props.style).toMatchObject({ left: "309px", top: "706px", width: "70px" });
  expect([best!.text, other!.text]).toEqual(["★3 div", "1?"]);
  expect(root.all("button")).toEqual([]);
  expect(app.glass.get("--glass")).toBe("0.6");
  await send("ritual-hover", true);
  expect(root.all("div", "ritual")[0]!.props.class).toContain("away");
  await send("ritual-hover", false);
  expect(root.all("div", "ritual")[0]!.props.class).not.toContain("away");
  await send("labels", { session: 0, labels: [], names: [], column: null });
  expect(root.all("div", "ritual")).toEqual([]);
  expect(app.glass.has("--glass")).toBe(false);
});

const button = (root: ViewNode, text: string) => root.all("button").find((b) => b.text === text)!;
const click = async (node: ViewNode) => { (node.props.onClick as (e: object) => void)({ preventDefault() {} }); await flush(); };
const option = () => mount(RitualSettings, { settings: SETTINGS });

it("ticking asks first: nothing is downloaded before Download, and Cancel leaves it unticked", async () => {
  const root = await option();
  await click(root.all("input")[0]!);
  expect(root.text).toContain("GGG has not agreed to this, and it is a grey area");
  await click(button(root, "Cancel"));
  expect(root.text).not.toContain("GGG has not agreed");
  expect(calls()).toEqual([]);
  await click(root.all("input")[0]!);
  await click(button(root, "Download"));
  expect(calls()).toEqual([["ritual_download", { league: "League", again: false }]]);
});

it("shows how far the download is, also when the options open in the middle of it, and stops it", async () => {
  status = { ...status, on: true, job: { running: true, again: false, progress: { done: 555, total: 1110, bytes: 7e6 }, error: null, wait: null } };
  const root = await option();
  expect(root.all("div", "bar")[0]!.props["aria-valuenow"]).toBe(50);
  await send("ritual-status", { ...status, job: { ...status.job!, progress: { done: 1110, total: 1110, bytes: 15e6 } } });
  expect(root.text).toContain("1,110 of 1,110 pictures · 15.0 MB received");
  await click(button(root, "Cancel"));
  expect(calls()).toEqual([["ritual_cancel"]]);
});

it("Redownload, Retry and Resume, and what turning off does with the pictures", async () => {
  const set = { at: 1798700400, count: 1109, bytes: 5e6 };
  status = { ...status, on: true, set };
  let root = await option();
  await click(button(root, "Redownload"));
  await click(root.all("input")[0]!);
  await click(button(root, "Turn off and delete the pictures"));
  await click(root.all("input")[0]!);
  await click(button(root, "Turn off, keep the pictures"));
  expect(calls()).toEqual([["ritual_download", { league: "League", again: true }], ["ritual_turn", { on: false, delete: true }], ["ritual_turn", { on: false, delete: false }]]);
  // Still there: ticked again without any download.
  app.invoke.mockClear();
  status = { ...status, on: false };
  await click((root = await option()).all("input")[0]!);
  expect(calls()).toEqual([["ritual_turn", { on: true, delete: false }]]);
  app.invoke.mockClear();
  status = { ...status, on: true, set: null, unfinished: [10, 1109] };
  await click(button(await option(), "Resume"));
  status = { ...status, job: { running: false, again: false, progress: { done: 10, total: 1109, bytes: 0 }, error: "Lost.", wait: null } };
  await click(button(await option(), "Retry"));
  expect(calls()).toEqual([["ritual_download", { league: "League", again: false }], ["ritual_download", { league: "League", again: false }]]);
});
