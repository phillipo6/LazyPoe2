import "../every-language";
import { afterEach, describe, expect, it } from "vitest";
import official from "./fixtures/trade-filters-official.json";
import rareGloves from "./fixtures/rare-gloves.txt?raw";
import rareCrossbow from "./fixtures/rare-crossbow.txt?raw";
import rareWaystone from "./fixtures/rare-waystone.txt?raw";
import uniqueBelt from "./fixtures/unique-belt.txt?raw";
import { language } from "../i18n";
import { tradeTexts } from "../i18n-game";
import { modData, readItem } from "../mod-data";
import { impliedTotals, DEFAULT_TRADE_OPTIONS, presetPicks, startRarity, tradeQuery, tradeRows } from "./trade";
import {
  activeFilters, buildExchangeQuery, buildQuery, loggedQuery, checkSort, emptyExchange, emptySearch, exchangeSiteUrl, filterMatches, findNames, findStats, needsLogin, newGroup,
  searchFromQuery, setFilter, siteUrl, sortChoices, startFromItem, statText, STATS, TRADE_DATA, type AdvancedSearch,
} from "./advanced-trade";

const LIFE = "explicit.stat_3299347043";
const MANA = "explicit.stat_1050105434";
const fromUrl = (url: string) => JSON.parse(decodeURIComponent(url.split("?q=")[1]!));

/** A search using a bit of everything. */
function rich(): AdvancedSearch {
  const s = emptySearch("any");
  Object.assign(s, { name: "Beetlebite", type: "Velour Shoes", disc: "legacy" });
  setFilter(s, "type_filters", "ilvl", { min: 80, max: 100 });
  setFilter(s, "trade_filters", "price", { min: 1, max: 5, option: "divine" });
  setFilter(s, "trade_filters", "account", { input: "Name#1234" });
  setFilter(s, "misc_filters", "corrupted", { option: "false" });
  s.off = ["misc_filters"];
  s.stats = [
    { type: "and", rows: [{ id: LIFE, min: 50 }, { id: MANA, max: 20, disabled: true }] },
    { type: "count", min: 1, max: 2, rows: [{ id: LIFE }, { id: MANA }] },
    { type: "weight2", min: 100, disabled: true, rows: [{ id: LIFE, weight: 2 }] },
    { type: "not", rows: [{ id: "enchant.stat_2954116742|57190" }] },
  ];
  s.sort = { key: `stat.${LIFE}`, dir: "desc" };
  return s;
}

describe("the site's lists", () => {
  it("hold every filter and choice of the official list", () => {
    expect(TRADE_DATA.filters).toEqual(official.result);
    expect(STATS.length).toBeGreaterThan(9000);
    expect(TRADE_DATA.exchange.flatMap((g) => g.entries).length).toBeGreaterThan(600);
  });
  it("find a stat by its words, a number standing for its #, the plain one first", () => {
    expect(findStats("maximum life").found[0]!.text).toMatch(/maximum Life/);
    expect(findStats("+50 to maximum life", "Explicit").found[0]).toMatchObject({ id: LIFE, group: "Explicit" });
    expect(findStats("empty prefix").found[0]!.id).toBe("pseudo.pseudo_number_of_empty_prefix_mods");
    expect(findStats("", "Pseudo", 1000).total).toBe(STATS.filter((s) => s.group === "Pseudo").length);
    expect(findStats("  ")).toEqual({ found: [], total: 0 });
  });
  it("find a unique, a base and a gem by name", () => {
    expect(findNames("headhunter").found[0]).toMatchObject({ name: "Headhunter" });
    expect(findNames("gold ring").found[0]).toMatchObject({ name: "", type: "Gold Ring" });
    expect(findNames("beetlebite legacy").found[0]).toMatchObject({ disc: "legacy" });
  });
});

describe("the filter finder", () => {
  it("answers the English name and the one shown in the player's language", () => {
    const section = TRADE_DATA.filters.find((s) => s.id === "equipment_filters")!;
    const evasion = section.filters.find((f) => f.id === "ev")!;
    const shown = (text: string) => (text === evasion.text ? "Évasion" : text);
    expect(filterMatches(section, evasion, "évasion", shown)).toBe(true);
    expect(filterMatches(section, evasion, "evasion", shown)).toBe(true);
    expect(filterMatches(section, evasion, "armure", shown)).toBe(false);
  });
});

