// The remarks the trade site adds to a stat's text to tell two apart ("(Jewel)", "(Charm)", "(Flask)"),
// which no copied item has. The ids expected for the jewel, the charm, the flask, the
// Desecrated amulet, the belt and the tablet are those the site itself gave on listings (29 December 2026).
import "../every-language";
import { describe, expect, it } from "vitest";
import trade from "../data/trade-data.json";
// @ts-expect-error a script, without types
import { parseStats } from "../../scripts/trade-site.mjs";
import { modData, readItem } from "../mod-data";
import heart from "./fixtures/unique-heart-mana.txt?raw";
import { startFromItem, statText } from "./advanced-trade";
import { compareListing } from "./compare-listing";
import { listingAsItem } from "./listing-copy";
import { listingItem } from "./listing-item";
import type { ParsedItem } from "./parser";
import type { ModData } from "./possible-mods";
import { presetPicks, startOptions, tradeQuery, tradeRows } from "./trade";

const JEWEL = "explicit.stat_1604736568", PLAIN = "explicit.stat_1030153674";
const CHARM = "explicit.stat_2541588185", FLASK = "explicit.stat_1256719186", SLOT = "explicit.stat_554899692";

const copy = (itemClass: string, base: string, header: string, line: string) =>
  readItem([`Item Class: ${itemClass}`, "Rarity: Rare", "Some Name", base, "--------", "Item Level: 82", "--------", `{ ${header} }`, line].join("\n"))!;
const suffix = 'Suffix Modifier "of Test" (Tier: 1)', prefix = 'Prefix Modifier "Test" (Tier: 1)';
const MANA = "Recover 2(1-2)% of maximum Mana on Kill";
/** The modifiers' filters: the only one of these items. */
const targets = (item: ParsedItem, data: ModData = modData) => tradeRows(item, data).rows.filter((r) => r.key.startsWith("m")).map((r) => r.target);
const target = (item: ParsedItem, data?: ModData) => {
  expect(tradeRows(item, data ?? modData).unknown).toEqual([]);
  return targets(item, data)[0];
};
const stat = (id: string) => ({ kind: "stat", id });

