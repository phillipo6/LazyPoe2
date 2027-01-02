// @vitest-environment view
// The Stash search's screen: every rule the text leaves out is named, and the button copies the text shown.
import { afterAll, beforeEach, expect, it, vi } from "vitest";
import { h, nextTick, type Component } from "vue";
import type { MapCheck, MapProfile } from "../settings";
import { click, createViewApp, ViewNode } from "./view-nodes";

const calls = vi.hoisted(() => {
  vi.stubGlobal("window", { addEventListener() {}, removeEventListener() {}, setTimeout, clearTimeout });
  vi.stubGlobal("localStorage", { getItem: () => null, setItem() {} });
  return { invoke: vi.fn() };
});
vi.mock("@tauri-apps/api/core", () => ({ invoke: calls.invoke }));
const { default: StashSearch } = await import("./StashSearch.vue");
const { modData } = await import("../mod-data");
const { shownRule, stashSearch, waystoneLines } = await import("../item/stash-search");
beforeEach(() => { calls.invoke.mockReset().mockResolvedValue(undefined); });
afterAll(() => { vi.unstubAllGlobals(); });

const LINES = [...waystoneLines(modData).lines.keys()];
const NO_LIMITS = Object.fromEntries(["itemRarity", "packSize", "monsterRarity", "effectiveness", "dropChance"].map((key) => [key, { good: 0, best: 0 }]));
function open(profile: Partial<MapProfile>, game?: string) {
  const own: MapProfile = { name: "A", brick: [], danger: [], wanted: [], ...profile, stats: { ...NO_LIMITS, ...profile.stats } };
  const root = new ViewNode("root");
  const problems: string[] = [];
  const view = createViewApp({ render: () => h(StashSearch as Component, { check: { enabled: true, active: 0, profiles: [own], stats: { enabled: true } } as MapCheck, game }) } as Component, {});
  view.config.warnHandler = (message) => problems.push(message);
  view.mount(root);
  return { root, problems, search: stashSearch(own, true, modData), button: (text: string) => root.all("button").find((b) => b.text.includes(text)) };
}

it("names every rule that doesn't fit, and says what it means", () => {
  const some = LINES.filter((_, i) => i % 2);
  for (const [brick, danger] of [[8, some.length], [some.length, 0], [0, some.length]] as const) {
    const { root, search, problems } = open({ brick: some.slice(0, brick), danger: some.slice(brick, danger), stats: { itemRarity: { good: 40, best: 0 } } });
    expect(search.tooLong.length).toBeGreaterThan(1);
    const notice = root.all("div", "warn").find((n) => n.text.includes("Too many rules"))!;
    expect(notice.text).toContain(`${search.tooLong.length} were left out`);
    const named = notice.all("li").map((l) => l.text);
    expect(named).toHaveLength(search.tooLong.length);
    search.tooLong.forEach((r, i) => expect(named[i]).toBe({ brick: "⛔", danger: "⚠", good: "★" }[r.group] + (r.line ? shownRule(r.line, modData) : "Item Rarity: 40% or more")));
    expect(root.text.includes("can still light up")).toBe(search.tooLong.some((r) => r.group !== "good"));
    expect(root.text.includes("None of your good rules is in the text")).toBe(search.tooLong.some((r) => r.group === "good"));
    expect(problems).toEqual([]);
  }
});

it("copies the very text it shows, then says so", async () => {
  const { root, search, button } = open({ brick: ["monsters are evasive"], stats: { revives: { brick: { to: 0 } } } });
  expect(root.text).toContain("Revives Available: 0");
  expect(root.text).not.toContain("0 or less");
  expect(root.all("code")[0]!.text).toBe(search.text);
  expect(calls.invoke).not.toHaveBeenCalled();
  await click(button("Copy the text")!);
  await nextTick();
  expect(calls.invoke.mock.calls).toEqual([["copy_stash_search", { text: search.text }]]);
  expect(button("Copied")).toBeDefined();
});

it("gives no text for a game in another language, nor without rules", () => {
  const other = open({ brick: ["monsters are evasive"] }, "ru");
  expect([other.root.all("code").length, other.button("Copy the text")]).toEqual([0, undefined]);
  expect(other.root.text).toContain("only works with the game in English");
  const none = open({});
  expect([none.root.all("code").length, !!none.button("Set my rules")]).toEqual([0, true]);
});
