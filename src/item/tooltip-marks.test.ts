import { describe, expect, it } from "vitest";
import data from "../data/mod-data.json";
import type { MapProfile } from "../settings";
import { statKey } from "./french";
import type { ItemRules } from "./item-rules";
import { mapLines, mapModTexts } from "./map-check";
import { parseItem } from "./parser";
import type { ModData } from "./possible-mods";
import { implicitType } from "./item-rules";
import { baseOf, getReady, knownImplicits, knownLines, tooltipMarks, type ReadTooltip, type TooltipColors } from "./tooltip-marks";

const mods = data as unknown as ModData;
const COLORS: TooltipColors = { tierLabels: true, tiers: [1, 2], tierColor: "#ffc53d", good: "#00ff00", fair: "#ffaa00", low: "#ff0000" };
const PITCH = 29.6;

/** A tooltip as Windows' OCR reads it: capitals. Each modifier: its lines, and the tier beside them. */
function tooltip(base: string, list: { lines: string[]; tier: number | null }[]): ReadTooltip {
  const line = (text: string, y: number) => ({ text: text.toUpperCase(), x: 200, y: y - 9, width: 400, height: 18 });
  const lines = [line("Made Up", 28), line(base, 58), line("Item Level 82", 105)];
  const tiers: ReadTooltip["tiers"] = [];
  let y = 280;
  for (const mod of list) {
    tiers.push({ y: y + (mod.lines.length * PITCH) / 2, tier: mod.tier });
    for (const text of mod.lines) {
      lines.push(line(text, y + PITCH / 2));
      y += PITCH;
    }
  }
  return { width: 900, reads: [lines], tiers };
}
const one = (text: string, tier: number | null) => ({ lines: text.split("\n"), tier });
const found = (read: ReadTooltip) => knownLines(read, mods, undefined).map((k) => `T${k.tier} ${k.def.text}`);
const rule = (type: string, marks: object): ItemRules => ({ mode: "global", rules: [{ type, itemClass: "", ...marks }] });

