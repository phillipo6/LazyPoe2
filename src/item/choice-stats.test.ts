// The trade site's stats with a choice ("<stat>|<option>": "Grants Lesser Molten Affinity"), as the game
// copies them: "(...)" or "()" after the choice, " — Unscalable Value" at the end of the line.
import "../every-language";
import { describe, expect, it } from "vitest";
import trade from "../data/trade-data.json";
// @ts-expect-error a script, without types
import { parseStats } from "../../scripts/trade-site.mjs";
import { modData as bundled, readItem } from "../mod-data";
import demand from "./fixtures/unique-affinity-jewel.txt?raw";
import { buildQuery, startFromItem } from "./advanced-trade";
import { compareEffects } from "./compare-effects";
import { compareListing } from "./compare-listing";
import { mapLines } from "./map-check";
import type { ParsedItem } from "./parser";
import type { ModData } from "./possible-mods";
import { presetPicks, startOptions, tradeQuery, tradeRows, type TradeOptions } from "./trade";

/** The site's groups, as it answers them. */
const groups = trade.statGroups.map((g, i) => ({ id: g.id, entries: (trade.stats as [string, string, number[]][]).filter((s) => s[2].includes(i)).map(([id, text]) => ({ id: `${g.id}.${id}`, text })) }));
// Read by the script of the daily update, so that these tests hold whatever the site lists later.
const modData: ModData = { ...bundled, trade: parseStats(groups).trade };
const explicit = trade.statGroups.findIndex((g) => g.id === "explicit");
const choices = (trade.stats as [string, string, number[]][]).filter(([id, , groups]) => id.includes("|") && groups.includes(explicit)).map(([id, text]) => ({ id: `explicit.${id}`, text }));
const affinities = choices.filter((c) => / Affinity$/.test(c.text));

/** The jewel with these modifiers instead of its own. */
const jewel = (...mods: string[]): ParsedItem =>
  readItem(demand.replace(/\{ Unique Modifier \}[^]*?(?=\r?\n--------\r?\nHer)/, mods.map((m) => `{ Unique Modifier }\n${m}`).join("\n")))!;
const asCopied = (text: string) => `${text}(...) — Unscalable Value`;
const query = (item: ParsedItem, options: Partial<TradeOptions> = {}, preset: "similar" | "exact" = "similar") => {
  const found = tradeRows(item, modData), opts = startOptions(item, options);
  return tradeQuery(found, presetPicks(found, preset, opts), opts, item) as any;
};
/** As the site answers it: with the option apart, as a value, it finds nothing. */
const asked = (id: string) => ({ id, value: {}, disabled: false });

