// @vitest-environment view
// The lines outside the prefixes and suffixes in the mod check: implicits, enchantments, runes, granted skills.
import "../every-language";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { Component } from "vue";
import ItemView from "./ItemView.vue";
import source from "./ItemView.vue?raw";
import { createViewApp, ViewNode } from "./view-nodes";
import { modData, readItem } from "../mod-data";
import { language } from "../i18n";
import { compareEffects } from "../item/compare-effects";
import { certainAugment, extraLines } from "../item/extra-lines";
import { itemScore } from "../item/item-rules";
import { affixSlots, type ParsedItem } from "../item/parser";
import { findBaseName, possibleMods } from "../item/possible-mods";
import { tradeRows } from "../item/trade";
import { utilityData, augmentEffects } from "../item/utility-crafting";
import boots from "../item/fixtures/rare-boots-farrul.txt?raw";
import crossbow from "../item/fixtures/rare-crossbow.txt?raw";
import distorted from "../item/fixtures/distorted-amulet.txt?raw";
import uniqueBelt from "../item/fixtures/unique-belt.txt?raw";
import uniqueBody from "../item/fixtures/unique-body.txt?raw";
import robe from "../item/fixtures/ru/pairs/rare-robe-bonded-runes.en.txt?raw";
import robeRu from "../item/fixtures/ru/pairs/rare-robe-bonded-runes.ru.txt?raw";
import robeKo from "../item/fixtures/ko/pairs/rare-robe-bonded-runes.ko.txt?raw";
import sceptre from "../item/fixtures/ru/pairs/sanctified-sceptre.en.txt?raw";
import sceptreRu from "../item/fixtures/ru/pairs/sanctified-sceptre.ru.txt?raw";
import sceptreKo from "../item/fixtures/ko/pairs/sanctified-sceptre.ko.txt?raw";
import sceptreZh from "../item/fixtures/zh-Hant/pairs/sanctified-sceptre.zh-Hant.txt?raw";
import normalSceptreRu from "../item/fixtures/ru/live/report_obraztsovyy_skipetr_stoika.txt?raw";
import twoSkillsRu from "../item/fixtures/ru/live/report_rukopolozhennye.txt?raw";
import skillSuffixZh from "../item/fixtures/zh-Hant/live/issue-160.txt?raw";
import robeZh from "../item/fixtures/zh-Hant/pairs/rare-robe-bonded-runes.zh-Hant.txt?raw";

vi.hoisted(() => {
  vi.stubGlobal("window", { addEventListener() {}, removeEventListener() {}, setTimeout, clearTimeout });
  vi.stubGlobal("localStorage", { getItem: () => null, setItem() {} });
});
beforeAll(() => {
  vi.stubGlobal("document", { activeElement: null });
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
});
afterAll(() => { vi.unstubAllGlobals(); });

const RUNE = "5% increased Movement Speed (rune)";
const FARRUL = "Farrul's Rune of the Chase";
/** The boots with another line, and other sockets, where the rune's is. */
const bootsWith = (line: string, sockets = "S") => boots.replace(RUNE, line).replace("Sockets: S", `Sockets: ${sockets}`);
const classOf = (item: ParsedItem) => modData.bases[findBaseName(item, modData) ?? ""]?.itemClass;
const groupsOf = (copy: string) => { const item = readItem(copy)!; return extraLines(item, classOf(item), modData).map((g) => [g.kind, ...g.lines.map((l) => (l.augment ? `${l.text} <${l.augment}>` : l.text))]); };

/** The mod check on a copy: its extra groups as shown, and all of its text. */
function shown(copy: string) {
  const root = new ViewNode("root");
  const app = createViewApp(ItemView as Component, { item: readItem(copy)!, itemText: copy });
  const errors: string[] = [];
  app.config.warnHandler = () => {};
  app.config.errorHandler = (error) => errors.push(String(error));
  app.mount(root);
  const groups = root.all("div", "extra-mods").map((g) => ({ title: g.all("h3")[0]!.text, rows: g.all("li").map((li) => li.all("span", "mod-lines")[0]!.text), augments: g.all("span", "augment").map((a) => a.text), tiers: g.all("span", "tier").length + g.all("span", "pts").length }));
  const text = root.text;
  app.unmount();
  expect(errors).toEqual([]);
  return { groups, text };
}
const times = (text: string, part: string) => text.split(part).length - 1;