describe("the query", () => {
  it("an empty search asks for nothing but the listing type and the order", () => {
    expect(buildQuery(emptySearch("securable"))).toEqual({ query: { status: { option: "securable" }, stats: [{ type: "and", filters: [] }] }, sort: { price: "asc" } });
  });
  it("has everything asked, and leaves out what is switched off", () => {
    expect(buildQuery(rich())).toEqual({
      query: {
        status: { option: "any" },
        name: { option: "Beetlebite", discriminator: "legacy" },
        type: "Velour Shoes",
        stats: [
          { type: "and", filters: [{ id: LIFE, value: { min: 50 }, disabled: false }] },
          { type: "count", value: { min: 1, max: 2 }, filters: [{ id: LIFE, value: {}, disabled: false }, { id: MANA, value: {}, disabled: false }] },
          { type: "weight2", value: { min: 100 }, disabled: true, filters: [] },
          { type: "not", filters: [{ id: "enchant.stat_2954116742|57190", value: {}, disabled: false }] },
        ],
        filters: {
          type_filters: { filters: { ilvl: { min: 80, max: 100 } } },
          trade_filters: { filters: { account: { input: "Name#1234" }, price: { min: 1, max: 5, option: "divine" } } },
        },
      },
      sort: { [`stat.${LIFE}`]: "desc" },
    });
  });
  it("opens on the site with everything, what is off included, and comes back the same", () => {
    const s = rich();
    const sent = fromUrl(siteUrl(s, "Standard"));
    expect(sent).toEqual(buildQuery(s, true));
    expect(sent.query.filters.misc_filters).toEqual({ disabled: true, filters: { corrupted: { option: "false" } } });
    expect(sent.query.stats[0].filters[1]).toEqual({ id: MANA, value: { max: 20 }, disabled: true });
    expect(searchFromQuery(sent)).toEqual(s);
  });
  it("too long for an address: what is switched off goes, the search stays the same", () => {
    const s = emptySearch();
    s.stats[0]!.rows = [{ id: LIFE, min: 5 }, ...Array.from({ length: 80 }, () => ({ id: MANA, min: 5, disabled: true }))];
    expect(fromUrl(siteUrl(s, "Standard"))).toEqual(buildQuery(s));
  });
  it("free text goes as the site's own text search", () => {
    const s = emptySearch();
    s.term = " headhunter ";
    expect(buildQuery(s).query.term).toBe("headhunter");
  });
  it("a filter asking for nothing is not sent, nor listed as active", () => {
    const s = emptySearch();
    setFilter(s, "type_filters", "ilvl", { min: 80 });
    setFilter(s, "type_filters", "ilvl", { min: undefined });
    setFilter(s, "misc_filters", "corrupted", { option: "" });
    expect(buildQuery(s).query.filters).toBeUndefined();
    expect(activeFilters(s)).toEqual([]);
  });
});

it("every active filter is listed, and clearing them all leaves an empty search", () => {
  const s = rich();
  const list = activeFilters(s);
  expect(list.map((a) => a.key)).toEqual(["name", "type_filters.ilvl", "misc_filters.corrupted", "trade_filters.account", "trade_filters.price", "stat.0.0", "stat.1.0", "stat.1.1", "stat.2.0", "stat.3.0"]);
  expect(list.find((a) => a.key === "misc_filters.corrupted")!.off).toBe(true);
  expect(list.find((a) => a.key === "trade_filters.price")!.value).toBe("1–5 Divine Orb");
  for (let next = activeFilters(s)[0]; next; next = activeFilters(s)[0]) next.clear(s);
  expect(buildQuery(s, true).query.filters).toBeUndefined();
});

