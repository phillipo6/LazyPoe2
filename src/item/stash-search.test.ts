import { describe, expect, it } from "vitest";
import data from "../data/mod-data.json";
import type { MapProfile } from "../settings";
import t1 from "./fixtures/rare-waystone-t1.txt?raw";
import t15 from "./fixtures/rare-waystone.txt?raw";
import corrupted from "./fixtures/ru/pairs/rare-waystone-corrupted.en.txt?raw";
import { knownStat, statKey } from "./french";
import { mapLines, mapModTexts, mapSummary } from "./map-check";
import { parseItem } from "./parser";
import type { ModData, ModDef } from "./possible-mods";
import { atLeast, between, SEARCH_LIMIT, statPattern, stashSearch, waystoneLines, type RuleGroup, type SearchRule, type StashSearch } from "./stash-search";
import { marksOf, STATS, summaryStat } from "./waystone-stats";

const mods = data as unknown as ModData;
const empty: MapProfile = { name: "A", brick: [], danger: [], wanted: [] };
/** No good limit: the ones a new profile starts with are out of the way. */
const noStats = Object.fromEntries(STATS.map((s) => [s.key, { good: 0, best: 0 }]));

/** What the game shows of a copied item: without the copy's own additions. */
const shown = (copy: string) =>
  copy.split(/\r?\n/).filter((l) => !/^(?:-+|\{.*\})$/.test(l)).join("\n").replace(/ \(augmented\)/g, "").replace(/(\d)\(-?\d+(?:\.\d+)?--?\d+(?:\.\d+)?\)/g, "$1").replace(/ — Unscalable Value/g, "");
/** The game's search: blocks between quotes, all true; "!": none of it; the rest as written, capitals aside. */
function lights(search: string, item: string): boolean {
  const blocks = [...search.matchAll(/"(!?)([^"]+)"/g)];
  expect(blocks.map((b) => b[0]).join(" ")).toBe(search);
  return blocks.every(([, not, pattern]) => new RegExp(pattern!, "i").test(item) !== !!not);
}
/** The map check's own verdict on the same waystone: nothing refused, and something good if anything is. */
function verdict(copy: string, profile: MapProfile, statsOn: boolean, ticked: Record<RuleGroup, boolean>, rules = stashSearch(profile, statsOn, mods, ticked).rules): boolean {
  const item = parseItem(copy)!;
  // Dangerous unticked: a value in its range is judged by the other limits.
  const stats = Object.fromEntries(Object.entries(profile.stats ?? {}).map(([key, m]) => [key, { ...m, ...(!ticked.danger && { danger: null }), ...(!ticked.brick && { brick: null }) }]));
  const judged = { ...profile, stats };
  const marks = [
    ...mapLines(item, profile, (line) => knownStat(line, mods, item)).map((l) => l.mark),
    ...(statsOn ? mapSummary(item).map((s) => summaryStat(s, judged)?.mark) : []),
  ];
  if (ticked.brick && marks.includes("brick")) return false;
  if (ticked.danger && marks.includes("danger")) return false;
  return !ticked.good || !rules.some((r) => r.group === "good") || marks.some((m) => m === "wanted" || m === "good" || m === "best");
}
const all = { brick: true, danger: true, good: true };
const search = (profile: Partial<MapProfile>, statsOn = false, ticked = all) => stashSearch({ ...empty, ...profile }, statsOn, mods, ticked);