describe("affinities", () => {
  it("reads every one of the site's list, in its three ranks, by its own option", () => {
    const rank = (word: string) => affinities.filter((a) => a.text.startsWith(`Grants ${word} `)).length;
    expect([rank("Lesser"), rank("Moderate"), rank("Greater"), affinities.length]).toEqual([19, 59, 19, 97]);
    for (const { id, text } of affinities) {
      const found = tradeRows(jewel(asCopied(text)), modData);
      expect(found.unknown, text).toEqual([]);
      expect(found.rows.map((r) => [r.label, r.target, r.flag]), text).toEqual([[text, { kind: "stat", id }, true]]);
    }
  });

  it("reads those of the bundled data, and one the site adds, with nothing to change but the data", () => {
    const listed = Object.entries(bundled.trade!).filter(([key]) => / affinity$/.test(key));
    expect(listed.length).toBeGreaterThan(0);
    for (const [key, ids] of listed) expect(tradeRows(jewel(asCopied(key)), bundled).rows.map((r) => r.target), key).toEqual([{ kind: "stat", id: `explicit.stat_${ids.e}` }]);
    const added = groups.map((g) => (g.id === "explicit" ? { ...g, entries: [...g.entries, { id: "explicit.stat_1867001943|999", text: "Grants Lesser Brand New Affinity" }, { id: "explicit.stat_77|5", text: "Grants Perfect Molten Affinity" }] } : g));
    const later: ModData = { ...bundled, trade: parseStats(added).trade };
    const item = jewel(asCopied("Grants Lesser Brand New Affinity"), asCopied("Grants Perfect Molten Affinity"));
    expect(tradeRows(item, bundled).rows).toEqual([]);
    expect(tradeRows(item, later).rows.map((r) => r.target)).toEqual([{ kind: "stat", id: "explicit.stat_1867001943|999" }, { kind: "stat", id: "explicit.stat_77|5" }]);
  });

  it("searches both of any two, those of one rank included, never as one", () => {
    let pairs = 0;
    affinities.forEach((a, i) => affinities.slice(i + 1).forEach((b) => {
      pairs++;
      const item = jewel(asCopied(a.text), asCopied(b.text));
      const { rows, unknown } = tradeRows(item, modData);
      const filters = query(item).query.stats;
      if (unknown.length || rows.length !== 2 || JSON.stringify(filters) !== JSON.stringify([{ type: "and", filters: [asked(a.id), asked(b.id)] }]))
        expect.unreachable(`${a.text} + ${b.text}: ${JSON.stringify(filters)}`);
    }));
    expect(pairs).toBe((97 * 96) / 2);
  }, 60_000);

  it("ticks them at first, as they tell copies apart; the user's options still decide", () => {
    const item = readItem(demand)!;
    const both = [asked("explicit.stat_1867001943|1"), asked("explicit.stat_3850797892|49")];
    expect(query(item)).toMatchObject({ query: { name: "Pale Sovereign's Demand", type: "Diamond", stats: [{ filters: both }] } });
    expect(query(item, { uniqueTicks: "all" }).query.stats[0].filters).toEqual(both);
    expect(query(item, { uniqueTicks: "none" }).query.stats[0].filters).toEqual([]);
    expect(query(item, { startTicks: "none" }).query.stats[0].filters).toEqual([]);
  });

  it("opens Advanced Trading with them, ticked or not", () => {
    const item = readItem(demand)!;
    const ids = ["explicit.stat_1867001943|1", "explicit.stat_3850797892|49"];
    const start = startFromItem(item, modData);
    expect(start.search.stats[0]!.rows).toEqual(ids.map((id) => ({ id })));
    expect(buildQuery(start.search).query.stats[0].filters.map((f: any) => f.id)).toEqual(ids);
    expect(startFromItem(item, modData, { uniqueTicks: "none" }).search.stats[0]!.rows).toEqual(ids.map((id) => ({ id, disabled: true })));
  });

  it("compares them by their choice, without the copy's notes", () => {
    const [lesser, moderate, other] = ["Grants Lesser Molten Affinity", "Grants Moderate Idolatry Affinity", "Grants Moderate Berserk Affinity"];
    const mine = readItem(demand)!;
    expect(mine.mods.map((m) => m.lines)).toEqual([[lesser], [moderate]]);
    expect(mapLines(mine, { name: "", danger: [], wanted: [] }).map((l) => l.text)).toEqual([lesser, moderate]);
    // A listing has none of the notes.
    for (const compare of [(a: ParsedItem, b: ParsedItem) => compareEffects(a, b, modData), (a: ParsedItem, b: ParsedItem) => compareListing(a, b, modData).effects]) {
      expect(compare(jewel(lesser!, moderate!), mine)).toEqual([]);
      expect(compare(jewel(lesser!, other!), mine).map((e) => [e.kind, e.line])).toEqual([["added", other], ["removed", moderate]]);
    }
  });

  it("reads them in the other languages the data has, and with their English name left in", () => {
    const local = { ru: "Дарует", "zh-Hant": "賦予", ko: "" } as const;
    for (const [language, grants] of Object.entries(local)) {
      const texts = Object.entries(modData[language as "ru"]!.toEnglish).filter(([, english]) => / affinity$/.test(english) && english.startsWith("grants "));
      expect(texts).toHaveLength(97);
      const idOf = new Map(affinities.map((a) => [a.text.toLowerCase(), a.id]));
      for (const [text, english] of texts) expect(tradeRows({ ...jewel(`${text}(...)`), language: language as "ru" }, modData).rows.map((r) => r.target.kind === "stat" && r.target.id), text).toEqual([idOf.get(english)]);
      if (grants) for (const a of affinities) expect(tradeRows({ ...jewel(`${grants}${language === "ru" ? " " : ""}${a.text.slice(7)}(...)`), language: language as "ru" }, modData).rows.map((r) => r.target.kind === "stat" && r.target.id)).toEqual([a.id]);
    }
  });
});

describe("every stat with a choice", () => {
  /** With numbers in place of "#", and the notes where the game puts them. */
  const copied = (text: string) => {
    const valued = text.replace(/\+#/g, "+3(1-4)").replace(/#/g, "1234(100-8000)");
    const noted = / can be Allocated/.test(text) ? valued.replace(" can be Allocated", "() can be Allocated") : / Skills$/.test(text) ? valued.replace(/ Skills$/, "(...) Skills") : valued.replace(/(?=\n|$)/, "(...)");
    return `${noted} — Unscalable Value`;
  };

  /** Each stat id's text on the site, without a choice and of any group too. */
  const siteText = new Map((trade.stats as [string, string][]).map(([id, text]) => [`explicit.${id}`, text]));

  it("is read from a copy, by its own option", () => {
    const wrong: string[] = [];
    for (const { id, text } of choices) {
      const { rows, unknown } = tradeRows(jewel(copied(text)), modData);
      const target = rows[0]?.target;
      // The same text for two options (two passives of one name): either one.
      const ids = target?.kind === "stat" ? [target.id, ...(target.alts ?? [])] : [];
      if (unknown.length || rows.length !== 1 || !ids.includes(id)) wrong.push(`${id} ${text}: ${ids.join()} ${unknown.join(" / ")}`);
      const others = ids.filter((x) => x !== id && choices.find((c) => c.id === x)?.text !== text && siteText.get(x) !== text);
      if (others.length) wrong.push(`${text}: also ${others.join()}`);
    }
    expect(wrong).toEqual([]);
  });

  it("keeps the value of the skill levels, and never compares a jewel's seed", () => {
    const levels = choices.find((c) => c.text === "+# to Level of all Tornado Shot Skills")!;
    const item = jewel(copied(levels.text));
    expect(query(item).query.stats[0].filters).toEqual([{ id: levels.id, value: { min: 3 }, disabled: false }]);
    const seed = choices.find((c) => / Vorana\n/.test(c.text))!;
    expect(query(jewel(copied(seed.text)), {}, "exact").query.stats[0].filters).toEqual([asked(seed.id)]);
  });
});

