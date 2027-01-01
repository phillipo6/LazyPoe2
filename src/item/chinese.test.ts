// Items copied from a Traditional Chinese game (what the texts are: fixtures/zh-Hant/README.md).
import "../every-language";
import { describe, expect, it } from "vitest";
import zh from "../data/local/zh-Hant.json";
import instilling from "../data/instilling.json";
import { modData, readItem } from "../mod-data";
import { compareEffects, compareTotals } from "./compare-effects";
import { craftContext, craftMethods, methodStatus } from "./craft-catalogue";
import { englishLine, frenchModText, knownStat, localStats, otherStats, statKey } from "./french";
import { gameTermParts } from "./game-terms";
import { INSTIL_PASSIVES, instilledOn, localInstilled } from "./instilling";
import { mapLines } from "./map-check";
import { marketName } from "./market";
import { grantedSkill, maxAffixes, withSkillLevel, type ParsedItem } from "./parser";
import { currentModTiers, possibleMods } from "./possible-mods";
import { specialisedPreview } from "./specialised-crafting";
import { tradeRows, tradeSearch } from "./trade";
import { maximumQuality } from "./utility-crafting";

const load = (files: Record<string, string>) => Object.fromEntries(Object.entries(files).map(([file, text]) => [file.replace(/^.*\//, "").replace(/\.txt$/, ""), text]));
const texts = load({
  ...(import.meta.glob("./fixtures/zh-Hant/pairs/*.txt", { query: "?raw", import: "default", eager: true }) as Record<string, string>),
  ...(import.meta.glob("./fixtures/ru/pairs/*.en.txt", { query: "?raw", import: "default", eager: true }) as Record<string, string>),
});
const live = load(import.meta.glob("./fixtures/zh-Hant/live/*.txt", { query: "?raw", import: "default", eager: true }) as Record<string, string>);
const names = Object.keys(texts).filter((n) => n.endsWith(".zh-Hant")).map((n) => n.slice(0, -8));
const read = (text: string): ParsedItem => readItem(text)!;
const copy = (...lines: string[]) => read(lines.join("\n"));
const profile = { name: "", brick: [], danger: [], wanted: [] };
const local = modData["zh-Hant"]!;

describe.each(names)("%s: the same item in Chinese and in English", (name) => {
  const [mine, en] = [read(texts[`${name}.zh-Hant`]!), read(texts[`${name}.en`]!)];

  it("reads the same facts", () => {
    const facts = (i: ParsedItem) => ({
      rarity: i.rarity, class: i.itemClass, level: i.itemLevel, required: i.requiredLevel, quality: i.quality, sockets: i.augmentSockets, states: [i.corrupted, i.mirrored, i.sanctified, i.unidentified],
      defences: i.defences, weapon: i.weapon, skills: i.grantedSkills?.length, runes: i.runes.length, enchants: i.enchants.length, advanced: i.isAdvancedCopy,
      mods: i.mods.map((m) => [m.kind, m.qualifier, m.tier]),
    });
    expect(mine.language).toBe("zh-Hant");
    expect(facts(mine)).toEqual(facts(en));
  });

  it("gives the same searches", () => {
    for (const options of [{}, { startTicks: "all" }, { startTicks: "all", sameBase: true, totals: "mods" }] as const) {
      const [a, b] = [mine, en].map((i) => tradeSearch(i, modData, options));
      expect(a!.query).toEqual(b!.query);
      expect(a!.found.unknown.length).toBe(b!.found.unknown.length);
    }
    expect(marketName(mine, modData)).toBe(marketName(en, modData));
  });

  it("gives the same comparison and map check", () => {
    expect(compareTotals(mine, en, modData).filter((r) => r.diff)).toEqual([]);
    const single = (i: ParsedItem) => ({ ...i, mods: i.mods.filter((m) => m.kind !== "unique" && m.kind !== "implicit") });
    expect(mapLines(single(mine), profile, (line) => localStatOf(line, mine)).map((l) => l.key)).toEqual(mapLines(single(en), profile).map((l) => l.key));
  });

  // Copied before a patch renamed one of its modifiers: only the Chinese text gives today's name.
  it.skipIf(name === "real-ruby-ring")("gives the same tiers and crafting", () => {
    const crafting = (i: ParsedItem) => [currentModTiers(i, modData), possibleMods(i, modData), maximumQuality(i), craftMethods(modData).map((m) => methodStatus(m, craftContext(i, modData)))];
    expect(crafting(mine)).toEqual(crafting(en));
  }, 30_000);
});
/** As MapCheckView.vue does. */
const localStatOf = (line: string, item: ParsedItem) => knownStat(line, modData, item);

/** Lines of the real copies the trade site doesn't search, most with a wording older than patch 1.0.1: left unrecognised. */
const UNREAD = [
  "以此武器造成的伏擊擊中會於擊中時施加",
  "地圖內的祭祀神壇可以額外重骰3(1-3)次",
  "地圖有1個額外隨機詞綴",
  "增加 15(15-25)% 地圖中含有的符文怪物印記的數量",
  "增加 32(30-40)% 地圖中找到的換界石數量",
  "擊中對稀有和傳奇敵人增加20(15-25)%傷害",
  "有18(15-20)%機率會使融合技能的投射物數量變為兩倍",
  "有19(15-20)%機率會使融合技能的投射物數量變為兩倍",
  "照亮範圍增加15%",
  "由阿德爾的熱情所鍛造",
  "等同於37(21-37)%造成傷害的腐化之血",
  "範圍內核心天賦也會賦予 減少2(5-2)%你身上的減益效果緩速程度",
  "裝填額外3(1-3)發弩箭",
  "賦予技能: 破片陷阱",
  "賦予技能: 等級 18 拋法者",
  "賦予技能: 舉盾",
  "賦予技能: 長矛投擲",
];

describe("copies of a real client", () => {
  it("finds the base of every one, and the English name of every affix with a tier", () => {
    const wrong: string[] = [];
    for (const [file, text] of Object.entries(live)) {
      const item = read(text);
      if (item?.language !== "zh-Hant" || !(item.baseType in modData.bases) && !marketName(item, modData) && item.rarity !== "Gem") wrong.push(`${file}: ${item?.baseType}`);
      if (/\p{Script=Han}/u.test(item.baseType + item.itemClass + item.rarity)) wrong.push(`${file}: ${item.baseType}, ${item.itemClass}`);
      if (item.rarity === "Unique" && !item.englishName) wrong.push(`${file}: ${item.name}`);
      if (/\p{Script=Han}/u.test(item.itemClass)) wrong.push(`${file}: ${item.itemClass}`);
    }
    expect(wrong).toEqual(["issue-136: 深淵之喚 ‹3.6C›"]);
  });

  it("reads every value inside its own range, and leaves out only the lines known here", () => {
    const unread: string[] = [], outside: string[] = [];
    for (const [file, text] of Object.entries(live)) {
      const { rows, unknown } = tradeRows(read(text), modData);
      unread.push(...unknown);
      for (const r of rows) if (r.range && r.value !== undefined && !/ \+ /.test(r.label) && Math.abs(r.value) < Math.min(...r.range.map(Math.abs)) * 0.9) outside.push(`${file}: ${r.label} = ${r.value} (${r.range})`);
    }
    expect([...new Set(unread)].sort()).toEqual([...UNREAD].sort());
    expect(outside).toEqual([]);
  });

  it("reads weapons, defences, skills and passives", () => {
    expect(read(live["issue-184"]!)).toMatchObject({
      augmentSockets: 2, requiredLevel: 75, itemLevel: 81, runes: { length: 2 },
      weapon: { physical: [55, 154], elemental: [[128, 198], [9, 15], [12, 156]], attacksPerSecond: 1.79 },
      mods: [{ kind: "implicit" }, { kind: "prefix", qualifier: "Fractured", tier: 3 }, { tier: 1 }, { tier: 3 }, { kind: "suffix" }, { qualifier: "Desecrated" }, { qualifier: "Crafted" }],
    });
    expect(read(live["auspex"]!)).toMatchObject({ englishName: "The Auspex", defences: { evasion: 1475 }, grantedSkillLevels: [{ name: "迷霧渡鴉", level: 19 }] });
    expect(read(live["report-viper-bite"]!)).toMatchObject({ baseType: "Viper's Bite", quality: 20, gem: { kind: "skill", level: 19, supportSockets: 5 } });
    const twisted = read(live["report-twisted-amulet-sarn"]!);
    expect(twisted).toMatchObject({ baseType: "Distorted Amulet", rarity: "Normal", allocations: ["配置真實打擊", "配置薩恩冠軍"] });
    expect(tradeRows(twisted, modData).rows.filter((r) => r.key.startsWith("alloc"))).toHaveLength(2);
    expect(read(live["issue-160"]!).grantedSkillLevels).toMatchObject([{ name: "冰霜淨化", level: 16 }]);
  });

  it("finds a magic item's base whether its affixes come before or after", () => {
    expect(["issue-108", "issue-131", "issue-166", "issue-146", "issue-187"].map((f) => read(live[f]!).baseType)).toEqual(["Condemned Talisman", "Sacral Quiver", "Cryptic Helm", "Penetrating Quiver", "Imperial Sword"]);
  });
});

describe("the data", () => {
  const mods = [...modData.mods, ...modData.desecrated, ...modData.corruptions, ...(modData.bloodforged ?? [])];

  it("covers the app's names and modifiers", () => {
    expect(Object.keys(modData.bases).filter((b) => !b.startsWith("[") && !(b in zh.names))).toEqual([]);
    expect(Object.keys(modData.exchange ?? {}).filter((n) => !(n in zh.names))).toEqual([]);
    const lines = mods.flatMap((m) => m.text.split("\n"));
    expect(lines.filter((l) => frenchModText(l, local) !== l).length / lines.length).toBeGreaterThan(0.99);
    expect(Object.keys(zh.passives).length).toBeGreaterThan(900);
  });

  it("gives back the English stat and its values, in their order", () => {
    const wrong: string[] = [];
    const item = { language: "zh-Hant" } as ParsedItem;
    for (const line of new Set(mods.flatMap((m) => m.text.split("\n")))) {
      const chinese = frenchModText(line, local);
      if (chinese === line) continue;
      const numbers = (text: string) => (text.match(/\d+(?:\.\d+)?/g) ?? []).join();
      const back = englishLine(chinese, modData);
      const all = localStats(chinese, local).map((s) => s.english);
      const known = statKey(back) === statKey(line) || otherStats(chinese, modData, item).includes(statKey(line)) || all.includes(statKey(line));
      // "an additional" and "1 additional" are one text in Chinese.
      if (!known || (statKey(back) === statKey(line) && numbers(back) !== numbers(line)) || /#/.test(chinese)) wrong.push(`${line} | ${chinese} | ${back}`);
    }
    expect(wrong).toEqual([]);
  });

  it("finds every base alone, Superior, Exceptional and inside a magic name", () => {
    const wrong: string[] = [];
    const twins = new Set(Object.values(zh.sameName).flat());
    for (const [name, base] of Object.entries(zh.bases)) {
      if (twins.has(base)) continue;
      for (const [rarity, label] of [["中", name], ["中", `精良的 ${name}`], ["中", `卓越 ${name}`], ["魔法", `安穩的衝突之${name}`], ["魔法", `安穩的${name}`], ["魔法", `${name} 衝突之`]]) {
        const item = read(`物品種類: 戒指\n稀有度: ${rarity}\n${label}\n--------\n物品等級: 80${rarity === "中" ? "" : `\n--------${label.startsWith("安穩的") ? `\n{ 前綴 "安穩的"(階層：4) — 攻擊 }\n+195(168-236)命中值` : ""}${label.includes("衝突之") ? `\n{ 後綴 "衝突之"(階層：3) — 攻擊 }\n全部近戰技能的等級+3` : ""}`}`);
        if (item.baseType !== base) wrong.push(`${label} → ${item.baseType}, not ${base}`);
      }
    }
    expect(wrong).toEqual([]);
  }, 60_000);

  it("says what an instilled passive gives", () => {
    const lines = [...new Set((instilling.passives as unknown as [number, string, string][]).flatMap(([, , effect]) => effect.split("\n")).filter(Boolean))];
    expect(lines.filter((line) => frenchModText(line, local) === line).length).toBeLessThan(25);
    expect(lines.filter((line) => /#/.test(frenchModText(line, local)))).toEqual([]);
  });
});

const ring = (...end: string[]) => copy("物品種類: 戒指", "稀有度: 稀有", "暴風 之眼", "紅玉戒指", "--------", "物品等級: 80", "--------", ...end);

// Made up from the client's own texts: not real items.
describe("made-up Chinese copies", () => {
  it("never takes the text's own number for the value", () => {
    const value = (...lines: string[]) => tradeRows(ring('{ 後綴 "x" (階層：1) }', ...lines), modData).rows.find((r) => r.group === "suffix");
    expect(value("附加6(6-8)至13(10-13)火焰傷害")?.value).toBe(9.5);
    const line = Object.entries(zh.forms).find(([, forms]) => forms.some((f) => f[2]))!;
    const fixed = (line[1][0] as unknown as [string, number[], [number, number][]])[2];
    const text = (own: number) => { let i = 0; return line[0].replace(/#/g, () => { const at = i++; return String(fixed.some(([p]) => p === at) ? own : 7); }); };
    expect(localStats(text(fixed[0]![1]), local).length).toBeGreaterThan(0);
    expect(localStats(text(fixed[0]![1] + 90), local)).toEqual([]);
  });

  it("tells increased, reduced, more and less apart", () => {
    expect(["增加20%法術傷害", "減少20%法術傷害", "20%更多法術傷害", "20%更少法術傷害"].map((l) => localStats(l, local)[0]?.english)).toEqual(
      ["#% increased spell damage", "#% reduced spell damage", "#% more spell damage", "#% less spell damage"].map((k) => (k in zh.toFrench ? k : undefined)));
    expect(["+5%最大品質", "最大品質為40%"].map((l) => localStats(l, local)[0]!.english)).toEqual(["#% to maximum quality", "maximum quality is #%"]);
  });

  it("reads currency with its stack, a divination card's rarity, and gems with a shared name", () => {
    const orb = copy("物品種類: 可堆疊通貨", "稀有度: 通貨", "崇高石", "--------", "堆疊數量: 1,234 / 20");
    expect([marketName(orb, modData), orb.stackSize, orb.itemClass, orb.rarity]).toEqual(["Exalted Orb", 1234, "Stackable Currency", "Currency"]);
    expect(copy("物品種類: 命運卡", "稀有度: 命運卡", "未知的卡", "--------", "堆疊數量: 1 / 8")).toMatchObject({ rarity: "Divination Card", itemClass: "Divination Cards", stackSize: 1 });
    const gem = (kind: string, name: string) => copy(`物品種類: ${kind}`, "稀有度: 寶石", name, "--------", "等級: 19").baseType;
    expect([gem("技能寶石", "絕望"), gem("輔助寶石", "絕望"), gem("技能寶石", "瀆神"), gem("輔助寶石", "瀆神")]).toEqual(["Despair", "Desperation", "Blasphemy", "Profanity"]);
    // Two support gems with one name: neither is guessed.
    expect(gem("輔助寶石", "釘身")).toBe("釘身");
  });

  it("reads states, full-width signs and an item the character can't use", () => {
    expect(ring("未鑑定 (階級 3)")).toMatchObject({ unidentified: true, unidentifiedTier: 3, baseType: "Ruby Ring" });
    expect(["已汙染", "雙重 Corrupted"].map((l) => ring(l).corrupted)).toEqual([true, true]);
    expect([ring("已複製").mirrored, ring("聖化的").sanctified]).toEqual([true, true]);
    expect(copy("物品種類：戒指", "稀有度：稀有", "你無法使用這項裝備，它的數值將被忽略", "--------", "暴風 之眼", "紅玉戒指", "--------", "物品等級：80")).toMatchObject({ name: "暴風 之眼", baseType: "Ruby Ring", itemLevel: 80 });
    expect(copy("物品種類: 戒指", "稀有度: 稀有", "暴風 之眼", "紅玉戒指", "--------", "品質（生命詞綴）: +20% (augmented)", "--------", "物品等級: ８０")).toMatchObject({ quality: 20, qualityType: "生命詞綴", itemLevel: 80 });
  });

  it("reads and writes granted skills and instilled passives", () => {
    expect(grantedSkill("賦予技能: 等級 16 錨落 (最大等級 18)")).toEqual({ name: "錨落", level: 16 });
    expect(withSkillLevel("賦予技能: 等級 9 錨落", 20)).toBe("賦予技能: 等級 20 錨落");
    const passive = INSTIL_PASSIVES.find((p) => p.names["zh-Hant"] !== p.name)!;
    const line = localInstilled(`Allocates ${passive.name}`, "zh-Hant")!;
    expect(line).toBe(`配置${passive.names["zh-Hant"]}`);
    const amulet = copy("物品種類: 項鍊", "稀有度: 稀有", "暴風 之眼", "翠玉護身符", "--------", `${line} (enchant)`, "--------", "物品等級: 80");
    expect(instilledOn(amulet)[0]?.passives.map((p) => p.skill)).toContain(passive.skill);
    expect(tradeRows(amulet, modData).rows.find((r) => r.key === "ench0")?.target.id).toBe(`enchant.stat_2954116742|${passive.skill}`);
  });

  it("counts the modifiers a line allows, and the resistances a Flux can turn", () => {
    const item = read(texts["rare-ring-fractured-desecrated.zh-Hant"]!);
    expect([maxAffixes(item, "prefix"), maxAffixes(item, "suffix")]).toEqual([4, 2]);
    expect(specialisedPreview(item, "Ring", "Blazing Flux")?.effect).toContain("Lightning Resistance → equivalent Fire Resistance");
  });

  it("explains a term glued to its number", () => {
    expect(gameTermParts("附加2至24火焰傷害").filter((p) => p.definition).map((p) => p.text)).toEqual(["火焰傷害"]);
  });
});

it("shows a changed value between two Chinese items, not a line lost and another won", () => {
  const item = (n: number) => ring('{ 前綴 "x" (階層：3) }', `增加${n}(16-18)%火焰傷害`);
  expect(compareEffects(item(18), item(16), modData).filter((c) => /火焰傷害/.test(c.line))).toMatchObject([{ kind: "changed", here: "18(16-18)%", mine: "16(16-18)%", diff: "+2%" }]);
});

it("never takes another language's copy for Chinese, nor the reverse", () => {
  const all = import.meta.glob(["./fixtures/*.txt", "./fixtures/{ko,ru}/**/*.txt"], { query: "?raw", import: "default", eager: true }) as Record<string, string>;
  expect(Object.entries(all).filter(([, text]) => readItem(text)?.language === "zh-Hant").map(([file]) => file)).toEqual([]);
  expect(Object.values({ ...live }).map((text) => readItem(text)?.language).filter((l) => l !== "zh-Hant")).toEqual([]);
});