/** Numbers that never change from one run to the next. */
function random(seed: number) {
  return () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
}
/** The rules the screen names as left out, taken from the profile: what the text must then agree with. */
function without(profile: MapProfile, left: SearchRule[]): MapProfile {
  const keep = (line: string) => !left.some((r) => r.line === line);
  const stats = { ...profile.stats };
  for (const r of left) if (r.stat) stats[r.stat] = { ...marksOf({ ...profile, stats }, r.stat), ...(r.group === "good" ? { good: 0, best: 0 } : { [r.group]: null }) };
  return { ...profile, brick: (profile.brick ?? []).filter(keep), danger: profile.danger.filter(keep), wanted: profile.wanted.filter(keep), stats };
}
/** What a text does with one rule: a line found in its block, a stat's own pattern written there. */
function has(text: string, r: SearchRule): boolean {
  const block = [...text.matchAll(/"(!?)([^"]+)"/g)].find((b) => (r.group === "good" ? !b[1] && !/^(?:waystone|tier \\d)$/.test(b[2]!) : b[1]))?.[2];
  return !!block && (r.stat ? `|${block}|`.includes(`|${statPattern(r)}|`) : new RegExp(block, "i").test(r.line!));
}
const RANK = { brick: 0, danger: 1, good: 2 };
/** A rule is only left out when the text has no room for it beside the more important ones that are in it. */
function leftOutInOrder(profile: MapProfile, statsOn: boolean, ticked: Record<RuleGroup, boolean>, s: StashSearch): void {
  const used = s.rules.filter((r) => ticked[r.group]);
  expect(used.map((r) => RANK[r.group])).toEqual(used.map((r) => RANK[r.group]).sort());
  for (const r of s.tooLong) {
    const others = used.filter((o) => o !== r && (s.tooLong.includes(o) || s.refused.includes(o) || used.indexOf(o) > used.indexOf(r)));
    const alone = stashSearch(without(profile, others), statsOn, mods, ticked);
    // Or only with a shorter piece that takes more older lines with it: the text prefers the exact one.
    if (alone.confused.length <= s.confused.length) expect(alone.tooLong, `${r.group} ${r.line ?? r.stat}`).not.toEqual([]);
  }
}
const waystoneMods = [...mods.mods.filter((m) => m.domain === "area"), ...mods.desecrated.filter((m) => m.spawn.some(([tag]) => tag === "map"))];
/** A waystone with these modifiers, as the game copies it. */
function waystone(with_: ModDef[], stats: Record<string, number>, next: () => number): string {
  const roll = (text: string) => text.replace(/\((\d+)-(\d+)\)/g, (range, a, b) => `${Math.round(+a + (b - a) * next())}${range}`);
  return ["Item Class: Waystones", "Rarity: Rare", "Grim Haven", "Waystone (Tier 15)", "--------", ...STATS.filter((s) => stats[s.key] !== undefined).map((s) => `${s.name}: ${s.percent ? `+${stats[s.key]}%` : stats[s.key]} (augmented)`), "--------", "Item Level: 80", "--------",
    ...with_.flatMap((m) => [`{ ${m.domain === "desecrated" ? "Desecrated " : ""}${m.kind === "prefix" ? "Prefix" : "Suffix"} Modifier "${m.name}" (Tier: 1) }`, roll(m.text)]),
    "--------", "Can be used in a Map Device, allowing you to enter a Map. Waystones can only be used once."].join("\n");
}

describe("numbers", () => {
  const LIMITS = [1, 2, 5, 9, 10, 11, 19, 20, 38, 39, 40, 41, 90, 95, 99, 100, 101, 109, 110, 150, 199, 200, 201, 250, 999, 1000];
  it("at least: every value, and with a point", () => {
    for (const from of [0, ...LIMITS]) {
      const re = new RegExp(`: \\+${atLeast(from)}`);
      for (let v = 0; v <= 1200; v++) for (const text of [`x: +${v}%`, `x: +${v}.9%`]) expect(re.test(text), `${from} ${text}`).toBe(v >= from);
    }
    expect([40, 100, 10, 1, 5].map(atLeast)).toEqual([String.raw`([4-9]|\d\d)\d`, String.raw`[1-9]\d\d`, String.raw`[1-9]\d`, "[1-9]", String.raw`([5-9]|\d\d)`]);
  });
  it("a range, both ends in", () => {
    for (const from of [0, ...LIMITS]) for (const to of [0, ...LIMITS]) {
      if (from > to) continue;
      const re = new RegExp(`: \\+(${between(from, to).join("|")})%`);
      for (let v = 0; v <= 1200; v++) if (re.test(`x: +${v}%`) !== (v >= from && v <= to)) throw new Error(`${from}-${to}: ${v}`);
    }
  });
  it("each stat's line, without another one's", () => {
    for (const s of STATS) for (const [from, to] of [[undefined, 20], [40, undefined], [15, 60]] as const) {
      const re = new RegExp(statPattern({ group: "brick", stat: s.key, from, to })!, "i");
      const [min, max] = s.key === "revives" ? [0, 9] : s.key === "monsterLevel" ? [10, 99] : [-20, 320];
      if (s.key === "revives" && from) continue;
      for (let v = min; v <= max; v++) expect(re.test(`${s.name}: ${s.percent && v >= 0 ? "+" : ""}${v}${s.percent ? "%" : ""}`), `${s.name} ${from} ${to} ${v}`).toBe(v >= (from ?? -Infinity) && v <= (to ?? Infinity));
      for (const other of STATS) if (other !== s) for (const v of [0, 5, 18, 45, 100]) expect(re.test(`${other.name}: +${v}%\nItem Level: ${v}\nWaystone (Tier ${v})\nWaystone Tier: ${v}`)).toBe(false);
    }
    // More revives than a waystone can have.
    expect(statPattern({ group: "brick", stat: "revives", from: 12 })).toBeUndefined();
  });
});