describe("the filter of a stat the site lists by kind of item", () => {
  it("issue 41: Heart of the Well searches the jewels' one, in the price check and in Advanced Trading", () => {
    const item = readItem(heart)!, found = tradeRows(item, modData), opts = startOptions(item);
    expect(found.unknown).toEqual([]);
    expect(found.rows.find((r) => /Mana on Kill/.test(r.label))!.target).toEqual(stat(JEWEL));
    for (const preset of ["similar", "exact"] as const) {
      const query = JSON.stringify(tradeQuery(found, presetPicks(found, preset, opts), opts, item));
      expect(query).toContain(`"${JEWEL}"`);
      expect(query).not.toContain(PLAIN);
    }
    const ids = startFromItem(item, modData).search.stats.flatMap((g) => g.rows.map((r) => r.id));
    expect(ids).toContain(JEWEL);
    expect(ids).not.toContain(PLAIN);
    expect(statText(JEWEL)).toBe("Recover #% of maximum Mana on Kill (Jewel)");
  });

  it("an ordinary jewel has the jewels' one too, another item its own", () => {
    expect(target(copy("Jewels", "Sapphire", suffix, MANA))).toEqual(stat(JEWEL));
    for (const [itemClass, base] of [["Gloves", "Vaal Gloves"], ["Rings", "Ruby Ring"], ["Quarterstaves", "Wrapped Quarterstaff"]] as const)
      expect(target(copy(itemClass, base, suffix, MANA)), base).toEqual(stat(PLAIN));
    // A stat without a remark: the same one everywhere.
    const life = (itemClass: string, base: string) => target(copy(itemClass, base, suffix, "Recover 2% of maximum Life on Kill"));
    expect(life("Jewels", "Ruby")).toEqual(life("Gloves", "Vaal Gloves"));
  });

  it("a Desecrated amulet has the only one the site lists as Desecrated", () => {
    const desecrated = 'Desecrated Suffix Modifier "of Kurgal" (Tier: 1)';
    expect(target(copy("Amulets", "Gold Amulet", desecrated, "Recover 3(2-3)% of maximum Mana on Kill"))).toEqual(stat(JEWEL));
    // Nothing to tell apart: as before.
    expect(target(copy("Amulets", "Gold Amulet", desecrated, "+30 to maximum Life"))).toEqual(target(copy("Amulets", "Gold Amulet", prefix, "+30 to maximum Life")));
  });

  it("issue 40: the duration of a charm and of a flask, each its own, reduced included", () => {
    for (const [itemClass, base, id] of [["Charms", "Ruby Charm", CHARM], ["Life Flasks", "Ultimate Life Flask", FLASK], ["Mana Flasks", "Ultimate Mana Flask", FLASK]] as const) {
      expect(target(copy(itemClass, base, prefix, "24(21-25)% increased Duration")), base).toEqual(stat(id));
      const reduced = tradeRows(copy(itemClass, base, prefix, "24(21-25)% reduced Duration"), modData).rows.find((r) => r.key === "m0l0");
      expect(reduced, base).toMatchObject({ target: stat(id), value: -24 });
    }
    // On anything else, it is neither: still said as not on the site.
    expect(tradeRows(copy("Gloves", "Vaal Gloves", prefix, "24% increased Duration"), modData).unknown).toEqual(["24% increased Duration"]);
  });

  it("a remark that isn't a kind of item: used when the site has no other", () => {
    expect(target(copy("Belts", "Double Belt", suffix, "+1 Charm Slot"))).toEqual(stat(SLOT));
    expect(target(copy("Tablet", "Breach Tablet", prefix, "30(25-35)% increased Gold found in Map"))).toEqual(stat("explicit.stat_1276056105"));
    expect(targets(copy("Belts", "Double Belt", "Implicit Modifier", "Has 2(1-2) Charm Slots"))[0]).toMatchObject({ id: "implicit.stat_1416292992" });
  });

  it("(Local) stays the item's own damage and defences", () => {
    const [local, global] = ["Body Armours|Vile Robe", "Rings|Ruby Ring"].map((x) => target(copy(x.split("|")[0]!, x.split("|")[1]!, prefix, "+50 to maximum Energy Shield")));
    expect(local).toEqual(stat("explicit.stat_4052037485"));
    expect(global).toEqual(stat("explicit.stat_3489782002"));
  });
});

describe("in the other languages", () => {
  const words = {
    fr: ["Classe d'objet: ", "Rareté: ", "Rare", "Niveau de l'objet: ", "Joyaux", "Saphir", "Charmes", "Charme en rubis", "Flacons de vie", "Flacon de vie ultime"],
    es: ["Clase de objeto: ", "Rareza: ", "Raro", "Nivel de objeto: ", "Joyas", "Zafiro", "Viales", "Vial de rubí", "Frascos de vida", "Frasco de vida definitivo"],
    ru: ["Класс предмета: ", "Редкость: ", "Редкий", "Уровень предмета: ", "Самоцветы", "Сапфир", "Обереги", "Оберег с рубином", "Флаконы жизни", "Совершенный флакон жизни"],
    ko: ["아이템 종류: ", "아이템 희귀도: ", "희귀", "아이템 레벨: ", "주얼", "사파이어", "호신부", "루비 호신부", "생명력 플라스크", "극한의 생명력 플라스크"],
    "zh-Hant": ["物品種類: ", "稀有度: ", "稀有", "物品等級: ", "珠寶", "藍寶石", "護符", "紅玉護符", "生命藥劑", "終極生命藥劑"],
  } as const;
  const headers = { fr: "Préfixe", es: "Modificador de prefijo", ru: "Префикс", ko: "접두어 속성 부여", "zh-Hant": "前綴" };
  it.each(Object.keys(words) as (keyof typeof words)[])("%s: the same filters as in English", (language) => {
    const w = words[language], local = modData[language]!;
    const read = (itemClass: string, base: string, english: string) => {
      const line = local.toFrench[english]!.replace("#", "24");
      const item = readItem([w[0] + itemClass, w[1] + w[2], "X", base, "--------", w[3] + "82", "--------", `{ ${headers[language]} }`, line].join("\n"))!;
      expect([item.language, item.mods.length], line).toEqual([language, 1]);
      return target(item);
    };
    expect(read(w[4], w[5], "recover #% of maximum mana on kill")).toEqual(stat(JEWEL));
    expect(read(w[6], w[7], "#% increased duration")).toEqual(stat(CHARM));
    expect(read(w[8], w[9], "#% increased duration")).toEqual(stat(FLASK));
  });
});

