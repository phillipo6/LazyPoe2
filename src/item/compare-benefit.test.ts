// Which changed lines of a comparison are better (green), worse (red) or left without a judgement.
import "../every-language";
import { describe, expect, it } from "vitest";
import { modData as data, readItem } from "../mod-data";
import { betterDirections, oneWay } from "./compare-benefit";
import { compareEffects } from "./compare-effects";
import { compareListing } from "./compare-listing";
import { frenchModText, localData, statKey } from "./french";
import type { GameLanguage } from "./game-words";
import type { ParsedItem } from "./parser";

const item = (base: string, itemClass: string) => (lines: string[], extra: Partial<ParsedItem> = {}): ParsedItem => ({
  ...readItem(`Item Class: ${itemClass}\nRarity: Rare\nTest\n${base}\n--------\nItem Level: 80`)!,
  isAdvancedCopy: true, mods: lines.map((l) => ({ kind: "prefix" as const, tags: [], lines: l.split("\n") })), ...extra,
});
const ring = item("Gold Ring", "Rings"), jewel = item("Ruby", "Jewels"), tablet = item("Irradiated Tablet", "Tablet"), waystone = item("Waystone (Tier 15)", "Waystones");
type Make = typeof ring;
/** The verdict on the only changed line, the same in both comparisons. */
function verdict(here: string, mine: string, make: Make = ring) {
  const [a, b] = [make([here]), make([mine])];
  const listed = compareListing(a, b, data).effects, saved = compareEffects(a, b, data);
  expect(listed.map((e) => e.kind), here).toEqual(["changed"]);
  // The saved gear's comparison keeps "reduced" and "increased" apart, as well as lines that don't start with a number.
  if (saved.length === 1) expect(saved[0]!.better, here).toBe(listed[0]!.better);
  return listed[0]!.better;
}

describe("better or worse", () => {
  it("the two tablet lines of the report", () => {
    expect(verdict("39% increased Quantity of Waystones found in Map", "36(30-40)% increased Quantity of Waystones found in Map", tablet)).toBe(true);
    expect(verdict("Map has 98% increased chance to contain Shrines", "Map has 93(70-100)% increased chance to contain Shrines", tablet)).toBe(true);
    expect(verdict("Map has 80% increased chance to contain Shrines", "Map has 93(70-100)% increased chance to contain Shrines", tablet)).toBe(false);
  });
  it("a rise and a fall", () => {
    expect(verdict("18% increased Cast Speed", "10(9-12)% increased Cast Speed")).toBe(true);
    expect(verdict("8% increased Cast Speed", "10(9-12)% increased Cast Speed")).toBe(false);
  });
  it("reduced: more of it is better when the stat harms, worse when it helps", () => {
    expect(verdict("45% reduced Ignite Duration on you", "38(36-40)% reduced Ignite Duration on you")).toBe(true);
    expect(verdict("36% reduced Ignite Duration on you", "38(36-40)% reduced Ignite Duration on you")).toBe(false);
    expect(verdict("20% reduced Cast Speed", "10% reduced Cast Speed")).toBe(false);
  });
  it("reduced against increased", () => {
    expect(verdict("10% increased Ignite Duration on you", "38(36-40)% reduced Ignite Duration on you")).toBe(false);
    expect(verdict("10% increased Cast Speed", "5% reduced Cast Speed")).toBe(true);
  });
  it("two values: only when none goes the other way", () => {
    const mine = "Adds 12(8-12) to 15(15-20) Cold Damage to Attacks";
    expect(verdict("Adds 13 to 20 Cold Damage to Attacks", mine)).toBe(true);
    expect(verdict("Adds 12 to 14 Cold Damage to Attacks", mine)).toBe(false);
    expect(verdict("Adds 10 to 20 Cold Damage to Attacks", mine)).toBeUndefined();
  });
  it("a modifier without tiers, on a jewel, and the same stat on a rune", () => {
    expect(verdict("15% increased Projectile Speed", "10(5-15)% increased Projectile Speed", jewel)).toBe(true);
    const a = ring([], { runes: ["15% increased Cold Damage"] }), b = ring([], { runes: ["12% increased Cold Damage"] });
    expect(compareListing(a, b, data).effects.map((e) => e.better)).toEqual([true]);
    expect(compareEffects(a, b, data).map((e) => e.better)).toEqual([true]);
  });
  it("neutral when it can't be known", () => {
    // Harder monsters give more, and kill more.
    expect(verdict("Monsters have 15% increased Effectiveness", "Monsters have 12(10-15)% increased Effectiveness", tablet)).toBeUndefined();
    expect(verdict("22% increased Monster Damage", "8(5-9)% increased Monster Damage", waystone)).toBeUndefined();
    expect(verdict("20% of Damage is taken from Mana before Life", "10% of Damage is taken from Mana before Life", jewel)).toBeUndefined();
    expect(verdict("12% increased Never Seen Before", "10% increased Never Seen Before")).toBeUndefined();
    // Two kinds of items don't give the same stat the same worth.
    expect(compareListing(tablet(["12% increased Movement Speed"]), ring(["10% increased Movement Speed"]), data).effects.map((e) => e.better)).toEqual([undefined]);
  });
  it("only changed lines are judged", () => {
    for (const e of [...compareListing(ring(["18% increased Cast Speed"]), ring(["Cannot be Frozen"]), data).effects, ...compareEffects(ring(["18% increased Cast Speed"]), ring(["Cannot be Frozen"]), data)])
      expect(e.better).toBeUndefined();
  });
  it.each(["fr", "es", "ru", "ko", "zh-Hant"] as GameLanguage[])("an item copied in %s", (language) => {
    const said = (line: string) => frenchModText(line, localData(data, language));
    const cases: [Make, string, string, boolean | undefined][] = [
      [tablet, "Map has 98% increased chance to contain Shrines", "Map has 93% increased chance to contain Shrines", true],
      [tablet, "39% increased Quantity of Waystones found in Map", "36% increased Quantity of Waystones found in Map", true],
      [ring, "36% reduced Ignite Duration on you", "38% reduced Ignite Duration on you", false],
      [tablet, "Monsters have 15% increased Effectiveness", "Monsters have 12% increased Effectiveness", undefined],
    ];
    for (const [make, here, mine, better] of cases) {
      expect(said(mine), mine).not.toBe(mine);
      const effects = compareListing(make([here]), make([said(mine)], { language }), data).effects;
      expect(effects.map((e) => [e.kind, e.better]), said(mine)).toEqual([["changed", better]]);
    }
    const saved = compareEffects(ring([said(cases[2]![1])], { language }), ring([said(cases[2]![2])], { language }), data);
    if (saved.length === 1) expect(saved[0]!.better).toBe(false);
  });
});

