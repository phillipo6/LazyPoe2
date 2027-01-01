import "../every-language";
import { describe, expect, it } from "vitest";
import data from "../data/mod-data.json";
import type { MapProfile } from "../settings";
import baseImplicits from "../data/base-implicits.json";
import { implicitType, ruleKey, type ItemRules } from "./item-rules";
import { statKey } from "./french";
import { canSpawn, type ModData, type ModDef } from "./possible-mods";
import { affixNames, baseNames, DATA, LATIN_LANGUAGES, lettersOf, localTexts, type TooltipLanguage } from "./tooltip-language";
import { baseOf, knownImplicits, knownLines, tooltipMarks, type ReadTooltip, type TooltipColors } from "./tooltip-marks";

const mods = data as unknown as ModData;
const COLORS: TooltipColors = { tierLabels: true, tiers: [1, 2], tierColor: "#ffc53d", good: "#00ff00", fair: "#ffaa00", low: "#ff0000" };
const PITCH = 29.6;
/** Slow: every place of every text, by hand. */
const EVERY_SIGN = false;
const LOCAL = ["fr", "es", "ru", "ko", "zh-Hant"] as const;

function tooltip(base: string, list: { text: string; tier: number | null }[], magic = false): ReadTooltip {
  const line = (text: string, y: number) => ({ text: text.toUpperCase(), x: 200, y: y - 9, width: 400, height: 18 });
  const lines = magic ? [line(base, 28)] : [line("Zzz", 28), line(base, 58)];
  const tiers: ReadTooltip["tiers"] = [];
  let y = 280;
  for (const { text, tier } of list) {
    const own = text.split("\n");
    tiers.push({ y: y + (own.length * PITCH) / 2, tier });
    for (const one of own) {
      lines.push(line(one, y + PITCH / 2));
      y += PITCH;
    }
  }
  return { width: 900, title_lines: magic ? 1 : 2, reads: [lines], tiers };
}
/** Implicits whose words or numbers can't be paired for certain in the game's files: left without a colour. */
const PER_LEVELS = (from: string, ward = "") => `Has +${from} to Evasion Rating per 2 player levels\nHas +1 to maximum Energy Shield per 2 player levels${ward}`;
const WARD = "\nHas +1 to maximum Runic Ward per 2 player levels";
const NO_TEXT: Record<(typeof LOCAL)[number], string[]> = {
  fr: ["Ambushing Strikes are Lunaris Boosted"],
  es: [],
  ru: ["Final Strikes can be performed twice in succession"],
  ko: [PER_LEVELS("3"), PER_LEVELS("2", WARD)],
  "zh-Hant": ["Gains 1 to 2 Added Chaos damage per Rage", PER_LEVELS("3"), PER_LEVELS("2", WARD)],
};
/** As the game shows it, each range at its first end. */
const rolled = (text: string) => text.replace(DATA, (all, from?: string) => (from === undefined ? all : `${from}${all}`));
/** One base of each kind: those with the same tags have the same modifiers. */
const kinds = [...new Map(Object.entries(mods.bases).map(([name, base]) => [`${base.domain} ${base.tags.join()}`, name])).values()];
const nameIn = (english: string, language: TooltipLanguage) => baseNames(mods, language).find(([, name]) => name === english)![0];
const affixes = (list: ModDef[]) => list.filter((m) => m.kind === "prefix" || m.kind === "suffix");
const profile = (marks: Partial<MapProfile>): MapProfile => ({ name: "A", brick: [], danger: [], wanted: [], ...marks });

