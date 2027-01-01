import "./every-language";
import { describe, expect, it, vi } from "vitest";
import { applyLanguage, language, t } from "./i18n";
import { PENDING_TRANSLATION } from "./i18n-pending";
import { itemModText, modText, gameName, tradeTexts } from "./i18n-game";

describe("French interface", () => {
  it("translates fixed texts, templates and texts built in code", () => {
    language.value = "fr";
    expect(t("Prefixes")).toBe("Préfixes");
    expect(t("{n} free", { n: 2 })).toBe("2 libre(s)");
    expect(t("Needs a Rare item.")).toBe("Demande un objet rare.");
    expect(t("No free affix: 3 prefixes and 3 suffixes at most.")).toBe("Aucun affixe libre : au plus 3 préfixes et 3 suffixes.");
    expect(t("Removes a random prefix first: the removed one's family can come back too.")).toBe(
      "Retire d'abord un préfixe aléatoire : la famille retirée peut revenir aussi.",
    );
    // Several sentences joined in code.
    expect(t("The item is full: a random modifier is removed first. Omen: adds two modifiers.")).toBe(
      "L'objet est plein : un modificateur aléatoire est d'abord retiré. Omen : ajoute deux modificateurs.",
    );
    expect(t("Something not in the dictionary.")).toBe("Something not in the dictionary.");
    expect(gameName("Exalted Orb")).toBe("Orbe exalté");
    expect(modText("+(80-89) to maximum Mana")).toBe("+(80-89) de Mana maximal");
  });

  it("keeps English as is", () => {
    language.value = "en";
    expect(t("Prefixes")).toBe("Prefixes");
    expect(t("{n} free", { n: 2 })).toBe("2 free");
    expect(gameName("Exalted Orb")).toBe("Exalted Orb");
  });
});

describe("Spanish interface", () => {
  it("translates the interface and game data into Spanish", () => {
    language.value = "es";
    expect(t("Prefixes")).toBe("Prefijos");
    expect(t("{n} free", { n: 2 })).toBe("2 libre(s)");
    expect(t("No free affix: 3 prefixes and 3 suffixes at most.")).toBe("No hay afijos libres: como máximo 3 prefijos y 3 sufijos.");
    expect(t("Removes a random prefix first: the removed one's family can come back too.")).toContain("un prefijo aleatorio");
    expect(t("Something not in the dictionary.")).toBe("Something not in the dictionary.");
    expect(gameName("Exalted Orb")).toBe("Orbe exaltado");
    expect(modText("+(80-89) to maximum Mana")).toContain("maná máximo");
    expect(itemModText("+(25-27) to Intelligence", "fr")).not.toBe("+(25-27) to Intelligence");
    language.value = "en";
  });

  it("is only used when chosen: a Spanish Windows stays in English", () => {
    const dom = globalThis as { document?: unknown };
    const before = dom.document;
    dom.document = { documentElement: {} };
    vi.stubGlobal("navigator", { language: "es-ES" });
    const after = (setting: Parameters<typeof applyLanguage>[0]) => (applyLanguage(setting), language.value);
    expect([after("auto"), after(undefined), after("es"), after("fr"), after("en")]).toEqual(["en", "en", "es", "fr", "en"]);
    vi.stubGlobal("navigator", { language: "fr-FR" });
    expect(after("auto")).toBe("fr");
    vi.unstubAllGlobals();
    dom.document = before;
    language.value = "en";
  });
});

describe("Russian interface", () => {
  it("translates the interface and game data into Russian", () => {
    language.value = "ru";
    expect(t("Prefixes")).toBe("Префиксы");
    expect(t("Needs a Rare item.")).toBe("Нужен редкий предмет.");
    expect(t("Something not in the dictionary.")).toBe("Something not in the dictionary.");
    expect(gameName("Exalted Orb")).toBe("Сфера возвышения");
    expect(modText("+(80-89) to maximum Mana")).toBe("+(80-89) к максимуму маны");
    language.value = "en";
  });

  it("agrees the words with their number: 1, 2 to 4, 5 and more", () => {
    language.value = "ru";
    const rules = (n: number | string) => t("{n} rules", { n });
    expect([1, 2, 4, 5, 11, 12, 14, 21, 22, 25, 101, 111, 0].map(rules)).toEqual([
      "1 правило", "2 правила", "4 правила", "5 правил", "11 правил", "12 правил", "14 правил", "21 правило", "22 правила", "25 правил", "101 правило", "111 правил", "0 правил",
    ]);
    expect(rules("1,5")).toBe("1,5 правила");
    expect(rules("1 001")).toBe("1 001 правило");
    // A sentence built in code, its number found again in the text.
    expect(t("No free affix: 3 prefixes and 1 suffixes at most.")).toBe("Нет свободного аффикса: не больше 3 префиксов и 1 суффикса.");
    language.value = "en";
  });

  it("is only used when chosen: a Russian Windows stays in English", () => {
    vi.stubGlobal("document", { documentElement: {} });
    vi.stubGlobal("navigator", { language: "ru-RU" });
    const after = (setting: Parameters<typeof applyLanguage>[0]) => (applyLanguage(setting), language.value);
    expect([after("auto"), after(undefined), after("ru"), after("en")]).toEqual(["en", "en", "ru", "en"]);
    vi.unstubAllGlobals();
  });
});

