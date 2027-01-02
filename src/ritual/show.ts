// The prices of the Ritual's rewards, from a screen read to the labels' window. Loaded by the overlay only once the
// option is on (prepare.ts).
import { invoke } from "@tauri-apps/api/core";
import { t } from "../i18n";
import { elapsed } from "../item/listing";
import { prices, resolveLeague } from "../prices";
import type { Settings } from "../settings";
import { ritualLayer, type Favours, type Quotes } from "./ritual";
import { say } from "./words";

/** Longer than this without poe.ninja's uniques: the rest is shown without them. */
const PATIENCE = 2500;

/** The prices of uniques, asked at most once an hour (mod.rs), only with the option on. */
export async function quotesOf(chosen: string): Promise<Quotes | undefined> {
  const league = await resolveLeague(chosen);
  return invoke<Quotes>("ritual_quotes", { league }).catch(() => undefined);
}

export async function showRitual(favours: Favours, session: number, settings: Settings | null): Promise<void> {
  const { snapshot } = prices;
  const on = !!settings?.prices?.enabled && !!snapshot;
  let quotes: Quotes | undefined;
  if (on && favours.state === "ready") {
    const late = new Promise<undefined>((done) => setTimeout(done, PATIENCE));
    quotes = await Promise.race([quotesOf(settings.prices.league).catch(() => undefined), late]);
    // Prices of another league wouldn't be its own.
    if (quotes && quotes.league !== snapshot.league) quotes = undefined;
  }
  const layer = ritualLayer(favours, {
    values: snapshot?.values ?? {},
    worth: { ...snapshot?.units },
    units: settings?.prices?.units ?? [],
    uniques: quotes?.quotes,
    key: settings?.shortcuts.modCheck.label || say("key"),
    highlight: !!settings?.screenReadBest,
    note: snapshot ? `poe.ninja · ${t("{age} ago", { age: elapsed(Date.now() - Math.min(snapshot.fetchedAt, quotes?.at ?? Infinity)) })}` : "poe.ninja",
  });
  if (!on && favours.state === "ready") Object.assign(layer, { bands: [], cases: [], best: undefined, line: say(settings?.prices?.enabled ? "notYet" : "pricesOff") });
  // Refused (a key or a click meanwhile): nothing else is shown in its place.
  await invoke("show_ritual", { session, layer, rewards: layer.bands.map((b) => [b.x, b.y, b.width, b.height]) }).catch(() => {});
}
