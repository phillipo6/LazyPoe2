// Price check of a waystone by what it shows (its tier, item rarity, pack size…), the trade site's "map_filters".
import "../every-language";
import { describe, expect, it } from "vitest";
import modDataJson from "../data/mod-data.json";
import old from "./fixtures/rare-waystone.txt?raw";
import low from "./fixtures/rare-waystone-t1.txt?raw";
import en from "./fixtures/ru/pairs/rare-waystone-corrupted.en.txt?raw";
import ru from "./fixtures/ru/pairs/rare-waystone-corrupted.ru.txt?raw";
import ko from "./fixtures/ko/pairs/rare-waystone-corrupted.ko.txt?raw";
import zh from "./fixtures/zh-Hant/pairs/rare-waystone-corrupted.zh-Hant.txt?raw";
import tablet from "./fixtures/ru/pairs/unique-tablet.en.txt?raw";
import rareGloves from "./fixtures/rare-gloves.txt?raw";
import { readItem } from "../mod-data";
import { buildQuery, SECTIONS, startFromItem } from "./advanced-trade";
import type { ModData } from "./possible-mods";
import { DEFAULT_TRADE_OPTIONS, presetPicks, startOptions, tradeQuery, tradeRows, tradeSearch, type Preset, type TradeOptions } from "./trade";
import { adjustable } from "./value-slider";

const data = modDataJson as unknown as ModData;
const rows = (text: string) => tradeRows(readItem(text)!, data);
const mapRows = (text: string) => Object.fromEntries(rows(text).rows.filter((r) => r.group === "map").map((r) => [r.target.id, r.value]));
const search = (text: string, options: Partial<TradeOptions> = {}, preset: Preset = "similar") => {
  const item = readItem(text)!, found = tradeRows(item, data), opts = startOptions(item, options);
  return (tradeQuery(found, presetPicks(found, preset, opts), opts, item) as any).query;
};
const asked = (...args: Parameters<typeof search>) => search(...args).filters.map_filters?.filters;
const mods = (...args: Parameters<typeof search>) => search(...args).stats.flatMap((g: any) => g.filters).length;
const STATS = { map_iir: 25, map_packsize: 17, map_rare_monsters: 23, map_magic_monsters: 13, map_bonus: 95 };
const TIER = { map_tier: { min: 15, max: 15 } };
const atLeast = (values: Record<string, number>, share = 1) => Object.fromEntries(Object.entries(values).map(([k, v]) => [k, { min: Math.floor(v * share) }]));

