// @vitest-environment view
// The gear score's potential on screen: the same line and colour in the item check and the price
// check, and the score alone where items are compared.
import "../every-language";
import { afterAll, beforeAll, expect, it, vi } from "vitest";
import type { Component } from "vue";
import focus from "../item/fixtures/made-focus.txt?raw";
import { createViewApp, ViewNode } from "./view-nodes";

const calls = vi.hoisted(() => {
  vi.stubGlobal("window", { addEventListener() {}, removeEventListener() {}, setTimeout, clearTimeout });
  vi.stubGlobal("localStorage", { getItem: () => null, setItem() {} });
  return { invoke: vi.fn(async () => false) };
});
vi.mock("@tauri-apps/api/core", () => ({ invoke: calls.invoke }));
vi.mock("@tauri-apps/api/event", () => ({ listen: async () => () => {} }));
vi.mock("@tauri-apps/plugin-opener", () => ({ openUrl: vi.fn() }));

const { default: ItemView } = await import("./ItemView.vue");
const { default: TradePanel } = await import("./TradePanel.vue");
const { readItem } = await import("../mod-data");
const { NO_RULES } = await import("../item/item-rules");
const { language } = await import("../i18n");
const { gearSlotsFor } = await import("../item/gear-slots");

beforeAll(() => {
  vi.stubGlobal("document", { activeElement: null });
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
});
afterAll(() => { vi.unstubAllGlobals(); });

const LEVELS = [{ min: null, max: 300, label: "Bad gear", color: "#ff0000" }, { min: 300, max: 420, label: "Medium Score", color: "#ffaa00" }, { min: 420, max: null, label: "Awesome gear", color: "#00ff00" }];
function open(view: "item" | "price", copy: string, extra: object = {}) {
  const root = new ViewNode("root");
  const frames: ({ score?: string } | null)[] = [];
  const common = { item: readItem(copy)!, onFrame: (c: { score?: string } | null) => frames.push(c) };
  const app = view === "item"
    ? createViewApp(ItemView as Component, { ...common, itemText: copy, rules: NO_RULES, scoreLevels: LEVELS, ...extra })
    : createViewApp(TradePanel as Component, { ...common, league: "Standard", gradeRules: NO_RULES, ownLevels: LEVELS, ...extra });
  const errors: string[] = [];
  app.config.warnHandler = () => {};
  app.config.errorHandler = (error) => errors.push(String(error));
  app.mount(root);
  const line = root.all("p", view === "item" ? "gear-score" : "own-score")[0];
  const result = { line: line?.text, title: line?.all("b", "potential")[0]?.props.title, colour: frames[0]?.score, text: root.text };
  app.unmount();
  expect(errors).toEqual([]);
  return result;
}

it("shows score, potential and the potential's verdict, the same in both views", () => {
  const [item, price] = [open("item", focus), open("price", focus)];
  expect(item.line).toBe("Gear score 360 · Potential 540 (2 free) · Awesome gear");
  expect(item.title).toContain("not a promise");
  expect(item.colour).toBe("#00ff00");
  expect([price.line, price.title, price.colour]).toEqual([item.line, item.title, item.colour]);
});
it("shows the score alone once the item is corrupted", () => {
  for (const view of ["item", "price"] as const)
    expect(open(view, `${focus.trimEnd()}\n--------\nCorrupted`)).toMatchObject({ line: "Gear score 360 · Medium Score", title: undefined, colour: "#ffaa00" });
});
it("shows nothing when the type is left out", () => {
  expect(open("item", focus, { scoreLevels: undefined }).line).toBeUndefined();
  expect(open("price", focus, { ownLevels: undefined }).line).toBeUndefined();
});
it("compares with the saved gear by the scores alone", () => {
  const saved = focus.replace("Dusk Whisper", "Old Whisper");
  const { text } = open("item", focus, { compare: true, compareNow: true, myGear: { [gearSlotsFor(readItem(focus)!.itemClass)[0]!]: saved } });
  expect(text).toContain("Mine: Old Whisper");
  expect(text.split("540").length - 1).toBe(1);
  expect(text.split("360").length - 1).toBe(3);
});
it.each(["fr", "es", "ru", "ko", "zh-Hant"] as const)("has its words in %s", (lang) => {
  language.value = lang;
  const { line, title } = open("item", focus);
  language.value = "en";
  expect(line).toMatch(/360.*540.*2/);
  expect(line).not.toContain("Potential 540");
  expect(title).not.toContain("score this item");
});