describe("the text", () => {
  it("is the one tried in the game, for the same rules", () => {
    const s = search({
      brick: ["monsters deal #% of damage as extra fire"], danger: ["players are periodically cursed with temporal chains", "players have #% less recovery rate of life and energy shield"],
      stats: { ...noStats, itemRarity: { good: 40, best: 0 } },
    }, true);
    expect(s.text).toBe(String.raw`"!extra fire|temporal chains|less recovery" "item rarity: \+([4-9]|\d\d)\d"`);
    expect([s.tooLong, s.unknown, s.refused, s.confused, s.impossible]).toEqual([[], [], [], [], false]);
  });

  it("names each modifier by words only it has, alone or beside any other", () => {
    const { lines, others, older } = waystoneLines(mods);
    const confused = new Set<string>();
    expect(lines.size).toBeGreaterThan(50);
    for (const line of lines.keys()) for (const profile of [{ brick: [line] }, { wanted: [line] }]) {
      const s = search(profile);
      expect([s.unknown, s.tooLong], line).toEqual([[], []]);
      const piece = /^"!?([^"]+)"/.exec(s.text)![1]!;
      expect(others.filter((o) => new RegExp(piece, "i").test(o)).sort(), piece).toEqual([line, ...s.confused.flatMap((c) => c.with)].sort());
      if (s.confused.length) confused.add(line);
      expect(s.confused.flatMap((c) => c.with).filter((o) => lines.has(o) || !older.has(o))).toEqual([]);
    }
    // Today's lines are never taken for one another; only the trade site still has "…penetrates #% of fire resistance".
    expect([...confused].sort()).toEqual(["area contains # additional abysses", "monster damage penetrates #% elemental resistances"]);
  });

  it("agrees with the map check on every test waystone, for each mark on its own", () => {
    const keys = mapModTexts(mods).filter((m) => m.group === "waystone").map((m) => m.key);
    for (const copy of [t1, t15, corrupted]) for (const key of keys) for (const profile of [{ ...empty, brick: [key] }, { ...empty, danger: [key] }, { ...empty, wanted: [key] }]) {
      expect(lights(search(profile).text, shown(copy)), key).toBe(verdict(copy, profile, false, all));
    }
    for (const copy of [t1, t15, corrupted]) for (const { key } of STATS) for (let limit = 0; limit <= 130; limit++) for (const marks of [{ good: limit }, { best: limit }, { brick: { from: limit } }, { danger: { to: limit } }]) {
      const profile = { ...empty, stats: { ...noStats, [key]: { good: 0, best: 0, ...marks } } };
      const s = search(profile, true);
      if (s.text) expect(lights(s.text, shown(copy)), `${key} ${JSON.stringify(marks)} ${s.text}`).toBe(verdict(copy, profile, true, all));
      else expect(s.impossible || verdict(copy, profile, true, all)).toBe(true);
    }
  });

  it("agrees with the map check on thousands of made waystones, but for what it says it leaves out", () => {
    const next = random(7);
    const pick = <T>(list: T[], n: number) => Array.from({ length: n }, () => list[Math.floor(next() * list.length)]!);
    const keys = [...waystoneLines(mods).lines.keys()];
    let lit = 0, dark = 0, full = 0;
    const short = { brick: 0, danger: 0, good: 0 };
    for (let round = 0; round < 150; round++) {
      const size = (round % 5) * 3;
      const limit = () => Math.floor(next() * 120);
      const profile: MapProfile = {
        ...empty, brick: pick(keys, Math.floor(next() * 3) + size + (round % 15 ? 0 : 22)), danger: pick(keys, Math.floor(next() * 4) + size), wanted: pick(keys, Math.floor(next() * 4)),
        stats: { ...noStats, ...(next() < 0.7 && { itemRarity: { good: limit(), best: 0 } }), ...(next() < 0.3 && { packSize: { good: limit(), best: limit(), danger: { from: limit(), to: limit() } } }), ...(next() < 0.3 && { revives: { brick: { to: 0 } } }), ...(next() < 0.3 && { dropChance: { good: 0, best: 0, brick: { to: limit() } } }) },
      };
      const statsOn = next() < 0.6, ticked = { brick: next() < 0.9, danger: next() < 0.8, good: next() < 0.8 };
      const s = stashSearch(profile, statsOn, mods, ticked);
      expect(s.text.length).toBeLessThanOrEqual(SEARCH_LIMIT);
      expect(s.confused.flatMap((c) => c.with).filter((o) => !waystoneLines(mods).older.has(o))).toEqual([]);
      if (!s.tooLong.length) full++;
      for (const r of s.tooLong) short[r.group]++;
      // Each rule ticked is in the text or named, never in neither.
      if (!s.impossible) for (const r of s.rules) if (ticked[r.group] && !s.refused.includes(r)) expect(has(s.text, r), `${r.group} ${r.line ?? r.stat}\n${s.text}`).toBe(!s.tooLong.includes(r));
      leftOutInOrder(profile, statsOn, ticked, s);
      const judged = without(profile, s.tooLong);
      for (let i = 0; i < 40; i++) {
        const copy = waystone(pick(waystoneMods, 1 + Math.floor(next() * 6)), { revives: Math.floor(next() * 4), itemRarity: limit(), ...(next() < 0.7 && { packSize: limit() }), dropChance: limit() + 60 }, next);
        if (s.impossible) { expect(verdict(copy, profile, statsOn, ticked, s.rules)).toBe(false); continue; }
        if (!s.text) continue;
        // The map check's verdict without the rules the screen names, and nothing else, as left out.
        const good = verdict(copy, judged, statsOn, ticked, s.rules.filter((r) => !s.tooLong.includes(r) && !s.refused.includes(r)));
        const on = lights(s.text, shown(copy));
        if (on) lit++; else dark++;
        expect(on, `${s.text}\n${copy}`).toBe(good);
      }
    }
    expect([lit > 100, dark > 100, full > 20, short.brick > 3, short.danger > 30, short.good > 20], JSON.stringify({ lit, dark, full, short })).toEqual(Array(6).fill(true));
  });

  it("over 250 characters: brick first, then dangerous, then good, and the rest is named", () => {
    const keys = [...waystoneLines(mods).lines.keys()];
    // One line in two: neighbours can't share their words.
    const some = keys.filter((_, i) => i % 2);
    const [brick, danger] = [some.slice(0, 8), some.slice(8)];
    const s = search({ brick, danger, wanted: [keys[0]!] });
    expect(s.text.length).toBeLessThanOrEqual(SEARCH_LIMIT);
    expect(s.tooLong.length).toBeGreaterThan(0);
    expect(s.tooLong.some((r) => r.group === "brick")).toBe(false);
    // Each dangerous line is in the text or in the list, never in neither.
    const block = new RegExp(/^"!([^"]+)"/.exec(s.text)![1]!);
    for (const line of [...brick, ...danger]) expect(block.test(line), line).toBe(!s.tooLong.some((r) => r.line === line));
  });

  it("says less for several lines that share their words", () => {
    const curses = ["enfeeble", "temporal chains", "elemental weakness"].map((c) => `players are periodically cursed with ${c}`);
    expect(search({ brick: curses }).text).toBe(String.raw`"!cursed with" "waystone" "tier \d"`);
    // Not when one of them is accepted: in another group, unticked.
    const two = search({ brick: curses.slice(0, 2), danger: curses.slice(2) }, false, { ...all, danger: false }).text;
    expect(lights(two, shown(waystone([waystoneMods.find((m) => /Weakness/.test(m.text))!], {}, () => 0)))).toBe(true);
  });

  it("lights waystones only, never what else is in the tab", () => {
    // Unidentified gear can have a tier.
    const gear = "Gloves\nEngraved Bracers\nEvasion Rating: 139\nItem Level: 79\nUnidentified (Tier 2)";
    const tablet = "Tablets\nIrradiated Tablet\nMonsters deal 12% increased Damage\n30% increased Quantity of Waystones found in Map";
    for (const text of [search({ brick: ["monsters are evasive"] }).text, search({ wanted: ["monsters are evasive"] }).text]) for (const other of [tablet, gear]) expect(lights(text, other)).toBe(false);
  });

  it("writes only what was accepted by the game's own search", () => {
    const tried = /^(?:[a-z ,:%|()!"-]|\\[+d]|\[\d-\d\]|\d)*$/;
    for (const s of STATS) for (const [from, to] of [[undefined, 20], [40, undefined], [15, 67], [1, 2]] as const) expect(statPattern({ group: "brick", stat: s.key, from, to }) ?? "").toMatch(tried);
    for (const profile of [{ brick: ["monsters are evasive"] }, { wanted: ["monsters are evasive"] }]) expect(search(profile).text).toMatch(tried);
  });

  it("no rule, none ticked, marks for tablets", () => {
    expect(search({})).toMatchObject({ text: "", rules: [], impossible: false });
    expect(search({ brick: ["monsters are evasive"] }, false, { ...all, brick: false })).toMatchObject({ text: "", rules: [{}] });
    // The limits are there, but turned off in the map check.
    expect(search({ stats: { itemRarity: { good: 40 } } }).rules).toEqual([]);
    const tablet = mapModTexts(mods).find((m) => m.group === "tablet")!.key;
    expect(search({ danger: [tablet] })).toMatchObject({ rules: [], tablets: 1 });
  });

  it("rules that contradict each other", () => {
    const stats = (itemRarity: object, more = {}) => ({ stats: { ...noStats, itemRarity, ...more } });
    expect(search(stats({ good: 40, best: 0, danger: { from: 30 } }), true)).toMatchObject({ text: "", impossible: true, refused: [{ stat: "itemRarity" }] });
    // Unticked, dangerous is accepted.
    expect(search(stats({ good: 40, best: 0, danger: { from: 30 } }), true, { ...all, danger: false }).impossible).toBe(false);
    const other = search(stats({ good: 40, best: 0, danger: { from: 30 } }, { packSize: { good: 20, best: 0 } }), true);
    expect(other).toMatchObject({ impossible: false, refused: [{ stat: "itemRarity" }] });
    expect(other.text).toBe(String.raw`"!item rarity: \+([3-9]|\d\d)\d" "pack size: \+([2-9]|\d\d)\d"`);
    expect(search({ stats: { ...noStats, revives: { brick: { from: 0 } } } }, true).impossible).toBe(true);
    // The same line in two groups: brick, as in the map check.
    expect(search({ brick: ["monsters are evasive"], wanted: ["monsters are evasive"] }).rules).toEqual([{ group: "brick", line: "monsters are evasive" }]);
  });

  it("never writes what the search would read as something else, nor hides a line it can't write", () => {
    expect(search({ brick: ["монстры уклончивы", "waystone"] })).toMatchObject({ text: "", unknown: [{ line: "монстры уклончивы" }, { line: "waystone" }] });
    const odd = search({ brick: ['a line with "quotes" (and more) | signs+ of its own', "players have #% less movement and skill speed for each time they've used a skill recently"] });
    expect(odd.unknown).toEqual([]);
    expect(odd.text).toMatch(/^"![a-z ,|-]+" "waystone" "tier \\d"$/);
    // A whole line inside another one: it says which.
    expect(search({ brick: ["increased monster"] }).confused[0]!.with.length).toBeGreaterThan(0);
  });

  it("reads the keys as the map check saves them", () => {
    for (const [key, line] of waystoneLines(mods).lines) expect(statKey(line.replace(/#/g, "5"))).toBe(key);
  });
});