describe("the game's tooltip, checked against the data", () => {
  it("knows a line whose text, range and tier agree", () => {
    const read = tooltip("Cinched Boots", [one("30% increased Movement Speed", 2), one("+118(100-119) to maximum Life", 3), one("+43(41-45)% to Cold Resistance", 1)]);
    expect(baseOf(read, mods)).toBe("Cinched Boots");
    expect(found(read)).toEqual(["T2 30% increased Movement Speed", "T3 +(100-119) to maximum Life", "T1 +(41-45)% to Cold Resistance"]);
  });

  it("leaves a line alone when one of the three disagrees", () => {
    const only = (text: string, tier: number | null) => found(tooltip("Cinched Boots", [one(text, tier)]));
    expect(only("+118(100-119) to maximum Life", 2)).toEqual([]); // another tier
    expect(only("+118(100-118) to maximum Life", 3)).toEqual([]); // another range
    expect(only("+218(100-119) to maximum Life", 3)).toEqual([]); // a roll outside of it
    expect(only("+118 to maximum Life", 3)).toEqual([]); // the range not read
    expect(only("+118(100-119) to maximum Mana", 3)).toEqual([]); // another modifier
    expect(only("+5 to Level of all Melee Skills", 1)).toEqual([]); // not on boots
    expect(only("+118(100-119) to maximum Life", null)).toEqual([]); // "I", "CoW", the cursor over it
  });

  describe("a magic item, its base inside its name", () => {
    const magic = (title: string, list: { lines: string[]; tier: number | null }[] = []) => {
      const read = tooltip("", list);
      read.reads[0] = read.reads[0]!.filter((l) => l.y > 90);
      read.reads[0]!.unshift({ text: title.toUpperCase(), x: 120, y: 19, width: 600, height: 18 });
      return { ...read, title_lines: 1 };
    };
    it("finds the base between the affixes' names", () => {
      expect(baseOf(magic("Tempered Mortuary Sword of Celebration"), mods)).toBe("Mortuary Sword");
      expect(baseOf(magic("Mortuary Sword of Celebration"), mods)).toBe("Mortuary Sword");
      expect(baseOf(magic("Tempered Mortuary Sword"), mods)).toBe("Mortuary Sword");
      // "Striking" is a prefix's name too, but no base is just "Spear".
      expect(baseOf(magic("Striking Spear of Legend"), mods)).toBe("Striking Spear");
    });
    it("lights the label of both modifiers of an amulet, and no line, when the user marked neither", () => {
      const amulet = (rarity: string, tier = 2) => tooltipMarks(magic("Zaffre Stellar Amulet of Raiding", [one("+165(165-179) to maximum Mana", 2), one(rarity, tier)]), mods, undefined, COLORS);
      expect(amulet("14(11-14)% increased Rarity of Items found")).toMatchObject({ known: 2, missed: [], lines: [], labels: [{ color: "#ffc53d" }, { color: "#ffc53d" }] });
      // The range of another tier, or cut short: no label rather than a wrong one.
      for (const text of ["14(11-15)% increased Rarity of Items found", "14(1114)% increased Rarity of Items found", "% increased Rarity of Items found"]) expect(amulet(text)).toMatchObject({ known: 1, missed: [2] });
      expect(amulet("14(11-14)% increased Rarity of Items found", 3).missed).toEqual([3]);
    });
    it("takes none when something in the name isn't known", () => {
      expect(baseOf(magic("Wobbly Mortuary Sword of Celebration"), mods)).toBeUndefined();
      expect(baseOf(magic("Mortuary Sword of Nothing at All"), mods)).toBeUndefined();
    });
    it("takes none when two different bases fit", () => {
      const twin = { ...mods, generatedAt: "twin", bases: { ...mods.bases, "Tempered Mortuary Sword": { ...mods.bases["Mortuary Sword"]!, tags: ["ring"] } } } as ModData;
      expect(baseOf(magic("Tempered Mortuary Sword of Celebration"), twin)).toBeUndefined();
      expect(baseOf(magic("Mortuary Sword of Celebration"), twin)).toBe("Mortuary Sword");
    });
    it("knows added damage by its two ranges, and says which tiers it missed", () => {
      const read = magic("Tempered Mortuary Sword of Celebration", [one("Adds 29(21-31) to 44(36-53) Physical Damage", 2), one("27(26-28)% increased Attack Speed", 1)]);
      expect(found(read)).toEqual(["T2 Adds (21-31) to (36-53) Physical Damage", "T1 (26-28)% increased Attack Speed"]);
      expect(tooltipMarks(read, mods, undefined, COLORS)).toMatchObject({ base: true, known: 2, missed: [] });
      const wrong = magic("Tempered Mortuary Sword of Celebration", [one("Adds 29(21-31) to 44(36-52) Physical Damage", 2), one("27(26-28)% increased Attack Speed", 1)]);
      expect(tooltipMarks(wrong, mods, undefined, COLORS)).toMatchObject({ known: 1, missed: [2] });
    });
  });

  it("does nothing for an item it doesn't know", () => {
    expect(found(tooltip("Winged Slippers", [one("+118(100-119) to maximum Life", 3)]))).toEqual([]);
  });

  it("takes the two lines of a hybrid together, never its life for the simple one", () => {
    const hybrid = "36(33-38)% increased Armour and Evasion\n+35(33-41) to maximum Life";
    const read = tooltip("Cryptic Helm", [one(hybrid, 2), one("+107(100-119) to maximum Life", 4)]);
    const known = knownLines(read, mods, undefined);
    expect(known.map((k) => k.def.text.split("\n").length)).toEqual([2, 1]);
    expect(known[0]!.bottom - known[0]!.top).toBeCloseTo(2 * PITCH);
    // Its first line unreadable: nothing at all.
    read.reads[0] = read.reads[0]!.filter((l) => !l.text.includes("ARMOUR"));
    expect(found(read)).toEqual(["T4 +(100-119) to maximum Life"]);
  });

  it("takes what one read missed from another", () => {
    const read = tooltip("Cinched Boots", [one("+43(41-45)% to Cold Resistance", 1)]);
    const cut = read.reads[0]!.map((l) => ({ ...l, text: l.text.replace("+43(41-45)% ", "") }));
    expect(found({ ...read, reads: [cut] })).toEqual([]);
    expect(found({ ...read, reads: [cut, read.reads[0]!] })).toHaveLength(1);
  });
});

