// The languages read only when a text needs them: the first item in each of them, then the next ones.
import { beforeEach, describe, expect, it, vi } from "vitest";
import ko from "../data/local/ko.json";
import ru from "../data/local/ru.json";
import zhHant from "../data/local/zh-Hant.json";
import type { LocalData } from "./french";
import type { LateLanguage } from "./local-data";

const FILES = { ru, ko, "zh-Hant": zhHant } as unknown as Record<LateLanguage, LocalData>;
const LANGUAGES = Object.keys(FILES) as LateLanguage[];
const files = import.meta.glob("./fixtures/**/*.txt", { query: "?raw", import: "default", eager: true }) as Record<string, string>;
const copies = (language: LateLanguage) => Object.entries(files).filter(([path]) => new RegExp(`/${language}/(?:pairs|live)/`).test(path) && !path.endsWith(".en.txt"));

/** A window just opened: nothing read yet. */
beforeEach(() => { vi.resetModules(); vi.doUnmock("../data/local/ru.json"); });
const start = async () => ({ ...(await import("../mod-data")), ...(await import("./local-data")), ...(await import("./trade")), ...(await import("./instilling")) });

it("is known by its letters: every text of a language's file that is looked up has some", async () => {
  const { languagesOf } = await start();
  for (const language of LANGUAGES) {
    const { bases, uniques, classes, toEnglish, others, order, forms, shownForms, sameName, names } = FILES[language];
    const texts = [bases, uniques, classes, toEnglish, others, order, forms, shownForms, sameName].flatMap((table) => Object.keys(table ?? {}));
    expect([...texts, ...Object.values(names)].filter((text) => !languagesOf(text).includes(language))).toEqual([]);
  }
});

it("reads nothing more for an item in English, French or Spanish", async () => {
  const { languagesOf, canRead } = await start();
  const others = Object.entries(files).filter(([path]) => !LANGUAGES.some((l) => path.includes(`/${l}/`)));
  expect(others.length).toBeGreaterThan(10);
  for (const [, text] of others) expect([languagesOf(text), canRead(text)]).toEqual([[], true]);
});

describe.each(LANGUAGES)("%s", (language) => {
  it("reads the first item copied as the next ones", async () => {
    const all = copies(language);
    expect(all.length).toBeGreaterThan(10);
    // With everything there, as before the languages were apart.
    const full = await start();
    await full.loadLanguages(LANGUAGES);
    const seen = (app: typeof full, item: ReturnType<typeof full.readItem>) => JSON.stringify([item, item && app.tradeSearch(item, app.modData), item && app.instilledOn(item)]);
    const expected = all.map(([, text]) => seen(full, full.readItem(text)));
    // Each of the first five as the very first one, then the others after it.
    for (const first of [0, 1, 2, 3, 4]) {
      vi.resetModules();
      const app = await start();
      expect(app.LOCAL_FILES).toEqual({});
      expect(app.canRead(all[first]![1])).toBe(false);
      expect(seen(app, await app.readCopied(all[first]![1]))).toBe(expected[first]);
      expect(Object.keys(app.LOCAL_FILES)).toEqual([language]);
      if (!first) all.forEach(([path, text], i) => expect(seen(app, app.readItem(text)), path).toBe(expected[i]));
    }
  });
});

it("asked twice at once, reads the file once", async () => {
  const { loadLanguage, onLanguage } = await start();
  const follow = vi.fn();
  onLanguage(follow);
  await Promise.all([loadLanguage("ko"), loadLanguage("ko")]);
  await loadLanguage("ko");
  expect(follow).toHaveBeenCalledTimes(1);
});

it("a file that can't be read: said, never half an item, and tried again when asked again", async () => {
  let broken = true;
  vi.doMock("../data/local/ru.json", () => { if (broken) throw new Error("no file"); return { default: ru }; });
  vi.spyOn(console, "error").mockImplementation(() => {});
  const { readCopied, readiness, canRead, NOT_LOADED } = await start();
  const [, text] = copies("ru")[0]!;
  await expect(readCopied(text)).rejects.toBe(NOT_LOADED);
  // Shown again and again: nothing is asked by itself after a failure.
  expect([readiness(text), readiness(text), canRead(text)]).toEqual(["failed", "failed", false]);
  broken = false;
  expect((await readCopied(text))?.language).toBe("ru");
  expect(readiness(text)).toBe("ready");
});

it("a passive skill is found by its name in a language read later", async () => {
  const { loadLanguage, INSTIL_PASSIVES, searchPassives } = await start();
  const { craftMethods, searchMethods } = await import("./craft-catalogue");
  const { modData } = await start();
  const [skill, name] = Object.entries(FILES.ko.passives!)[0]!;
  const found = () => [searchPassives(INSTIL_PASSIVES, name).some((p) => p.skill === Number(skill)), searchMethods(craftMethods(modData), name).length > 0];
  expect(found()).toEqual([false, false]);
  await loadLanguage("ko");
  expect(found()).toEqual([true, true]);
});
