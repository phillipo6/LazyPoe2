// The item check on implicits: marks by value instead of tiers, and points only when typed.
import "../every-language";
import { describe, expect, it } from "vitest";
import amuletFile from "./fixtures/made-spirit-amulet.txt?raw";
import gloves from "./fixtures/rare-gloves.txt?raw";
import belt from "./fixtures/unique-belt.txt?raw";
import relic from "./fixtures/magic-relic.txt?raw";
import ringEn from "./fixtures/ru/pairs/real-ruby-ring.en.txt?raw";
import ringRu from "./fixtures/ru/pairs/real-ruby-ring.ru.txt?raw";
import ringKo from "./fixtures/ko/pairs/real-ruby-ring.ko.txt?raw";
import ringZh from "./fixtures/zh-Hant/pairs/real-ruby-ring.zh-Hant.txt?raw";
import { modData, readItem } from "../mod-data";
import { extraLines } from "./extra-lines";
import { implicitLines } from "./implicits";
import {
  gradeOfValue, implicitGrade, implicitGrades, implicitStat, implicitType, itemGrades, itemMarks, itemScore, itemVerdict, markLabels, modTypes,
  NO_RULES, ruleFamilies, shownScore, statLabel, valueScore, withoutPoints, withRule, type ItemRules, type RuleRanges,
} from "./item-rules";
import type { ParsedItem } from "./parser";

/** Whatever the line ends of the file. */
const amulet = amuletFile.replace(/\r/g, "");
const SPIRIT = implicitType("# to spirit");
const LEVELS = [{ min: null, max: 300, label: "Bad gear" }, { min: 300, max: null, label: "Good gear" }];
const spirit = () => readItem(amulet)!;
/** The amulet with other implicits. */
const withImplicits = (...blocks: string[]) => readItem(amulet.replace("{ Implicit Modifier }\n+13(10-15) to Spirit (implicit)", blocks.map((b) => `{ Implicit Modifier }\n${b}`).join("\n")).replace(/\r/g, ""))!;
const lines = (...blocks: string[]) => implicitLines(withImplicits(...blocks), modData);
const rule = (ranges: RuleRanges, type = SPIRIT, itemClass = "", from: ItemRules = NO_RULES) => withRule(from, type, itemClass, ranges);
const THREE: RuleRanges = { values: { good: { from: 14, points: 50 }, fair: { from: 12, to: 14, points: 20 }, low: { to: 11, points: -10 } } };

describe("an implicit's line", () => {
  it("gives its stat, its value and what it can roll", () => {
    expect(implicitLines(spirit(), modData)).toEqual([{ text: "+13(10-15) to Spirit", line: 0, stat: "# to spirit", value: 13, range: [10, 15], higherBetter: true }]);
    expect(lines("+(10-15) to Spirit")[0]!.range).toBeUndefined();
  });
  it("without a range, or without a number", () => {
    expect(lines("+13 to Spirit")[0]).toMatchObject({ stat: "# to spirit", value: 13 });
    expect(lines("+13 to Spirit")[0]!.range).toBeUndefined();
    const [none] = lines("Cannot be Frozen");
    expect([none!.stat, none!.value, none!.range]).toEqual(["cannot be frozen", undefined, undefined]);
  });
  it("two numbers: no value is picked", () => {
    const [two] = lines("Adds 2(1-3) to 6(5-8) Physical Damage to Attacks");
    expect(two).toMatchObject({ stat: "adds # to # physical damage to attacks" });
    expect([two!.value, two!.range]).toEqual([undefined, undefined]);
  });
  it("several lines: one stat each", () => {
    expect(lines("+13(10-15) to Spirit\n8(5-10)% increased Rarity of Items found").map((l) => [l.stat, l.value, l.line])).toEqual([["# to spirit", 13, 0], ["#% increased rarity of items found", 8, 1]]);
  });
  it("knows when a low value is the better one", () => {
    const low = (text: string) => lines(text)[0]!;
    expect(low("-7(-10--5) to Spirit")).toMatchObject({ value: -7, range: [-10, -5], higherBetter: true });
    // "reduced" on a stat that is better lower: the higher number wins.
    expect(low("12(10-15)% reduced Flask Charges used").higherBetter).toBe(true);
    expect(low("12(10-15)% increased Flask Charges used").higherBetter).toBe(false);
  });
  it("is shown as before", () => {
    const item = withImplicits("+13(10-15) to Spirit\nCannot be Frozen", "5% increased Movement Speed");
    expect(extraLines(item, "Amulet", modData)[0]).toEqual({ kind: "implicit", title: "Implicit", lines: [{ text: "+13(10-15) to Spirit" }, { text: "Cannot be Frozen" }, { text: "5% increased Movement Speed" }] });
  });
  it.each([["Russian", ringRu], ["Korean", ringKo], ["Chinese", ringZh]])("is the same stat on a %s copy", (_, copy) => {
    const [own] = implicitLines(readItem(copy)!, modData), [english] = implicitLines(readItem(ringEn)!, modData);
    expect(english).toMatchObject({ stat: "#% to fire resistance", value: 23, range: [20, 30] });
    expect({ ...own, text: "" }).toEqual({ ...english, text: "" });
  });
  it("in a text no language knows: no rule can apply", () => {
    const item = readItem(ringKo.replace("화염 저항", "알 수 없는 문장"))!;
    expect(implicitLines(item, modData)[0]!.stat).toBeUndefined();
  });
});