it("orders by a modifier or a weighted sum only while it is in the search", () => {
  const s = rich();
  expect(sortChoices(s).map((c) => c.key)).toEqual(expect.arrayContaining(["price", "indexed", "ilvl", `stat.${LIFE}`]));
  expect(sortChoices(s).some((c) => c.key.startsWith("statgroup"))).toBe(false);
  s.stats[2]!.disabled = false;
  expect(sortChoices(s).map((c) => c.key)).toContain("statgroup.2");
  expect(needsLogin(s)).toBe(true);
  s.stats = [newGroup()];
  checkSort(s);
  expect(s.sort).toEqual({ key: "price", dir: "asc" });
});

describe("from a copied item", () => {
  it.each([["gloves", rareGloves], ["crossbow", rareCrossbow], ["waystone", rareWaystone], ["belt", uniqueBelt]])("%s: the same search as the price check, the unticked modifiers ready but off", (_, text) => {
    const item = readItem(text)!;
    const options = { ...DEFAULT_TRADE_OPTIONS, rarity: startRarity(item, "none") };
    const found = tradeRows(item, modData);
    const picks = presetPicks(found, "similar", options);
    const { search, hints } = startFromItem(item, modData);
    expect(buildQuery(search)).toEqual(tradeQuery(found, picks, options, item));
    const off = search.stats[0]!.rows.filter((r) => r.disabled);
    // A total its only modifier already asks for is off too.
    const implied = impliedTotals(found.rows, picks);
    expect(off).toHaveLength(found.rows.filter((r) => r.target.kind === "stat" && (!picks[r.key]?.checked || implied.has(r.key))).length);
    for (const r of search.stats.flatMap((g) => g.rows)) expect(statText(r.id), r.id).not.toBe(r.id);
    expect(hints["type_filters.ilvl"]).toBe(item.itemLevel);
  });
});

describe("the bulk exchange", () => {
  it("asks for what is chosen, and only the options set", () => {
    const x = emptyExchange("online");
    x.want = ["divine"];
    // The one item wanted never pays for itself.
    expect(buildExchangeQuery(x)).toEqual({ query: { status: { option: "online" }, have: ["exalted", "chaos"], want: ["divine"] }, sort: { have: "asc" }, engine: "new" });
    Object.assign(x, { have: ["exalted"], minimum: 5, fulfillable: true, account: " Name#1234 ", collapse: true });
    expect(buildExchangeQuery(x).query).toEqual({ status: { option: "online" }, have: ["exalted"], want: ["divine"], minimum: 5, fulfillable: true, account: "Name#1234", collapse: true });
    expect(fromUrl(exchangeSiteUrl(x, "Standard")).exchange).toEqual(buildExchangeQuery(x).query);
  });
});

describe("in Russian", () => {
  afterEach(() => void (language.value = "en"));
  it("finds a modifier, a total and a name by their Russian words, and still in English", () => {
    language.value = "ru";
    const shown = tradeTexts()!;
    expect(shown.text("+# total to Strength")).toBe("Всего +# к силе");
    expect(findStats("максимуму здоровья", "Explicit", 5, shown).found.map((s) => s.id)).toContain(LIFE);
    expect(findStats("maximum life", "Explicit", 5, shown).found[0]!.id).toBe(LIFE);
    expect(findNames("охотник за головами", 5, shown).found[0]).toMatchObject({ name: "Headhunter" });
    // "ё" or "е": both are typed.
    const yo = findNames("золоченый доспех", 5, shown).found.map((n) => n.type);
    expect(yo.length).toBeGreaterThan(0);
    expect(findNames("золочёный доспех", 5, shown).found.map((n) => n.type)).toEqual(yo);
  });
  it("French keeps the site's English texts", () => {
    language.value = "fr";
    expect(tradeTexts()).toBeUndefined();
  });
});

it("a problem recording never says which seller was asked for", () => {
  const search = emptySearch("securable");
  setFilter(search, "trade_filters", "account", { input: "SomePlayer#1234" });
  expect(JSON.stringify(buildQuery(search))).toContain("SomePlayer#1234");
  expect(loggedQuery(buildQuery(search))).toContain('"account":"(a seller)"');
  expect(loggedQuery(buildQuery(search))).not.toContain("SomePlayer");
});
