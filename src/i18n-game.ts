// The game's own names and modifiers in the interface language. Apart from i18n.ts: they need the mod
// data, several megabytes that a window without items (a note on screen) has no use for.
import { language, t, type Language } from "./i18n";
import { modData } from "./mod-data";
import { frenchModText, localData, type LocalData } from "./item/french";
import { localInstilled } from "./item/instilling";

/** Game name (currency, omen, essence, bone) in the current interface language. */
export function gameName(english: string): string {
  const local = localData(modData, language.value);
  return local?.names[english] ?? uniqueNames(local).get(english) ?? modData.wellUniques?.[english]?.names[language.value] ?? english;
}
const UNIQUES = new WeakMap<object, Map<string, string>>();
/** The unique items' names, English to local. */
function uniqueNames(local: LocalData | undefined): Map<string, string> {
  if (!local?.uniques) return NO_NAMES;
  let names = UNIQUES.get(local);
  if (!names) UNIQUES.set(local, (names = new Map(Object.entries(local.uniques).map(([name, english]) => [english, name]))));
  return names;
}
const NO_NAMES = new Map<string, string>();

/** Item class ("Body Armours") in the current interface language, in English where the data has no name for it. */
export const className = (english: string) => {
  const classes = localData(modData, language.value)?.classes;
  if (!classes) return english;
  return Object.keys(classes).find((local) => classes[local] === english) ?? t(english);
};

/** Mod text in the current interface language; the parts of a hybrid ("… / …") one by one. */
export const modText = (english: string) => {
  const local = localData(modData, language.value);
  const whole = frenchModText(english, local);
  return whole === english ? english.split(" / ").map((part) => frenchModText(part, local)).join(" / ") : whole;
};
const LOCAL_MARK: Partial<Record<Language, string>> = { ko: "(특정)", "zh-Hant": " (部分)" };
/**
 * The trade site's own names and modifiers in the interface language, for the languages whose data has them
 * all (a file in data/local); undefined for the others, which keep the site's English texts.
 */
export function tradeTexts(): { language: string; text: (english: string) => string } | undefined {
  const local = localData(modData, language.value);
  if (!local?.uniques) return undefined;
  return {
    language: language.value,
    text: (english) => {
      const name = local.pseudo?.[english] ?? gameName(english);
      if (name !== english) return name;
      // The Korean and Chinese sites mark a modifier of the item itself as the English one does.
      const mark = LOCAL_MARK[language.value];
      const bare = mark && english.endsWith(" (Local)") ? english.slice(0, -8) : english;
      const text = modText(bare);
      return text === bare ? localInstilled(english, language.value) ?? english : bare === english ? text : text + mark;
    },
  };
}
/** Mod text in the copied item's language when it isn't English, else in the interface language. */
export const itemModText = (english: string, itemLanguage?: string) =>
  frenchModText(english, localData(modData, itemLanguage) ?? localData(modData, language.value));