describe("the rule, on the game's data", () => {
  const gear = data.mods.filter((m) => /^(?:item|misc|flask)$/.test(m.domain));
  const keys = [...new Set(gear.flatMap((m) => m.text.split("\n").map((l) => oneWay(statKey(l)))))];
  it("lower is better only for what harms or costs", () => {
    expect(keys.filter((k) => betterDirections(k, "gear", data)?.some((d) => d < 0)).sort()).toEqual([
      "#% increased attribute requirements", "#% increased charges per use", "#% increased charm charges used", "#% increased chill duration on you",
      "#% increased duration of bleeding on you", "#% increased flask charges used", "#% increased freeze duration on you", "#% increased ignite duration on you",
      "#% increased movement speed penalty from using skills while moving", "#% increased poison duration on you", "#% increased shock duration on you",
      "#% increased slowing potency of debuffs on you", "hits against you have #% increased critical damage bonus",
    ]);
  });
  it("a plain gain is further from zero at T1, wherever there are tiers: what the single ranges rely on", () => {
    let tiered = 0;
    for (const m of gear.filter((m) => !m.text.includes("\n"))) {
      const lower = gear.filter((o) => o.type === m.type && o.kind === m.kind && o.domain === m.domain && o.level < m.level && statKey(o.text) === statKey(m.text) && o.spawn.join() === m.spawn.join());
      const size = (text: string) => (text.match(/\d+(?:\.\d+)?/g) ?? []).reduce((n, v) => n + Number(v), 0);
      for (const o of lower) { tiered++; expect(size(m.text), `${o.text} -> ${m.text}`).toBeGreaterThanOrEqual(size(o.text)); }
    }
    expect(tiered).toBeGreaterThan(500);
  });
  it("tablets: every reward named by the rule is still in the data", () => {
    const known = [...new Set(data.mods.filter((m) => m.domain === "tablet").map((m) => oneWay(statKey(m.text))))].filter((k) => betterDirections(k, "tablet", data));
    expect(known).toHaveLength(29);
    expect(known.filter((k) => /effectiveness|pack size|boss(?!es)|delirious|exile|rare monster/.test(k))).toEqual([]);
  });
});
