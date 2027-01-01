// The price check of an unidentified item: searched by its base and rarity, among unidentified ones.
import "../every-language";
import { describe, expect, it } from "vitest";
import official from "./fixtures/trade-filters-official.json";
import uniqueBelt from "./fixtures/unique-belt.txt?raw";
import frenchSource from "../i18n.ts?raw";
import { dictionaryKeys } from "../i18n-keys";
import { ES } from "../i18n-es";
import { KO } from "../i18n-ko";
import { RU } from "../i18n-ru";
import { ZH_HANT } from "../i18n-zh-Hant";
import { modData, readItem } from "../mod-data";
import { buildQuery, startFromItem } from "./advanced-trade";
import { comparable } from "./compare-listing";
import { canPriceCheck } from "./gem-trade";
import { listingItem } from "./listing-item";
import { marketName } from "./market";
import { DEFAULT_TRADE_OPTIONS, NO_UNIDENTIFIED, presetPicks, startOptions, tradeQuery, tradeRows, tradeSearch, unidentifiedNotes, type TradeOptions } from "./trade";

const copy = (...lines: string[]) => readItem(lines.join("\n"))!;
const en = (cls: string, rarity: string, base: string, tier = "", ...more: string[]) =>
  copy(`Item Class: ${cls}`, `Rarity: ${rarity}`, base, "--------", ...more, "Item Level: 82", "--------", `Unidentified${tier}`);
const search = (item: ReturnType<typeof copy>, options: Partial<TradeOptions> = {}) => (tradeSearch(item, modData, options).query as any).query;
const diamond = () => en("Jewels", "Unique", "Diamond");
const NO = { option: "false" };

