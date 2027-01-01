// A trade listing against the copied item, with real answers of the trade site (December 2026).
import "../every-language";
import { describe, expect, it } from "vitest";
import { modData as data, readItem } from "../mod-data";
import { comparable, compareListing } from "./compare-listing";
import { frenchModText, localData } from "./french";
import type { GameLanguage } from "./game-words";
import { itemScore, NO_RULES } from "./item-rules";
import { listingAsItem } from "./listing-copy";
import { listingItem, plainText } from "./listing-item";
import type { ParsedItem } from "./parser";
import { tradeRows } from "./trade";
import raws from "./fixtures/trade-listings.json";

const pairs = import.meta.glob<string>("./fixtures/{ru,ko,zh-Hant}/pairs/*.txt", { query: "?raw", import: "default", eager: true });

type Raw = any;
const listed = (raw: Raw): ParsedItem => listingAsItem(listingItem(raw)!.copy!, data);
/** The game's advanced copy of a listed item: one header per modifier, each with its share of the values the site adds up. */
function gameCopy(raw: Raw): string {
  const here = listingItem(raw)!;
  const affixes = new Map<string, { mod: Raw; line: Raw; lines: string[] }>();
  for (const line of raw.explicitMods)
    line.mods.forEach((mod: Raw, k: number) => {
      const key = mod.tier + mod.name, a = affixes.get(key) ?? { mod, line, lines: [] };
      affixes.set(key, a);
      const n = line.mods.length;
      const text = n < 2 ? plainText(line.description) : plainText(line.description).replace(/\d+(?:\.\d+)?/g, (v) => {
        const part = Math.floor(Number(v) / n);
        return String(k ? part : Math.round((Number(v) - part * (n - 1)) * 100) / 100);
      });
      a.lines.push(text.replace(/^([+-]?\d+(?:\.\d+)?)(%?)/, "$1(1-999)$2"));
    });
  const qualifier = (line: Raw) => ({ fractured: "Fractured ", desecrated: "Desecrated ", crafted: "Crafted " })[line.domain as string] ?? "";
  const lines = (mods: Raw[] | undefined, suffix: string) => (mods ?? []).flatMap((m) => plainText(m.description).split("\n").map((l) => l + suffix));
  return [
    [`Item Class: ${listed(raw).itemClass}`, `Rarity: ${raw.rarity}`, raw.name, raw.baseType],
    here.properties,
    raw.sockets ? [`Sockets: ${raw.sockets.map(() => "S").join(" ")} `] : [],
    [`Item Level: ${raw.ilvl}`],
    lines(raw.enchantMods, " (enchant)"), lines(raw.runeMods, " (rune)"),
    (raw.implicitMods ?? []).flatMap((m: Raw) => ["{ Implicit Modifier }", plainText(m.description)]),
    here.copy!.item.grantedSkills ?? [],
    [...affixes.values()].flatMap(({ mod, line, lines }) => [`{ ${qualifier(line)}${mod.tier[0] === "P" ? "Prefix" : "Suffix"} Modifier "${mod.name}" (Tier: ${mod.tier.slice(1)}) }`, ...lines]),
    raw.corrupted ? ["Corrupted"] : [],
  ].filter((s) => s.length).map((s) => s.join("\n")).join("\n--------\n");
}
const compare = (listing: ParsedItem, item: ParsedItem) => {
  const c = compareListing(listing, item, data);
  return { rows: c.rows.filter((r) => r.diff).map((r) => [r.label, r.diff]), effects: c.effects.map((e) => [e.kind, e.line, e.diff, e.mine]), unread: c.unread };
};
const SAME = { rows: [], effects: [], unread: [] };
const find = (test: (raw: Raw) => boolean): Raw => structuredClone((raws as Raw[]).find(test)!);