describe("two real items of 30 December 2026, their lines as the game shows them", () => {
  const cow = (text: string) => ({ ...one(text, null), league: true });
  const marked = (base: string, list: { lines: string[]; tier: number | null; league?: boolean }[]) => {
    const read = tooltip(base, list);
    return { ...read, tiers: read.tiers.map((t, i) => ({ ...t, league: !!list[i]!.league })) };
  };
  const texts = (read: ReadTooltip) => knownLines(read, mods, undefined).map((k) => `${k.league ? "CoW " : ""}T${k.tier} ${k.text}`);
  const sandals = marked("Sekhema Sandals", [
    cow("57(56-67)% increased Energy Shield"),
    one("+120(120-139) to maximum Life", 2),
    one("30% increased Movement Speed", 2),
    cow("Immune to Chill — Unscalable Value"),
    one("+41(41-45)% to Fire Resistance", 1),
    one("+38(36-40)% to Cold Resistance", 2),
  ]);

  it("Sekhema Sandals: every line, those with the league's mark by their range alone", () => {
    expect(texts(sandals)).toEqual([
      "CoW T4 57(56-67)% increased Energy Shield",
      "T2 +120(120-139) to maximum Life",
      "T2 30% increased Movement Speed",
      "CoW T1 Immune to Chill",
      "T1 +41(41-45)% to Fire Resistance",
      "T2 +38(36-40)% to Cold Resistance",
    ]);
    const rules: ItemRules = { mode: "global", rules: [{ type: "#% increased energy shield", itemClass: "", fair: [4, 4] }, { type: "#% to fire resistance", itemClass: "", good: [1, 3] }] };
    const marks = tooltipMarks(sandals, mods, rules, COLORS);
    expect(marks.lines.map((l) => l.color)).toEqual([COLORS.fair, COLORS.good]);
    // "CoW" is no tier label: never gold. The four others are T1 and T2.
    expect(marks.labels).toHaveLength(4);
    expect(marks.missed).toEqual([]);
  });

  it("Falconer's Jacket: a modifier whose lines the game shows in another order than the data", () => {
    const jacket = marked("Falconer's Jacket", [
      one("+37(30-39) to Evasion Rating\n+11(11-12) to maximum Energy Shield\n34(33-38)% increased Evasion and Energy Shield", 2),
      one("+145(142-161) to Evasion Rating\n+43(43-48) to maximum Energy Shield", 1),
      one("94(92-100)% increased Evasion and Energy Shield", 2),
      cow("31.1(29.1-33) Life Regeneration per second"),
      one("+40(36-40)% to Lightning Resistance", 2),
      one("+16(16-19)% to Chaos Resistance", 3),
    ]);
    expect(knownLines(jacket, mods, undefined).map((k) => [k.league ?? false, k.tier, k.text.split("\n").length])).toEqual([[false, 2, 3], [false, 1, 2], [false, 2, 1], [true, 2, 1], [false, 2, 1], [false, 3, 1]]);
  });

  it("the three T1 resistances, at every value of their range and none beside it", () => {
    for (const element of ["Fire", "Cold", "Lightning"]) {
      const at = (value: number) => found(tooltip("Sekhema Sandals", [one(`+${value}(41-45)% to ${element} Resistance`, 1)]));
      for (const value of [41, 42, 43, 44, 45]) expect(at(value)).toEqual([`T1 +(41-45)% to ${element} Resistance`]);
      expect([...at(40), ...at(46)]).toEqual([]);
    }
  });

  it("a league's mark: nothing when the range, the text or the mark itself is in doubt", () => {
    const only = (text: string, base = "Sekhema Sandals", league = true) => texts(marked(base, [{ ...one(text, null), league }])).length;
    expect(only("57(56-67)% increased Energy Shield")).toBe(1);
    expect(only("57(56-66)% increased Energy Shield")).toBe(0); // no tier has this range
    expect(only("77(56-67)% increased Energy Shield")).toBe(0); // out of it
    expect(only("57% increased Energy Shield")).toBe(0); // not read
    expect(only("57(56-67)% increased Energy Shield", "Iron Ring")).toBe(0); // not on this base
    expect(only("57(56-67)% increased Energy Shield", "Sekhema Sandals", false)).toBe(0); // "I", or the cursor
  });

  it("a league's mark: nothing when two modifiers or two tiers have the same text and range", () => {
    const own = mods.mods.find((m) => m.text === "(56-67)% increased Energy Shield")!;
    const twin = { ...mods, generatedAt: "league twin", mods: [...mods.mods, { ...own, id: "twin", type: "Twin" }] } as ModData;
    expect(knownLines(sandals, twin, undefined).map((k) => k.text)).not.toContain("57(56-67)% increased Energy Shield");
    // A Reforging modifier never has a tier beside it.
    expect(texts(marked("Sekhema Sandals", [one("Immune to Chill", 1)]))).toEqual([]);
  });

  it("a league's mark is never taken for an implicit, nor an implicit for one", () => {
    const line = "+29(20-30) to Spirit";
    const mantle = (league: boolean) => marked("Conjurer Mantle", [{ ...one(line, null), league }, one("+128(120-139) to maximum Life", 6)]);
    expect(knownImplicits(mantle(false), mods, undefined).map((k) => k.text)).toEqual([line]);
    expect(knownImplicits(mantle(true), mods, undefined)).toEqual([]);
    expect(texts(mantle(false)).some((t) => t.startsWith("CoW"))).toBe(false);
  });
});

