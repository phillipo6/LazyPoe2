import { describe, expect, it } from "vitest";
import modData from "../data/mod-data.json";
import { parseItem } from "./parser";
import type { ModData } from "./possible-mods";
import { DEFAULT_TRADE_OPTIONS, presetPicks, tickedTiers, tradeQuery, tradeRows, tradeSearch, tradeUrl, type AlwaysTick, type TradeOptions, type TradeRow } from "./trade";

/** These tests were written for 90 % and "by total": kept here, whatever the install defaults are. */
const OPTIONS = { ...DEFAULT_TRADE_OPTIONS, minPercent: 90, totals: "total" as const };
import magicCoin from "./fixtures/magic-coin.txt?raw";
import uniqueBelt from "./fixtures/unique-belt.txt?raw";
import uniqueBody from "./fixtures/unique-body.txt?raw";
import uniqueHelmet from "./fixtures/unique-helmet.txt?raw";
import rareGloves from "./fixtures/rare-gloves.txt?raw";
import rareBoots from "./fixtures/rare-boots.txt?raw";
import rareCrossbow from "./fixtures/rare-crossbow.txt?raw";

const data = modData as unknown as ModData;
type Query = { query: Record<string, any> };

describe("tradeRows", () => {
  const gloves = parseItem(rareGloves)!;
  const found = tradeRows(gloves, data);
  const row = (key: string) => found.rows.find((r) => r.key === key)!;
  const byLabel = (label: string) => found.rows.find((r) => r.label.startsWith(label))!;

  it("searches attack speed and accuracy on gloves as global stats, the defences as local", () => {
    const text = rareGloves
      .replace("+24(21-25)% to Fire Resistance", "+24(21-25)% to Fire Resistance\n8% increased Attack Speed\n+120 to Accuracy Rating");
    const rows = tradeRows(parseItem(text)!, data).rows;
    const id = (label: string) => rows.find((r) => r.label.startsWith(label))?.target;
    expect(id("8% increased Attack Speed")).toEqual({ kind: "stat", id: "explicit.stat_681332047" });
    expect(id("+120 to Accuracy Rating")).toEqual({ kind: "stat", id: "explicit.stat_803737631" });
    expect(id("+72(65-78) to Evasion Rating")).toEqual({ kind: "stat", id: "explicit.stat_53045048" });
  });

  it("searches a rune's local stats with the local id, its other stats with the global one", () => {
    const gloveRunes = rareGloves.replace("+18% to Lightning Resistance (rune)", "+30 to Evasion Rating (rune)\n+50 to Accuracy Rating (rune)");
    const gRows = tradeRows(parseItem(gloveRunes)!, data).rows;
    const g = (label: string) => gRows.find((r) => r.label.startsWith(label))?.target;
    expect(g("+30 to Evasion Rating")).toEqual({ kind: "stat", id: "rune.stat_53045048" });
    expect(g("+50 to Accuracy Rating")).toEqual({ kind: "stat", id: "rune.stat_803737631" });
    const bowRunes = rareCrossbow.replace(/Item Level: 77\r?\n--------/, "Item Level: 77\n--------\n+50 to Accuracy Rating (rune)\n--------");
    const bRows = tradeRows(parseItem(bowRunes)!, data).rows;
    expect(bRows.find((r) => r.label.startsWith("+50 to Accuracy Rating"))?.target).toEqual({ kind: "stat", id: "rune.stat_691932474" });
  });

  it("searches a shield's block and armour as local stats", () => {
    const shield = [
      "Item Class: Shields", "Rarity: Rare", "Grim Wall", "Splintered Tower Shield", "--------",
      "Block chance: 26%", "Armour: 120 (augmented)", "--------", "Item Level: 70", "--------",
      "{ Prefix Modifier \"Reinforced\" (Tier: 3) — Defences, Armour }", "40% increased Armour",
      "{ Suffix Modifier \"of the Wall\" (Tier: 2) — Block }", "20% increased Block chance",
    ].join("\n");
    const rows = tradeRows(parseItem(shield)!, data).rows;
    const id = (label: string) => rows.find((r) => r.label.startsWith(label))?.target;
    expect(id("20% increased Block chance")).toEqual({ kind: "stat", id: "explicit.stat_2481353198" });
    expect(id("40% increased Armour")).toEqual({ kind: "stat", id: "explicit.stat_1062208444" });
  });

  it("searches items needing at most the item's level when asked", () => {
    const bow = parseItem(rareCrossbow)!;
    expect(bow.requiredLevel).toBe(75);
    const found = tradeRows(bow, data);
    const picks = presetPicks(found, "similar", OPTIONS);
    const filters = (q: object) => (q as Query).query.filters;
    expect(filters(tradeQuery(found, picks, OPTIONS, bow)).req_filters).toBeUndefined();
    expect(filters(tradeQuery(found, picks, { ...OPTIONS, maxRequiredLevel: 68 }, bow)).req_filters).toEqual({ filters: { lvl: { max: 68 } } });
    expect(parseItem(rareGloves.replace("Requires: Level 61, 42 Dex, 42 Int", "Requirements:\nLevel: 61\nDex: 42"))!.requiredLevel).toBe(61);
  });

  it("searches defences on a weapon as global stats", () => {
    const text = rareCrossbow.replace("Leeches 5.49(5-5.9)% of Physical Damage as Mana", "Leeches 5.49(5-5.9)% of Physical Damage as Mana\n+40 to Armour\n+20 to maximum Energy Shield");
    const rows = tradeRows(parseItem(text)!, data).rows;
    const id = (label: string) => rows.find((r) => r.label.startsWith(label))?.target;
    expect(id("+40 to Armour")).toEqual({ kind: "stat", id: "explicit.stat_809229260" });
    expect(id("+20 to maximum Energy Shield")).toEqual({ kind: "stat", id: "explicit.stat_3489782002" });
  });

  it("knows every modifier line of the gloves", () => {
    expect(found.unknown).toEqual([]);
    expect(found.category).toBe("armour.gloves");
  });

  it("gives the defences (as the trade site counts them) and the modifiers counted in them", () => {
    expect(gloves.defences).toEqual({ evasion: 402, energyShield: 127 });
    const ev = row("d-ev");
    expect(ev.value).toBe(402); // already 20% quality
    expect(ev.target).toEqual({ kind: "equipment", id: "ev" });
    // 37% + 88% increased Evasion and Energy Shield are one row, counted in both defences.
    const both = byLabel("37(33-38)% increased Evasion and Energy Shield");
    expect(both.value).toBe(125);
    expect(both.partOf).toEqual(["d-ev", "d-es"]);
    expect(byLabel("+72(65-78) to Evasion Rating").partOf).toEqual(["d-ev"]);
  });

  it("counts a defence at 20% quality with quality as its own multiplier, as the trade site does", () => {
    // Seen on the trade site: 422 Evasion at 12% quality with 45% increased Evasion is indexed as 452.
    const at12 = parseItem(rareGloves.replace(/\r/g, "").replace("Quality: +20% (augmented)", "Quality: +12% (augmented)"))!;
    const ev = tradeRows(at12, data).rows.find((r) => r.key === "d-ev")!;
    expect(ev.value).toBe(Math.round((402 * 120) / 112));
    expect(ev.note).toBe("Q20");
  });

  it("adds up life and resistances like the trade site", () => {
    const life = row("t-pseudo.pseudo_total_life");
    expect(life.value).toBe(36);
    expect(life.label).toBe("total maximum Life");
    // Fire (24) and the socketed Lightning rune (18): one elemental total, as the trade site adds them.
    expect(row("t-pseudo.pseudo_total_elemental_resistance").value).toBe(42);
  });

  it("counts 2 Mana per Intelligence in the total Mana, like the trade site", () => {
    // Seen on the trade site: +31 Mana and +10 Intelligence make a total Mana of 51.
    const boots = tradeRows(parseItem(rareBoots)!, data).rows;
    expect(boots.find((r) => r.key === "t-pseudo.pseudo_total_mana")!.value).toBe(77 + 2 * 29);
    expect(boots.find((r) => r.key === "t-pseudo.pseudo_total_life")!.value).toBe(108);
  });

  it("reads the tier's roll range", () => {
    expect(byLabel("+36(33-41) to maximum Life").range).toEqual([33, 41]);
  });
});