describe("marks by value", () => {
  it("colours the value, ends included, the better mark first", () => {
    const [own] = rule(THREE).rules;
    expect([10, 11, 11.5, 12, 13, 14, 15, 99].map((v) => gradeOfValue(own, v))).toEqual(["low", "low", undefined, "fair", "fair", "good", "good", "good"]);
    expect(gradeOfValue(own, undefined)).toBeUndefined();
    expect(gradeOfValue(rule({ values: { fair: {} } }).rules[0], undefined)).toBe("fair");
  });
  it("low values can be the good ones", () => {
    const [own] = rule({ values: { good: { to: 11 }, low: { from: 14 } } }).rules;
    expect([10, 12, 15].map((v) => gradeOfValue(own, v))).toEqual(["good", undefined, "low"]);
  });
  it("puts the ends in order and drops what is empty", () => {
    expect(rule({ values: { good: { from: 15, to: 13, points: null }, fair: null }, score: null }).rules).toEqual([{ type: SPIRIT, itemClass: "", values: { good: { from: 13, to: 15 } } }]);
    expect(rule({ values: { good: null } }).rules).toEqual([]);
    expect(rule({ values: {}, score: 0 }).rules).toEqual([{ type: SPIRIT, itemClass: "", score: 0 }]);
  });
  it("is another rule than an affix with the same text", () => {
    const FIRE = "#% to fire resistance";
    const item = withImplicits("+25(20-30)% to Fire Resistance");
    const fire = item.mods.findIndex((m) => m.name === "of Tzteosh");
    expect(modTypes(item, modData)[fire]).toBe(FIRE);
    const affix = rule({ good: [1, 1] }, FIRE), implicit = rule({ values: { low: {} } }, implicitType(FIRE));
    expect([itemGrades(item, modData, affix)[fire], implicitGrades(item, modData, affix)]).toEqual(["good", [undefined]]);
    expect([itemGrades(item, modData, implicit)[fire], implicitGrades(item, modData, implicit)]).toEqual([undefined, ["low"]]);
    expect(ruleFamilies(modData).some((f) => implicitStat(f.type) !== undefined)).toBe(false);
  });
  it("follows the profile's mode, on any base with the implicit", () => {
    const both = rule({ values: { low: {} } }, SPIRIT, "Amulets", rule({ values: { good: {} } }));
    const grade = (mode: ItemRules["mode"], itemClass: string) => implicitGrades({ ...spirit(), itemClass, baseType: "Something else" }, modData, { ...both, mode })[0];
    expect([grade("global", "Amulets"), grade("exceptions", "Amulets"), grade("exceptions", "Rings"), grade("perType", "Amulets"), grade("perType", "Rings")]).toEqual(["good", "low", "good", "low", undefined]);
  });
  it("judges each implicit of an item with two on its own, corrupted or not", () => {
    const item = { ...withImplicits("+10(10-15) to Spirit", "+15(10-15) to Spirit", "Cannot be Frozen"), corrupted: true };
    expect(implicitGrades(item, modData, rule(THREE))).toEqual(["low", "good", undefined]);
    expect(itemScore(item, modData, rule(THREE)).implicits).toEqual([-10, 50, undefined]);
    expect(itemMarks(item, modData, rule(THREE)).filter(Boolean)).toEqual(["low", "good"]);
  });
  it("gives the colour of a single line, for other views", () => {
    expect(implicitGrade("+14(10-15) to Spirit", spirit(), modData, rule(THREE))).toBe("good");
    expect(implicitGrade("+14(10-15) to Spirit", spirit(), modData, NO_RULES)).toBeUndefined();
  });
  it("names its marks", () => {
    expect(markLabels(rule(THREE).rules[0]!)).toEqual(["★ ≥ 14 (50 pts)", "⚠ 12–14 (20 pts)", "⛔ ≤ 11 (-10 pts)"]);
    expect(markLabels({ values: { good: {} } })).toEqual(["★ any value"]);
    expect(markLabels({ good: [1, 1], low: [8, 9] })).toEqual(["★ T1", "⛔ T8–T9"]);
    expect([statLabel("# to spirit", modData), statLabel("purifies on killing blow", modData)]).toEqual(["# to Spirit", "Purifies on killing blow"]);
  });
});

