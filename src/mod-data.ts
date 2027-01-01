// Mod data: the copy built into this version, replaced by a newer one when the project's
// GitHub repository has one (refreshed after each game patch), so new data doesn't need a new release.

import { reactive } from "vue";
import { emit, listen } from "@tauri-apps/api/event";
import bundled from "./data/mod-data.json";
import gemNames from "./data/gem-names.json";
import { clearModCaches, type ModData } from "./item/possible-mods";
import { parseItem, type ParsedItem } from "./item/parser";
import { resolveFrench } from "./item/french";
import { languagesOf, loadLanguage, loadLanguages, LOCAL_FILES, isLate, onLanguage } from "./item/local-data";
import { withLanguage } from "./i18n";
import { MOD_DATA_KEY } from "./storage-room";
import { logMessage } from "./updates";

const REMOTE_URL = "https://raw.githubusercontent.com/andyanthoine/LazyPoe2/main/src/data/mod-data.json";
const CHECKED_KEY = "lazypoe2.modDataChecked";
const DAY_MS = 24 * 60 * 60 * 1000;

type Stamped = ModData & { schema?: number; version: string; generatedAt: string };

const BUNDLED = bundled as unknown as Stamped;

/** The French and Spanish gem names (scripts/build-gem-names.mjs), which no mod data has. */
function withGemNames<T extends ModData>(d: T): T {
  const add = <L extends { names: Record<string, string> }>(local: L | undefined, gems: Record<string, string>) => local && { ...local, names: { ...gems, ...local.names } };
  return { ...d, fr: add(d.fr, gemNames.fr), es: add(d.es, gemNames.es) };
}

/** The data in use. Always the same object: its fields are swapped when newer data arrives. */
export const modData: Stamped = { ...withGemNames(BUNDLED), ...LOCAL_FILES };

/** Shown in the main window. */
export const modDataVersion = reactive({ version: BUNDLED.version, date: BUNDLED.generatedAt.slice(0, 10) });

/** Usable by this version: same schema and every field there. */
function isUsable(d: unknown): d is Stamped {
  const x = d as Partial<Stamped> | null;
  return (
    !!x &&
    x.schema === BUNDLED.schema &&
    typeof x.version === "string" &&
    typeof x.generatedAt === "string" &&
    !!x.bases &&
    Array.isArray(x.mods) &&
    Array.isArray(x.desecrated) &&
    Array.isArray(x.essences) &&
    !!x.icons
  );
}

/** Newer than the data in use: of a later game version, or built later for the same one. A copy built later from
 *  a source that hasn't followed the last patch yet would bring back what the patch changed. */
export function isNewer(d: Pick<Stamped, "version" | "generatedAt">, than: Pick<Stamped, "version" | "generatedAt"> = modData): boolean {
  const [a, b] = [d.version, than.version].map((v) => v.split(".").map((n) => Number.parseInt(n, 10) || 0)) as [number[], number[]];
  for (let i = 0; i < Math.max(a.length, b.length); i++) if ((a[i] ?? 0) !== (b[i] ?? 0)) return (a[i] ?? 0) > (b[i] ?? 0);
  return d.generatedAt > than.generatedAt;
}

/** Data built before relics were added keeps the relics of this version. */
export function withRelics<T extends ModData>(d: T): T {
  if (d.tradeRelics || !BUNDLED.tradeRelics) return d;
  const isRelicBase = ([, b]: [string, ModData["bases"][string]]) => b.domain === "sanctum_relic";
  const bases = Object.fromEntries(Object.entries(BUNDLED.bases).filter(isRelicBase));
  const fr = d.fr && BUNDLED.fr;
  return {
    ...d,
    bases: { ...d.bases, ...bases },
    mods: [...d.mods, ...BUNDLED.mods.filter((m) => m.domain === "sanctum_relic")],
    tradeBases: [...new Set([...(d.tradeBases ?? []), ...Object.keys(bases)])],
    tradeRelics: BUNDLED.tradeRelics,
    ...(fr
      ? {
          fr: {
            ...d.fr!,
            bases: { ...fr.bases, ...d.fr!.bases },
            names: { ...fr.names, ...d.fr!.names },
            toEnglish: { ...fr.toEnglish, ...d.fr!.toEnglish },
            toFrench: { ...fr.toFrench, ...d.fr!.toFrench },
          },
        }
      : {}),
  };
}

onLanguage((language, data) => {
  modData[language] = data;
  // What was worked out from the bases' and modifiers' names, without this language's.
  clearModCaches();
});
// The interface in one of these languages also shows the game's own names in it.
withLanguage((language) => (isLate(language) && !LOCAL_FILES[language] ? loadLanguage(language) : undefined));

function use(downloaded: Stamped) {
  const d = { ...withGemNames({ ...withRelics(downloaded), es: downloaded.es ?? BUNDLED.es }), ...LOCAL_FILES };
  // Data built before the trade stat ids were added keeps the ones of this version.
  Object.assign(modData, d.trade ? d : { ...d, trade: modData.trade ?? BUNDLED.trade });
  clearModCaches();
  modDataVersion.version = d.version;
  modDataVersion.date = d.generatedAt.slice(0, 10);
}

/** Newer data downloaded earlier (shared by the main window and the overlay). */
function loadSaved() {
  if (typeof localStorage === "undefined") return; // tests
  try {
    const text = localStorage.getItem(MOD_DATA_KEY);
    if (text === null) return;
    const saved = JSON.parse(text);
    // Older than the copy of this version (the app was updated since): only room and time lost at each start.
    if (!isUsable(saved) || !isNewer(saved, BUNDLED)) localStorage.removeItem(MOD_DATA_KEY);
    else if (isNewer(saved)) use(saved);
  } catch {
    localStorage.removeItem(MOD_DATA_KEY);
  }
}

loadSaved();
// The main window downloads; the overlay picks the new data up from storage.
listen("mod-data-updated", loadSaved).catch(() => {});

/** Once a day: downloads the repository's mod data if it is newer than the one in use. */
export async function refreshModData(): Promise<void> {
  const last = Number(localStorage.getItem(CHECKED_KEY) ?? 0);
  if (Date.now() - last < DAY_MS) return;
  try {
    const response = await fetch(REMOTE_URL, { cache: "no-store" });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const remote: unknown = await response.json();
    localStorage.setItem(CHECKED_KEY, String(Date.now()));
    if (!isUsable(remote) || !isNewer(remote)) return;
    localStorage.setItem(MOD_DATA_KEY, JSON.stringify(remote));
    use(remote);
    logMessage(`Mod data updated to ${remote.version} (${remote.generatedAt}).`);
    await emit("mod-data-updated");
  } catch (e) {
    logMessage(`Mod data check failed: ${e}`);
  }
}

/** Reads copied item text, its language's own words first where they aren't there yet. Fails when they can't be read. */
export async function readCopied(text: string): Promise<ParsedItem | null> {
  await loadLanguages(languagesOf(text));
  return readItem(text);
}

/** Parses copied item text (any language of game-words.ts) against the data in use. Its language has to be there: see
 *  readCopied, or readiness (local-data.ts) for what is worked out while showing. */
export function readItem(text: string): ParsedItem | null {
  const item = parseItem(text);
  return item && resolveFrench(item, modData);
}
