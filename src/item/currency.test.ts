import { describe, expect, it } from "vitest";
import modData from "../data/mod-data.json";
import rareGloves from "./fixtures/rare-gloves.txt?raw";
import { parseItem, type ParsedItem } from "./parser";
import { bloodforgedMods, corruptionFamilies, currentModTiers, desecratedMods, possibleMods, type ModData } from "./possible-mods";
import { applyCurrency, combineOutcomes, CURRENCIES, gradesFor } from "./currency";

const data = modData as unknown as ModData;
const gloves = parseItem(rareGloves)!;
/** The gloves with their mods removed, at another rarity. */
const asRarity = (rarity: string, keep: number): ParsedItem => ({
  ...gloves,
  rarity,
  mods: gloves.mods.filter((m) => m.kind === "prefix").slice(0, keep),
});
const run = (item: ParsedItem, id: Parameters<typeof applyCurrency>[2], grade: "normal" | "greater" | "perfect" = "normal") =>
  applyCurrency(item, possibleMods(item, data)!, id, grade);

describe("applyCurrency", () => {
  it("refuses currencies that don't fit the rarity", () => {
    expect(run(gloves, "transmute").error).toMatch(/Normal/);
    expect(run(gloves, "aug").error).toMatch(/Magic/);
    expect(run(asRarity("Normal", 0), "exalted").error).toMatch(/Rare/);
  });

  it("flasks and charms can't become Rare", () => {
    const flask = parseItem(
      [
        "Item Class: Mana Flasks",
        "Rarity: Magic",
        "Compact Gargantuan Mana Flask of the Foliage",
        "--------",
        "Quality: +10% (augmented)",
        "Recovers 301 Mana over 2 Seconds",
        "--------",
        "Requires: Level 40",
        "--------",
        "Item Level: 41",
        "--------",
        '{ Prefix Modifier "Compact" (Tier: 7) }',
        "48(46-50)% increased Amount Recovered",
        '{ Suffix Modifier "of the Foliage" (Tier: 3) }',
        "Gains 0.15 Charges per Second",
      ].join("\n"),
    )!;
    expect(flask).toBeTruthy();
    expect(run(flask, "regal").error).toMatch(/can't be made Rare/);
    expect(run(flask, "annul").error).toBeUndefined();
    const normal = { ...flask, rarity: "Normal", mods: [] };
    expect(run(normal, "alch").error).toMatch(/can't be made Rare/);
    expect(run(normal, "transmute").error).toBeUndefined();
  });

  it("alchemy works on Magic items too, replacing their modifiers", () => {
    const alch = run(asRarity("Magic", 1), "alch");
    expect(alch.error).toBeUndefined();
    expect(alch.removal).toMatch(/Removes all your modifiers/);
    expect(run(gloves, "alch").error).toMatch(/Normal or Magic/);
    // The current mods' families can roll again.
    const magic = asRarity("Magic", 1);
    const fresh = possibleMods({ ...magic, mods: [] }, data)!;
    const withFresh = applyCurrency(magic, possibleMods(magic, data)!, "alch", "normal", { fresh });
    expect(withFresh.prefixes!.length).toBeGreaterThan(alch.prefixes!.length);
  });

  it("tablets can't be made Rare", () => {
    const tablet = { ...asRarity("Magic", 1), itemClass: "Tablet" };
    expect(applyCurrency(tablet, possibleMods(gloves, data)!, "regal", "normal").error).toMatch(/tablets/);
  });

  it("sanctified and mirrored items can't be modified", () => {
    expect(run({ ...gloves, sanctified: true }, "chaos").error).toMatch(/Sanctified/);
    expect(run({ ...gloves, mirrored: true }, "divine").error).toMatch(/Mirrored/);
  });

  it("an Unrevealed Desecrated suffix shows what the Well of Souls can offer for it", () => {
    const affixes = gloves.mods.filter((m) => m.kind === "suffix");
    const hidden = { ...affixes[0], kind: "suffix" as const, lines: ["Unrevealed Desecrated Suffix"] };
    const item = { ...gloves, mods: [hidden, ...gloves.mods.filter((m) => m !== affixes[0])] };
    const out = applyCurrency(item, possibleMods(item, data)!, "desecrate", "preserved", { desecrated: desecratedMods(item, data), itemClass: "Gloves" });
    expect(out.error).toBeUndefined();
    expect(out.prefixes).toBeNull();
    expect(out.suffixes!.length).toBeGreaterThan(0);
  });

  it("desecrated modifiers block a second desecration and can't be fractured", () => {
    const affixes = gloves.mods.filter((m) => m.kind === "prefix" || m.kind === "suffix");
    const desecrated = { ...affixes[0], qualifier: "Desecrated" };
    const item = { ...gloves, mods: [desecrated, ...gloves.mods.filter((m) => m !== affixes[0])] };
    const ctx = { desecrated: desecratedMods(item, data), itemClass: "Gloves" };
    expect(applyCurrency(item, possibleMods(item, data)!, "desecrate", "preserved", ctx).error).toMatch(/again/);
    const fracturable = affixes.length - 1;
    const fracture = run(item, "fracture");
    if (fracturable < 4) expect(fracture.error).toMatch(/Desecrated/);
    else expect(fracture.info).toContain(`${fracturable} modifiers`);
  });

  it("exalted: no free affix on a full rare, but chaos still works", () => {
    expect(run(gloves, "exalted").error).toMatch(/No free affix/);
    const chaos = run(gloves, "chaos");
    expect(chaos.error).toBeUndefined();
    expect(chaos.prefixes?.length).toBeGreaterThan(0);
  });

  it("augmentation only adds to the free side of a magic item", () => {
    const magic = asRarity("Magic", 1);
    const aug = run(magic, "aug");
    expect(aug.prefixes).toBeNull();
    expect(aug.suffixes?.length).toBeGreaterThan(0);
    // Regal makes it rare: prefixes open up again.
    expect(run(magic, "regal").prefixes?.length).toBeGreaterThan(0);
  });

  it("greater and perfect versions drop the low tiers", () => {
    const rare = asRarity("Rare", 1);
    const normal = run(rare, "exalted");
    const perfect = run(rare, "exalted", "perfect");
    expect(perfect.minLevel).toBe(50);
    for (const f of perfect.suffixes!) for (const t of f.tiers) expect(t.level).toBeGreaterThanOrEqual(50);
    expect(perfect.suffixes!.length).toBeLessThanOrEqual(normal.suffixes!.length);
  });

  it("corrupted items can't be modified", () => {
    expect(run({ ...asRarity("Rare", 1), corrupted: true }, "exalted").error).toMatch(/Corrupted/);
  });
});

describe("combineOutcomes", () => {
  it("merges currencies and tells which one can add each mod", () => {
    const rare = asRarity("Rare", 1);
    const combined = combineOutcomes([
      { id: "exalted", outcome: run(rare, "exalted", "perfect") },
      { id: "chaos", outcome: run(rare, "chaos") },
      { id: "aug", outcome: run(rare, "aug") },
    ]);
    const all = combined.suffixes!;
    expect(all.every((f) => !f.by.includes("aug"))).toBe(true);
    expect(all.some((f) => f.by.length === 2)).toBe(true);
    // Chaos (normal) rolls low tiers too, so the merged list has families perfect exalted can't add.
    expect(all.some((f) => f.by.length === 1 && f.by[0] === "chaos")).toBe(true);
  });
});

describe("currencies that don't add an affix", () => {
  it("annulment and fracturing give the chance per modifier", () => {
    expect(run(gloves, "annul").removal).toMatch(/one of your 6 modifiers.*16\.7%/);
    const removable = run(gloves, "annul").removable!;
    expect(removable).toHaveLength(6);
    expect(removable.every((i) => ["prefix", "suffix"].includes(gloves.mods[i].kind))).toBe(true);
    expect(run(gloves, "fracture").info).toMatch(/one of your 6 modifiers/);
    expect(run(gloves, "fracture").fracturable).toHaveLength(6);
    expect(run(gloves, "fracture").fractureChance).toBeCloseTo(1 / 6);
    expect(run(asRarity("Rare", 2), "fracture").error).toMatch(/at least 4/);
  });

  it("currencies that remove modifiers say which ones, and that it's at random", () => {
    const chaos = run(gloves, "chaos");
    expect(chaos.removable).toHaveLength(6);
    expect(chaos.removal).toMatch(/at random/);
    // Omen of Whittling: only the lowest level modifier (ties at random, unknown levels kept).
    const whittle = (levels: (number | undefined)[]) =>
      applyCurrency(gloves, possibleMods(gloves, data)!, "chaos", "normal", { omens: ["Omen of Whittling"], modLevels: levels });
    const levels = gloves.mods.map((_, i) => 30 + i * 5);
    const one = whittle(levels);
    expect(one.removable).toHaveLength(1);
    expect(one.removeChance).toBe(1);
    expect(one.removal).toMatch(/level 30/);
    const lowest = Math.min(...one.removable!.map((i) => levels[i]));
    expect(lowest).toBe(30);
    const tie = whittle(levels.map((l, i) => (i < 2 ? 10 : l)));
    expect(tie.removable).toHaveLength(2);
    expect(tie.removeChance).toBe(0.5);
    expect(whittle([]).removable).toHaveLength(6);
    // The real levels of the gloves' modifiers are found from the data.
    const real = currentModTiers(gloves, data).map((tiers, i) => tiers?.find((t) => t.name === gloves.mods[i].name)?.level);
    expect(real.filter((l) => l !== undefined).length).toBe(6);
    expect(whittle(real).removable!.length).toBeLessThan(6);
    expect(run(gloves, "exalted").removable).toBeUndefined();
  });

  it("vaal lists the base's corruption enchantments", () => {
    const enchants = corruptionFamilies(possibleMods(gloves, data)!.baseName, data);
    expect(enchants.length).toBeGreaterThan(3);
    const vaal = applyCurrency(gloves, possibleMods(gloves, data)!, "vaal", "normal", { corruptions: enchants });
    expect(vaal.enchants).toBe(enchants);
    expect(applyCurrency({ ...gloves, corrupted: true }, possibleMods(gloves, data)!, "vaal", "normal").error).toMatch(/Corrupted/);
  });

  it("chance only works on normal items", () => {
    expect(run(gloves, "chance").error).toMatch(/Normal/);
    expect(run(asRarity("Normal", 0), "chance").error).toBeUndefined();
  });
});

describe("essences, desecration and omens", () => {
  const ctxFor = (item: ParsedItem) => ({
    desecrated: desecratedMods(item, data),
    essences: data.essences,
    itemClass: data.bases[possibleMods(item, data)!.baseName].itemClass,
  });
  const withCtx = (item: ParsedItem, id: Parameters<typeof applyCurrency>[2], grade = "normal" as const, omens: string[] = []) =>
    applyCurrency(item, possibleMods(item, data)!, id, grade, { ...ctxFor(item), omens });

  it("lists the essences of the item's class and rarity", () => {
    const magic = withCtx(asRarity("Magic", 1), "essence");
    expect(magic.error).toBeUndefined();
    expect(magic.essences!.some((e) => e.name === "Essence of the Body" && /maximum Life/.test(e.text))).toBe(true);
    expect(magic.essences!.every((e) => !e.name.startsWith("Perfect"))).toBe(true);
    const rare = withCtx(gloves, "essence");
    expect(rare.essences!.some((e) => e.name.startsWith("Perfect"))).toBe(true);
    expect(withCtx(asRarity("Normal", 0), "essence").error).toMatch(/Magic or Rare/);
  });

  it("desecration: rib for gloves, grade limits and lord omens", () => {
    const preserved = applyCurrency(gloves, possibleMods(gloves, data)!, "desecrate", "preserved", ctxFor(gloves));
    expect(preserved.error).toBeUndefined();
    expect(preserved.bone?.name).toBe("Preserved Rib");
    // The gloves are full: a random modifier is removed, so both sides can get the new one.
    expect(preserved.prefixes?.length).toBeGreaterThan(0);
    expect(preserved.suffixes?.length).toBeGreaterThan(0);
    // Regular mods plus the Abyssal-only ones.
    expect(preserved.suffixes!.some((f) => f.abyssal && f.lord)).toBe(true);
    expect(preserved.prefixes!.some((f) => !f.abyssal)).toBe(true);
    const ancient = applyCurrency(gloves, possibleMods(gloves, data)!, "desecrate", "ancient", ctxFor(gloves));
    expect([...ancient.prefixes!, ...ancient.suffixes!].every((f) => f.tiers.every((t) => t.level >= 40))).toBe(true);
    const prefixOnly = applyCurrency(gloves, possibleMods(gloves, data)!, "desecrate", "preserved", {
      ...ctxFor(gloves),
      omens: ["Omen of Sinistral Necromancy"],
    });
    expect(prefixOnly.suffixes).toBeNull();
    const kurgal = applyCurrency(gloves, possibleMods(gloves, data)!, "desecrate", "preserved", {
      ...ctxFor(gloves),
      omens: ["Omen of the Blackblooded"],
    });
    expect(kurgal.error).toMatch(/weapons and jewellery/);
  });

  it("exaltation omens restrict the side", () => {
    const rare = asRarity("Rare", 1);
    const sinistral = withCtx(rare, "exalted", "normal", ["Omen of Sinistral Exaltation"]);
    expect(sinistral.suffixes).toBeNull();
    expect(sinistral.prefixes?.length).toBeGreaterThan(0);
    const dextral = withCtx(rare, "exalted", "normal", ["Omen of Dextral Exaltation"]);
    expect(dextral.prefixes).toBeNull();
  });
});

describe("destructive currencies", () => {
  it("flags the Chaos Orb, not the Exalted Orb", () => {
    const gloves = parseItem(rareGloves)!;
    const possible = possibleMods(gloves, modData as unknown as ModData)!;
    expect(applyCurrency(gloves, possible, "chaos", "normal", {}).destructive).toBe(true);
    expect(applyCurrency(gloves, possible, "exalted", "normal", {}).destructive).toBeFalsy();
  });
});

describe("rare crossbow with one free prefix and one free suffix", () => {
  it("lets an Exalted Orb add from the whole pool", async () => {
    const text = (await import("./fixtures/rare-crossbow.txt?raw")).default;
    const crossbow = parseItem(text)!;
    const possible = possibleMods(crossbow, modData as unknown as ModData)!;
    const out = applyCurrency(crossbow, possible, "exalted", "normal", {});
    expect(out.error).toBeUndefined();
    expect(out.prefixes!.length).toBeGreaterThan(4);
    expect(out.suffixes!.length).toBeGreaterThan(10);
  });
});

describe("magic two-hand sword, both affixes taken", () => {
  it("lists what a Regal Orb and an Orb of Alchemy can add", async () => {
    const text = (await import("./fixtures/magic-sword.txt?raw")).default;
    const data = modData as unknown as ModData;
    const sword = parseItem(text)!;
    const possible = possibleMods(sword, data)!;
    const fresh = possibleMods({ ...sword, mods: [] }, data)!;
    const combined = combineOutcomes(
      (["regal", "alch"] as const).map((id) => ({ id, outcome: applyCurrency(sword, possible, id, "normal", { fresh }) })),
    );
    expect(combined.prefixes!.length).toBeGreaterThan(5);
    expect(combined.suffixes!.length).toBeGreaterThan(10);
  });
});

describe("reforging (Forgemarks, Bloodvials)", () => {
  const ctx = (item: ParsedItem, itemClass = "Gloves") => ({ itemClass, bloodforged: bloodforgedMods(item, data) });
  const reforge = (item: ParsedItem, grade: Parameters<typeof applyCurrency>[3], itemClass = "Gloves") =>
    applyCurrency(item, possibleMods(item, data)!, "reforge", grade, ctx(item, itemClass));

  it("only offers the materials of the item's kind", () => {
    const reforging = CURRENCIES.find((c) => c.id === "reforge")!;
    expect(gradesFor(reforging, "Gloves")!.map((g) => g.id)).toEqual(["normal", "greater", "perfect", "upgrading", "bloodmark"]);
    expect(gradesFor(reforging, "Jewel")!.map((g) => g.id)).toEqual(["normal"]);
    expect(gradesFor(reforging, "LifeFlask")).toEqual([]);
    expect(reforge(gloves, "normal").materials!.map((m) => m.name)).toEqual(["Scarlet Hide"]);
    expect(reforge(gloves, "perfect").materials!.map((m) => m.name)).toEqual(["Undying Hide"]);
    expect(reforge(gloves, "bloodmark").materials!.map((m) => m.name)).toEqual(["Bloodvial of Eldra"]);
    expect(reforge(gloves, "bloodmark", "Amulet").materials!.map((m) => m.name)).toEqual(["Bloodvial of Rithva", "Bloodvial of Sevira"]);
    expect(reforge(gloves, "normal", "Bow").materials!.map((m) => m.name)).toEqual(["Crimson Iron"]);
  });

  it("follows each material's rules", () => {
    const forgemark = reforge(gloves, "greater");
    expect(forgemark.error).toBeUndefined();
    expect(forgemark.minLevel).toBe(35);
    expect([...forgemark.prefixes!, ...forgemark.suffixes!].every((f) => f.tiers.every((t) => t.level >= 35))).toBe(true);
    expect(forgemark.removable!.length).toBe(gloves.mods.filter((m) => m.kind === "prefix" || m.kind === "suffix").length);
    // Upgrading: items of level 35 or less.
    expect(reforge(gloves, "upgrading").error).toMatch(/35 or less/);
    expect(reforge({ ...gloves, itemLevel: 30 }, "upgrading").error).toBeUndefined();
    // Fractured items and Normal items can't be marked.
    const fractured = { ...gloves, mods: gloves.mods.map((m, i) => (i === 0 ? { ...m, qualifier: "Fractured" } : m)) };
    expect(reforge(fractured, "normal").error).toMatch(/Fractured/);
    expect(reforge(asRarity("Normal", 0), "normal").error).toMatch(/Magic or Rare/);
  });

  it("Bloodmarks replace a suffix with a Bloodforged modifier of the item's kind", () => {
    const blood = reforge(gloves, "bloodmark");
    expect(blood.error).toBeUndefined();
    expect(blood.prefixes).toBeNull();
    expect(blood.suffixes!.some((f) => /Blind Effect/.test(f.tiers[0].text))).toBe(true);
    expect(blood.removable!.every((i) => gloves.mods[i].kind === "suffix")).toBe(true);
    expect(reforge({ ...gloves, itemLevel: 60 }, "bloodmark").error).toMatch(/level 65/);
  });
});
