import "./every-language";
import { expect, it } from "vitest";
import modData from "./data/mod-data.json";
import rareGloves from "./item/fixtures/rare-gloves.txt?raw";
import { parseItem } from "./item/parser";
import { desecratedMods, possibleMods, type ModData } from "./item/possible-mods";
import { CURRENCIES, applyCurrency, omenIdle, omensFor, type Grade } from "./item/currency";
import { language, t } from "./i18n";

it.each(["fr", "es", "ru", "ko", "zh-Hant"] as const)("every currency message has a version in %s", (chosen) => {
  language.value = chosen;
  const data = modData as unknown as ModData;
  const gloves = parseItem(rareGloves)!;
  const items = [gloves, { ...gloves, rarity: "Magic", mods: gloves.mods.slice(0, 1) }, { ...gloves, rarity: "Normal", mods: [] }, { ...gloves, corrupted: true },
    // Nothing to remove, and modifiers to reveal: their own messages.
    { ...gloves, mods: gloves.mods.map((m) => ({ ...m, qualifier: "Fractured" })) },
    { ...gloves, mods: [0, 1].map(() => ({ kind: "prefix" as const, qualifier: "Desecrated", tags: [], lines: ["Desecrated Prefix"] })) }];
  const missing = new Set<string>();
  for (const item of items) {
    const possible = possibleMods(item, data)!;
    for (const c of CURRENCIES) {
      for (const g of (c.grades?.map((x) => x.id) ?? ["normal"]) as Grade[]) {
        const omenSets = [[], ...omensFor(c.id).map((o) => [o.name])];
        for (const omens of omenSets) {
          const out = applyCurrency(item, possible, c.id, g, { omens, desecrated: desecratedMods(item, data), essences: data.essences, itemClass: "Gloves" });
          for (const text of [out.error, out.note, out.info, out.removal, ...omens.map((o) => omenIdle(c.id, o, item))]) {
            if (!text) continue;
            const shown = t(text);
            // Translated sentence by sentence: what stays English is missing.
            for (const s of text.split(/(?<=[.!?])\s+/)) if (shown.includes(s) && t(s) === s) missing.add(s);
          }
        }
      }
      if (t(c.effect) === c.effect) missing.add(c.effect);
    }
  }
  language.value = "en";
  expect([...missing]).toEqual([]);
});
