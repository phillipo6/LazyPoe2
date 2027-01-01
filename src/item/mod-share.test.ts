// How close each modifier is to its best roll, on item texts of the repository. The few changed or
// made-up ones say so.
import "../every-language";
import { afterEach, describe, expect, it } from "vitest";
import { modData, readItem } from "../mod-data";
import boots from "./fixtures/rare-boots.txt?raw";
import farrul from "./fixtures/rare-boots-farrul.txt?raw";
import sword from "./fixtures/magic-sword.txt?raw";
import gloves from "./fixtures/rare-gloves.txt?raw";
import dagger from "./fixtures/rare-dagger-es.txt?raw";
import waystone from "./fixtures/rare-waystone.txt?raw";
import coin from "./fixtures/magic-coin.txt?raw";
import relic from "./fixtures/magic-relic.txt?raw";
import belt from "./fixtures/unique-belt.txt?raw";
import amulet from "./fixtures/made-spirit-amulet.txt?raw";
import catalysed from "./fixtures/ru/live/report_vetrenye_uzy.txt?raw";
import { itemScore, itemVerdict, NO_RULES, shownScore } from "./item-rules";
import { modShares, shareOf } from "./mod-share";
import { parseItem } from "./parser";
import { clearModCaches, modPool, type ModData, type ModDef } from "./possible-mods";

const pairs = import.meta.glob("./fixtures/*/pairs/*.txt", { query: "?raw", import: "default", eager: true }) as Record<string, string>;
const fixtures = import.meta.glob("./fixtures/**/*.txt", { query: "?raw", import: "default", eager: true }) as Record<string, string>;
const pair = (name: string, language = "en") => pairs[`./fixtures/${language === "en" ? "ru" : language}/pairs/${name}.${language}.txt`]!;
const lf = (text: string) => text.replace(/\r/g, "");
/** The share of the modifier with this text on a copy. */
function shareOn(copy: string, line: string, data: ModData = modData) {
  const item = readItem(copy)!;
  const at = item.mods.findIndex((m) => m.lines.some((l) => l.includes(line)));
  expect(at, line).toBeGreaterThanOrEqual(0);
  return modShares(item, data)[at];
}
const percents = (copy: string) => { const item = readItem(copy)!; return modShares(item, modData).map((s) => s?.percent); };

