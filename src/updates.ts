// In-app updates from the GitHub releases (Tauri updater: signed installers only).

import { markRaw, reactive } from "vue";
import { invoke } from "@tauri-apps/api/core";
import { check, type Update } from "@tauri-apps/plugin-updater";
import { relaunch } from "@tauri-apps/plugin-process";
import { getSettings, saveSettings } from "./settings";
import { debugLog } from "./debug";

const DAY = 24 * 60 * 60;

export const updateState = reactive({
  /** A newer version, once found. */
  available: null as Update | null,
  checking: false,
  /** Download progress, 0-100, while installing. */
  progress: null as number | null,
  /** Result of the last check, shown in the settings. */
  message: "",
});

export const logMessage = (message: string) => invoke("log_message", { message }).catch(() => {});

/** When a check last failed, in milliseconds. */
let failedAt = -Infinity;
/** An update is being downloaded or installed: nothing takes its place. */
let installing = false;

export async function checkForUpdate(manual: boolean): Promise<void> {
  if (updateState.checking || installing) return;
  updateState.checking = true;
  updateState.message = "";
  try {
    const update = await check();
    failedAt = -Infinity;
    // Started from the banner of an earlier check meanwhile.
    if (installing) return;
    // markRaw: the Update object uses private class fields, which fail through Vue's proxy
    // ("Cannot read private member…": the 0.1.0 and 0.2.0 updates failed so).
    updateState.available = update ? markRaw(update) : null;
    updateState.message = update ? `Version ${update.version} is available.` : "LazyPoe2 is up to date.";
    debugLog(`updates: ${manual ? "checked by the user" : "daily check"}: ${update ? `${update.version} available` : "up to date"}`);
    await saveSettings({ lastUpdateCheck: Math.floor(Date.now() / 1000) });
  } catch (e) {
    failedAt = Date.now();
    updateState.message = "Couldn't check for updates.";
    logMessage(`Update check failed: ${e}`);
    debugLog(`updates: check failed: ${e}`);
    if (!manual) updateState.message = "";
  } finally {
    updateState.checking = false;
  }
}

/** Once a day, unless turned off in the settings. */
export async function dailyUpdateCheck(): Promise<void> {
  const settings = await getSettings();
  if (!settings.checkUpdates) return;
  const since = Date.now() / 1000 - settings.lastUpdateCheck;
  // Checked in the future: the computer's clock was set back since.
  if (since >= 0 && since < DAY) return;
  await checkForUpdate(false);
}

/** How often the time since the last check is looked at: a timer of a day would stand still while the computer sleeps. */
const LOOK_EVERY = 15 * 60 * 1000;
/** After a check that failed (offline…), nothing is asked before this long. */
const AFTER_FAILURE = 6 * 60 * 60 * 1000;

/** In the main window only: the daily check at startup, then as long as the app stays open. Returns what stops it. */
export function followUpdates(): () => void {
  let looked = Date.now();
  const look = () => dailyUpdateCheck().catch((e) => debugLog(`updates: ${e}`));
  const timer = setInterval(() => {
    const now = Date.now();
    // Just out of sleep: the network may not be back yet, the next look will do.
    const slept = now - looked > 2 * LOOK_EVERY;
    looked = now;
    const failedLately = failedAt <= now && now - failedAt < AFTER_FAILURE;
    if (slept || failedLately) return;
    void look();
  }, LOOK_EVERY);
  void look();
  return () => clearInterval(timer);
}

/** Downloads, installs (the signature is checked by the updater) and restarts. Settings are kept. */
export async function installUpdate(): Promise<void> {
  const update = updateState.available;
  if (!update || installing) return;
  installing = true;
  let total = 0;
  let received = 0;
  updateState.progress = 0;
  try {
    await update.downloadAndInstall((event) => {
      if (event.event === "Started") total = event.data.contentLength ?? 0;
      if (event.event === "Progress") {
        received += event.data.chunkLength;
        updateState.progress = total ? Math.round((received / total) * 100) : null;
      }
    });
    logMessage(`Updated to ${update.version}, restarting.`);
    await relaunch();
  } catch (e) {
    installing = false;
    updateState.progress = null;
    updateState.message = "The update failed. Download it from the GitHub page instead.";
    logMessage(`Update install failed: ${e}`);
  }
}