// The user's own copy, as the game wrote it.
describe("the boots reported: 35% on the item, 5% from its rune", () => {
  it("shows the rune's line and its name, without a tier or points", () => {
    expect(shown(boots).groups).toEqual([{ title: "Runes", rows: ["5% increased Movement Speed"], augments: [FARRUL], tiers: 0 }]);
  });
  it("keeps it apart from the prefix of the same stat", () => {
    const item = readItem(boots)!;
    expect(item.runes).toEqual(["5% increased Movement Speed"]);
    expect(item.mods.filter((m) => m.lines.some((l) => l.includes("Movement Speed")))).toMatchObject([{ kind: "prefix", name: "Hellion's", tier: 1, lines: ["35% increased Movement Speed"] }]);
    const { text } = shown(boots);
    expect([times(text, "35% increased Movement Speed"), times(text, "5% increased Movement Speed")]).toEqual([1, 2]);
  });
  it("shows the same line as an enchantment or an implicit, without a rune's name", () => {
    expect(shown(bootsWith("5% increased Movement Speed (enchant)")).groups).toEqual([{ title: "Enchantments", rows: ["5% increased Movement Speed"], augments: [], tiers: 0 }]);
    expect(shown(bootsWith("{ Implicit Modifier — Speed }\n5% increased Movement Speed (implicit)")).groups).toEqual([{ title: "Implicit", rows: ["5% increased Movement Speed"], augments: [], tiers: 0 }]);
  });
  it("changes neither the free slots, the possible mods nor the score", () => {
    const [item, bare] = [readItem(boots)!, readItem(bootsWith(""))!];
    expect(bare.runes).toEqual([]);
    expect(affixSlots(item)).toEqual(affixSlots(bare));
    expect(affixSlots(item)).toEqual({ prefixes: { used: 3, max: 3 }, suffixes: { used: 3, max: 3 } });
    expect(possibleMods(item, modData)).toEqual(possibleMods(bare, modData));
    const rules = { mode: "global" as const, rules: [{ type: "#% increased movement speed", itemClass: "", score: 10 }] };
    expect(itemScore(item, modData, rules)).toEqual(itemScore(bare, modData, rules));
  });
  it("is in the price check and in the comparison too", () => {
    for (const [copy, group] of [[boots, "rune"], [bootsWith("5% increased Movement Speed (enchant)"), "enchant"], [bootsWith("{ Implicit Modifier — Speed }\n5% increased Movement Speed (implicit)"), "implicit"]] as const) {
      const item = readItem(copy)!;
      const found = tradeRows(item, modData);
      expect([...found.rows.filter((r) => r.group === group).map((r) => r.label), ...found.unknown].join(), group).toContain("5% increased Movement Speed");
      expect(compareEffects(item, readItem(bootsWith(""))!, modData), group).toMatchObject([{ kind: "added", line: expect.stringContaining("5% increased Movement Speed") }]);
    }
  });
});

