// The game's own words of the languages kept in a file of their own (scripts/build-language-data.mjs), several
// megabytes that most players never need: read the first time a text, or the interface, is in one of them.
// French and Spanish are part of mod-data.json, which installed apps download: see mod-data.ts.

import { reactive } from "vue";
import type { LocalData } from "./french";

/** The languages with a file of their own. */
export type LateLanguage = "ru" | "ko" | "zh-Hant";
/** Read so far. */
export const LOCAL_FILES: Partial<Record<LateLanguage, LocalData>> = {};

const FILES: Record<LateLanguage, () => Promise<unknown>> = {
  ru: () => import("../data/local/ru.json"),
  ko: () => import("../data/local/ko.json"),
  "zh-Hant": () => import("../data/local/zh-Hant.json"),
};
/** Letters only this language has: each of its item classes, names and modifiers has some (local-data.test.ts). */
const LETTERS: [LateLanguage, RegExp][] = [["ru", /\p{Script=Cyrillic}/u], ["ko", /\p{Script=Hangul}/u], ["zh-Hant", /\p{Script=Han}/u]];

export const isLate = (language: string | undefined): language is LateLanguage => !!language && language in FILES;
/** The languages a text needs before it can be read. None in English, French or Spanish. */
export const languagesOf = (text: string): LateLanguage[] => LETTERS.flatMap(([language, letters]) => (letters.test(text) ? [language] : []));

/** Why a text in another language isn't shown. A text of the interface: shown through t(). */
export const NOT_LOADED = "The words of this item's language couldn't be loaded. Please try again.";

/** Reactive: what is worked out from a text again once its language is there. */
const state = reactive<Partial<Record<LateLanguage, "loading" | "ready" | "failed">>>({});
const pending: Partial<Record<LateLanguage, Promise<void>>> = {};
const followers: ((language: LateLanguage, data: LocalData) => void)[] = [];

/** Runs for each language read, now or later, before anything waiting for it goes on. */
export function onLanguage(follow: (language: LateLanguage, data: LocalData) => void) {
  followers.push(follow);
  for (const language of Object.keys(LOCAL_FILES) as LateLanguage[]) follow(language, LOCAL_FILES[language]!);
}

/** Reads a language's file, once; asked again after a failure (NOT_LOADED), it tries again. */
export function loadLanguage(language: LateLanguage): Promise<void> {
  return (pending[language] ??= (async () => {
    state[language] = "loading";
    try {
      const data = ((await FILES[language]()) as { default: LocalData }).default;
      LOCAL_FILES[language] = data;
      for (const follow of followers) follow(language, data);
      state[language] = "ready";
    } catch (e) {
      delete LOCAL_FILES[language];
      delete pending[language];
      state[language] = "failed";
      console.error(e);
      throw NOT_LOADED;
    }
  })());
}
export const loadLanguages = async (languages: LateLanguage[]): Promise<void> => void (await Promise.all(languages.map(loadLanguage)));

/** The text can be read now. */
export const canRead = (text: string): boolean => languagesOf(text).every((language) => state[language] === "ready");
/**
 * For what is worked out while showing: "ready", or its language is asked for and this is worked out again once it
 * is there. After a failure nothing is asked again by itself.
 */
export function readiness(text: string): "ready" | "loading" | "failed" {
  const states = languagesOf(text).map((language) => {
    if (!state[language]) loadLanguage(language).catch(() => {});
    return state[language];
  });
  return states.includes("failed") ? "failed" : states.every((s) => s === "ready") ? "ready" : "loading";
}
