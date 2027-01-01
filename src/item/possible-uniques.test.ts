// The uniques an unidentified unique can be, and the search for identified copies of one of them.
import "../every-language";
import { describe, expect, it } from "vitest";
import uniqueBelt from "./fixtures/unique-belt.txt?raw";
import tradeData from "../data/trade-data.json";
import { modData, readItem } from "../mod-data";
import { buildQuery, startFromPriceCheck } from "./advanced-trade";
import { possibleUniques, type PossibleUnique } from "./possible-uniques";
import { startOptions, tradeQuery, tradeRows, type TradeOptions } from "./trade";

const copy = (cls: string, rarity: string, base: string, unidentified = "Unidentified") =>
  readItem([`Item Class: ${cls}`, `Rarity: ${rarity}`, base, "--------", "Item Level: 82", "--------", unidentified].join("\n"))!;
const listed = (item: ReturnType<typeof copy>) => possibleUniques(item, tradeRows(item, modData));
const search = (item: ReturnType<typeof copy>, asUnique: PossibleUnique, options: Partial<TradeOptions> = {}) =>
  (tradeQuery(tradeRows(item, modData), {}, { ...startOptions(item), ...options, asUnique }, item) as any).query;
const DIAMOND = ["Controlled Metamorphosis", "Flesh Crucible", "From Nothing", "Heart of the Well", "Megalomaniac", "Pale Sovereign's Demand", "Prism of Belief", "The Adorned"];

describe("the uniques of a base", () => {
  it("a Diamond: all of them, from the site's list", () => {
    expect(listed(copy("Jewels", "Unique", "Diamond")).map((u) => u.name)).toEqual(expect.arrayContaining(DIAMOND));
    // The base exactly, not another one holding its name.
    expect(listed(copy("Jewels", "Unique", "Time-Lost Diamond")).map((u) => u.name)).toContain("Against the Darkness");
    expect(listed(copy("Jewels", "Unique", "Time-Lost Diamond")).map((u) => u.name)).not.toContain("Megalomaniac");
  });

  it("only one known: a list of one", () => {
    expect(listed(copy("Rings", "Unique", "Unset Ring"))).toEqual([{ name: "Bursting Decay" }]);
  });

  it("none known, not a unique, or identified: no list", () => {
    const bases = new Set((tradeData.items as { entries: string[][] }[]).flatMap((g) => g.entries).filter((e) => e[1]).map((e) => e[0]));
    const bare = Object.keys(modData.bases).find((b) => modData.bases[b]!.itemClass === "Ring" && !bases.has(b))!;
    expect(bare).toBeTruthy();
    expect(listed(copy("Rings", "Unique", bare))).toEqual([]);
    expect(listed(copy("Rings", "Unique", "Quite New Loop"))).toEqual([]);
    expect(listed(copy("Rings", "Rare", "Iron Ring"))).toEqual([]);
    expect(listed(readItem(uniqueBelt)!)).toEqual([]);
  });

  it("never INCOMPLETE, a name of the site's list: no list when the base has only that one", () => {
    const entries = (tradeData.items as { entries: string[][] }[]).flatMap((g) => g.entries);
    expect(entries.some((e) => e[0] === "Chain Flail" && e[1] === "INCOMPLETE")).toBe(true);
    expect(listed(copy("Flails", "Unique", "Chain Flail"))).toEqual([]);
    expect(listed(copy("Spears", "Unique", "War Spear"))).toEqual([{ name: "Daevata's Wind" }]);
    // Marked legacy by the site: left out too.
    expect(listed(copy("Spears", "Unique", "Ironhead Spear"))).toEqual([{ name: "Tyranny's Grip" }]);
  });

  it("an old version is marked, after the others", () => {
    const sceptre = listed(copy("Sceptres", "Unique", "Shrine Sceptre"));
    expect(sceptre.length).toBeGreaterThan(1);
    expect(sceptre[sceptre.length - 1]).toEqual({ name: "Guiding Palm", disc: "legacy" });
    expect(sceptre.slice(0, -1).every((u) => !u.disc)).toBe(true);
  });

  it.each([
    ["fr", ["Classe d'objet: Joyaux", "Rareté: Unique", "Diamant", "--------", "Niveau de l'objet: 82", "--------", "Non identifié"]],
    ["es", ["Clase de objeto: Joyas", "Rareza: Único", "Diamante", "--------", "Nivel de objeto: 82", "--------", "Sin identificar"]],
    ["ru", ["Класс предмета: Самоцветы", "Редкость: Уникальный", local("ru"), "--------", "Уровень предмета: 82", "--------", "Неопознано"]],
    ["ko", ["아이템 종류: 주얼", "아이템 희귀도: 고유", local("ko"), "--------", "아이템 레벨: 82", "--------", "미확인"]],
    ["zh-Hant", ["物品種類: 珠寶", "稀有度: 傳奇", local("zh-Hant"), "--------", "物品等級: 82", "--------", "未鑑定"]],
  ] as [string, string[]][])("copied in another language (%s): the same list and search", (language, lines) => {
    const item = readItem(lines.join("\n"))!, english = copy("Jewels", "Unique", "Diamond");
    expect(item.language).toBe(language);
    expect(listed(item)).toEqual(listed(english));
    expect(search(item, { name: "Megalomaniac" })).toEqual(search(english, { name: "Megalomaniac" }));
  });
});

describe("the search for one of them", () => {
  const diamond = () => copy("Jewels", "Unique", "Diamond", "Unidentified (Tier 3)");
  it("its name, its base, identified copies only; the user's other filters stay", () => {
    expect(search(diamond(), { name: "Megalomaniac" })).toEqual({
      status: { option: "securable" }, name: "Megalomaniac", type: "Diamond", stats: [{ type: "and", filters: [] }],
      filters: { type_filters: { filters: { rarity: { option: "unique" } } }, misc_filters: { filters: { corrupted: { option: "false" }, identified: { option: "true" } } } },
    });
    const q = search(diamond(), { name: "Megalomaniac" }, { rarity: "rare", minUnidentifiedTier: 3, minItemLevel: 80 });
    expect(q.filters.type_filters.filters).toEqual({ rarity: { option: "unique" }, ilvl: { min: 80 } });
    expect(q.filters.misc_filters.filters).toEqual({ corrupted: { option: "false" }, identified: { option: "true" } });
  });

  it("an old version: with the site's mark; Advanced Trading keeps it", () => {
    const item = copy("Sceptres", "Unique", "Shrine Sceptre"), old = { name: "Guiding Palm", disc: "legacy" };
    const q = search(item, old);
    expect(q).toMatchObject({ name: { option: "Guiding Palm", discriminator: "legacy" }, type: "Shrine Sceptre" });
    const { search: started } = startFromPriceCheck(item, tradeRows(item, modData), {}, { query: q, sort: { price: "asc" } });
    expect((buildQuery(started) as any).query).toEqual(q);
  });

  it("never for an item it isn't about", () => {
    expect(search(copy("Rings", "Rare", "Ruby Ring"), { name: "Blistering Bond" }).name).toBeUndefined();
    expect(search(readItem(uniqueBelt)!, { name: "Megalomaniac" }).name).not.toBe("Megalomaniac");
  });
});

function local(language: "ru" | "ko" | "zh-Hant"): string {
  return Object.entries(modData[language]!.bases).find(([, english]) => english === "Diamond")![0];
}
