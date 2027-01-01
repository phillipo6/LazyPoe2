import "../every-language";
import { expect, it } from "vitest";
import source from "../data/waystone-stats.json";
import deadly from "./fixtures/rare-waystone-t1.txt?raw";
import old from "./fixtures/rare-waystone.txt?raw";
import corrupted from "./fixtures/ru/pairs/rare-waystone-corrupted.en.txt?raw";
import magic from "./fixtures/ru/live/adskiy_putevoy_kamen_ur_13_ukloneniya.txt?raw";
import issue188 from "./fixtures/zh-Hant/live/issue-188.txt?raw";
import issue189 from "./fixtures/zh-Hant/live/issue-189.txt?raw";
import report from "./fixtures/zh-Hant/live/report-waystone-t15-1.0.txt?raw";
import { readItem } from "../mod-data";
import { mapSummary } from "./map-check";
import { rangeTooltip, statRange } from "./waystone-range";
import { DEFAULT_LIMITS, summaryStat, type WaystoneStat } from "./waystone-stats";

const HIGH = ["map_key_high", "high_level_map", "map", "default"];
const LOW = ["map_key_low", "map", "default"];
const SIX = { prefix: 3, suffix: 3 };
const KEYS = Object.keys(DEFAULT_LIMITS) as WaystoneStat[];
const top = (text: string) => mapSummary(readItem(text)!).flatMap((s) => summaryStat(s) ?? []);

/** Every way to have three prefixes and three suffixes of different groups at tier 11 or more: how many give each value. */
function everySet(key: WaystoneStat): Map<number, number> {
  const mods = source.mods.filter((m) => !("desecrated" in m) && m.tags.some((tag) => HIGH.includes(tag))) as { side: string; group: string; stats: Partial<Record<WaystoneStat, number>> }[];
  const [prefixes, suffixes] = ["prefix", "suffix"].map((side) => {
    const of = mods.filter((m) => m.side === side);
    const counts = new Map<number, number>();
    of.forEach((a, i) => of.slice(i + 1).forEach((b, j) => of.slice(i + j + 2).forEach((c) => {
      if (new Set([a.group, b.group, c.group]).size < 3) return;
      const sum = [a, b, c].reduce((n, m) => n + (m.stats[key] ?? 0), 0);
      counts.set(sum, (counts.get(sum) ?? 0) + 1);
    })));
    return counts;
  });
  const all = new Map<number, number>();
  for (const [a, n] of prefixes!) for (const [b, m] of suffixes!) all.set(a + b, (all.get(a + b) ?? 0) + n * m);
  return all;
}

it("the range is that of every set of six modifiers, counted one by one", () => {
  for (const key of KEYS) {
    const values = [...everySet(key).keys()];
    expect(statRange(key, HIGH, SIX), key).toEqual({ min: Math.min(...values), max: Math.max(...values) });
  }
  expect(KEYS.map((key) => { const r = statRange(key, HIGH, SIX)!; return [key, r.min, r.max]; })).toEqual([["itemRarity", 0, 87], ["packSize", 0, 51], ["monsterRarity", 0, 103], ["effectiveness", 0, 86], ["dropChance", 60, 130]]);
  // No faster monsters below tier 11.
  expect(KEYS.map((key) => statRange(key, LOW, SIX)!.max)).toEqual([87, 49, 103, 86, 120]);
  // The revives and the monster level come from no modifier.
  expect([statRange("revives", HIGH, SIX), statRange("monsterLevel", HIGH, SIX)]).toEqual([undefined, undefined]);
});

it("the first limits are the best quarter and the best tenth of these sets", () => {
  for (const key of KEYS) {
    const sets = [...everySet(key)].sort((a, b) => b[0] - a[0]);
    const all = sets.reduce((n, [, m]) => n + m, 0);
    /** The highest value that at least this share of the sets reach. */
    const from = (share: number) => { let n = 0; return sets.find(([, m]) => (n += m) >= all * share)![0]; };
    expect({ good: from(0.25), best: from(0.1) }, key).toEqual(DEFAULT_LIMITS[key]);
  }
});

it("a Desecrated modifier can give more; not known where the game says it otherwise", () => {
  expect(KEYS.map((key) => statRange(key, HIGH, SIX, true))).toEqual([{ min: 0, max: 119 }, { min: 0, max: expect.any(Number) }, undefined, { min: 0, max: expect.any(Number) }, { min: 60, max: expect.any(Number) }]);
});

it("no real waystone shows more than the most said", () => {
  for (const text of [deadly, corrupted, magic, issue188, issue189, report]) {
    const item = readItem(text)!;
    for (const { key, value } of top(text)) {
      const tip = rangeTooltip(item, key, value);
      if (!KEYS.includes(key)) { expect(tip).toBe(""); continue; }
      const most = Math.max(...[...tip.matchAll(/– (\d+)%/g)].map((m) => Number(m[1])));
      expect(value, `${item.name} ${key}\n${tip}`).toBeLessThanOrEqual(most);
    }
  }
  // The user's own pictures, 31 December 2026: tier 15, then two values of another.
  for (const [key, value] of [["itemRarity", 14], ["packSize", 25], ["monsterRarity", 18], ["dropChance", 90], ["monsterRarity", 60]] as const) expect(value).toBeLessThanOrEqual(statRange(key, HIGH, SIX)!.max);
});

it("says where this one is: among six modifiers, or as many as it has", () => {
  expect(rangeTooltip(readItem(corrupted)!, "itemRarity", 25).replace(/[\u2063\u2064]/g, "*").split("\n")).toEqual([
    "Minimum and maximum of a Rare waystone of this tier",
    "*6 modifiers:  0% – 87%  ◀ this item (25%)",
    "6 modifiers, one of them Desecrated:  0% – 119%",
    "*Added up from the game's modifiers. Delirium and corruption aren't counted.",
  ]);
  expect(rangeTooltip(readItem(deadly)!, "dropChance", 80)).toMatch(/\n\u2063as many as this one: prefixes 3, suffixes 2: {2}50% – 100% {2}◀ this item \(80%\)/);
  expect(rangeTooltip(readItem(magic)!, "effectiveness", 16)).toMatch(/^Minimum and maximum of a Magic waystone[^\n]*\n\u20632 modifiers: {2}0% – 32%/);
  // More than its four modifiers can give today (a waystone from before a patch): no row for them.
  expect(rangeTooltip(readItem(old)!, "itemRarity", 61)).not.toMatch(/as many as/);
  expect(rangeTooltip(readItem(corrupted)!, "effectiveness", 400)).toMatch(/aren't known/);
  expect(rangeTooltip(readItem(corrupted)!, "revives", 0)).toBe("");
});
