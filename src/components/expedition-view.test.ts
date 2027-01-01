// @vitest-environment view
// Options > Expedition, and the panel of Alt + B on Uncharted Waters.
import { beforeAll, beforeEach, expect, it, vi } from "vitest";
import { h, nextTick, type Component } from "vue";
import overlay from "../views/OverlayView.vue?raw";
import { applyChanges, type Settings } from "../settings";
import { click, createViewApp, enter, ViewNode } from "./view-nodes";

const app = vi.hoisted(() => {
  vi.stubGlobal("window", { addEventListener() {}, setTimeout, clearTimeout });
  vi.stubGlobal("localStorage", { getItem: () => null, setItem() {} });
  return { invoke: vi.fn() };
});
vi.mock("@tauri-apps/api/core", () => ({ invoke: app.invoke }));
vi.mock("@tauri-apps/api/event", () => ({ listen: async () => () => {} }));
vi.mock("@tauri-apps/plugin-opener", () => ({ openUrl: vi.fn() }));
const { default: ExpeditionSettings } = await import("./ExpeditionSettings.vue");
const { default: ExpeditionView } = await import("./ExpeditionView.vue");

beforeAll(() => { vi.stubGlobal("document", { activeElement: null }); });
let settings: Settings;
let refuse = false;
beforeEach(() => {
  refuse = false;
  settings = { expedition: {}, shortcuts: {} } as unknown as Settings;
  app.invoke.mockReset();
  app.invoke.mockImplementation(async (command: string, args?: { changes: Partial<Settings> }) => {
    if (command === "save_settings") {
      if (refuse) throw new Error("disk full");
      settings = applyChanges(settings, args!.changes as never);
    }
    return structuredClone(settings);
  });
});
const flush = async () => { for (let i = 0; i < 20; i++) await Promise.resolve(); await nextTick(); };
async function mount(component: unknown, props: object = {}) {
  const root = new ViewNode("root"), problems: string[] = [];
  const view = createViewApp({ render: () => h(component as Component, props) });
  view.config.warnHandler = (message) => problems.push(message);
  view.config.errorHandler = (error) => problems.push(String(error));
  view.mount(root);
  await flush();
  const row = (name: string) => root.all("li", "entry").find((li) => li.all("strong")[0]!.text === name);
  return { root, problems, row, button: (text: string, inside: ViewNode = root) => inside.all("button").find((b) => b.text.includes(text))! };
}

it("lists the three groups and saves only the tier changed; the row stays where it is", async () => {
  const v = await mount(ExpeditionSettings);
  expect(v.root.all("li", "entry")).toHaveLength(57);
  const names = () => v.root.all("li", "entry").map((li) => li.all("strong")[0]!.text);
  const before = names();
  await enter(v.row("Stardrinker...")!.all("select")[0]!, "S");
  await flush();
  expect(settings.expedition).toEqual({ "rumour:stardrinker": { tier: "S" } });
  expect(names()).toEqual(before);
  await click(v.button("Reset", v.row("Stardrinker...")!));
  await flush();
  expect(settings.expedition).toEqual({});
  expect(v.problems).toEqual([]);
});

it("deletes an entry at once, as it can come back", async () => {
  const v = await mount(ExpeditionSettings);
  await click(v.button("Delete", v.row("Stardrinker...")!));
  await flush();
  expect(v.row("Stardrinker...")).toBeUndefined();
  await click(v.button("↩ Stardrinker..."));
  await flush();
  expect(v.row("Stardrinker...")).toBeDefined();
  expect(settings.expedition).toEqual({});
});

it("asks for a second click before an entry of the user's own, or every change, is lost", async () => {
  settings.expedition = { "own-1": { kind: "rumour", name: "Mine...", tier: "A" }, "rumour:stardrinker": { tier: "S" } };
  const v = await mount(ExpeditionSettings);
  await click(v.button("Delete", v.row("Mine...")!));
  await flush();
  expect(v.row("Mine...")!.text).toContain("Click again to delete");
  await click(v.button("Click again to delete", v.row("Mine...")!));
  await flush();
  expect(Object.keys(settings.expedition)).toEqual(["rumour:stardrinker"]);
  await click(v.button("Reset the whole section"));
  await flush();
  expect(Object.keys(settings.expedition)).toHaveLength(1);
  await click(v.button("Click again to lose"));
  await flush();
  expect(settings.expedition).toEqual({});
});

it("says when a change wasn't saved, and shows what is", async () => {
  const v = await mount(ExpeditionSettings);
  refuse = true;
  await click(v.button("Delete", v.row("Stardrinker...")!));
  await flush();
  expect(v.root.text).toContain("couldn't be saved");
  expect(v.row("Stardrinker...")).toBeDefined();
});

it("shows each rumour read with its tier, zone and text, the best marked, the unknown said so", async () => {
  const v = await mount(ExpeditionView, { rows: [["Stardrinker..."], ["Endless cliffs..."], ["Qxz rrr"]], edits: { "rumour:stardrinker": { tier: "C", text: "Changed by me" } } });
  const rows = v.root.all("ul")[0]!.all("li");
  expect(rows.map((r) => r.all("span", "grade")[0]!.text)).toEqual(["C", "A", "?"]);
  expect(rows[0]!.text).toContain("Secluded Temple");
  expect(rows[0]!.text).toContain("Changed by me");
  expect(rows.map((r) => r.all("span", "badge").length)).toEqual([0, 1, 0]);
  expect(rows[1]!.text).toContain("Best of those recognised");
  expect(rows[2]!.text).toContain("Rumour not recognised");
  expect(rows[2]!.text).toContain("Qxz rrr");
  expect(v.problems).toEqual([]);
});

it("comes after the stash tab and before the prices: its window names a priced item", () => {
  const handler = overlay.slice(overlay.indexOf('("screen-read"'));
  const [stash, rumours, prices] = ["await stashRead.shown", "if (payload.rumours)", "showPriceLabels(payload.lines, payload.session"].map((s) => handler.indexOf(s));
  expect(stash).toBeGreaterThan(0);
  expect(rumours).toBeGreaterThan(stash!);
  expect(prices).toBeGreaterThan(rumours!);
});