describe("a listing read as an item", () => {
  it.each((raws as Raw[]).map((raw) => [raw.baseType, raw] as const))("%s: the site's own defences and DPS", (_, raw) => {
    const rows = tradeRows(listed(raw), data).rows;
    for (const id of ["ar", "ev", "es", "pdps", "edps", "dps"]) {
      const site = raw.extended[id];
      if (site === undefined) continue;
      expect(Math.abs((rows.find((r) => r.target.id === id)?.value ?? 0) - site), id).toBeLessThanOrEqual(Math.max(1, site * 0.004));
    }
  });
  it("covers fractured, desecrated, crafted, rune, enchantment, implicit, skill and hybrid lines", () => {
    const items = (raws as Raw[]).map(listed), mods = items.flatMap((x) => x.mods);
    for (const q of ["Fractured", "Desecrated", "Crafted"]) expect(mods.some((m) => m.qualifier === q), q).toBe(true);
    expect(mods.some((m) => m.kind === "implicit") && mods.some((m) => m.lines.length > 1)).toBe(true);
    for (const has of [(x: ParsedItem) => x.runes, (x: ParsedItem) => x.enchants, (x: ParsedItem) => x.grantedSkills ?? []]) expect(items.some((x) => has(x).length)).toBe(true);
  });
  it("nothing to compare from an unidentified item or a currency", () => {
    expect(listingItem({ ...find(() => true), identified: false })!.copy).toBeUndefined();
    expect(listingItem({ rarity: "Currency", baseType: "Divine Orb", typeLine: "Divine Orb", frameType: 5 })!.copy).toBeUndefined();
  });
});

describe("an item against itself", () => {
  it.each((raws as Raw[]).map((raw) => [raw.baseType, raw] as const))("%s: no difference, the same gear score", (_, raw) => {
    const mine = readItem(gameCopy(raw))!;
    expect(compare(listed(raw), mine)).toEqual(SAME);
    const affixes = listingItem(raw)!.copy!.affixes.map((a) => a.mod);
    expect(itemScore({ ...listed(raw), mods: affixes }, data, NO_RULES).total).toBe(itemScore(mine, data, NO_RULES).total);
  });
  it.each(["fr", "es", "ru", "ko", "zh-Hant"] as GameLanguage[])("copied in %s: no difference either", (language) => {
    const said = (line: string) => frenchModText(line, localData(data, language));
    for (const raw of raws as Raw[]) {
      const en = readItem(gameCopy(raw))!;
      const mine: ParsedItem = { ...en, language, mods: en.mods.map((m) => ({ ...m, lines: m.lines.map(said) })), runes: en.runes.map(said), enchants: en.enchants.map(said) };
      expect(compare(listed(raw), mine), raw.baseType).toEqual(SAME);
    }
  });
  it("real copies of one item in two languages: nothing lost nor changed", () => {
    let read = 0;
    for (const [path, text] of Object.entries(pairs)) {
      const [, , , , file] = path.split("/"), lang = /\.([\w-]+)\.txt$/.exec(file!)![1]!;
      if (lang === "en") continue;
      const en = pairs[`./fixtures/ru/pairs/${file!.replace(`.${lang}.`, ".en.")}`];
      const [a, b] = [en, text].map((x) => (x ? readItem(x) : null));
      if (!comparable(a) || !comparable(b)) continue;
      read++;
      const c = compare(a, b);
      expect(c.rows, path).toEqual([]);
      expect(c.effects.filter(([kind]) => kind !== "added"), path).toEqual([]);
      // What is only on one side is what LazyPoe2 can't name on the other, said as such.
      expect(c.effects.length, path).toBeLessThanOrEqual(c.unread.length);
    }
    expect(read).toBeGreaterThan(20);
  });
});

