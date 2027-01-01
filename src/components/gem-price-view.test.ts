// @vitest-environment view
// Lineage Support Gems are traded at the game's Currency Exchange: the trade site finds no Instant
// Buyout for them (28 December 2026). Their poe.ninja price shows whatever the trade site answers.
import "../every-language";
import { afterAll, beforeAll, beforeEach, expect, it, vi } from "vitest";
import type { Component } from "vue";
import rareGloves from "../item/fixtures/rare-gloves.txt?raw";
import { createViewApp, ViewNode } from "./view-nodes";

const calls = vi.hoisted(() => {
  vi.stubGlobal("window", { addEventListener() {} });
  vi.stubGlobal("localStorage", { getItem: () => null, setItem() {} });
  return { invoke: vi.fn() };
});
vi.mock("@tauri-apps/api/core", () => ({ invoke: calls.invoke }));
vi.mock("@tauri-apps/api/event", () => ({ listen: async () => () => {} }));
vi.mock("@tauri-apps/plugin-opener", () => ({ openUrl: vi.fn() }));

const { default: TradePanel } = await import("./TradePanel.vue");
const { modData, readItem } = await import("../mod-data");
const { prices, quotedGem } = await import("../prices");
const gemNames = (await import("../data/gem-names.json")).default;

const LEAGUE = "Conquerors of Wraeclast";
const LINEAGE = "Item Class: Support Gems\nRarity: Gem\nXibaqua's Rending\n--------\nSupport, Lineage, Trigger, AoE, Fire\nCategory: Xibaqua's Rending\n--------\nRequires: Level 65";
const SPARK = "Item Class: Skill Gems\nRarity: Gem\nSpark\n--------\nLevel: 19\nSockets: G G G\n--------\nRequires: Level 78";
let answer: () => object;

beforeAll(() => { vi.stubGlobal("document", { activeElement: null }); });
afterAll(() => { vi.unstubAllGlobals(); });
beforeEach(() => {
  answer = () => ({ id: "s", total: 0, result: [] });
  calls.invoke.mockReset();
  calls.invoke.mockImplementation(async (command: string) => (command === "trade_search" ? answer() : false));
  prices.snapshot = {
    league: LEAGUE, leagueUrl: "conquerorsofwraeclast", fetchedAt: Date.now(), primary: "divine", categories: 15,
    values: { "Xibaqua's Rending": 0.09575, "Concussive Runes": 2 }, units: { divine: 1, exalted: 1 / 372.8 },
    pages: { "Xibaqua's Rending": "lineage-support-gems/xibaquas-rending", "Concussive Runes": "runes/concussive-runes" }, trends: {},
  };
});

async function open(text: string, more: object = {}) {
  const root = new ViewNode("root");
  const app = createViewApp(TradePanel as Component, { item: readItem(text), league: LEAGUE, priceUnits: ["exalted", "divine"], ...more });
  const problems: string[] = [];
  app.config.warnHandler = (m) => problems.push(m);
  app.config.errorHandler = (e) => problems.push(String(e));
  app.mount(root);
  for (let i = 0; i < 20; i++) await Promise.resolve();
  expect(problems).toEqual([]);
  const text_ = root.text;
  app.unmount();
  return text_;
}
const PRICE = "35.7 ex · 0.096 div";
const UNTICK = "Untick or lower one,";

it("shows poe.ninja's price and league when the trade site has none, and sends nothing for it", async () => {
  const text = await open(LINEAGE);
  expect(text).toContain(PRICE);
  expect(text).toContain(`Price on poe.ninja (${LEAGUE})`);
  expect(text).toContain("No Instant Buyout listing matches this item");
  expect(text).toContain("Currency Exchange");
  expect(text).not.toContain(UNTICK);
  expect(text).not.toContain("Quality");
  expect(calls.invoke.mock.calls.map(([c]) => c).filter((c) => /price|trade_/.test(c))).toEqual(["trade_search"]);
});

it("shows it when the trade site fails, too", async () => {
  answer = () => { throw "wait:60"; };
  expect(await open(LINEAGE)).toContain(PRICE);
});

it("shows no price of another league, nor one turned off, and says when there is none", async () => {
  expect(await open(LINEAGE, { league: "Standard" })).toContain("No poe.ninja price for this item yet.");
  const off = await open(LINEAGE, { priceUnits: undefined });
  expect(off).not.toContain(PRICE);
  expect(off).not.toContain("poe.ninja");
});

it("other gems: no made up price, and what can widen the search", async () => {
  const text = await open(SPARK);
  expect(text).toContain("No poe.ninja price for this item yet.");
  expect(text).toContain("Advanced Trading can look for other levels");
  expect(text).not.toContain("Currency Exchange");
  // Its name is also a rune's: never the rune's price.
  const twin = await open(SPARK.replace("Spark", "Concussive Runes"));
  expect(twin).toContain("No poe.ninja price for this item yet.");
  expect(twin).not.toContain("2 div");
  expect(quotedGem({ gem: {}, baseType: "Concussive Runes" }, LEAGUE)).toBeUndefined();
  expect(quotedGem({ baseType: "Xibaqua's Rending" }, LEAGUE)).toBeUndefined();
});

it("keeps the advice to untick for an item that has filters to loosen, without a poe.ninja line", async () => {
  const text = await open(rareGloves);
  expect(text).toContain(UNTICK);
  expect(text).not.toContain("poe.ninja");
});

it("reads gems copied in every language, accents and apostrophes included", () => {
  const classes = { fr: ["Classe d'objet: Gemmes de soutien", "Rareté: Gemme"], es: ["Clase de objeto: Gemas de asistencia ", "Rareza: Gema"], ru: ["Класс предмета: Камни поддержки", "Редкость: Камень"], ko: ["아이템 종류: 보조 젬", "아이템 희귀도: 젬"], "zh-Hant": ["物品種類: 輔助寶石", "稀有度: 寶石"] } as const;
  for (const [code, head] of Object.entries(classes) as [keyof typeof classes, readonly string[]][])
    for (const name of ["Xibaqua's Rending", "Oisín's Oath", "Mórrigan's Insight", "Uul-Netol's Embrace"]) {
      const local = modData[code]!.names[name]!;
      expect(local, `${code} ${name}`).toBeTruthy();
      expect(readItem([...head, local, "--------"].join("\n")), `${code} ${name}`).toMatchObject({ baseType: name, itemClass: "Support Gems", rarity: "Gem", gem: { kind: "support" } });
    }
  // Two Spanish gems of one name, told apart by the class.
  expect(readItem("Clase de objeto: Gemas de habilidad\nRareza: Gema\nTormenta inminente\n--------")!.baseType).toBe("Gathering Storm");
});

it("the French and Spanish names never take another item's", () => {
  for (const code of ["fr", "es"] as const) {
    const names = modData[code]!.names;
    const others = new Set([...Object.keys(modData[code]!.bases), ...Object.entries(names).filter(([en]) => !(en in gemNames[code])).map(([, n]) => n)]);
    expect(Object.values(gemNames[code]).filter((n) => others.has(n))).toEqual([]);
  }
});
