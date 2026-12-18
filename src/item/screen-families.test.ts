import { describe, expect, it } from "vitest";
import modData from "../data/mod-data.json";
import { matchScreen } from "./screen-read";
import { screenFamilies } from "./screen-families";
import type { ModData } from "./possible-mods";

describe("screenFamilies", () => {
  it("finds the Well of Souls' tiers from the base named on screen, no item checked", () => {
    const data = modData as unknown as ModData;
    const lines = [
      { text: "FARIDUN MASK", x: 950, y: 10, width: 200, height: 26 },
      { text: "1.2 LIFE REGENERATION PER SECOND", x: 336, y: 670, width: 376, height: 24 },
      { text: "10% INCREASED MANA COST EFFICIENCY", x: 314, y: 778, width: 420, height: 24 },
      { text: "+5 TO INTELLIGENCE", x: 418, y: 886, width: 210, height: 24 },
    ];
    const found = matchScreen(lines, screenFamilies(null, lines, data));
    expect(found.map((m) => m.rank)).toEqual([8, 1, 9]);
    expect(found[2].x + found[2].width).toBe(628);
  });
});
