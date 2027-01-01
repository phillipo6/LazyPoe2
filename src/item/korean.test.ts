// Items copied from a Korean game (what the texts are: fixtures/ko/README.md).
import "../every-language";
import { describe, expect, it } from "vitest";
import ko from "../data/local/ko.json";
import instilling from "../data/instilling.json";
import { modData, readItem } from "../mod-data";
import { compareEffects, compareTotals } from "./compare-effects";
import { craftContext, craftMethods, methodStatus } from "./craft-catalogue";
import { englishLine, frenchModText, knownStat, localStats, otherStats, statKey } from "./french";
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
  ...(import.meta.glob("./fixtures/ko/pairs/*.txt", { query: "?raw", import: "default", eager: true }) as Record<string, string>),
  ...(import.meta.glob("./fixtures/ru/pairs/*.en.txt", { query: "?raw", import: "default", eager: true }) as Record<string, string>),
});
const names = Object.keys(texts).filter((n) => n.endsWith(".ko")).map((n) => n.slice(0, -3));
const read = (text: string): ParsedItem => readItem(text)!;
const copy = (...lines: string[]) => read(lines.join("\n"));
const profile = { name: "", brick: [], danger: [], wanted: [] };
const local = modData.ko!;

describe.each(names)("%s: the same item in Korean and in English", (name) => {
  const [mine, en] = [read(texts[`${name}.ko`]!), read(texts[`${name}.en`]!)];

  it("reads the same facts", () => {
    const facts = (i: ParsedItem) => ({
      rarity: i.rarity, class: i.itemClass, level: i.itemLevel, required: i.requiredLevel, quality: i.quality, sockets: i.augmentSockets, states: [i.corrupted, i.mirrored, i.sanctified, i.unidentified],
      defences: i.defences, weapon: i.weapon, skills: i.grantedSkills?.length, runes: i.runes.length, enchants: i.enchants.length, advanced: i.isAdvancedCopy,
      mods: i.mods.map((m) => [m.kind, m.qualifier, m.tier]),
    });
    expect(mine.language).toBe("ko");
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

  // Copied before a patch renamed one of its modifiers: only the Korean text gives today's name.
  it.skipIf(name === "real-ruby-ring")("gives the same tiers and crafting", () => {
    const crafting = (i: ParsedItem) => [currentModTiers(i, modData), possibleMods(i, modData), maximumQuality(i), craftMethods(modData).map((m) => methodStatus(m, craftContext(i, modData)))];
    expect(crafting(mine)).toEqual(crafting(en));
  }, 30_000);
});
/** As MapCheckView.vue does. */
const localStatOf = (line: string, item: ParsedItem) => knownStat(line, modData, item);

describe("the data", () => {
  const mods = [...modData.mods, ...modData.desecrated, ...modData.corruptions, ...(modData.bloodforged ?? [])];

  it("covers the app's names and modifiers", () => {
    expect(Object.keys(modData.bases).filter((b) => !b.startsWith("[") && !(b in ko.names))).toEqual([]);
    expect(Object.keys(modData.exchange ?? {}).filter((n) => !(n in ko.names))).toEqual([]);
    const lines = mods.flatMap((m) => m.text.split("\n"));
    expect(lines.filter((l) => frenchModText(l, local) !== l).length / lines.length).toBeGreaterThan(0.99);
    expect(Object.keys(ko.passives).length).toBeGreaterThan(900);
  });

  it("gives back the English stat and its values, in their order", () => {
    const wrong: string[] = [];
    const item = { language: "ko" } as ParsedItem;
    for (const line of new Set(mods.flatMap((m) => m.text.split("\n")))) {
      const korean = frenchModText(line, local);
      if (korean === line) continue;
      const numbers = (text: string) => (text.match(/\d+(?:\.\d+)?/g) ?? []).join();
      const back = englishLine(korean, modData);
      const all = localStats(korean, local).map((s) => s.english);
      const known = statKey(back) === statKey(line) || otherStats(korean, modData, item).includes(statKey(line)) || all.includes(statKey(line));
      // "an additional" and "1 additional" are one text in Korean.
      if (!known || (statKey(back) === statKey(line) && numbers(back) !== numbers(line)) || /#/.test(korean)) wrong.push(`${line} | ${korean} | ${back}`);
    }
    expect(wrong).toEqual([]);
  });

  it("finds every base alone, Superior, Exceptional and inside a magic name", () => {
    const wrong: string[] = [];
    const twins = new Set(Object.values(ko.sameName).flat());
    for (const [name, base] of Object.entries(ko.bases)) {
      if (twins.has(base)) continue;
      for (const [rarity, label] of [["일반", name], ["일반", `상급 ${name}`], ["일반", `특출난 ${name}`], ["마법", `창백한 ${name} - 메뚜기`]]) {
        const item = read(`아이템 종류: 반지\n아이템 희귀도: ${rarity}\n${label}\n--------\n아이템 레벨: 80`);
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

describe("numbers Korean writes where English has words", () => {
  const value = (...lines: string[]) => tradeRows(copy("아이템 종류: 목걸이", "아이템 희귀도: 희귀", "폭풍의 눈", "비취 목걸이", "--------", "아이템 레벨: 80", "--------", '{ 접미어 속성 부여 "- 편형동물" (등급: 1) }', ...lines), modData);

  it("never takes the text's own number for the value", () => {
    expect(value("1초마다 생명력 4.7(4.1-6) 재생").rows.find((r) => r.group === "suffix")).toMatchObject({ value: 4.7, range: [4.1, 6] });
    expect(value("- 메뚜기", "공격 시 화염 피해 6(6-8)~13(10-13) 추가").rows.find((r) => /화염/.test(r.label))?.value).toBe(9.5);
  });

  it("leaves out a line whose own number isn't the one it knows", () => {
    // "Recently" is 4 seconds: 9 is no text of the game.
    const line = Object.keys(ko.forms).find((k) => /^최근 #초 이내 [^#]*#% 증가$/.test(k))!;
    const [known, other] = [4, 9].map((n) => line.replace("#", String(n)).replace(/#/g, "7"));
    expect(localStats(known!, local)).toHaveLength(1);
    expect(localStats(other!, local)).toEqual([]);
    expect(value(other!).unknown).toEqual([other]);
  });

  it("tells 'to Maximum Quality' from 'Maximum Quality is' by the sign", () => {
    expect(localStats("최대 퀄리티 +5%", local)[0]!.english).toBe("#% to maximum quality");
    expect(localStats("최대 퀄리티 40%", local)[0]!.english).toBe("maximum quality is #%");
    const cap = (line: string) => maximumQuality(copy("아이템 종류: 한손 철퇴", "아이템 희귀도: 희귀", "폭풍의 눈", ko.names["Slim Mace" as keyof typeof ko.names] ?? "", "--------", "아이템 레벨: 80", "--------", "{ 고정 속성 부여 }", line));
    expect([cap("최대 퀄리티 +5%"), cap("최대 퀄리티 40%")]).toEqual([25, 40]);
  });
});

// Made up from the client's own texts: not real items.
describe("made-up Korean copies", () => {
  it("reads currency with its stack, and a skill gem", () => {
    const orb = copy("아이템 종류: 중첩 가능 화폐", "아이템 희귀도: 화폐", "엑잘티드 오브", "--------", "중첩 개수: 1,234/20", "--------", "희귀 아이템에 새로운 무작위 속성 추가");
    expect([marketName(orb, modData), orb.stackSize, orb.itemClass, orb.rarity]).toEqual(["Exalted Orb", 1234, "Stackable Currency", "Currency"]);
    const gem = copy("아이템 종류: 스킬 젬", "아이템 희귀도: 젬", local.names["Fireball"]!, "--------", "레벨: 19", "퀄리티: +20% (augmented)", "홈: G G G", "--------", "타락");
    expect(gem).toMatchObject({ baseType: "Fireball", itemClass: "Skill Gems", rarity: "Gem", quality: 20, corrupted: true, gem: { kind: "skill", level: 19, supportSockets: 3 } });
  });

  it("guesses none of the gems or runes that share a name", () => {
    expect(copy("아이템 종류: 보조 젬", "아이템 희귀도: 젬", "고정", "--------", "레벨: 1").baseType).toBe("고정"); // Pin, Pinned
    expect(marketName(copy("아이템 종류: 증강물", "아이템 희귀도: 화폐", "분해의 수호하는 룬", "--------", "중첩 개수: 1/10"), modData)).toBeUndefined(); // two runes
  });

  it("reads states, tiers of unidentified items and an item the character can't use", () => {
    const ring = (...end: string[]) => copy("아이템 종류: 반지", "아이템 희귀도: 희귀", "루비 반지", "--------", "아이템 레벨: 80", "--------", ...end);
    expect(ring("미확인")).toMatchObject({ unidentified: true, baseType: "Ruby Ring" });
    expect(ring("미확인 (등급 3)").unidentifiedTier).toBe(3);
    expect(ring("두 번 타락").corrupted).toBe(true);
    expect([ring("복제").mirrored, ring("축성").sanctified]).toEqual([true, true]);
    expect(copy("아이템 종류: 반지", "아이템 희귀도: 희귀", "아이템 착용 불가. 아이템 효과 미적용", "--------", "폭풍의 눈", "루비 반지", "--------", "아이템 레벨: 80")).toMatchObject({ name: "폭풍의 눈", baseType: "Ruby Ring" });
  });

  it("reads a granted skill's level, and writes another one", () => {
    expect(grantedSkill("스킬 부여: 9레벨 힘의 부적")).toEqual({ name: "힘의 부적", level: 9 });
    expect(withSkillLevel("스킬 부여: 9레벨 힘의 부적", 20)).toBe("스킬 부여: 20레벨 힘의 부적");
  });

  it("reads an instilled passive, and writes one back", () => {
    const passive = INSTIL_PASSIVES.find((p) => p.names.ko !== p.name)!;
    const line = localInstilled(`Allocates ${passive.name}`, "ko")!;
    expect(line).toBe(`할당 ${passive.names.ko}`);
    const amulet = copy("아이템 종류: 목걸이", "아이템 희귀도: 희귀", "폭풍의 눈", "비취 목걸이", "--------", `${line} (인챈트)`, "--------", "아이템 레벨: 80");
    expect(instilledOn(amulet)[0]?.passives.map((p) => p.skill)).toContain(passive.skill);
    expect(tradeRows(amulet, modData).rows.find((r) => r.key === "ench0")?.target.id).toBe(`enchant.stat_2954116742|${passive.skill}`);
  });

  it("counts the modifiers a line allows, and the resistances a Flux can turn", () => {
    const item = read(texts["rare-ring-fractured-desecrated.ko"]!);
    expect([maxAffixes(item, "prefix"), maxAffixes(item, "suffix")]).toEqual([4, 2]);
    expect(specialisedPreview(item, "Ring", "Blazing Flux")?.effect).toContain("Lightning Resistance → equivalent Fire Resistance");
  });
});

it("shows a changed value between two Korean items, not a line lost and another won", () => {
  const ring = (n: number) => read(texts["real-ruby-ring.ko"]!.trimEnd() + `\n{ 접두어 속성 부여 "x" (등급: 3) }\n화염 피해 ${n}(16-18)% 증가`);
  expect(compareEffects(ring(18), ring(16), modData).filter((c) => /화염 피해/.test(c.line))).toMatchObject([{ kind: "changed", here: "18(16-18)%", mine: "16(16-18)%", diff: "+2%" }]);
});