describe.each(LOCAL)("the game's tooltip in %s", (language) => {
  it("every modifier: itself or nothing, never another one", () => {
    const [missed, done] = [new Set<string>(), new Set<string>()];
    let known = 0;
    for (const name of kinds)
      for (const list of [mods.mods, mods.desecrated]) {
        const own = affixes(list).filter((m) => canSpawn(m, mods.bases[name]!));
        for (const def of own) {
          const tier = 1 + own.filter((m) => m.kind === def.kind && m.type === def.type && m.level > def.level).length;
          if (done.has(`${def.id} ${tier}`)) continue;
          done.add(`${def.id} ${tier}`);
          const find = (text: string, as: TooltipLanguage) => knownLines(tooltip("", [{ text: rolled(text), tier }]), mods, undefined, as, name).map((k) => ruleKey(k.def.text));
          const texts = localTexts(def.text, language);
          if (!texts.length) missed.add(ruleKey(def.text));
          for (const { text } of texts) {
            const found = find(text, language);
            if (found.length) expect(found, text).toEqual([ruleKey(def.text)]);
            if (found.length) known++;
            else if (find(def.text, "en").length) missed.add(ruleKey(def.text));
          }
        }
      }
    expect(known).toBeGreaterThan(2000);
    // Without a text of their own in the game's files, or a word apart from another one with the same numbers.
    expect([...missed].filter((key) => !/^(wombgifts have|projectiles deal #% more hit damage|#% increased effect of arcane surge|allies in your presence deal # to # added attack|final strikes can be performed twice)/.test(key))).toEqual([]);
  }, 60_000);

  it("every base by its name, or none when another one has the same: never another kind", () => {
    const tags = (name: string) => mods.bases[name]!.tags.join();
    const names = baseNames(mods, language);
    const twins = (shown: string) => new Set(names.filter(([other]) => other === shown).map(([, name]) => tags(name))).size > 1;
    let none = 0;
    for (const [shown, name] of names) {
      const found = baseOf(tooltip(shown, []), mods, language);
      if (found) expect(tags(found), shown).toBe(tags(name));
      else if (!baseOf(tooltip(name, []), mods)) continue; // not in English either
      else {
        expect(twins(shown) || /^Cotte (de m|d'éc)ailles run/.test(shown), shown).toBe(true); // a letter apart
        none++;
      }
    }
    expect(none).toBeLessThan(45);
    expect(Object.keys(mods.bases).filter((n) => !n.startsWith("[DNT") && !names.some(([, name]) => name === n))).toEqual([]);
    // The game's option for English names.
    expect(baseOf(tooltip("Cinched Boots", []), mods, language)).toBe("Cinched Boots");
  }, 90_000);

  it("every implicit is the one found in English", () => {
    const missing: string[] = [];
    for (const [name, own] of Object.entries(baseImplicits.bases as Record<string, string[]>)) {
      if (!mods.bases[name]) continue;
      for (const text of own) {
        const texts = localTexts(text, language);
        if (!texts.length) missing.push(text);
        const at = (t: string, as: TooltipLanguage) => knownImplicits(tooltip("", [{ text: rolled(t), tier: null }]), mods, undefined, as, name).map((k) => k.text);
        for (const { text: shown } of texts) expect(at(shown, language), `${name}: ${shown}`).toEqual(at(text, "en"));
      }
    }
    expect([...new Set(missing)]).toEqual(NO_TEXT[language]);
  }, 30_000);

  it("every modifier of a waystone and of a tablet takes the mark set in the options, in English", () => {
    for (const name of kinds) {
      const base = mods.bases[name]!;
      if (base.domain !== "area" && base.domain !== "tablet") continue;
      for (const def of affixes(mods.mods).filter((m) => canSpawn(m, base)))
        for (const { text } of localTexts(def.text, language)) {
          // Korean writes "an additional" and "1 additional" the same: which of the two marks is meant isn't known.
          if (language === "ko" && def.text === "Map contains 1 additional Azmeri Spirit") continue;
          const read = tooltip(nameIn(name, language), [{ text: rolled(text), tier: 1 }]);
          const keys = def.text.split("\n").map(statKey);
          expect(tooltipMarks(read, mods, undefined, COLORS, profile({ danger: keys }), language).lines, text).toEqual([{ top: 280, bottom: 280 + text.split("\n").length * PITCH, color: COLORS.fair }]);
          expect(tooltipMarks(read, mods, undefined, COLORS, profile({}), language).lines).toEqual([]);
        }
    }
  }, 30_000);
});

describe("the same marks in the game's language", () => {
  const life: ItemRules = { mode: "global", rules: [{ type: "# to maximum life", itemClass: "", good: [1, 3] }, { type: implicitType("# to spirit"), itemClass: "", values: { good: { from: 28 } } }] };
  const boots = nameIn("Cinched Boots", "fr");
  const lifeIn = (language: TooltipLanguage, numbers = "+118(100-119)") => localTexts("+(100-119) to maximum Life", language)[0]!.text.replace("+(100-119)", numbers);
  const colours = (read: ReadTooltip, language?: TooltipLanguage | null, maps?: MapProfile) => tooltipMarks(read, mods, life, COLORS, maps, language).lines.map((l) => l.color);

  it("a rule saved in English colours the line; a doubtful one stays as it is", () => {
    const only = (text: string, tier: number | null = 3) => colours(tooltip(boots, [{ text, tier }]), "fr");
    expect(only(lifeIn("fr"))).toEqual([COLORS.good]);
    expect(only(lifeIn("fr"), 2)).toEqual([]);
    expect(only(lifeIn("fr"), null)).toEqual([]);
    expect(only(lifeIn("fr", "+118(100-118)"))).toEqual([]);
    expect(only(lifeIn("fr", "+218(100-119)"))).toEqual([]);
    expect(only(lifeIn("en"))).toEqual([]);
    expect(only(lifeIn("es"))).toEqual([]);
  });

  it("an implicit by its value", () => {
    const text = localTexts("+(20-30) to Spirit", "fr")[0]!.text;
    const read = (value: number) => tooltip(nameIn("Conjurer Mantle", "fr"), [{ text: text.replace("(", `${value}(`), tier: null }]);
    expect([colours(read(29), "fr"), colours(read(26), "fr")]).toEqual([[COLORS.good], []]);
  });

  it("a magic item: the base, then its prefix, then its suffix", () => {
    const base = nameIn("Mortuary Sword", "fr");
    const [prefix, suffix] = [affixNames("fr", "prefix")[0]!, affixNames("fr", "suffix")[0]!];
    const of = (name: string) => baseOf(tooltip(name, [], true), mods, "fr");
    expect([base, `${base} ${prefix}`, `${base} ${suffix}`, `${base} ${prefix} ${suffix}`].map(of)).toEqual(Array(4).fill("Mortuary Sword"));
    expect(of(`${base} Zigouillante`)).toBeUndefined();
    expect(of(`Zigouillante ${base}`)).toBeUndefined();
  });

  it("a magic item's name in the other alphabets, in the order each one writes it", () => {
    for (const [language, name] of [
      ["ru", (p: string, b: string, s: string) => `${p} ${b} ${s}`],
      ["ko", (p: string, b: string, s: string) => `${p} ${b} ${s}`],
      ["zh-Hant", (p: string, b: string, s: string) => `${p}${s}${b}`],
      ["zh-Hant", (p: string, b: string, s: string) => `${p}${b} ${s}`],
    ] as const) {
      const base = nameIn("Mortuary Sword", language);
      const [prefix, suffix] = [affixNames(language, "prefix")[3]!, affixNames(language, "suffix")[3]!];
      const of = (text: string) => baseOf(tooltip(text, [], true), mods, language);
      expect([base, name(prefix, base, ""), name("", base, suffix), name(prefix, base, suffix)].map(of), language).toEqual(Array(4).fill("Mortuary Sword"));
      expect(of(name("Zigouillante", base, "")) ?? "Mortuary Sword").toBe("Mortuary Sword");
    }
  });

  // Every sign of every text was tried once: here, one of each text, for each kind of base.
  it("one sign misread or lost never makes it another modifier", () => {
    let known = 0;
    for (const language of ["ru", "ko", "zh-Hant"] as const) {
      const done = new Set<string>();
      for (const name of kinds) {
        const own = affixes(mods.mods).filter((m) => canSpawn(m, mods.bases[name]!));
        own.forEach((def, i) => {
          const { text } = localTexts(def.text, language)[0] ?? { text: "" };
          if (done.has(text)) return;
          done.add(text);
          const signs = [...text].flatMap((c, at) => (lettersOf(c, language) ? [at] : []));
          const tier = 1 + own.filter((m) => m.kind === def.kind && m.type === def.type && m.level > def.level).length;
          for (const at of EVERY_SIGN ? signs : signs.length ? [signs[(i * 7) % signs.length]!] : [])
            for (const other of ["", language === "ru" ? "Ж" : language === "ko" ? "뷁" : "龘"]) {
              const seen = rolled(text.slice(0, at) + other + text.slice(at + 1));
              for (const found of knownLines(tooltip("", [{ text: seen, tier }]), mods, undefined, language, name)) {
                expect(ruleKey(found.def.text), `${name}: ${seen}`).toBe(ruleKey(def.text));
                known++;
              }
            }
        });
      }
    }
    expect(known).toBeGreaterThan(2000);
  }, 900_000);

  it("the wide signs of the Korean and Chinese recognitions, and Latin letters read in a Russian word", () => {
    const wide = lifeIn("zh-Hant").replace("(", "（").replace(")", "）").replace("+", "＋");
    expect(colours(tooltip(nameIn("Cinched Boots", "zh-Hant"), [{ text: [...wide].join(" "), tier: 3 }]), "zh-Hant")).toEqual([]); // digits apart
    expect(colours(tooltip(nameIn("Cinched Boots", "zh-Hant"), [{ text: wide.replace(/(\p{Script=Han})/gu, "$1 "), tier: 3 }]), "zh-Hant")).toEqual([COLORS.good]);
    expect(colours(tooltip(nameIn("Cinched Boots", "ru"), [{ text: lifeIn("ru").toUpperCase().replace(/М/g, "M").replace(/А/g, "A"), tier: 3 }]), "ru")).toEqual([COLORS.good]);
  });

  it("no item copied yet: the language is found, and English is tried first", () => {
    for (const language of ["en", ...LOCAL] as const) {
      const read = tooltip(nameIn("Cinched Boots", language), [{ text: lifeIn(language), tier: 3 }]);
      // Another alphabet is only read once an item was copied.
      const latin = (LATIN_LANGUAGES as readonly string[]).includes(language);
      expect(colours(read), language).toEqual(latin ? [COLORS.good] : []);
      expect(tooltipMarks(read, mods, life, COLORS).language).toBe(latin ? language : null);
      expect(tooltipMarks(read, mods, life, COLORS, undefined, language).language).toBe(language);
      expect(colours(read, language)).toEqual([COLORS.good]);
      expect(colours(read, language === "en" ? "fr" : "en")).toEqual([]);
    }
  });

  it("a waystone's fixed value, its tier, and a mark the map check saved in the game's words", () => {
    const ground = localTexts("Area has patches of Shocked Ground", "fr")[0]!.text;
    const read = (tier: string, added = " — Valeur fixe") => tooltip(nameIn("Waystone (Tier 15)", "fr").replace("15", tier), [{ text: ground + added, tier: 1 }]);
    const marked = profile({ brick: ["area has patches of shocked ground"] });
    expect(colours(read("15"), "fr", marked)).toEqual([COLORS.low]);
    expect(colours(read("15", " — Autre chose"), "fr", marked)).toEqual([]);
    expect(colours(read("99"), "fr", marked)).toEqual([]);
    const chests = localTexts("Map contains (2-3) additional Rare Chests", "fr")[0]!.text;
    const tablet = tooltip(nameIn("Breach Tablet", "fr"), [{ text: rolled(chests), tier: 1 }]);
    const [own, english] = [statKey(rolled(chests)), "map contains # additional rare chests"];
    expect(colours(tablet, "fr", profile({ wanted: [own] }))).toEqual([COLORS.good]);
    expect(colours(tablet, "fr", profile({ wanted: [own], brick: [english] }))).toEqual([]);
  });

  it("the numbers of a text whose order changes go back to their English place", () => {
    for (const language of LOCAL) {
      const moved = [...mods.mods, ...mods.desecrated].flatMap((m) => localTexts(m.text, language).filter((t) => t.order).map((t) => ({ m, t })));
      expect(moved.length > 0, language).toBe(language !== "ru");
      for (const { m, t } of moved) {
        const numbers = (text: string) => text.match(DATA) ?? [];
        expect(t.order!.map((at) => numbers(t.text)[at])).toEqual([...numbers(m.text)]);
      }
    }
  });
});