describe("the rune's name, only when it is certain", () => {
  const name = (line: string, sockets?: string, cls = "Boots") => { const item = readItem(bootsWith(line, sockets))!; return certainAugment(item.runes[0]!, item, cls, modData); };
  it("is given for the only augment with this effect on this item type", () => {
    expect(name(RUNE)).toBe(FARRUL);
    // Two sockets: nothing else adds up to 5%.
    expect(name(RUNE, "S S")).toBe(FARRUL);
    expect(name(RUNE, undefined, "Gloves")).toBeUndefined();
    expect(certainAugment("5% increased Movement Speed", readItem(boots)!, undefined, modData)).toBeUndefined();
  });
  it("is never a Bonded effect's", () => {
    // Legacy of Wanderlust: Bonded, 5% increased Movement Speed. Farrul's: Bonded, 10% increased Cooldown Recovery Rate.
    expect(name("Bonded: 5% increased Movement Speed (rune)")).toBeUndefined();
    expect(name("10% increased Cooldown Recovery Rate (rune)")).toBeUndefined();
  });
  it("is left out when several augments give the line", () => {
    // Legacy of Wanderlust, or Aldur's Legacy.
    expect(name("66% reduced Slowing Potency of Debuffs on You (rune)")).toBeUndefined();
  });
  it("is left out when smaller effects can add up to it", () => {
    const life = utilityData.augments.flatMap((a) => augmentEffects(a, "Boots")).flatMap((e) => /: \+(\d+) to maximum Life$/.exec(e)?.[1] ?? []).map(Number);
    const sum = life.find((v) => life.some((a) => life.some((b) => a + b === v)))!;
    expect(sum).toBeGreaterThan(0);
    expect(name(`+${sum} to maximum Life (rune)`, "S")).toBeTruthy();
    expect(name(`+${sum} to maximum Life (rune)`, "S S")).toBeUndefined();
    // The number of sockets isn't in the copy.
    expect(certainAugment(`+${sum} to maximum Life`, { ...readItem(boots)!, augmentSockets: undefined }, "Boots", modData)).toBeUndefined();
  });
  it("is left out when the item changes its augments' effect", () => {
    expect(certainAugment("5% increased Movement Speed", { ...readItem(boots)!, enchants: ["20% increased effect of Socketed Augment Items"] }, "Boots", modData)).toBeUndefined();
  });
  it("is left out for a line no augment is known to give, shown as it is", () => {
    expect(shown(bootsWith("Something no one knows (rune)")).groups).toEqual([{ title: "Runes", rows: ["Something no one knows"], augments: [], tiers: 0 }]);
  });
  it("is the same for an item copied in another language", () => {
    const names = [robe, robeRu, robeKo, robeZh].map((copy) => { const item = readItem(copy)!; return extraLines(item, classOf(item), modData).map((g) => g.lines.map((l) => l.augment)); });
    // 36%: 18% twice. The two Bonded lines are nobody's.
    expect(names).toEqual(Array(4).fill([[undefined, undefined, undefined]]));
  });
  it("is given for the line of a French game too", () => {
    const line = Object.entries(modData.fr!.toEnglish).find(([, english]) => english === "#% increased movement speed")![0].replace("#", "5");
    expect(certainAugment(line, { ...readItem(boots)!, language: "fr" }, "Boots", modData)).toBe(FARRUL);
  });
});

describe("every item type and rarity, without a line shown twice", () => {
  it("shows a rare weapon's implicit, without the game's mark", () => {
    expect(groupsOf(crossbow)).toEqual([["implicit", "16(15-25)% increased Cooldown Recovery Rate"]]);
  });
  it("shows a unique's runes, its implicits staying with its own modifiers", () => {
    expect(shown(uniqueBody).groups).toMatchObject([{ title: "Granted skills" }, { title: "Runes", rows: ["+75 to maximum Life", "+18% to Lightning Resistance"] }]);
    const belt = shown(uniqueBelt);
    expect(belt.groups).toEqual([]);
    expect(times(belt.text, "increased Stun Threshold")).toBe(1);
  });
  it("shows an allocated passive once, and the other enchantments", () => {
    const { groups, text } = shown(crossbow.replace("{ Implicit Modifier }", "Allocates Succour (enchant)\n+1 to Level of all Projectile Skills (enchant)\n--------\n{ Implicit Modifier }"));
    expect(groups.map((g) => [g.title, ...g.rows])).toEqual([["Implicit", "16(15-25)% increased Cooldown Recovery Rate"], ["Enchantments", "+1 to Level of all Projectile Skills"]]);
    expect(times(text, "Allocates Succour")).toBe(1);
    const amulet = shown(distorted);
    expect(times(amulet.text, "Allocates ")).toBe(readItem(distorted)!.allocations!.length);
    expect(amulet.groups.map((g) => g.title)).toEqual(["Implicit"]);
  });
  it("shows a Normal and a Magic item's too", () => {
    const wand = (rarity: string) => `Item Class: Wands\nRarity: ${rarity}\nWithered Wand\n--------\nSockets: S \n--------\nItem Level: 80\n--------\n+80 to maximum Mana (rune)\n--------\nGrants Skill: Level 17 Chaos Bolt`;
    for (const rarity of ["Normal", "Magic"]) expect(groupsOf(wand(rarity))).toEqual([["skill", "Grants Skill: Level 17 Chaos Bolt"], ["rune", expect.stringContaining("+80 to maximum Mana")]]);
  });
});