describe("presets", () => {
  const gloves = parseItem(rareGloves)!;
  const found = tradeRows(gloves, data);
  const checked = (picks: ReturnType<typeof presetPicks>) => found.rows.filter((r) => picks[r.key].checked).map((r) => r.label);

  it("similar: ticks the T1-T2 modifiers, through their totals and defences", () => {
    const picks = presetPicks(found, "similar", OPTIONS);
    expect(checked(picks).sort()).toEqual(
      ["Energy Shield", "Evasion Rating", "total maximum Life", "12(11-14)% increased Rarity of Items found"].sort(),
    );
    expect(picks["d-ev"].min).toBe(361); // 90% of 402
    expect(picks["t-pseudo.pseudo_total_life"].min).toBe(32);
  });

  it("falls back to the item's best tiers when none is good enough", () => {
    const rows = [5, 4, 9, 4].map((tier, i) => ({ key: `k${i}`, group: "prefix", tier }) as TradeRow);
    expect([...tickedTiers(rows, { ...OPTIONS, tickTier: 2, bestTiers: 2 })].sort()).toEqual([4, 5]);
    expect([...tickedTiers(rows, { ...OPTIONS, tickTier: 4 })]).toEqual([4]);
    // T5–T9 only: the T4 modifiers aren't ticked.
    expect([...tickedTiers(rows, { ...OPTIONS, tickTierMin: 5, tickTier: 9 })].sort()).toEqual([5, 9]);
    expect([...tickedTiers(rows, { ...OPTIONS, bestTiers: 3 })].sort()).toEqual([4, 5, 9]);
  });

  it("ticks the modifiers instead of their totals, or both, when asked", () => {
    const life = "t-pseudo.pseudo_total_life";
    const lifeMod = found.rows.find((r) => r.label.startsWith("+36(33-41) to maximum Life"))!.key;
    const mods = presetPicks(found, "similar", { ...OPTIONS, totals: "mods" });
    expect([mods[life].checked, mods[lifeMod].checked]).toEqual([false, true]);
    const both = presetPicks(found, "similar", { ...OPTIONS, totals: "both" });
    expect([both[life].checked, both[lifeMod].checked]).toEqual([true, true]);
    // Defences too: "+72 to Evasion Rating" (T1) with Evasion Rating, or alone.
    const evasion = found.rows.find((r) => r.label.startsWith("+72(65-78) to Evasion Rating"))!.key;
    expect([both["d-ev"].checked, both[evasion].checked]).toEqual([true, true]);
    expect([mods["d-ev"].checked, mods[evasion].checked]).toEqual([false, true]);
    expect(presetPicks(found, "similar", OPTIONS)[evasion].checked).toBe(false);
  });

  it("exact ticks everything at its value; base only ticks nothing", () => {
    const exact = presetPicks(found, "exact", OPTIONS);
    expect(exact["t-pseudo.pseudo_total_elemental_resistance"]).toEqual({ checked: true, min: 42 });
    expect(checked(presetPicks(found, "base", OPTIONS))).toEqual([]);
  });
});

