// The league searched: the one chosen in the options, or the current one, which only poe.ninja
// tells. Until it does, the league is unknown (""), never guessed, and it is asked again by itself.
import { computed } from "vue";
import { currentLeague, loadLeagues, prices } from "./prices";

export const LEAGUE_UNKNOWN = "Current league not known yet: waiting for poe.ninja. You can also choose a league in Options.";

/** Waits between two tries, in seconds; then the last one, again and again. */
const RETRY = [15, 30, 60, 120, 300];
/** A search asks again at once, but not more often than this. */
const ON_DEMAND = 10_000;

/** `chosen`: the setting ("" = the current league), undefined while it isn't loaded. `recovered`: known at last, after a failure. */
export function followLeague(chosen: () => string | undefined, recovered: () => void) {
  const league = computed(() => {
    const name = chosen();
    return name === undefined ? "" : name || currentLeague(prices.leagues);
  });
  const unknown = () => chosen() === "" && !league.value;
  let trying: Promise<void> | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let failures = 0;
  let last = -Infinity;
  let stopped = false;

  function attempt(): Promise<void> {
    clearTimeout(timer);
    timer = undefined;
    last = Date.now();
    return (trying ??= loadLeagues().then(() => {}, () => {}).then(() => {
      trying = null;
      if (stopped) return;
      if (unknown()) {
        timer = setTimeout(attempt, RETRY[Math.min(failures++, RETRY.length - 1)]! * 1000);
        return;
      }
      if (failures) recovered();
      failures = 0;
    }));
  }

  return {
    /** "" while unknown. */
    league,
    /** At start, when the settings change and at each item: asks for the current league when it's needed and nothing is under way. */
    check() {
      if (chosen() !== "" || trying || timer !== undefined) return;
      if (unknown()) attempt();
      // Known: asked again once in a while (prices.ts), a new league can have started since.
      else void loadLeagues().catch(() => {});
    },
    /** For a search: waits for the answer under way, or asks again. "" when still unknown. */
    async resolve(): Promise<string> {
      if (unknown() && (trying || Date.now() - last >= ON_DEMAND)) await attempt();
      return league.value;
    },
    stop() {
      stopped = true;
      clearTimeout(timer);
    },
  };
}
