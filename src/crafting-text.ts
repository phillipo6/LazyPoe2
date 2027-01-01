import { t } from "./i18n";
import { modText } from "./i18n-game";

/** Preview prose uses UI dictionaries; augment stats use the game's mod translations. */
export function craftingText(english: string): string {
  return english.split("\n").map(line => {
    const translated = t(line);
    if (translated !== line) return translated;
    const separator = line.indexOf(": ");
    if (separator < 0) return modText(line);
    return `${t(line.slice(0, separator))}: ${modText(line.slice(separator + 2))}`;
  }).join("\n");
}
