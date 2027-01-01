// The interface's languages read only once chosen: shown at once with all their texts, or not at all.
import { afterEach, beforeEach, expect, it, vi } from "vitest";

const saved = new Map<string, string>();
const page = { documentElement: { lang: "" }, createElement: () => ({}) };
beforeEach(() => {
  saved.clear();
  vi.resetModules();
  vi.stubGlobal("document", page);
  vi.stubGlobal("navigator", { language: "en-US" });
  vi.stubGlobal("localStorage", { getItem: (k: string) => saved.get(k) ?? null, setItem: (k: string, v: string) => saved.set(k, v), removeItem: (k: string) => saved.delete(k) });
});
afterEach(() => { vi.unstubAllGlobals(); vi.doUnmock("./i18n-ru"); vi.restoreAllMocks(); });
const KEY = "lazypoe2.language";

it.each(["en", "fr", "es"] as const)("%s is there at once", async (code) => {
  const i18n = await import("./i18n");
  void i18n.applyLanguage(code);
  expect([i18n.language.value, page.documentElement.lang]).toEqual([code, code]);
});

it.each([["ru", "Настройки"], ["ko", "옵션"], ["zh-Hant", "選項"]] as const)("%s: the language before it stays until its texts are there", async (code, options) => {
  const i18n = await import("./i18n");
  void i18n.applyLanguage("fr");
  const chosen = i18n.applyLanguage(code);
  expect([i18n.language.value, i18n.t("Notepad")]).toEqual(["fr", "Bloc-notes"]);
  await chosen;
  expect([i18n.language.value, i18n.t("Options"), saved.get(KEY)]).toEqual([code, options, code]);
});

it.each(["ru", "ko", "zh-Hant"] as const)("starts in %s, before the first render, without asking the settings", async (code) => {
  saved.set(KEY, code);
  const i18n = await import("./i18n");
  const settings = vi.fn(async () => "en" as const);
  await i18n.applyStartupLanguage(settings);
  expect([i18n.language.value, i18n.t("Options") === "Options", settings.mock.calls.length]).toEqual([code, false, 0]);
});

it("the first start asks the settings, and goes on without them", async () => {
  const i18n = await import("./i18n");
  await i18n.applyStartupLanguage(async () => "ko");
  expect(i18n.language.value).toBe("ko");
  saved.clear();
  await i18n.applyStartupLanguage(() => Promise.reject(new Error("no settings")));
  expect(i18n.language.value).toBe("en");
});

it("two choices in a row: the last one", async () => {
  const i18n = await import("./i18n");
  const [first, last] = [i18n.applyLanguage("ru"), i18n.applyLanguage("en")];
  expect(i18n.language.value).toBe("en");
  await Promise.all([first, last]);
  expect([i18n.language.value, saved.get(KEY)]).toEqual(["en", "en"]);
});

it("waits for the game's own names too, in a window that shows some", async () => {
  const i18n = await import("./i18n");
  const { modData } = await import("./mod-data");
  const { gameName } = await import("./i18n-game");
  expect(modData.ru).toBeUndefined();
  await i18n.applyLanguage("ru");
  expect(gameName("Divine Orb")).toMatch(/\p{Script=Cyrillic}/u);
});

it("texts that can't be read: what was shown stays, it is said, and trying again works", async () => {
  let broken = true;
  vi.doMock("./i18n-ru", () => { if (broken) throw new Error("no file"); return { RU: { Options: "Настройки" } }; });
  vi.spyOn(console, "error").mockImplementation(() => {});
  const i18n = await import("./i18n");
  void i18n.applyLanguage("fr");
  await i18n.applyLanguage("ru");
  expect([i18n.language.value, i18n.languageFailed.value]).toEqual(["fr", "ru"]);
  broken = false;
  await i18n.languageReady();
  expect([i18n.language.value, i18n.languageFailed.value, i18n.t("Options")]).toEqual(["ru", null, "Настройки"]);
});
