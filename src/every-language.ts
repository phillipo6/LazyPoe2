// For the tests that show the interface or read items in Russian, Korean or Chinese: read beforehand, as they are in a
// window that already met them. The app itself reads each one only when it is needed (i18n.ts, item/local-data.ts).
import { loadDictionary } from "./i18n";
import { loadLanguage, type LateLanguage } from "./item/local-data";

const LATE: LateLanguage[] = ["ru", "ko", "zh-Hant"];
await Promise.all(LATE.flatMap((language) => [loadDictionary(language), loadLanguage(language)]));