describe("points", () => {
  const shown = (item: ParsedItem, rules: ItemRules) => { const s = shownScore(item, modData, rules, LEVELS); return s && [s.total, s.potential?.total, s.potential?.free]; };
  it("none by default: a colour alone moves no score", () => {
    // Four T1 modifiers, two free slots.
    expect(shown(spirit(), NO_RULES)).toEqual([400, 600, 2]);
    expect(shown(spirit(), rule({ values: { good: {} } }))).toEqual([400, 600, 2]);
    expect(itemScore(spirit(), modData, NO_RULES).implicits).toEqual([undefined]);
  });
  it("those of its value, else those of any value", () => {
    const [own] = rule({ ...THREE, score: 5 }).rules;
    expect([10, 11.5, 13, 15].map((v) => valueScore(own, v))).toEqual([-10, 5, 20, 50]);
    expect(valueScore(rule({ values: { good: {} }, score: 7 }).rules[0], 13)).toBe(7);
    expect(valueScore(rule({ values: { good: { points: 0 } }, score: 7 }).rules[0], 13)).toBe(0);
  });
  it("are added to the score and to the potential, never averaged nor counted as a slot", () => {
    // Average of the modifiers: 100 for each of the two free slots, not (400 + 20) / 5.
    expect(shown(spirit(), rule(THREE))).toEqual([420, 620, 2]);
    expect(shown(spirit(), rule({ score: -30 }))).toEqual([370, 570, 2]);
    expect(shown(spirit(), rule({ score: 0 }))).toEqual([400, 600, 2]);
  });
  it("aren't one of the three modifiers a potential needs", () => {
    const item = spirit();
    item.mods = item.mods.slice(0, 3);
    expect(shown(item, rule(THREE))).toEqual([220, undefined, undefined]);
  });
  it("are the whole score of an item with nothing else, but not of an unidentified one", () => {
    const item = { ...spirit(), rarity: "Normal", mods: spirit().mods.slice(0, 1) };
    expect(itemVerdict(item, modData, NO_RULES, LEVELS)).toBeUndefined();
    expect(itemVerdict(item, modData, rule(THREE), LEVELS)?.total).toBe(20);
    expect(itemVerdict({ ...item, rarity: "Rare", unidentified: true }, modData, rule(THREE), LEVELS)).toBeUndefined();
  });
  it("go away with \"Default points\", the marks stay", () => {
    const affix = rule({ good: [1, 2], low: [], score: 12, scores: [null, 3] }, "# to maximum life", "Rings", rule({ ...THREE, score: 5 }));
    const all = rule({ score: 4 }, "x", "", affix);
    expect(withoutPoints({ ...all, mode: "exceptions" })).toEqual({
      mode: "exceptions",
      rules: [
        { type: SPIRIT, itemClass: "", values: { good: { from: 14 }, fair: { from: 12, to: 14 }, low: { to: 11 } } },
        { type: "# to maximum life", itemClass: "Rings", good: [1, 2], low: [] },
      ],
    });
  });
});

describe("what stays out", () => {
  const every = (item: ParsedItem) => rule({ values: { good: {} }, score: 50 }, implicitType(implicitLines({ ...item, rarity: "Rare" }, modData)[0]?.stat ?? "# to spirit"));
  it("a unique's implicits", () => {
    const item = readItem(belt)!;
    expect(item.mods.some((m) => m.kind === "implicit")).toBe(true);
    expect(implicitLines(item, modData)).toEqual([]);
    expect(itemVerdict(item, modData, every(item), LEVELS)).toBeUndefined();
  });
  it("a relic's lines, enchantments and runes", () => {
    const magic = readItem(relic)!;
    magic.mods.push({ kind: "implicit", tags: [], lines: ["+13(10-15) to Spirit"] });
    expect(implicitLines(magic, modData)).toEqual([{ text: "+13(10-15) to Spirit", line: 0 }]);
    const item = { ...readItem(gloves)!, enchants: ["+13 to Spirit"], runes: ["+13 to Spirit"] };
    expect(itemMarks(item, modData, rule({ values: { good: {} } })).some(Boolean)).toBe(false);
  });
});

it("rules written before implicits had any are left byte for byte", () => {
  const rules: ItemRules = { mode: "exceptions", rules: [{ type: "# to maximum life", itemClass: "", good: [1, 2] }, { type: "x", itemClass: "Helmets", low: [], score: 0, scores: [null, 3] }] };
  const before = JSON.stringify(rules);
  const next = withRule(withRule(rules, SPIRIT, "", THREE), SPIRIT, "", null);
  expect(JSON.stringify(next)).toBe(before);
});
