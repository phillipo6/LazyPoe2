// The first setup (SetupView.vue): once for everyone, in the main window. A new player goes through its steps;
// one who already used LazyPoe2 sees their settings on one screen. Each choice is saved as it is made.
// It ends with Finish, Skip setup, Keep these settings or the window's cross. Left for the game instead, it waits,
// where it was, for the player to open the window: it opens the window by itself only once (tray.rs, `open_by_itself`).
import { computed, ref, type Ref } from "vue";
import { invoke } from "@tauri-apps/api/core";
import { saveSettings, type Settings } from "./settings";

export const STEPS = ["Language", "Shortcuts", "Price check", "Try it"] as const;
/** What the setup shows: every setting at a glance, or one step; `alone`: a step opened with Change, that goes back there. */
export type SetupPlace = { step: number; alone?: boolean } | "glance";

export function useFirstSetup(settings: Ref<Settings | null>, otherView: () => boolean) {
  /** Ended in this session: enough even if it couldn't be saved. */
  const ended = ref(false);
  /** Opened again from the options. */
  const reopened = ref(false);
  const chosen = ref<SetupPlace | null>(null);
  const pending = computed(() => !!settings.value && !settings.value.setupDone && !ended.value);
  /** Not over: What's new waits for it. */
  const open = computed(() => pending.value || reopened.value);
  /** On screen, unless the player went to the options, the help, Wealth or Notepad meanwhile. */
  const shown = computed(() => open.value && !otherView());
  const place = computed<SetupPlace>({
    get: () => chosen.value ?? (settings.value?.newPlayer && !reopened.value ? { step: 0 } : "glance"),
    set: (to) => (chosen.value = to),
  });

  /** At startup, and once the game is closed. */
  async function openWindow() {
    if (pending.value && !settings.value?.setupOpened) await invoke("open_by_itself", { setup: true });
  }
  function reopen() {
    chosen.value = null;
    reopened.value = true;
  }
  /** Over for good. True when it had been opened from the options. */
  async function end(): Promise<boolean> {
    const fromOptions = reopened.value;
    ended.value = true;
    reopened.value = false;
    chosen.value = null;
    if (!settings.value?.setupDone) await saveSettings({ setupDone: true }).catch(() => {});
    return fromOptions;
  }
  /** The window is hidden for the game. */
  function leave() {
    if (reopened.value) { reopened.value = false; chosen.value = null; }
    if (pending.value && !settings.value?.setupOpened) saveSettings({ setupOpened: true }).catch(() => {});
  }
  return { open, shown, reopened, place, openWindow, reopen, end, leave };
}
