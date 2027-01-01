import "../every-language";
import { expect, it } from "vitest";
import { GAME_TERMS, gameTermParts } from "./game-terms";
import { language, t } from "../i18n";
it("recognizes wrapped terms as one phrase without changing the modifier", () => {
  const text = "16% increased Fire Damage while on Full Energy Shield";
  const parts = gameTermParts(text);
  expect(parts.map(p => p.text).join("")).toBe(text);
  expect(parts.filter(p => p.definition).map(p => p.text)).toEqual(["Fire Damage"]);
  expect(gameTermParts("Wildfire Damage").every(p => !p.definition)).toBe(true);
});
it("recognizes the terms of a French item, defined in the interface language", () => {
  const part = gameTermParts("16% d'augmentation des dégâts de foudre").find(p => p.definition)!;
  expect(part.text).toBe("dégâts de foudre");
  for (const chosen of ["fr", "es", "ru", "ko", "zh-Hant"] as const) {
    language.value = chosen;
    for (const definition of Object.values(GAME_TERMS)) expect(t(definition)).not.toBe(definition);
  }
  language.value = "en";
});