describe("unique", () => {
  it("ticks the lines whose value was rolled", () => {
    const found = tradeRows(parseItem(uniqueHelmet)!, data);
    // The lines alone (totals and defences: the belt test).
    const picks = presetPicks(found, "similar", { ...OPTIONS, totals: "mods" });
    const ticked = found.rows.filter((r) => picks[r.key].checked).map((r) => r.label);
    expect(ticked).toEqual([
      "295(200-300)% increased Armour",
      "30(30-40)% increased Critical Hit Chance",
      "+15(10-20) to all Attributes",
    ]);
    expect(presetPicks(found, "base", OPTIONS)[found.rows[0].key].checked).toBe(false);
  });
});

describe("unique with runes and a granted skill", () => {
  const found = tradeRows(parseItem(uniqueBody)!, data);
  const row = (start: string) => found.rows.find((r) => r.label.startsWith(start))!;
  const ticked = (o: Partial<TradeOptions>) => {
    const picks = presetPicks(found, "similar", { ...OPTIONS, totals: "mods", ...o });
    return found.rows.filter((r) => picks[r.key].checked).map((r) => r.label);
  };

  it("shows the runes and the skill, with their own trade ids", () => {
    expect(row("+75 to maximum Life")).toMatchObject({ group: "rune", target: { id: "rune.stat_3299347043" }, value: 75 });
    expect(row("+18% to Lightning Resistance").group).toBe("rune");
    expect(row("Grants Skill")).toMatchObject({ group: "skill", target: { id: "skill.withering_presence" }, value: 17 });
  });

  it("knows the unique's fixed lines (\"— Unscalable Value\"), searched as present", () => {
    expect(found.unknown).toEqual([]);
    expect(row("Curses you inflict can affect Hexproof Enemies")).toMatchObject({ group: "unique", target: { id: "explicit.stat_1367119630" }, flag: true });
    expect(row("Withered you inflict has infinite Duration").target.id).toBe("explicit.stat_1354656031");
    // Fixed: not ticked by "rolled", ticked by "all".
    expect(ticked({})).not.toContain("Curses you inflict have infinite Duration — Unscalable Value");
    expect(ticked({ uniqueTicks: "all" })).toContain("Curses you inflict have infinite Duration — Unscalable Value");
  });

  it("ticks the rolled lines, all of them, or none, as the options say", () => {
    const rolled = ["181(150-200)% increased Evasion and Energy Shield", "+24(23-29)% to Chaos Resistance"];
    expect(ticked({})).toEqual(rolled);
    expect(ticked({ uniqueTicks: "none" })).toEqual([]);
    // "All": every modifier line the trade site knows, never the runes or the skill.
    expect(ticked({ uniqueTicks: "all" })).toEqual(expect.arrayContaining(rolled));
    expect(ticked({ uniqueTicks: "all" }).some((l) => l.includes("(rune)") || l.startsWith("+75") || l.startsWith("Grants"))).toBe(false);
  });

  it("ticks the defences and totals of the rolled lines, as on other items", () => {
    expect(ticked({ totals: "both" })).toEqual(expect.arrayContaining(["Evasion Rating", "Energy Shield", "total to Chaos Resistance"]));
    expect(ticked({ totals: "both" })).not.toContain("total maximum Life");
  });
});

