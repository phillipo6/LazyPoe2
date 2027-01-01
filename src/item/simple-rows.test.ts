// The rows the simple price check shows, out of those of the full one.
import { describe, expect, it } from "vitest";
import { modData } from "../mod-data";
import rareGloves from "./fixtures/rare-gloves.txt?raw";
import { parseItem } from "./parser";
import { SIMPLE_ROWS, simpleRows, withoutRanges } from "./simple-rows";
import type { ModData } from "./possible-mods";
import { presetPicks, startOptions, tradeRows, type Picks, type TradeRow } from "./trade";

const row = (key: string, more: object = {}) => ({ key, group: "prefix", label: key, tier: 3, target: { id: key }, ...more }) as unknown as TradeRow;
const ticks = (...keys: string[]): Picks => Object.fromEntries(keys.map((k) => [k, { checked: true }]));
const keys = (rows: TradeRow[]) => rows.map((r) => r.key);

describe("simple rows", () => {
  it("shows five rows at most, the ticked ones first, in the item's order", () => {
    const rows = ["a", "b", "c", "d", "e", "f", "g"].map((k, i) => row(k, { tier: i + 1 }));
    expect(keys(simpleRows(rows, ticks("f", "g")))).toEqual(["a", "b", "c", "f", "g"]);
    expect(keys(simpleRows(rows, ticks("a", "b", "c", "d", "e", "f", "g")))).toEqual(["a", "b", "c", "d", "e"]);
  });
  it("a total stands for its modifiers, unless they are the ones ticked", () => {
    const rows = [row("fire", { partOf: ["total"] }), row("cold", { partOf: ["total"] }), row("total", { group: "total", parts: ["fire", "cold"], tier: undefined }), row("life")];
    expect(keys(simpleRows(rows, ticks("fire", "cold", "total")))).toEqual(["total", "life"]);
    expect(keys(simpleRows(rows, ticks("fire")))).toEqual(["fire", "life"]);
    expect(keys(simpleRows(rows, {}))).toEqual(["total", "life"]);
  });
  it("leaves out what says nothing of the price until it is ticked", () => {
    const rows = [row("ilvl", { group: "property", tier: undefined }), row("life")];
    expect(keys(simpleRows(rows, {}))).toEqual(["life"]);
    expect(keys(simpleRows(rows, ticks("ilvl")))).toEqual(["ilvl", "life"]);
  });
  it("of a real item: its default ticks are among them", () => {
    const item = parseItem(rareGloves)!, found = tradeRows(item, modData as unknown as ModData), picks = presetPicks(found, "similar", startOptions(item));
    const shown = simpleRows(found.rows, picks);
    expect(shown.some((r) => picks[r.key]?.checked)).toBe(true);
    expect(shown.length).toBeGreaterThan(2);
    expect(shown.length).toBeLessThanOrEqual(SIMPLE_ROWS);
  });
  it("labels without the rolls' ranges", () => {
    expect(withoutRanges("12(11-14)% increased Attack Speed")).toBe("12% increased Attack Speed");
    expect(withoutRanges("Adds 3(2-4) to 9(8-10) Fire Damage (Local)")).toBe("Adds 3 to 9 Fire Damage (Local)");
  });
});