describe("an unidentified item", () => {
  it("unique: its base among the unidentified uniques, no name and no item level by itself", () => {
    const item = diamond();
    expect(canPriceCheck(item)).toBe(true);
    expect(marketName(item, modData)).toBeUndefined();
    const q = search(item);
    expect(q).toEqual({
      status: { option: "securable" }, type: "Diamond", stats: [{ type: "and", filters: [] }],
      filters: { type_filters: { filters: { rarity: { option: "unique" } } }, misc_filters: { filters: { corrupted: { option: "false" }, identified: NO } } },
    });
    // Whatever the copy has on the line of the name.
    for (const name of ["Diamond", "Superior Diamond", "The Adorned"]) expect(search({ ...item, name, englishName: name })).toEqual(q);
    expect(search(item, { minItemLevel: 82 }).filters.type_filters.filters.ilvl).toEqual({ min: 82 });
    // An identified one keeps its name.
    expect(search(readItem(uniqueBelt)!).name).toBeTruthy();
    expect(search(readItem(uniqueBelt)!).filters.misc_filters).toEqual({ filters: { corrupted: { option: "false" } } });
  });

  it("the rarity stays the user's choice", () => {
    const rarity = (item: ReturnType<typeof copy>, wanted: TradeOptions["rarity"]) => search(item, { rarity: wanted }).filters.type_filters.filters.rarity?.option;
    expect([rarity(diamond(), "rare"), rarity(diamond(), "any")]).toEqual(["rare", undefined]);
    const ring = en("Rings", "Rare", "Ruby Ring");
    expect([rarity(ring, "magic"), rarity(ring, "any")]).toEqual(["magic", "nonunique"]);
  });

  it.each([
    ["Rings", "Magic", "Ruby Ring"], ["Rings", "Rare", "Ruby Ring"], ["Gloves", "Rare", "Engraved Bracers"],
    ["Waystones", "Rare", "Waystone (Tier 15)"], ["Waystones", "Magic", "Waystone (Tier 15)"], ["Tablet", "Magic", "Breach Tablet"],
  ])("%s, %s: its own base and rarity, whatever the options", (cls, rarity, base) => {
    for (const rarityFilter of ["normal-magic", "none", "item"] as const) {
      const q = search(en(cls, rarity, base), { rarityFilter });
      expect(q.type).toBe(base);
      expect(q.filters.type_filters.filters).toEqual({ rarity: { option: rarity.toLowerCase() }, ...(cls === "Rings" && rarity === "Magic" ? { ilvl: { min: 82 } } : {}) });
      expect(q.filters.misc_filters.filters).toEqual({ identified: NO });
    }
  });

  it("a magic one of a base LazyPoe2 doesn't know: its line is the base, without affixes", () => {
    expect(search(en("Rings", "Magic", "Quite New Loop")).type).toBe("Quite New Loop");
  });

  it("any base of its kind, once unticked", () => {
    const item = en("Rings", "Rare", "Ruby Ring"), found = tradeRows(item, modData);
    const q = (tradeQuery(found, {}, { ...startOptions(item), sameBase: false }, item) as any).query;
    expect(q.type).toBeUndefined();
    expect(q.filters.type_filters.filters).toEqual({ rarity: { option: "rare" }, category: { option: "accessory.ring" } });
    expect(q.filters.misc_filters.filters).toEqual({ identified: NO });
  });

  it("its tier: offered with the site's own filter, asked only on request", () => {
    const item = en("Gloves", "Rare", "Engraved Bracers", " (Tier 4)");
    expect(item.unidentifiedTier).toBe(4);
    expect(search(item).filters.misc_filters.filters).toEqual({ identified: NO });
    expect(search(item, { minUnidentifiedTier: 4 }).filters.misc_filters.filters).toEqual({ identified: NO, unidentified_tier: { min: 4 } });
    expect(startFromItem(item, modData).hints["misc_filters.unidentified_tier"]).toBe(4);
    const misc = (official.result as any[]).find((g) => g.id === "misc_filters").filters;
    expect(misc.find((f: any) => f.id === "unidentified_tier").minMax).toBe(true);
    expect(misc.find((f: any) => f.id === "identified").option.options.map((o: any) => o.id)).toContain("false");
  });

  it("no total, no DPS, nothing ticked by itself; an implicit is offered", () => {
    const sword = en("Two Hand Swords", "Rare", "Greatsword", "", "Physical Damage: 50-100", "Attacks per Second: 1.30", "--------", "{ Implicit Modifier }", "+30(20-30)% to Fire Resistance", "--------");
    const found = tradeRows(sword, modData);
    expect(found.rows.map((r) => r.group)).toEqual(["implicit"]);
    const gloves = en("Gloves", "Rare", "Engraved Bracers", "", "Evasion Rating: 139", "--------");
    expect(tradeRows(gloves, modData).rows).toEqual([]);
    for (const preset of ["similar", "exact", "base"] as const)
      expect(presetPicks(found, preset, { ...DEFAULT_TRADE_OPTIONS, alwaysTick: ["resistances", "dps", "defences"] }).m0l0!.checked).toBe(false);
  });

  it("Advanced Trading starts from the same search, and there is nothing to compare", () => {
    for (const item of [diamond(), en("Rings", "Magic", "Ruby Ring"), en("Gloves", "Rare", "Engraved Bracers", " (Tier 2)")]) {
      expect((buildQuery(startFromItem(item, modData).search) as any).query).toEqual(search(item));
      expect(comparable(item)).toBe(false);
    }
  });

  it.each([
    ["fr", ["Classe d'objet: Joyaux", "Rareté: Unique", "Diamant", "--------", "Niveau de l'objet: 82", "--------", "Non identifié (Palier 3)"]],
    ["es", ["Clase de objeto: Joyas", "Rareza: Único", "Diamante", "--------", "Nivel de objeto: 82", "--------", "Sin identificar (Grado 3)"]],
    ["ru", ["Класс предмета: Самоцветы", "Редкость: Уникальный", name("ru"), "--------", "Уровень предмета: 82", "--------", "Неопознано (Ранг 3)"]],
    ["ko", ["아이템 종류: 주얼", "아이템 희귀도: 고유", name("ko"), "--------", "아이템 레벨: 82", "--------", "미확인 (등급 3)"]],
    ["zh-Hant", ["物品種類: 珠寶", "稀有度: 傳奇", name("zh-Hant"), "--------", "物品等級: 82", "--------", "未鑑定 (階級 3)"]],
  ] as [string, string[]][])("copied in another language (%s): the same search", (language, lines) => {
    const item = copy(...lines);
    expect(item).toMatchObject({ language, unidentified: true, unidentifiedTier: 3, rarity: "Unique", itemLevel: 82, baseType: "Diamond" });
    expect(search(item)).toEqual(search(diamond()));
  });

  it("says what the prices are, in each language", () => {
    const ring = en("Rings", "Rare", "Ruby Ring");
    expect(unidentifiedNotes(ring, true)).toHaveLength(1);
    expect(unidentifiedNotes(ring, false)[0]).toContain("whatever their base");
    expect(unidentifiedNotes(diamond(), true)).toHaveLength(2);
    for (const text of [...unidentifiedNotes(ring, true), ...unidentifiedNotes(diamond(), false), NO_UNIDENTIFIED]) {
      expect(dictionaryKeys(frenchSource, "FR"), text).toContain(text);
      for (const texts of [ES, RU, KO, ZH_HANT] as Record<string, string>[]) expect(texts[text], text).toBeTruthy();
    }
  });

  it("a listing's hidden modifiers are marked, for no score to be given", () => {
    const listed = { typeLine: "Diamond", baseType: "Diamond", rarity: "Unique", ilvl: 82 };
    expect(listingItem({ ...listed, identified: false })).toMatchObject({ unidentified: true, copy: undefined });
    expect(listingItem({ ...listed, identified: true })!.unidentified).toBeUndefined();
  });
});

function name(language: "ru" | "ko" | "zh-Hant"): string {
  return Object.entries(modData[language]!.bases).find(([, english]) => english === "Diamond")![0];
}