describe("the share of the best roll", () => {
  it("compares life on boots with the best tier of boots, not with a body armour's", () => {
    expect(shareOn(boots, "to maximum Life")).toEqual({ percent: 68, lines: [{ text: "+108 to maximum Life", values: [{ value: 108, best: 159, reachable: 159, share: 108 / 159 }] }] });
    expect(shareOn(farrul, "to maximum Life")!.percent).toBe(97);
    // The user's example, on the same boots: 118 of 159.
    expect(shareOn(boots.replace("+108(", "+118("), "to maximum Life")!.percent).toBe(74);
    expect(shareOn(pair("rare-armour-desecrated"), "to maximum Life")!.lines[0]!.values[0]!.best).toBeGreaterThan(159);
  });
  it("tells a poor T1 from a perfect one, and says 100 only for the perfect one", () => {
    const t1 = (n: number) => shareOn(farrul.replace("+154(", `+${n}(`), "to maximum Life")!.percent;
    expect([t1(140), t1(158), t1(159)]).toEqual([88, 99, 100]);
  });
  it("reads a resistance, and keeps the best tier an item level can't reach", () => {
    const fire = shareOn(amulet, "to Fire Resistance")!;
    expect(fire.percent).toBe(96);
    expect(fire.lines[0]!.values[0]).toMatchObject({ value: 43, best: 45, reachable: 40 });
    const low = shareOn(pair("rare-boots-crafted-shared-stat"), "to maximum Life")!;
    expect(readItem(pair("rare-boots-crafted-shared-stat"))!.itemLevel).toBe(35);
    expect(low).toMatchObject({ percent: 21, lines: [{ values: [{ value: 33, best: 159, reachable: 79 }] }] });
  });
  it("leaves the reachable value out when the copy has no item level", () => {
    const value = shareOn(lf(boots).replace("Item Level: 71\n", ""), "to maximum Life")!.lines[0]!.values[0]!;
    expect(value).toEqual({ value: 108, best: 159, share: 108 / 159 });
  });
  it("averages a hybrid's values and those of \"Adds x to y\", each one kept for the detail", () => {
    const hybrid = shareOn(gloves, "to maximum Life")!;
    expect(hybrid.lines.map((l) => [l.text, l.values.map((v) => [v.value, v.best])])).toEqual([["37% increased Evasion and Energy Shield", [[37, 42]]], ["+36 to maximum Life", [[36, 49]]]]);
    expect(hybrid.percent).toBe(Math.round(((37 / 42 + 36 / 49) / 2) * 100));
    const adds = shareOn(sword, "Lightning Damage")!;
    expect(adds.lines).toHaveLength(1);
    expect(adds.lines[0]!.values.map((v) => [v.value, v.best, v.reachable])).toEqual([[2, 18, 4], [54, 328, 70]]);
    expect(adds.percent).toBe(14);
  });
  it("reads a hybrid whose lines the game shows in another order", () => {
    const [a, b] = ["+76(65-78) to Evasion Rating", "+24(22-25) to maximum Energy Shield"];
    const swapped = lf(boots).replace(`${a}\n${b}`, `${b}\n${a}`);
    expect(swapped).not.toBe(lf(boots));
    expect(shareOn(swapped, "to Evasion Rating")!.percent).toBe(shareOn(boots, "to Evasion Rating")!.percent);
    expect(shareOn(swapped, "to Evasion Rating")!.lines[0]!.values[0]).toMatchObject({ value: 24, best: 25 });
  });
  it("counts a \"reduced\" effect by its amount: more of it is better", () => {
    expect(shareOn(pair("rare-boots-crafted-shared-stat"), "reduced Chill Duration")).toMatchObject({ percent: 63, lines: [{ values: [{ value: 38, best: 60, reachable: 40 }] }] });
  });
  it("gives the same shares in every language of a copy", () => {
    let compared = 0;
    for (const name of ["rare-armour-desecrated", "rare-boots-crafted-shared-stat", "rare-crossbow", "rare-jewel", "rare-ring-fractured-desecrated", "rare-robe-bonded-runes", "rare-talisman", "real-ruby-ring", "sanctified-sceptre"]) {
      for (const language of ["ru", "ko"]) expect(percents(pair(name, language)), `${name} ${language}`).toEqual(percents(pair(name)));
      compared += percents(pair(name)).filter((p) => p !== undefined).length;
    }
    expect(compared).toBeGreaterThan(25);
    expect(shareOn(dagger, "de daño físico")!.percent).toBe(82);
  });
  it("isn't misled by a catalyst: the game copies the value without its bonus", () => {
    expect(readItem(catalysed)!.quality).toBe(66);
    expect(shareOn(catalysed, "урона от холода")!.lines[0]!.values.map((v) => [v.value, v.best])).toEqual([[23, 24], [37, 37]]);
  });
});

describe("no share", () => {
  it("on a unique, a waystone, a coin, a relic, nor for an implicit", () => {
    for (const copy of [belt, waystone, coin, relic]) {
      const item = readItem(copy)!;
      expect(item.mods.length).toBeGreaterThan(0);
      expect(modShares(item, modData).filter(Boolean)).toEqual([]);
    }
    expect(shareOn(amulet, "to Spirit")).toBeUndefined();
  });
  it("for a modifier without a value, or one the data doesn't know", () => {
    // The words of a modifier without a number, in place of a real one's.
    expect(shareOn(lf(boots).replace("+108(100-119) to maximum Life", "Cannot be Frozen"), "Cannot be Frozen")).toBeUndefined();
    expect(shareOn(dagger, "habilidades de ataque")).toBeUndefined();
  });
  it("for a value outside its tier's range: something else changed it", () => {
    const sanctified = pair("sanctified-sceptre");
    expect(readItem(sanctified)!.sanctified).toBe(true);
    expect(shareOn(sanctified, "to maximum Mana")).toBeUndefined();
    expect(shareOn(sanctified, "to Intelligence")!.percent).toBe(73);
    // Above the best one, or below its own tier.
    for (const n of [165, 120]) expect(shareOn(farrul.replace("+154(", `+${n}(`), "to maximum Life")).toBeUndefined();
  });
  it("for a range the data doesn't have: an item from before a patch, or newer than the data", () => {
    expect(shareOn(pair("rare-ring-fractured-desecrated"), "increased Fire Damage")).toBeUndefined();
    expect(shareOn(boots.replace("(100-119)", "(100-125)"), "to maximum Life")).toBeUndefined();
  });
  it("for costs turned into others: which way is better isn't known", () => {
    const cost = modData.desecrated.find((d) => /Mana Costs Converted to Life/.test(d.text))!;
    expect(cost).toBeDefined();
    const base = Object.keys(modData.bases).find((n) => modData.bases[n]!.itemClass === "Two Hand Sword")!;
    const item = parseItem(["Item Class: Two Hand Swords", "Rarity: Rare", "X", base, "--------", "Item Level: 80", "--------", `{ Desecrated Suffix Modifier "${cost.name}" (Tier: 1) }`, "17(15-20)% of Skill Mana Costs Converted to Life Costs"].join("\n"))!;
    expect(modShares(item, modData)).toEqual([undefined]);
  });
});

