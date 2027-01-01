import { describe, expect, it, vi } from "vitest";
import type { Favours, Known, Quote, Reward } from "./ritual";

vi.stubGlobal("window", { addEventListener: () => {} });
vi.stubGlobal("localStorage", { getItem: () => null, setItem: () => {} });
const { ritualLayer, progressText, setText, waitText, WORDS } = await import("./ritual");

const quote = (value: number, more: Partial<Quote> = {}): Quote => ({ base: "Base", value, listings: 50, corrupted: false, wide: false, ...more });
// In divines, as a trade league: 1 div = 100 ex.
const known = (more: Partial<Known> = {}): Known => ({
  values: { "Omen of A": 0.12, "Omen of B": 3.1, Orb: 0.02 }, worth: { divine: 1, exalted: 0.01 }, units: ["exalted", "divine"],
  uniques: { Plain: [quote(0.05)], Based: [quote(1), quote(6, { base: "Other" })], Near: [quote(0.05), quote(0.06)], Rolled: [quote(2, { wide: true })], Cheap: [quote(0.03, { wide: true })], Rare: [quote(2, { listings: 2 })], Both: [quote(0.05), quote(9, { corrupted: true })], Vaaled: [quote(0.05, { corrupted: true })] },
  key: "Ctrl + D", highlight: true, note: "poe.ninja · 5 min ago", ...more,
});
let next = 0;
const reward = (name: string | null, kind: Reward["kind"] = "unique"): Reward => ({ x: (next += 70), y: 300, width: 70, height: 70, kind: name ? kind : null, name });
const layer = (rewards: Reward[], more?: Partial<Known>, state: Favours["state"] = "ready") => ritualLayer({ state, right: 1250, top: 356, bottom: 1057, cell: 70, rewards }, known(more));

describe("the prices of the Ritual's rewards", () => {
  it("a sure price is in its cell, the best one stands out and is in the column", () => {
    const { bands, best, cases } = layer([reward("Omen of A", "omen"), reward("Omen of B", "omen"), reward("Plain")]);
    expect(bands.map((b) => [b.text, !!b.best, b.number])).toEqual([["12 ex", false, undefined], ["3.1 div", true, undefined], ["5 ex", false, undefined]]);
    expect(best).toEqual({ text: "3.1 div", name: "Omen of B" });
    expect(cases).toEqual([]);
    expect(layer([reward("Omen of A", "omen"), reward("Plain")], { highlight: false }).bands.some((b) => b.best)).toBe(false);
    expect(layer([reward("Plain")]).bands[0]!.best).toBeUndefined();
  });

  it("a reward that isn't recognised has no price, one number for all of them, and is never the best", () => {
    const { bands, cases, best } = layer([reward(null), reward(null)]);
    expect(bands.map((b) => [b.text, b.number])).toEqual([["?", 1], ["?", 1]]);
    expect(cases).toEqual([{ number: 1, title: "Not recognised", name: undefined, text: undefined }]);
    expect(best).toBeUndefined();
  });

  it.each([
    ["Based", "1–6 div"], ["Rolled", "check"], ["Rare", "check"], ["Vaaled", "check"], ["Unknown", "no price"],
    ["Near", "6 ex"], ["Cheap", "3 ex"], ["Both", "5 ex"],
  ])("the unique %s: %s", (name, text) => {
    const { bands, cases, best, hint } = layer([reward(name)]);
    expect(bands[0]!.text).toBe(text);
    // Without a sure price: a number, what to do, and never the best.
    const sure = / ex$/.test(text);
    expect([cases.length, !!best, bands[0]!.number]).toEqual(sure ? [0, true, undefined] : [1, false, 1]);
    if (!sure) expect(cases[0]!.name).toBe(name);
    expect(hint).toBe(sure ? undefined : "Numbered: hover it in the game, then press Ctrl + D.");
  });

  it("a stack isn't counted: the price of one, to check", () => {
    const { bands, cases } = layer([reward("Orb", "stack")]);
    expect(bands[0]!.text).toBe("check");
    expect(cases[0]!.text).toMatch(/^2 ex each\./);
  });

  it("without poe.ninja's uniques, or a unit, nothing is made up", () => {
    expect(layer([reward("Plain")], { uniques: undefined }).bands[0]!.text).toBe("check");
    expect(layer([reward("Omen of Z", "omen")]).bands[0]!.text).toBe("no price");
    expect(layer([reward("Omen of A", "omen")], { units: ["chaos"] }).bands[0]!.text).toBe("12 ex");
  });

  it("off, or without its pictures: one line, no band", () => {
    for (const state of ["off", "missing"] as const) {
      const { bands, cases, line } = layer([], {}, state);
      expect([bands, cases]).toEqual([[], []]);
      expect(line).toContain("Options → Experimental");
    }
  });
});

it("the option's words: the measured weight, the server, and GGG's own sentence", () => {
  expect(WORDS.what).toMatch(/1,100 pictures.*15 MB.*web\.poecdn\.com/);
  expect(WORDS.where).toMatch(/about 5 MB/);
  expect(WORDS.position).toContain("Under no circumstances, without the prior written approval of Grinding Gear Games, may you:");
  expect(WORDS.position).toMatch(/Utilise any automated software or ‘bots’ in relation to your access or use of the Website, Materials or Services\./);
  expect(WORDS.position).toContain("Adapt, reproduce, store, distribute […] any part of the Website, Materials or Services other than in accordance with the Licence.");
  expect(WORDS.notice).toBe("This product isn't affiliated with or endorsed by Grinding Gear Games in any way.");
  expect(progressText({ done: 312, total: 1109, bytes: 4_160_000 })).toBe("312 of 1,109 pictures · 4.2 MB received");
  expect(progressText({ done: 0, total: 0, bytes: 0 })).toMatch(/list/);
  expect(setText({ at: 1798700400, count: 1109, bytes: 5_104_766 })).toMatch(/^1,109 pictures, downloaded on 31 December 2026, 5\.1 MB/);
  expect([waitText(40), waitText(300)]).toEqual(["Try again in 40 s.", "Try again in 5 minutes."]);
});