describe("always ticked rows", () => {
  it("ticks the chosen DPS rows whatever the tiers, never with Base only", () => {
    const found = tradeRows(parseItem(uniqueBody)!, data);
    const ticked = (alwaysTick: AlwaysTick[], preset: "similar" | "base" = "similar") => {
      const picks = presetPicks(found, preset, { ...OPTIONS, totals: "mods", uniqueTicks: "none", alwaysTick });
      return found.rows.filter((r) => picks[r.key].checked).map((r) => r.label);
    };
    expect(ticked([])).toEqual([]);
    expect(ticked(["defences"])).toEqual(["Evasion Rating", "Energy Shield"]);
    expect(ticked(["resistances"])).toEqual(expect.arrayContaining(["total to Chaos Resistance"]));
    expect(ticked(["resistances"])).not.toContain("total maximum Life");
    expect(ticked(["life"])).toEqual(["total maximum Life"]);
    expect(ticked(["defences"], "base")).toEqual([]);
    // "All" / "None" override every other setting, never Base only.
    const start = (startTicks: "all" | "none", preset: "similar" | "base" = "similar") => {
      const picks = presetPicks(found, preset, { ...OPTIONS, alwaysTick: ["defences"], startTicks });
      return found.rows.filter((r) => picks[r.key].checked).length;
    };
    expect(start("all")).toBe(found.rows.length);
    expect(start("none")).toBe(0);
    expect(start("all", "base")).toBe(0);
  });
});

describe("a base RePoE doesn't know yet", () => {
  it("is found in the name with the trade site's bases (Prospero's Coin)", () => {
    const found = tradeRows(parseItem(magicCoin)!, data);
    expect(found.base).toBe("Prospero's Coin");
  });
});

describe("unique belt (Zerphi's Genesis)", () => {
  it("ticks every rolled line, implicits included, and knows the unique-only stats", () => {
    const found = tradeRows(parseItem(uniqueBelt)!, data);
    expect(found.unknown).toEqual([]);
    const ticked = (totals: "total" | "mods" | "both") => {
      const picks = presetPicks(found, "similar", { ...OPTIONS, totals });
      return found.rows.filter((r) => picks[r.key].checked).map((r) => r.label);
    };
    // "Both": the total of the rolled Strength too.
    expect(ticked("both")).toContain("total to Strength");
    expect(ticked("mods")).not.toContain("total to Strength");
    const attributes = presetPicks(found, "similar", { ...OPTIONS, totals: "mods", uniqueTicks: "none", alwaysTick: ["attributes"] });
    expect(found.rows.filter((r) => attributes[r.key].checked).map((r) => r.label)).toEqual(["total to Strength"]);
    // "Total": the total instead of the line.
    expect(ticked("total")).toContain("total to Strength");
    expect(ticked("total")).not.toContain("+13(10-30) to Strength");
    expect(ticked("both")).toEqual([
      "total to Strength",
      "30(20-30)% increased Stun Threshold",
      "Has 1(1-2) Charm Slot",
      "39(25-50)% increased Corrupted Charms effect duration",
      "+13(10-30) to Strength",
      "Skills from Corrupted Gems have 23(15-25)% increased Cost Efficiency during any Flask Effect",
    ]);
  });
});