describe("what taking the listing changes", () => {
  const ring = (lines: string[], extra: Partial<ParsedItem> = {}): ParsedItem => ({ ...readItem("Item Class: Rings\nRarity: Rare\nTest\nGold Ring\n--------\nItem Level: 80")!, isAdvancedCopy: true, mods: lines.map((l) => ({ kind: "prefix" as const, tags: [], lines: l.split("\n") })), ...extra });
  it("gain, loss, change: always the listing minus the item", () => {
    expect(compare(ring(["25% increased Cold Damage", "Cannot be Frozen", "+50 to maximum Life"]), ring(["10(5-15)% increased Cold Damage", "Cannot be Stunned", "+80(70-90) to maximum Life"]))).toEqual({
      rows: [["total maximum Life", -30]],
      effects: [["changed", "25% increased Cold Damage", "+15%", "10%"], ["added", "Cannot be Frozen", "", ""], ["removed", "Cannot be Stunned", "", "Cannot be Stunned"]],
      unread: [],
    });
  });
  it("two modifiers of one stat are added up as the site does, a hybrid's lines each in their stat", () => {
    expect(compare(ring(["30% increased Cold Damage", "Adds 10 to 20 Cold Damage to Attacks"]), ring(["10(5-15)% increased Cold Damage\n+20(10-30) to Accuracy Rating", "20(15-25)% increased Cold Damage", "Adds 4(1-5) to 7(6-12) Cold Damage to Attacks", "Adds 6(1-8) to 13(6-14) Cold Damage to Attacks"])).effects)
      .toEqual([["removed", "+20 to Accuracy Rating", "", "+20 to Accuracy Rating"]]);
  });
  it("reduced against increased, and several numbers in a line", () => {
    expect(compare(ring(["40% reduced Duration of Bleeding on You", "Adds 10 to 20 Cold Damage to Attacks"]), ring(["30(25-35)% reduced Duration of Bleeding on You", "Adds 12(8-12) to 15(15-20) Cold Damage to Attacks"])).effects)
      .toEqual([["changed", "40% reduced Duration of Bleeding on You", "+10%", "30%"], ["changed", "Adds 10 to 20 Cold Damage to Attacks", "-2 / +5", "12 / 15"]]);
    expect(compare(ring(["10% reduced Mana Cost of Skills"]), ring(["5% increased Mana Cost of Skills"])).effects).toHaveLength(1);
  });
  it("a rune and a fractured modifier: the same stat wherever it comes from", () => {
    expect(compare(ring([], { runes: ["12% increased Cold Damage"] }), ring(["12(10-15)% increased Cold Damage"].slice(0), { mods: [{ kind: "prefix", qualifier: "Fractured", tags: [], lines: ["12(10-15)% increased Cold Damage"] }] }))).toEqual(SAME);
    expect(compare(ring([], { runes: ["Bonded: +40 to maximum Life"] }), ring([])).effects).toEqual([["added", "Bonded: +40 to maximum Life", "", ""]]);
  });
  it("Life from Strength counts on both sides", () => {
    expect(compare(ring(["+50 to maximum Life", "+10 to Strength"]), ring(["+20 to Strength"])).rows).toEqual([["total maximum Life", 30], ["total to Strength", -10]]);
  });
  it("a line LazyPoe2 can't name, in another language, is never lost", () => {
    const c = compare(ring(["Cannot be Frozen"]), ring(["Une ligne jamais vue 12"], { language: "fr" }));
    expect(c).toEqual({ rows: [], effects: [["added", "Cannot be Frozen", "", ""]], unread: ["Une ligne jamais vue 12"] });
  });
  it("quality: both at 20% while it can still be improved", () => {
    const raw = find((r) => r.extended.ev && r.properties.some((p: Raw) => p.type === 6 && p.values[0][0] === "+20%"));
    const less = structuredClone(raw), shown = (name: number) => less.properties.find((p: Raw) => p.type === name);
    shown(6).values[0][0] = "+8%";
    for (const type of [16, 17, 18]) if (shown(type)) shown(type).values[0][0] = String((Number(shown(type).values[0][0]) * 108) / 120);
    if (!raw.corrupted) for (const [, diff] of compare(listed(raw), listed(less)).rows) expect(Math.abs(diff as number)).toBeLessThanOrEqual(1);
  });
  it("other classes and rarities: no error, and nothing forgotten", () => {
    const items = [...(raws as Raw[]).map(listed), ring([]), ring(["Cannot be Frozen"], { rarity: "Unique" }), ring([], { rarity: "Normal", isAdvancedCopy: false }), ring(["+9 to Strength"], { rarity: "Magic" })];
    for (const a of items) for (const b of items) {
      const there = compare(a, b), back = compare(b, a);
      expect(there.effects.filter((e) => e[0] === "added").map((e) => e[1])).toEqual(expect.arrayContaining(back.effects.filter((e) => e[0] === "removed").map((e) => e[1])));
      expect(there.effects).toHaveLength(back.effects.length);
      const opposite = Object.fromEntries(back.rows);
      expect(there.rows).toHaveLength(back.rows.length);
      for (const [label, diff] of there.rows) expect(diff as number).toBeCloseTo(-(opposite[label!] as number), 0);
    }
  });
  it("no comparison without gear copied with its modifiers", () => {
    expect(comparable(null)).toBe(false);
    expect(comparable(ring([]))).toBe(true);
    for (const x of [{ rarity: "Currency" }, { unidentified: true }, { isAdvancedCopy: false }, { gem: { kind: "skill" as const } }]) expect(comparable(ring([], x))).toBe(false);
  });
});