describe("a base's own implicit", () => {
  const spirit = (line = "+29(20-30) to Spirit", tier: number | null = null) => tooltip("Conjurer Mantle", [one(line, tier), one("+128(120-139) to maximum Life", 6)]);
  const texts = (read: ReadTooltip) => knownImplicits(read, mods, undefined).map((k) => k.text);
  const byValue = rule(implicitType("# to spirit"), { values: { good: { from: 28 }, fair: { from: 25 }, low: { to: 24 } } });
  const colour = (read: ReadTooltip, rules = byValue) => tooltipMarks(read, mods, rules, COLORS).lines.map((l) => l.color);

  it("takes the colour of its value, and its label never turns gold", () => {
    expect(texts(spirit())).toEqual(["+29(20-30) to Spirit"]);
    expect(colour(spirit())).toEqual(["#00ff00"]);
    expect(colour(spirit("+26(20-30) to Spirit"))).toEqual(["#ffaa00"]);
    expect(colour(spirit("+20(20-30) to Spirit"))).toEqual(["#ff0000"]);
    const marks = tooltipMarks(spirit(), mods, byValue, { ...COLORS, tiers: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] });
    expect(marks.lines).toEqual([{ top: expect.closeTo(280), bottom: expect.closeTo(280 + PITCH), color: "#00ff00" }]);
    expect(marks.labels.every((l) => l.y > 280 + PITCH)).toBe(true);
    expect(marks).toMatchObject({ missed: tooltipMarks(spirit(), mods, undefined, COLORS).missed });
  });

  it("no colour without a rule of its own: not an affix's of the same text", () => {
    expect(colour(spirit(), rule("# to spirit", { good: [1, 10] }))).toEqual([]);
    expect(tooltipMarks(spirit(), mods, undefined, COLORS).lines).toEqual([]);
  });

  it("no colour when the text, the range, the value or the base disagrees", () => {
    expect(texts(spirit("+29(20-31) to Spirit"))).toEqual([]);
    expect(texts(spirit("+39(20-30) to Spirit"))).toEqual([]); // outside of its range
    expect(texts(spirit("+29 to Spirit"))).toEqual([]); // the range not read
    expect(texts(spirit("+29(20-30) to Strength"))).toEqual([]);
    expect(texts(spirit("+29(20-30) to Spirit", 2))).toEqual([]); // a tier: a modifier
    expect(texts(tooltip("Cinched Boots", [one("+29(20-30) to Spirit", null)]))).toEqual([]); // no implicit
    // Under a modifier: not an implicit's place.
    expect(texts(tooltip("Conjurer Mantle", [one("+128(120-139) to maximum Life", 6), one("+29(20-30) to Spirit", null)]))).toEqual([]);
  });

  it("two reads must agree on the value, which decides the colour", () => {
    const [a, b, c] = [29, 29, 23].map((n) => spirit(`+${n}(20-30) to Spirit`).reads[0]!);
    const lost = a!.filter((l) => !l.text.includes("SPIRIT"));
    const read = (...reads: ReadTooltip["reads"]) => texts({ ...spirit(), reads });
    expect(read(a!, b!, lost)).toEqual(["+29(20-30) to Spirit"]);
    expect(read(a!, b!, c!)).toEqual([]);
    expect(read(a!, lost, lost)).toEqual([]);
  });

  it("knows one without a range, and gives it its one colour", () => {
    const ring = tooltip("Iron Ring", [one("Adds 1 to 4 Physical Damage to Attacks", null)]);
    expect(colour(ring, rule(implicitType("adds # to # physical damage to attacks"), { values: { good: {} } }))).toEqual(["#00ff00"]);
  });

  it("a modifier with the very same text, its tier under the cursor, isn't taken for it", () => {
    // The same text can be a modifier of this amulet: only the gap under the implicits tells.
    const amulet = (gap: number) => {
      const read = tooltip("Stellar Amulet", [one("+6(5-7) to all Attributes", null), one("+43(41-45)% to Cold Resistance", 1)]);
      read.tiers[1]!.y += gap;
      for (const l of read.reads[0]!) if (l.text.includes("COLD")) l.y += gap;
      return texts(read);
    };
    expect(amulet(12)).toEqual(["+6(5-7) to all Attributes"]);
    expect(amulet(0)).toEqual([]);
  });
});