describe("Korean interface", () => {
  it("translates the interface and game data into Korean", () => {
    language.value = "ko";
    expect(t("Prefixes")).toBe("접두어");
    expect(t("Needs a Rare item.")).toBe("희귀 아이템이 필요합니다.");
    expect(t("Something not in the dictionary.")).toBe("Something not in the dictionary.");
    expect(t("{n} rules", { n: 3 })).toBe("규칙 3개");
    expect(t("No free affix: 3 prefixes and 1 suffixes at most.")).toBe("빈 자리 없음: 접두어 3개, 접미어 1개까지입니다.");
    expect(gameName("Exalted Orb")).toBe("엑잘티드 오브");
    expect(modText("+(80-89) to maximum Mana")).toBe("마나 최대치 +(80-89)");
    expect(tradeTexts()!.text("# to Accuracy Rating (Local)")).toBe("정확도 #(특정)");
    language.value = "en";
  });

  it("is only used when chosen: a Korean Windows stays in English", () => {
    vi.stubGlobal("document", { documentElement: {} });
    vi.stubGlobal("navigator", { language: "ko-KR" });
    const after = (setting: Parameters<typeof applyLanguage>[0]) => (applyLanguage(setting), language.value);
    expect([after("auto"), after(undefined), after("ko"), after("en")]).toEqual(["en", "en", "ko", "en"]);
    vi.unstubAllGlobals();
  });
});

describe("Traditional Chinese interface", () => {
  it("translates the interface and game data into Traditional Chinese", () => {
    language.value = "zh-Hant";
    expect(t("Prefixes")).toBe("前綴");
    expect(t("Needs a Rare item.")).toBe("需要稀有物品。");
    expect(t("Something not in the dictionary.")).toBe("Something not in the dictionary.");
    expect(t("{n} rules", { n: 3 })).toBe("3 條規則");
    expect(gameName("Exalted Orb")).toBe("崇高石");
    expect(modText("+(80-89) to maximum Mana")).toBe("+(80-89)最大魔力");
    // Two sentences built in code: no space after a full stop as wide as a character.
    expect(t("Needs a Rare item. The active omen only removes a prefix.")).toBe("需要稀有物品。啟用的預兆只會移除前綴。");
    expect(tradeTexts()!.text("# to Accuracy Rating (Local)")).toBe("#命中值 (部分)");
    expect(tradeTexts()!.text("Allocates Paragon")).toBe("配置模範");
    language.value = "en";
  });

  it("is only used when chosen: a Chinese Windows stays in English", () => {
    vi.stubGlobal("document", { documentElement: {} });
    const after = (setting: Parameters<typeof applyLanguage>[0]) => (applyLanguage(setting), language.value);
    for (const windows of ["zh-TW", "zh-HK", "zh-CN", "zh-Hant"]) {
      vi.stubGlobal("navigator", { language: windows });
      expect([after("auto"), after(undefined), after("zh-Hant"), after("en")]).toEqual(["en", "en", "zh-Hant", "en"]);
    }
    vi.unstubAllGlobals();
  });
});

describe("possible mods of an item", () => {
  it("follow a French item's language even with an English interface", () => {
    language.value = "en";
    const english = "+(25-27) to Intelligence";
    expect(itemModText(english, "en")).toBe(english);
    expect(itemModText(english, "fr")).not.toBe(english);
    expect(itemModText(english, "fr")).toMatch(/Intelligence/);
  });
});

it("a text not translated yet stays whole in English, in every language", () => {
  for (const code of ["fr", "es", "ru", "ko", "zh-Hant"] as const) {
    language.value = code;
    for (const text of PENDING_TRANSLATION) expect(t(text), code).toBe(text);
  }
  language.value = "en";
});

it("a range of prices is translated, without taking other texts with \"to\"", () => {
  language.value = "fr";
  expect(t("{low} to {high}", { low: 4, high: "7 Divine" })).toBe("4 à 7 Divine");
  expect(t("Something going to nowhere.")).toBe("Something going to nowhere.");
  language.value = "en";
});
