import "./every-language";
import { afterEach, describe, expect, it } from "vitest";
import { language } from "./i18n";
import type { TierMatch } from "./item/screen-families";
import { screenMessage } from "./screen-message";
import { NO_BINDING, type Binding, type Settings } from "./settings";

const key = (label: string): Binding => ({ code: "Key", vk: 1, modifiers: [], label });
const settings = (modCheck: Binding, alt?: Binding) =>
  ({ shortcuts: { modCheck, modCheckSticky: NO_BINDING, screenRead: key("Alt + B") }, altShortcuts: { modCheck: alt ?? NO_BINDING } }) as unknown as Settings;
const unsure = [{ unsure: true }] as TierMatch[];
const say = (s: Settings) => screenMessage({ from: "unknown" }, unsure, s)?.text;

afterEach(() => void (language.value = "en"));

describe("screenMessage", () => {
  it("names the item the tiers are for", () => {
    expect(screenMessage({ from: "last", base: "Cavalry Boots" }, unsure, null)).toEqual({ kind: "item", text: "Tiers for: Cavalry Boots" });
    language.value = "fr";
    expect(screenMessage({ from: "screen", base: "Cavalry Boots" }, unsure, null)?.text).toBe("Tiers pour : Bottes de cavalerie");
    language.value = "es";
    expect(screenMessage({ from: "screen", base: "Cavalry Boots" }, unsure, null)?.text).toBe("Grados para: Botas de caballería");
    language.value = "ru";
    expect(screenMessage({ from: "screen", base: "Cavalry Boots" }, unsure, null)?.text).toBe("Тиры для: Кавалерийские сапоги");
  });

  it("says what to do with the player's own keys", () => {
    expect(say(settings(key("Alt + V")))).toBe("Item not recognised. Hover it and press Alt + V, then press Alt + B again.");
    expect(say(settings(NO_BINDING, key("Mouse Back")))).toContain("press Mouse Back,");
    expect(say(settings(NO_BINDING))).toContain("Options → Shortcuts");
    language.value = "fr";
    expect(say(settings(key("Alt + V")))).toBe("Objet non reconnu. Survolez-le et appuyez sur Alt + V, puis de nouveau sur Alt + B.");
    language.value = "es";
    expect(say(settings(key("Alt + V")))).toBe("Objeto no reconocido. Pase el cursor sobre él y pulse Alt + V; después pulse Alt + B otra vez.");
  });

  it("says nothing when the tiers are the same on any item", () => {
    expect(screenMessage({ from: "unknown" }, [{ rank: 1 }] as TierMatch[], null)).toBeNull();
  });
});