describe("what the site adds later", () => {
  const groups = trade.statGroups.map((g, i) => ({ id: g.id, entries: (trade.stats as [string, string, number[]][]).filter((s) => s[2].includes(i)).map(([id, text]) => ({ id: `${g.id}.${id}`, text })) }));
  const later = (...added: [string, string][]): ModData => ({
    ...modData, trade: parseStats(groups.map((g) => (g.id === "explicit" ? { ...g, entries: [...g.entries, ...added.map(([id, text]) => ({ id: `explicit.stat_${id}`, text }))] } : g))).trade,
  });
  it("works from the daily data alone, whatever the kind", () => {
    const data = later(["1", "#% increased Brightness"], ["2", "#% increased Brightness (Tablet)"], ["3", "#% increased Brightness (Weapons)"], ["4", "#% increased Brightness (Rings and Amulets)"], ["5", "#% increased Brightness (Local)"]);
    const id = (itemClass: string, base: string) => target(copy(itemClass, base, prefix, "10% increased Brightness"), data);
    expect(id("Tablet", "Breach Tablet")).toEqual(stat("explicit.stat_2"));
    expect(id("Bows", "Crude Bow")).toEqual(stat("explicit.stat_3"));
    expect(id("Rings", "Ruby Ring")).toEqual(stat("explicit.stat_4"));
    expect(id("Gloves", "Vaal Gloves")).toEqual(stat("explicit.stat_1"));
  });
  it("never takes another kind's, nor guesses between two unknown remarks", () => {
    const data = later(["1", "#% increased Brightness (Jewel)"], ["2", "#% increased Dimness (Night)"], ["3", "#% increased Dimness (Day)"]);
    for (const line of ["10% increased Brightness", "10% increased Dimness"]) expect(tradeRows(copy("Gloves", "Vaal Gloves", prefix, line), data).unknown).toEqual([line]);
  });
  it("a remark that is part of the copied text is matched whole", () => {
    const data = later(["1", "#% increased Brightness"], ["2", "#% increased Brightness (Night)"]);
    expect(target(copy("Gloves", "Vaal Gloves", prefix, "10% increased Brightness (Night)"), data)).toEqual(stat("explicit.stat_2"));
  });
});

it("a listing is compared by the same id, and sorted by the site's own", () => {
  const raw = {
    rarity: "Unique", name: "Heart of the Well", typeLine: "Diamond", baseType: "Diamond", ilvl: 82, identified: true, properties: [{ name: "Limited to", values: [["1", 0]] }],
    explicitMods: [{ description: "Recover 1% of maximum Mana on Kill", flags: { desecrated: true }, domain: "desecrated", hash: "stat.desecrated.stat_1604736568", mods: [{ magnitudes: [{ min: "1", max: "2" }] }] }],
  };
  const listed = listingAsItem(listingItem(raw)!.copy!, modData);
  expect(target(listed)).toEqual(stat(JEWEL));
  const mana = compareListing(listed, readItem(heart)!, modData).effects.filter((e) => /Mana on Kill/.test(e.line));
  expect(mana).toMatchObject([{ kind: "changed", diff: "-1%" }]);
  const charm = listingItem({ ...raw, name: "", rarity: "Magic", typeLine: "Ruby Charm", baseType: "Ruby Charm", explicitMods: [{ description: "20% increased Duration", domain: "explicit", hash: `stat.${CHARM}`, mods: [{ tier: "P5" }] }] })!;
  expect(charm.sections[0]!.lines[0]!.sort).toBe(`stat.${CHARM}`);
  expect(target(listingAsItem(charm.copy!, modData))).toEqual(stat(CHARM));
});