describe("colours", () => {
  const read = tooltip("Cinched Boots", [one("+18(15-20)% to Fire Resistance", null), one("30% increased Movement Speed", 2), one("+118(100-119) to maximum Life", 3), one("+43(41-45)% to Cold Resistance", 1)]);
  const at = (i: number) => 280 + i * PITCH;

  it("a line by the user's mark, a label by its tier, each on its own", () => {
    const marks = tooltipMarks(read, mods, rule("# to maximum life", { good: [1, 3] }), COLORS);
    expect(marks.lines).toEqual([{ top: expect.closeTo(at(2)), bottom: expect.closeTo(at(3)), color: "#00ff00" }]);
    // T2 and T1, neither marked; not T3, nor the implicit.
    expect(marks.labels.map((l) => l.color)).toEqual(["#ffc53d", "#ffc53d"]);
    expect(marks.labels.map((l) => l.y)).toEqual([expect.closeTo(at(1.5)), expect.closeTo(at(3.5))]);
  });

  it("no mark for this tier, no colour", () => {
    expect(tooltipMarks(read, mods, rule("# to maximum life", { good: [1, 2] }), COLORS).lines).toEqual([]);
    expect(tooltipMarks(read, mods, undefined, COLORS).lines).toEqual([]);
  });

  it("follows the options: other tiers, or none", () => {
    expect(tooltipMarks(read, mods, undefined, { ...COLORS, tiers: [3] }).labels).toHaveLength(1);
    expect(tooltipMarks(read, mods, undefined, { ...COLORS, tiers: [] }).labels).toEqual([]);
    expect(tooltipMarks(read, mods, undefined, { ...COLORS, tierLabels: false }).labels).toEqual([]);
  });

  it("a doubtful line gets no gold label either", () => {
    expect(tooltipMarks(tooltip("Cinched Boots", [one("+43(41-46)% to Cold Resistance", 1)]), mods, undefined, COLORS).labels).toEqual([]);
  });
});