describe("the skills an item grants", () => {
  const WITHERING = "Grants Skill: Level 17 Withering Presence";
  it("shows a rare's and a unique's once, without a tier or points", () => {
    expect(shown(sceptre).groups).toEqual([{ title: "Granted skills", rows: ["Grants Skill: Level 17 Malice"], augments: [], tiers: 0 }]);
    const { groups, text } = shown(uniqueBody);
    expect(groups.map((g) => g.title)).toEqual(["Granted skills", "Runes"]);
    expect(groups[0]).toEqual({ title: "Granted skills", rows: [WITHERING], augments: [], tiers: 0 });
    expect(times(text, "Withering Presence")).toBe(1);
  });
  it("shows them in the item's language, a Normal item's and one without a level too", () => {
    expect([sceptreRu, sceptreKo, sceptreZh].map(groupsOf)).toEqual([
      [["skill", "Дарует умение: Злость 17 уровня"]], [["skill", "스킬 부여: 17레벨 적의"]], [["skill", "賦予技能: 等級 17 絕滅恨惡"]],
    ]);
    expect(groupsOf(normalSceptreRu)).toContainEqual(["skill", "Дарует умение: Дисциплина 19 уровня"]);
    expect(groupsOf(twoSkillsRu)).toContainEqual(["skill", "Дарует умение: Бросок копья", "Дарует умение: Праведное нисхождение 19 уровня"]);
  });
  it("never shows the same line twice", () => {
    const skills = (copy: string) => groupsOf(copy).filter((g) => g[0] === "skill");
    expect(skills(uniqueBody.replace(WITHERING, `${WITHERING}\n${WITHERING}`))).toEqual([["skill", WITHERING]]);
    // Read as a rune's too, or written by a modifier of the item.
    expect(skills(uniqueBody.replace(WITHERING, `${WITHERING} (rune)`))).toEqual([]);
    expect(groupsOf(uniqueBody.replace(WITHERING, `${WITHERING} (rune)`)).flat()).toContain(WITHERING);
    expect(skills(uniqueBody.trimEnd() + `\n{ Unique Modifier }\n${WITHERING}`)).toEqual([]);
    // This suffix names its skill without its level: the line with the level says more.
    expect(skills(skillSuffixZh)).toEqual([["skill", "賦予技能: 等級 16 冰霜淨化"]]);
  });
  it("changes neither the free slots, the possible mods nor the score", () => {
    for (const [copy, line] of [[sceptre, "Grants Skill: Level 17 Malice"], [uniqueBody, WITHERING]] as const) {
      const [item, bare] = [readItem(copy)!, readItem(copy.replace(line, ""))!];
      expect(bare.grantedSkills).toBeUndefined();
      expect(affixSlots(item)).toEqual(affixSlots(bare));
      expect(possibleMods(item, modData)).toEqual(possibleMods(bare, modData));
      const rules = { mode: "global" as const, rules: [{ type: "grants skill: level # malice", itemClass: "", score: 10 }] };
      expect(itemScore(item, modData, rules)).toEqual(itemScore(bare, modData, rules));
    }
  });
  it("has its title in the interface's language", () => {
    const titles = (["en", "fr", "es", "ru", "ko", "zh-Hant"] as const).map((lang) => { language.value = lang; return shown(sceptre).groups[0]!.title; });
    language.value = "en";
    expect(titles[1]).toBe("Compétences conférées");
    expect(new Set(titles).size).toBe(6);
  });
});

it("names the groups and the rune in the interface's language", () => {
  const seen: string[][] = [];
  for (const lang of ["en", "fr", "es", "ru", "ko", "zh-Hant"] as const) {
    language.value = lang;
    seen.push(shown(boots).groups.flatMap((g) => [g.title, ...g.augments]));
  }
  language.value = "en";
  expect(seen[1]).toEqual(["Runes", "Rune de la Poursuite de Farrul"]);
  expect(new Set(seen.map((s) => s[1])).size).toBe(6);
  expect(new Set(seen.slice(2).map((s) => s[0])).size).toBe(4);
});

it("draws them above the prefixes, on the theme's own pane", () => {
  const template = source.slice(source.indexOf("<template>"));
  expect(template.indexOf("extra-mods")).toBeLessThan(template.indexOf("unique-mods"));
  expect(template.indexOf("unique-mods")).toBeLessThan(template.indexOf('v-for="group in groups"'));
  expect(template).toMatch(/extra-mods" data-role="implicit"/);
});