describe("a waystone's own values", () => {
  it.each([["en", en], ["ru", ru], ["ko", ko], ["zh-Hant", zh]])("read by their name in the game (%s), at the top", (_, text) => {
    expect(mapRows(text)).toEqual({ map_tier: 15, map_revives: 0, ...STATS });
    expect(rows(text).rows.slice(0, 7).every((r) => r.group === "map")).toBe(true);
    expect(asked(text)).toEqual({ ...TIER, ...atLeast(STATS) });
  });
  // The names the trade site gave a listing on its French and Spanish pages, 30 December 2026.
  it.each([
    ["fr", ["Classe d'objet: Pierres de téléportation", "Rareté: Rare", "Test", "Pierre de téléportation (Palier 15)", "--------", "Niveau des monstres: 79", "Résurrections disponibles: 0", "Rareté des objets: +25% (augmented)", "Taille des Groupes: +17% (augmented)", "Rareté des Monstres: +23% (augmented)", "Efficacité des Monstres: +13% (augmented)", "Chances de trouver des Pierres de téléportation: +95% (augmented)", "--------", "Niveau de l'objet: 82"]],
    ["es", ["Clase de objeto: Piedras guía", "Rareza: Raro", "Test", "Piedra guía (grado 15)", "--------", "Nivel de los monstruos: 79", "Resurrecciones disponibles: 0", "Rareza de objetos: +25% (augmented)", "Tamaño de los grupos de monstruos: +17% (augmented)", "Rareza de los monstruos: +23% (augmented)", "Efectividad de los monstruos: +13% (augmented)", "Probabilidad de que caigan piedras guía: +95% (augmented)", "--------", "Nivel de objeto: 82"]],
  ])("and in %s", (_, lines) => {
    const text = lines.join("\n");
    expect(mapRows(text)).toEqual({ map_tier: 15, map_revives: 0, ...STATS });
    expect(rows(text).unknown).toEqual([]);
  });
  it("uses filters the site has", () => {
    const ids = SECTIONS.find((s) => s.id === "map_filters")!.filters.map((f) => f.id);
    for (const id of Object.keys(mapRows(en))) expect(ids).toContain(id);
  });
  it("a former name whose filter isn't certain is said, not searched", () => {
    expect(mapRows(old)).toEqual({ map_tier: 15, map_revives: 0, map_packsize: 17, map_iir: 34 });
    expect(rows(old).unknown).toEqual(["Magic Monsters: +29%"]);
    expect(JSON.stringify(search(old, { startTicks: "all" }))).not.toContain("map_magic_monsters");
  });
  it("starts on the tier and every value, its modifiers offered but unticked", () => {
    expect(asked(low)).toEqual({ map_tier: { min: 1, max: 1 }, map_revives: { min: 1 }, ...atLeast({ map_iir: 14, map_packsize: 23, map_rare_monsters: 23, map_bonus: 80 }) });
    expect([mods(en), rows(en).rows.filter((r) => r.group === "prefix" || r.group === "suffix").length > 3]).toEqual([0, true]);
    expect(search(en).filters.type_filters.filters).toEqual({ rarity: { option: "nonunique" }, category: { option: "map.waystone" } });
    // A share of the values, the tier and small values as they are.
    expect(asked(low, { minPercent: 90 })).toEqual({ map_tier: { min: 1, max: 1 }, map_revives: { min: 1 }, ...atLeast({ map_iir: 14, map_packsize: 23, map_rare_monsters: 23, map_bonus: 80 }, 0.9) });
  });
  it("follows its option, the rows ticked at first and the presets", () => {
    expect([asked(en, { waystoneTicks: "tier" }), mods(en, { waystoneTicks: "tier" })]).toEqual([TIER, 0]);
    // As other items: the search it was before.
    const before = search(en, { waystoneTicks: "mods" });
    expect(before.filters.map_filters).toBeUndefined();
    expect(before.stats[0].filters.length).toBeGreaterThan(1);
    for (const waystoneTicks of ["stats", "tier", "mods"] as const) {
      expect(asked(en, { waystoneTicks, startTicks: "all" })).toEqual({ ...TIER, map_revives: { min: 0 }, ...atLeast(STATS) });
      expect(mods(en, { waystoneTicks, startTicks: "all" })).toBeGreaterThan(3);
      expect([asked(en, { waystoneTicks, startTicks: "none" }), mods(en, { waystoneTicks, startTicks: "none" })]).toEqual([undefined, 0]);
      expect([asked(en, { waystoneTicks }, "base"), mods(en, { waystoneTicks }, "base")]).toEqual([undefined, 0]);
    }
    expect(asked(en, { minPercent: 90 }, "exact")).toEqual({ ...TIER, ...atLeast(STATS) });
    expect(mods(en, {}, "exact")).toBeGreaterThan(3);
  });
  it("whatever its rarity; an unidentified one shows none and is searched by its base", () => {
    const make = (rarity: string, ...more: string[]) => ["Item Class: Waystones", `Rarity: ${rarity}`, "Waystone (Tier 7)", "--------", ...more].join("\n");
    for (const rarity of ["Normal", "Magic"]) {
      const text = make(rarity, "Monster Level: 71", "Revives Available: 5", "--------", "Item Level: 71");
      expect([asked(text), search(text).filters.type_filters.filters.rarity]).toEqual([{ map_tier: { min: 7, max: 7 }, map_revives: { min: 5 } }, { option: rarity.toLowerCase() }]);
    }
    const hidden = make("Rare", "Item Level: 71", "--------", "Unidentified");
    expect([mapRows(hidden), rows(hidden).unknown, asked(hidden), search(hidden).type]).toEqual([{}, [], undefined, "Waystone (Tier 7)"]);
  });
  it("the same search everywhere, with the item's values beside Advanced Trading's filters", () => {
    const item = readItem(en)!, start = startFromItem(item, data);
    expect((buildQuery(start.search) as any).query.filters.map_filters.filters).toEqual(asked(en));
    expect((tradeSearch(item, data).query as any).query).toEqual(search(en));
    expect(start.hints).toMatchObject({ "map_filters.map_tier": 15, "map_filters.map_iir": 25, "map_filters.map_revives": 0 });
    // The rows left unticked are not turned into modifiers.
    expect(JSON.stringify(start.search.stats)).not.toContain("map_");
  });
  it("sliders go by whole numbers; the tier, searched exactly, has none", () => {
    const of = (id: string) => adjustable(rows(low).rows.find((r) => r.target.id === id)!);
    expect([of("map_iir"), of("map_revives"), of("map_tier")]).toEqual([{ value: 14, step: 1 }, { value: 1, step: 1 }, undefined]);
  });
  it("tablets and other items are searched as before", () => {
    for (const text of [tablet, rareGloves]) {
      expect(mapRows(text)).toEqual({});
      for (const waystoneTicks of ["stats", "tier", "mods"] as const) expect(search(text, { waystoneTicks })).toEqual(search(text, DEFAULT_TRADE_OPTIONS));
    }
  });
});