describe("waystones and tablets, by the map check's marks", () => {
  const profile = (marks: Partial<MapProfile>): MapProfile => ({ name: "A", brick: [], danger: [], wanted: [], ...marks });
  /** The colour of each line, by its place from the top, in lines. */
  const colours = (read: ReadTooltip, marks: Partial<MapProfile> | undefined) =>
    tooltipMarks(read, mods, undefined, COLORS, marks && profile(marks)).lines.map((l) => [Math.round((l.top - 280) / PITCH), Math.round((l.bottom - l.top) / PITCH), l.color]);
  const magic = (title: string, list: { lines: string[]; tier: number | null }[]) => {
    const read = tooltip("", list);
    read.reads[0] = [{ text: title.toUpperCase(), x: 120, y: 19, width: 600, height: 18 }, ...read.reads[0]!.filter((l) => l.y > 90)];
    return { ...read, title_lines: 1 };
  };
  const [BRICK, DANGER, WANTED] = [COLORS.low, COLORS.fair, COLORS.good];

  const waystone = (base = "Waystone (Tier 15)") =>
    tooltip(base, [
      one("Monsters Break Armour equal to 28(25-30)% of Physical Damage dealt", 1),
      one("Monsters have 214(200-240)% increased Critical Hit Chance\nMonsters have +22(21-25)% Critical Damage Bonus", 1),
      one("Monster have 107(100-119)% increased Elemental Ailment Application", 1),
      one("-7(-8--6)% maximum Player Resistances", 1),
      one("Area has patches of Shocked Ground — Unscalable Value", 1),
    ]);
  const RESISTANCES = "#% maximum player resistances";

  it("a waystone's marked line only, and its tier labels stay as they are", () => {
    const marks = tooltipMarks(waystone(), mods, undefined, COLORS, profile({ danger: [RESISTANCES, "players are periodically cursed with temporal chains"] }));
    expect(marks).toMatchObject({ base: true, known: 5, missed: [], labels: [] });
    expect(marks.lines).toEqual([{ top: expect.closeTo(280 + 4 * PITCH), bottom: expect.closeTo(280 + 5 * PITCH), color: DANGER }]);
  });

  it("each mark has its colour, a line without numbers too", () => {
    const marks = { brick: ["area has patches of shocked ground"], danger: [RESISTANCES], wanted: ["monsters break armour equal to #% of physical damage dealt"] };
    expect(colours(waystone(), marks)).toEqual([[0, 1, WANTED], [4, 1, DANGER], [5, 1, BRICK]]);
  });

  it("a modifier of two lines has a mark for each", () => {
    const [chance, bonus] = ["monsters have #% increased critical hit chance", "monsters have #% critical damage bonus"];
    expect(colours(waystone(), { danger: [bonus] })).toEqual([[2, 1, DANGER]]);
    expect(colours(waystone(), { danger: [bonus], wanted: [chance] })).toEqual([[1, 1, WANTED], [2, 1, DANGER]]);
    expect(colours(waystone(), { danger: [bonus, chance] })).toEqual([[1, 2, DANGER]]);
  });

  it("its two lines in the other order, as the game shows some: each keeps its own mark", () => {
    const read = tooltip("Waystone (Tier 15)", [one("Monsters have 78(70-79)% increased Ailment Threshold\nMonsters have 60(60-69)% increased Stun Threshold", 1)]);
    expect(colours(read, { danger: ["monsters have #% increased ailment threshold"] })).toEqual([[0, 1, DANGER]]);
    expect(colours(read, { danger: ["monsters have #% increased stun threshold"] })).toEqual([[1, 1, DANGER]]);
  });

  it("nothing with the map check off, whatever the item check's rules", () => {
    expect(colours(waystone(), undefined)).toEqual([]);
    expect(tooltipMarks(waystone(), mods, rule(RESISTANCES, { good: [1] }), COLORS, profile({})).lines).toEqual([]);
  });

  it("nothing when the text, the range or the waystone's own tier disagrees", () => {
    const only = (text: string, tier: number | null = 1, base = "Waystone (Tier 15)") => colours(tooltip(base, [one(text, tier)]), { danger: [RESISTANCES, "area has patches of shocked ground"] }).length;
    expect(only("-7(-8--6)% maximum Player Resistances")).toBe(1);
    expect(only("-7% maximum Player Resistances")).toBe(0); // the range not read
    expect(only("-7(-8--5)% maximum Player Resistances")).toBe(0);
    expect(only("-9(-8--6)% maximum Player Resistances")).toBe(0);
    expect(only("-7(-8--6)% maximum Player Resistances", null)).toBe(0);
    expect(only("-7(-8--6)% maximum Player Resistances", 7)).toBe(0);
    expect(only("-7(-8--6)% maximum Player Resistances", 1, "Waystone (Tier 16)")).toBe(0); // another waystone's range
    expect(only("-7(-8--6)% maximum Player Resistances", 1, "Waystone")).toBe(0); // its number not read
    expect(only("-3(-4--3)% maximum Player Resistances", 4, "Waystone (Tier 1)")).toBe(1);
    expect(only("Area has patches of Shocked Ground")).toBe(1);
    expect(only("Area has patches of Chilled Ground — Unscalable Value")).toBe(0); // not marked
    expect(only("Area has patches of Shocked Ground — Something Else")).toBe(0);
  });

  it("the waystone's number: reads that disagree give none", () => {
    const [a, b] = [waystone(), waystone("Waystone (Tier 16)")];
    expect(baseOf(a, mods)).toBe("Waystone (Tier 15)");
    expect(baseOf({ ...a, reads: [a.reads[0]!, b.reads[0]!] }, mods)).toBeUndefined();
    expect(baseOf(magic("Penetrating Waystone (Tier 15) of Exposure", []), mods)).toBe("Waystone (Tier 15)");
    expect(baseOf(magic("Waystone (Tier 9) of Exposure", []), mods)).toBe("Waystone (Tier 9)");
  });

  it("a tablet's lines: the user's marks, as the map check saves them", () => {
    // As saved in the profile from the overlay.
    const marks = { wanted: ["empowers the map boss of a map", "map bosses have # additional modifier", "breaches in map have #% increased pack size"] };
    const breach = magic("Collector's Breach Tablet of the Horde", [
      { lines: ["Adds an Otherworldy Breach to a Map", "10 uses remaining"], tier: null },
      one("11(8-12)% increased Rarity of Items found in Map", 1),
      one("Breaches in Map have 12(5-15)% increased Pack Size", 1),
    ]);
    expect(baseOf(breach, mods)).toBe("Breach Tablet");
    expect(colours(breach, marks)).toEqual([[3, 1, WANTED]]);
    expect(tooltipMarks(breach, mods, undefined, COLORS, profile(marks))).toMatchObject({ known: 2, labels: [] });
    for (const uses of ["10 uses remaining", "3 uses remaining", "1 use remaining"]) {
      const overseer = tooltip("Overseer Tablet", [{ lines: ["Empowers the Map Boss of a Map", uses], tier: null }, one("Map Bosses grant 55(40-80)% increased Experience", 1)]);
      expect(colours(overseer, marks)).toEqual([[0, 1, WANTED]]);
    }
    // Never more than a new tablet has.
    expect(knownImplicits(tooltip("Overseer Tablet", [{ lines: ["Empowers the Map Boss of a Map", "70 uses remaining"], tier: null }, one("Map Bosses grant 55(40-80)% increased Experience", 1)]), mods, undefined)).toEqual([]);
  });

  it("a tablet's line that rolled 1 is written another way: the same mark as in the map check", () => {
    const tablet = (text: string) => tooltip("Overseer Tablet", [one(text, 1)]);
    expect(colours(tablet("Map contains an additional Shrine"), { wanted: ["map contains an additional shrine"] })).toEqual([[0, 1, WANTED]]);
    expect(colours(tablet("Map contains 2(1-2) additional Shrines"), { wanted: ["map contains # additional shrines"] })).toEqual([[0, 1, WANTED]]);
    expect(colours(tablet("Map contains 2(1-2) additional Shrines"), { wanted: ["map contains an additional shrine"] })).toEqual([]);
    expect(colours(tablet("Map contains an additional Shrine"), { wanted: ["map contains an additional essence", "map contains an additional strongbox"] })).toEqual([]);
  });

  /** A modifier as the game shows it, with a roll in its range. */
  const shown = (text: string) => text.replace(/([+-]?)\((\d+(?:\.\d+)?)-(\d+(?:\.\d+)?)\)/g, (_, sign: string, a: string, b: string) => (sign === "-" ? `-${a}(-${a}--${b})` : `${sign}${a}(${a}-${b})`));

  it("every modifier of every waystone and tablet: known, and only its own lines take the mark set in the options", () => {
    const listed = new Set(mapModTexts(mods).map((m) => m.key));
    for (const [name, base] of Object.entries(mods.bases)) {
      if (!["area", "tablet"].includes(base.domain) || !/Tier (?:1|6|15|16)\)|Tablet/.test(name)) continue;
      const own = mods.mods.filter((m) => m.domain === base.domain && m.spawn.find(([tag]) => base.tags.includes(tag))?.[1]);
      expect(own.length).toBeGreaterThan(20);
      // One tier each: the reason why the labels don't turn gold.
      expect(new Set(own.map((m) => m.type)).size).toBe(own.length);
      // All of them on one tooltip, line after line marked in turn as the options do.
      const read = tooltip(name, own.map((m) => one(shown(m.text), 1)));
      const lines = own.flatMap((m) => m.text.split("\n"));
      const keys = lines.map(statKey);
      expect(keys.filter((k) => !listed.has(k))).toEqual([]);
      expect(tooltipMarks(read, mods, undefined, COLORS)).toMatchObject({ known: own.length, missed: [] });
      const part = (n: number) => keys.filter((_, i) => i % 4 === n);
      const colour = [BRICK, DANGER, WANTED];
      expect(colours(read, { brick: part(0), danger: part(1), wanted: part(2) }), name).toEqual(keys.flatMap((_, i) => (i % 4 < 3 ? [[i, 1, colour[i % 4]]] : [])));
      // Every other mark there is: none of these lines.
      expect(colours(read, { danger: [...listed].filter((k) => !keys.includes(k)) }), name).toEqual([]);
    }
  });

  it("the same key as the map check gives the copied item", () => {
    const text = "Item Class: Waystones\nRarity: Rare\nGodless Navigation\nWaystone (Tier 15)\n--------\nItem Level: 79\n--------\n{ Suffix Modifier \"of Exposure\" (Tier: 1) }\n-7(-8--6)% maximum Player Resistances\n{ Suffix Modifier \"of Shocking\" (Tier: 1) }\nArea has patches of Shocked Ground — Unscalable Value";
    const keys = mapLines(parseItem(text)!, profile({})).map((l) => l.key);
    expect(keys).toEqual([RESISTANCES, "area has patches of shocked ground"]);
    expect(colours(waystone(), { brick: keys })).toHaveLength(2);
  });
});

describe("ready for the first press", () => {
  it("ends, and changes nothing in what is recognised", () => {
    const read: ReadTooltip = {
      width: 900,
      title_lines: 2,
      reads: [[{ text: "SOLAR AMULET", x: 300, y: 50, width: 200, height: 20 }, { text: "+12(10-15) TO SPIRIT", x: 300, y: 190, width: 200, height: 20 }]],
      tiers: [{ y: 200, tier: null }],
    };
    const before = JSON.stringify([tooltipMarks(read, mods, undefined, COLORS), knownImplicits(read, mods, undefined)]);
    expect([...getReady(mods, undefined, COLORS)].length).toBeGreaterThan(50);
    expect(JSON.stringify([tooltipMarks(read, mods, undefined, COLORS), knownImplicits(read, mods, undefined)])).toBe(before);
    expect(knownImplicits(read, mods, undefined)).toHaveLength(1);
  });
});