describe("a modifier where less is better", () => {
  afterEach(clearModCaches);
  it("is best / value", () => {
    expect(shareOf(8, 5, false)).toBe(5 / 8);
    expect(shareOf(5, 5, false)).toBe(1);
    expect([shareOf(4, 5, false), shareOf(0, 5, false), shareOf(8, 0, false), shareOf(6, 5, true)]).toEqual([undefined, undefined, undefined, undefined]);
  });
  // The game's gear has none for now: two tiers made up for the test.
  it("follows the tiers of the data when the best tier has the lowest value", () => {
    const tier = (name: string, level: number, text: string): ModDef => ({ id: name, name, kind: "suffix", domain: "item", type: "MadeUpDelay", groups: ["MadeUpDelay"], level, text, spawn: [["boots", 1]] });
    const data: ModData = { ...modData, mods: [...modData.mods, tier("of Waiting", 1, "(9-12) seconds of Made Up Delay"), tier("of Haste", 60, "(5-8) seconds of Made Up Delay")] };
    clearModCaches();
    const copy = lf(boots).replace(/\{ Suffix Modifier "of the Savant"[\s\S]*$/, '{ Suffix Modifier "of Waiting" (Tier: 2) }\n10(9-12) seconds of Made Up Delay');
    expect(shareOn(copy, "Made Up Delay", data)).toMatchObject({ percent: 50, lines: [{ values: [{ value: 10, best: 5, reachable: 5, lowerBetter: true }] }] });
    expect(shareOn(copy.replace("Item Level: 71", "Item Level: 50"), "Made Up Delay", data)!.lines[0]!.values[0]).toMatchObject({ best: 5, reachable: 9 });
  });
});

it("gives 100 to the best roll of every tier list of the data, and less to the lowest one", () => {
  const seen = new Set<string>();
  let full = 0, none = 0;
  const wrong: string[] = [];
  for (const [name, base] of Object.entries(modData.bases)) {
    if (!/^(?:item|misc|flask)$/.test(base.domain)) continue;
    const best = new Map<string, ModDef>();
    for (const d of modPool(name, modData)) if (!(best.get(`${d.kind} ${d.type}`)!?.level >= d.level)) best.set(`${d.kind} ${d.type}`, d);
    for (const d of best.values()) {
      const id = `${d.id} ${modPool(name, modData).filter((o) => o.type === d.type).map((o) => o.id)}`;
      if (seen.has(id) || !/\(/.test(d.text)) continue;
      seen.add(id);
      const at = (end: 0 | 1) => d.text.replace(/\((\d+(?:\.\d+)?)-(\d+(?:\.\d+)?)\)/g, (all, a, b) => `${[Math.min(a, b), Math.max(a, b)][end]}${all}`);
      const share = (end: 0 | 1) => modShares({ ...parseItem(`Item Class: X\nRarity: Rare\nX\n${name}\n--------\nItem Level: 100`)!, mods: [{ kind: d.kind as "prefix", name: d.name, tier: 1, tags: [], lines: at(end).split("\n") }] }, modData)[0];
      const top = share(1), bottom = share(0);
      if (!top) { none++; continue; }
      full++;
      if (top.percent !== 100 || !bottom || bottom.percent >= 100) wrong.push(`${name}: ${at(1)} ${top.percent} ${bottom?.percent}`);
    }
  }
  expect(wrong).toEqual([]);
  expect(full).toBeGreaterThan(400);
  expect(none / full).toBeLessThan(0.03);
});

it("leaves the gear score and its points as they are, on every item of the tests", () => {
  const levels = [{ min: null, max: 300, label: "Bad gear" }, { min: 300, max: null, label: "Good gear" }];
  const scores = (copy: string) => { const item = readItem(copy)!; return JSON.stringify([itemScore(item, modData, NO_RULES), itemVerdict(item, modData, NO_RULES, levels), shownScore(item, modData, NO_RULES, levels)]); };
  let scored = 0;
  for (const [file, copy] of Object.entries(fixtures)) {
    const item = readItem(copy);
    if (!item?.mods.length) continue;
    const before = scores(copy), text = JSON.stringify(item);
    modShares(item, modData);
    expect(JSON.stringify(item), file).toBe(text);
    expect(scores(copy), file).toBe(before);
    scored++;
  }
  expect(scored).toBeGreaterThan(50);
});
