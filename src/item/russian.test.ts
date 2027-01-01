// Items copied from a Russian game (sources and licences: fixtures/ru/README.md).
import "../every-language";
import { describe, expect, it } from "vitest";
import { modData, readItem } from "../mod-data";
import { compareEffects, compareTotals } from "./compare-effects";
import { craftContext, craftMethods, methodStatus } from "./craft-catalogue";
import { currentModTiers, possibleMods } from "./possible-mods";
import { mapLines } from "./map-check";
import { marketName } from "./market";
import { INSTIL_PASSIVES, instilledOn, localInstilled } from "./instilling";
import { maximumQuality, utilityData, utilityPreview } from "./utility-crafting";
import { maxAffixes, type ParsedItem } from "./parser";
import { tradeRows, tradeSearch } from "./trade";

const load = (files: Record<string, string>) => Object.fromEntries(Object.entries(files).map(([file, text]) => [file.replace(/^.*\//, "").replace(/\.txt$/, ""), text]));
const pairs = load(import.meta.glob("./fixtures/ru/pairs/*.txt", { query: "?raw", import: "default", eager: true }) as Record<string, string>);
const live = load(import.meta.glob("./fixtures/ru/live/*.txt", { query: "?raw", import: "default", eager: true }) as Record<string, string>);
const names = Object.keys(pairs).filter((n) => n.endsWith(".ru")).map((n) => n.slice(0, -3));
const read = (text: string): ParsedItem => readItem(text)!;
const profile = { name: "", brick: [], danger: [], wanted: [] };

/** Copied before patches renamed one of its modifiers: today's name is given from the Russian copy only. */
const OLD_NAMES = ["real-ruby-ring"];
describe.each(names)("%s: the same item in Russian and in English", (name) => {
  const [ru, en] = [read(pairs[`${name}.ru`]!), read(pairs[`${name}.en`]!)];

  it("reads the same facts", () => {
    const facts = (i: ParsedItem) => ({
      rarity: i.rarity, class: i.itemClass, level: i.itemLevel, required: i.requiredLevel, quality: i.quality, sockets: i.augmentSockets, stack: i.stackSize, states: [i.corrupted, i.mirrored, i.sanctified, i.unidentified],
      defences: i.defences, weapon: i.weapon, skills: i.grantedSkills?.length, runes: i.runes.length, enchants: i.enchants.length, advanced: i.isAdvancedCopy,
      mods: i.mods.map((m) => [m.kind, m.qualifier, m.tier]),
    });
    expect(ru.language).toBe("ru");
    expect(facts(ru)).toEqual(facts(en));
  });

  it("gives the same searches", () => {
    for (const options of [{}, { startTicks: "all" }, { startTicks: "all", sameBase: true, totals: "mods" }] as const) {
      const [a, b] = [ru, en].map((i) => tradeSearch(i, modData, options));
      expect(a!.query).toEqual(b!.query);
      expect(a!.found.unknown.length).toBe(b!.found.unknown.length);
    }
    expect(marketName(ru, modData)).toBe(marketName(en, modData));
  });

  it("gives the same comparison and map check", () => {
    expect(compareTotals(ru, en, modData).filter((r) => r.diff)).toEqual([]);
    // Marks are saved by line: those listed are never a unique's nor an implicit, which can be cut elsewhere.
    const single = (i: ParsedItem) => ({ ...i, mods: i.mods.filter((m) => m.kind !== "unique" && m.kind !== "implicit") });
    expect(mapLines(single(ru), profile, { ...modData.ru!.toEnglish, ...ru.statKeys }).map((l) => l.key)).toEqual(mapLines(single(en), profile).map((l) => l.key));
  });

  it.skipIf(OLD_NAMES.includes(name))("gives the same tiers and crafting", () => {
    const crafting = (i: ParsedItem) => [currentModTiers(i, modData), possibleMods(i, modData), maximumQuality(i), craftMethods(modData).map((m) => methodStatus(m, craftContext(i, modData)))];
    expect(crafting(ru)).toEqual(crafting(en));
  }, 30_000);
});

describe("real copies of Russian clients", () => {
  const items = Object.entries(live).map(([file, text]) => [file, read(text)] as const);
  const of = (file: string) => read(live[file]!);

  it("names every item in English", () => {
    expect(items.length).toBeGreaterThan(45);
    const unread = items.filter(([, i]) => !(i.baseType in modData.bases) && !(i.baseType in modData.ru!.names) && !(i.baseType in (modData.exchange ?? {})));
    expect(unread.map(([file, i]) => `${file}: ${i.baseType}`)).toEqual([]);
    expect(items.filter(([, i]) => /\p{Script=Cyrillic}/u.test(i.itemClass + i.rarity + i.baseType)).map(([file]) => file)).toEqual([]);
  });

  it("finds every modifier on the trade site, but two lines newer than its list or socketed", () => {
    const unknown = items.flatMap(([, i]) => (i.mods.length ? tradeRows(i, modData).unknown : []));
    // The first three are the same in English: a text changed since, a skill and runes the app's data leaves out.
    expect(unknown).toEqual([
      "Похищение восстанавливает здоровье в зависимости как от вашего физического урона, так и от вашего урона от молнии",
      "Дарует умение: Бросок копья",
      "50% увеличение урона от атак по редким или уникальным врагам",
      "Наносит 5% от урона в виде дополнительного урона от каждой стихии",
    ]);
  });

  it("reads currency, omens, runes and uncut gems, with their stacks", () => {
    const market = (file: string) => { const i = of(file); return [marketName(i, modData), i.stackSize, i.itemClass]; };
    expect(market("sfera_prevrascheniya")).toEqual(["Orb of Transmutation", 24, "Stackable Currency"]);
    expect(market("bolshaya_runa_zheleza")).toEqual(["Greater Iron Rune", 1, "Augment"]);
    expect(market("predznamenovanie_sveta")).toEqual(["Omen of Light", 1, "Omen"]);
    expect(market("sohranivsheesya_rebro")).toEqual(["Preserved Rib", 4, "Stackable Currency"]);
    expect(market("neogranennyy_kamen_umeniya_uroven_17")).toEqual(["Uncut Skill Gem (Level 17)", undefined, "Uncut Skill Gems"]);
  });

  it("finds the base inside a magic name, whose prefix agrees with its gender", () => {
    const magic = (file: string) => { const i = of(file); return [i.baseType, i.baseLabel, i.mods.map((m) => m.name)]; };
    expect(magic("zdorovye_ponozhi_vaal_trollya")).toEqual(["Vaal Greaves", "Здоровые Поножи ваал тролля", ["Healthy", "of the Troll"]]);
    expect(magic("adskiy_putevoy_kamen_ur_13_ukloneniya")).toEqual(["Waystone (Tier 13)", "Адский Путевой камень (Ур. 13) уклонения", ["Infernal", "of Evasion"]]);
    expect(of("report_obraztsovyy_skipetr_stoika").baseType).toBe("Stoic Sceptre");
  });

  it("reads a whole belt: every line found, the crafted one known, the tiers of the right modifier", () => {
    const item = of("report_karayuschaya_lovushka");
    expect(item).toMatchObject({ rarity: "Rare", name: "Карающая ловушка", baseType: "Wide Belt", itemLevel: 81, requiredLevel: 53, isAdvancedCopy: true });
    expect(item.mods.map((m) => [m.kind, m.qualifier, m.tier])).toEqual([["implicit", undefined, undefined], ["implicit", undefined, undefined], ["prefix", undefined, 1], ["prefix", undefined, 3], ["suffix", undefined, 1], ["suffix", "Crafted", 1]]);
    const { rows, unknown } = tradeRows(item, modData);
    expect(unknown).toEqual([]);
    expect(rows.map((r) => [r.value, r.range])).toEqual([[29, [20, 30]], [2, [1, 2]], [25, [23, 26]], [0.43, [0.43, 0.48]], [34, [32, 37]], [97, [50, 100]]]);
    // "Fecund" is a name of Life's too.
    expect(currentModTiers(item, modData)[3]!.map((t) => t.name)).toEqual(["Sylvan", "Verdant", "Fecund", "Flourishing", "Lush"]);
  });

  it("reads a unique the character can't use, by its English name for the search", () => {
    const item = of("report_rukopolozhennye");
    expect(item).toMatchObject({ name: "Рукоположенные", englishName: "The Ordained", baseType: "Grand Spear", corrupted: true, quality: 21, requiredLevel: 79, augmentSockets: 2 });
    expect(item.weapon).toMatchObject({ physical: [220, 330], elements: ["lightning"], attacksPerSecond: 1.4 });
    expect(item.grantedSkillLevels).toEqual([{ name: "Праведное нисхождение", level: 19 }]);
    expect(JSON.stringify(tradeSearch(item, modData).query)).toContain('"name":"The Ordained"');
  });

  it("reads catalysts, fractured, desecrated and crafted modifiers, and the maximum quality", () => {
    const item = of("report_vetrenye_uzy");
    expect(item).toMatchObject({ quality: 66, qualityType: "свойства атак" });
    expect(item.mods.map((m) => m.qualifier)).toEqual([undefined, "Fractured", undefined, "Desecrated", undefined, undefined, "Crafted"]);
    expect(maximumQuality(item)).toBe(45);
    // "Свойства атак" are the Attack modifiers: another of the same catalyst would add to it, up to the maximum.
    const attack = utilityData.catalysts.find((c) => c.tag === "attack" && !c.refined)!.name;
    expect(utilityPreview(item, "Ring", attack)).toMatchObject({ eligible: false, limit: "This quality type is already at its maximum." });
  });

  it("reads the same item with е for ё, non-breaking spaces and decimal commas", () => {
    for (const [file, text] of Object.entries(live)) {
      const other = text.replace(/ё/g, "е").replace(/Ё/g, "Е").replace(/(?<=[\p{L}\d]) (?=[\p{L}\d])/gu, "\u00a0").replace(/(\d)\.(\d)/g, "$1,$2");
      const facts = (i: ParsedItem) => [i.itemClass, i.rarity, i.baseType, i.englishName, i.stackSize, i.mods.map((m) => [m.kind, m.qualifier, m.name, m.tier]), i.weapon, tradeSearch(i, modData, { startTicks: "all" }).query];
      expect(facts(read(other)), file).toEqual(facts(read(text)));
    }
  });
});

// Made up from the client's own texts (no public copy found): not real items.
describe("made-up Russian copies", () => {
  const copy = (...lines: string[]) => read(lines.join("\n"));

  it("tells apart the two bases of one name", () => {
    const gloves = (...middle: string[]) => copy("Класс предмета: Перчатки", "Редкость: Редкий", "Хватка бури", "Золотые перчатки", "--------", ...middle, "Уровень предмета: 80");
    expect(gloves("Энергетический щит: 42", "--------", "Требуется: Уровень 59, 78 Инт", "--------").baseType).toBe("Gold Gloves");
    expect(gloves().baseType).toBe("Golden Bracers");
  });

  it("reads a skill gem", () => {
    const [ru, name] = [modData.ru!.names["Fireball"]!, "Fireball"];
    const gem = copy("Класс предмета: Камни умений", "Редкость: Камень", ru, "--------", "Уровень: 19", "Качество: +20% (augmented)", "Гнёзда: G G G", "--------", "Осквернено");
    expect(gem).toMatchObject({ baseType: name, baseLabel: ru, itemClass: "Skill Gems", rarity: "Gem", quality: 20, corrupted: true, gem: { kind: "skill", level: 19, supportSockets: 3 } });
  });

  it("reads an instilled passive, and writes one back", () => {
    const passive = INSTIL_PASSIVES.find((p) => p.names.ru !== p.name)!;
    const line = localInstilled(`Allocates ${passive.name}`, "ru")!;
    expect(line).toBe(`Активирует ${passive.names.ru}`);
    const amulet = copy("Класс предмета: Амулеты", "Редкость: Редкий", "Око бури", modData.ru!.names["Jade Amulet"]!, "--------", `${line} (enchant)`, "--------", "Уровень предмета: 80");
    expect(instilledOn(amulet)[0]?.passives.map((p) => p.skill)).toContain(passive.skill);
    expect(tradeRows(amulet, modData).rows.find((r) => r.key === "ench0")?.target.id).toBe(`enchant.stat_2954116742|${passive.skill}`);
  });

  it("counts the modifiers a line allows", () => {
    const item = of("rare-ring-fractured-desecrated.ru");
    expect([maxAffixes(item, "prefix"), maxAffixes(item, "suffix")]).toEqual([4, 2]);
  });
  const of = (name: string) => read(pairs[name]!);
});

it("shows a changed value between two Russian items, not a line lost and another won", () => {
  const ring = (n: number) => read(live.krutyaschiy_obodok!.replace("+7(5-8) к силе", `${n}(16-18)% увеличение урона от огня`));
  expect(compareEffects(ring(18), ring(16), modData).filter((c) => /урона от огня/.test(c.line))).toMatchObject([{ kind: "changed", here: "18(16-18)%", mine: "16(16-18)%", diff: "+2%" }]);
});

// Two gems have this Russian name: the skill gem was taken for the support one, whose offers were then shown.
describe("gems that share a name", () => {
  const gem = (kind: string) => readItem([`Класс предмета: ${kind}`, "Редкость: Камень", "Слияние стихий", "--------", "Уровень: 19", "Качество: +20% (augmented)"].join("\n"))!;
  it("tells the skill gem from the support gem by the copy's item class", () => {
    expect(["Камни умений", "Камни поддержки"].map((kind) => gem(kind).baseType)).toEqual(["Elemental Conflux", "Elemental Confluence"]);
    expect((tradeSearch(gem("Камни умений"), modData, {}).query as { query?: { type?: string } }).query?.type).toBe("Elemental Conflux");
  });
  it("names neither when nothing tells them apart", () => {
    const item = gem("Валюта");
    expect(item.baseType).toBe("Слияние стихий");
    expect(item.baseLabel).toBeUndefined();
  });
});