describe("tradeQuery", () => {
  const gloves = parseItem(rareGloves)!;

  it("searches any gloves, with the defences as equipment filters, Instant Buyout", () => {
    const q = (tradeSearch(gloves, data, OPTIONS).query as Query).query;
    expect(q.type).toBeUndefined();
    expect(q.status.option).toBe("securable");
    expect(q.filters.type_filters.filters.category.option).toBe("armour.gloves");
    expect(q.filters.equipment_filters.filters).toEqual({ ev: { min: 361 }, es: { min: 114 } });
    expect(q.stats[0].filters).toContainEqual({ id: "pseudo.pseudo_total_life", value: { min: 32 }, disabled: false });
  });

  it("same base: the base type instead of the category", () => {
    const found = tradeRows(gloves, data);
    const opts = { ...OPTIONS, sameBase: true, saleType: "any" as const };
    const q = (tradeQuery(found, presetPicks(found, "base", opts), opts, gloves) as Query).query;
    expect(q.type).toBe("Utility Wraps");
    expect(q.status.option).toBe("any");
    expect(q.stats[0].filters).toEqual([]);
  });

  it("gives a weapon its DPS rows", () => {
    const found = tradeRows(parseItem(rareCrossbow)!, data);
    expect(found.unknown).toEqual([]);
    expect(found.rows.some((r) => r.group === "weapon" && r.target.id === "pdps")).toBe(true);
  });

  it("opens the search on the trade site for the league", () => {
    const url = tradeUrl(tradeSearch(gloves, data).query, "Conquerors of Wraeclast");
    expect(url.startsWith("https://www.pathofexile.com/trade2/search/poe2/Conquerors%20of%20Wraeclast?q=")).toBe(true);
  });
});

describe("negative values", () => {
  it("keeps the minus of a negative roll and searches it as a minimum", () => {
    const text = rareGloves.replace("+24(21-25)% to Fire Resistance", "-13(-15--10)% to Fire Resistance");
    const found = tradeRows(parseItem(text)!, data);
    const row = found.rows.find((r) => r.label.startsWith("-13"))!;
    expect(row.value).toBe(-13);
    expect(row.range).toEqual([-15, -10]);
    const pick = presetPicks(found, "exact", OPTIONS)[row.key];
    expect(pick.min).toBe(-13);
    expect(pick.max).toBeUndefined();
  });
});

describe("rarity filter", () => {
  const item = parseItem(uniqueBelt)!;
  const rare = { ...item, rarity: "Rare" as const, name: "" };
  const found = tradeRows(rare, modData as unknown as ModData);
  const rarityOf = (rarity?: TradeOptions["rarity"]) =>
    (tradeQuery(found, {}, { ...DEFAULT_TRADE_OPTIONS, rarity }, rare) as { query: { filters: { type_filters: { filters: { rarity: { option: string } } } } } }).query.filters
      .type_filters.filters.rarity.option;
  it("searches the rarity picked, or every rarity but unique", () => {
    expect(rarityOf("magic")).toBe("magic");
    expect(rarityOf("any")).toBe("nonunique");
    expect(rarityOf(undefined)).toBe("nonunique");
  });
  it("starts with no rarity filter, or the item's own when the options say so", () => {
    const magic = { ...rare, rarity: "Magic" as const };
    const option = (q: object) => (q as { query: { filters: { type_filters: { filters: { rarity: { option: string } } } } } }).query.filters.type_filters.filters.rarity.option;
    expect(option(tradeSearch(magic, modData as unknown as ModData).query)).toBe("nonunique");
    expect(option(tradeSearch(magic, modData as unknown as ModData, { rarityFilter: "item" }).query)).toBe("magic");
  });
});
