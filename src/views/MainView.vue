<script setup lang="ts">
import AppIcon from "../components/AppIcon.vue";
import { computed, nextTick, onMounted, onUnmounted, provide, ref, watch } from "vue";
import { OPEN_OPTIONS } from "../options-place";
import { applyLanguage, languageFailed, languageReady, LANGUAGES, t } from "../i18n";
import { debugState, watchDebugState } from "../debug";
import { listen, type UnlistenFn } from "@tauri-apps/api/event";
import OptionsPanel from "../components/OptionsPanel.vue";
import ItemView from "../components/ItemView.vue";
import { scoreSkipped, type ItemRules } from "../item/item-rules";
import TitleBar from "../components/TitleBar.vue";
import DonateBar from "../components/DonateBar.vue";
import GggNotice from "../components/GggNotice.vue";
import CrashDialog from "../components/CrashDialog.vue";
import WhatsNew from "../components/WhatsNew.vue";
import HelpGuide from "../components/HelpGuide.vue";
import HelpPage from "../components/HelpPage.vue";
import NotepadPanel from "../components/NotepadPanel.vue";
import { createPlayedReturn } from "../wealth/played-return";
import StashSearch from "../components/StashSearch.vue";
import WealthPanel from "../components/WealthPanel.vue";
import SpanishNote from "../components/SpanishNote.vue";
import SetupView from "../components/SetupView.vue";
import { useFirstSetup } from "../first-setup";
import { spanishNoteHeld } from "../spanish-note";
import { invoke } from "@tauri-apps/api/core";
import { onPageScale, pageScale } from "../page-scale";
import { followUpdates, installUpdate, updateState } from "../updates";
import { applyStrikeRemoved, applyTextColors, getSettings, saveSettings, type Settings } from "../settings";
import { prices, refreshPrices } from "../prices";
import { followLeague } from "../league";
import { marketName } from "../item/market";
import MarketView from "../components/MarketView.vue";
import type { ParsedItem } from "../item/parser";
import type { ItemCopyEvent } from "../events";
import { modData, modDataVersion, readCopied, readItem, refreshModData } from "../mod-data";
import { canRead } from "../item/local-data";
import { profileRules, saveProfileRules } from "../profiles";

const item = ref<ParsedItem | null>(null);
// Each item shown: prices refreshed if they're over an hour old (one request at most).
watch(item, () => {
  if (settings.value?.prices) refreshPrices(settings.value.prices);
});
/** Currency, runes, essences…: their price (as in the overlay), not the crafting view. */
const market = computed(() => (item.value ? marketName(item.value, modData, prices.snapshot?.values) : undefined));
const error = ref<string | null>(null);
const pasted = ref("");
const settings = ref<Settings | null>(null);
/** Options view (gear button in the title bar) instead of the item tester. */
const optionsOpen = ref(false);
/** The league of the prices, as in the overlay: "" while unknown. Asked for only when a price is shown. */
const leagues = followLeague(
  () => (settings.value ? (settings.value.prices?.league ?? "") : undefined),
  () => refreshPrices(settings.value?.prices),
);
const league = leagues.league;
watch([market, () => settings.value?.prices?.league], ([shown]) => shown && leagues.check());
/** Help view ("?" in the title bar): each feature and how to use it. */
const helpOpen = ref(false);
const wealthOpen = ref(false);
const playedPending = ref(false);
const playedReturn = createPlayedReturn(
  (pending) => { playedPending.value = pending; },
  () => invoke("send_played", { windowAction: "return" }),
);
watch([wealthOpen, optionsOpen, helpOpen], () => playedReturn.cancel(), { flush: "sync" });
const notepadOpen = ref(false);
/** The text for the stash's search box, from the map check's rules. */
const stashOpen = ref(false);
function openStash() {
  openedFrom = null;
  optionsOpen.value = helpOpen.value = wealthOpen.value = notepadOpen.value = false;
  stashOpen.value = true;
}
/** The note to open for editing (double-click on a screen note); `seq` refocuses the same note again. */
const noteToEdit = ref<{ id: number; seq: number }>();
function openNotepad(event?: { payload?: unknown }) {
  const id = event?.payload;
  // Opened without one: the last note double-clicked isn't opened again.
  noteToEdit.value = typeof id === "number" ? { id, seq: (noteToEdit.value?.seq ?? 0) + 1 } : undefined;
  openedFrom = null;
  optionsOpen.value = false;
  helpOpen.value = false;
  wealthOpen.value = false;
  notepadOpen.value = true;
}
watch([optionsOpen, helpOpen, wealthOpen], (views) => { if (views.some(Boolean)) notepadOpen.value = false; });
watch([optionsOpen, helpOpen, wealthOpen, notepadOpen], (views) => { if (views.some(Boolean)) stashOpen.value = false; });
/** The first setup: in the place of the main page, until it is over. */
const setup = useFirstSetup(settings, () => optionsOpen.value || helpOpen.value || wealthOpen.value || notepadOpen.value || stashOpen.value);
const { open: setupOpen, shown: setupShown, reopened: setupReopened, place: setupPlace } = setup;
watch(setupShown, (on) => (spanishNoteHeld.value = on));
// Left for the options, one opened from there is over.
watch([optionsOpen, helpOpen], ([options, help]) => { if ((options || help) && setupReopened.value) void setup.end(); });
async function endSetup() {
  if (await setup.end()) optionsOpen.value = true;
}
function openSetup() {
  openedFrom = null;
  optionsOpen.value = false;
  // After the watch above, which only knows of views that open.
  setup.reopen();
}
const crashShown = ref(false);
/** The title bar's pin. */
const pinned = ref(false);
watch([optionsOpen, helpOpen], ([options, help]) => { if (options || help) wealthOpen.value = false; });
watch(optionsOpen, (open) => open && (helpOpen.value = false));
watch(helpOpen, (open) => open && (optionsOpen.value = false));
// Until the settings are there: the language last shown (main.ts).
watch(() => settings.value?.language, (setting) => setting && applyLanguage(setting), { immediate: true });
watch(() => settings.value?.textColors, applyTextColors, { immediate: true, deep: true });
watch(() => settings.value?.overlay.strikeRemoved, applyStrikeRemoved, { immediate: true });
/** Donors don't see the donate bar. */
const supporter = ref(true);
/** "I have a code" in the donate bar: options open on the donor code form. */
const enterCode = ref(false);
const refreshSupporter = async () => (supporter.value = await invoke<boolean>("supporter_status"));
function openCodeForm() {
  enterCode.value = true;
  optionsOpen.value = true;
}

/** Options or help opened from the overlay's buttons: "Back" goes back to the overlay. */
interface OpenedFrom {
  fromOverlay: boolean;
  wasVisible: boolean;
}
let openedFrom: OpenedFrom | null = null;
watch([optionsOpen, helpOpen], ([options, help]) => {
  if (options || help || !openedFrom) return;
  const hideMain = !openedFrom.wasVisible;
  openedFrom = null;
  invoke("back_to_overlay", { hideMain }).catch(() => {});
});

const itemText = ref("");
/** The tiers wanted on a modifier, set on an item. */
const saveRules = (rules: ItemRules) => saveProfileRules(settings, rules);
/** "This is my gear": the item saved in the settings, by hand only. */
async function saveGear(slot: string, text: string | null) {
  settings.value = await saveSettings({ myGear: { [slot]: text || null } });
}

/**
 * Shows an item. A copy in game (fromGame) keeps the options or help open: the overlay shows the
 * item, and the main window (often pinned on the options) stays where it was, the item ready behind.
 */
async function showItem(text: string, fromGame = false) {
  if (!fromGame) {
    openedFrom = null;
    optionsOpen.value = false;
  }
  const asked = ++shows;
  let read: ParsedItem | null = null;
  let failed = "";
  // The first item in its language: shown once its words are there, unless another one was copied meanwhile.
  if (canRead(text)) read = readItem(text);
  else {
    try { read = await readCopied(text); } catch (e) { failed = String(e); }
    if (asked !== shows) return;
  }
  itemText.value = text;
  item.value = read;
  error.value = read ? null : t(failed || "This text is not a Path of Exile 2 item.");
}
/** Items asked for, and copies that failed: only the last one is shown. */
let shows = 0;

let stopUpdates: (() => void) | undefined;
let unlisten: UnlistenFn | undefined;
let unlistenSettings: UnlistenFn | undefined;
let unlistenOptions: UnlistenFn | undefined;
let unlistenHelp: UnlistenFn | undefined;
let unlistenNotepad: UnlistenFn | undefined;
let unlistenGame: UnlistenFn | undefined;
let unlistenSearch: UnlistenFn | undefined;
/** A search for the options, from a line of the overlay (a new object each time, so it runs again). */
const optionsSearch = ref<{ text: string } | null>(null);
provide(OPEN_OPTIONS, (text) => { optionsSearch.value = { text }; optionsOpen.value = true; });
function dismissMainView(byCross = false) {
  // The cross ends the setup, as Skip setup does; the game coming in front leaves it for later.
  if (setupShown.value) {
    if (byCross) void setup.end();
    else setup.leave();
  }
  playedReturn.cancel();
  notepadOpen.value = false;
  stashOpen.value = false;
  // Clear the return route first: closing must never reopen an overlay.
  openedFrom = null;
  optionsOpen.value = false;
  helpOpen.value = false;
  enterCode.value = false;
  optionsSearch.value = null;
}
/** Windows' text size enlarges the page but not the window: the window follows it. */
const fitMainWindow = () => { invoke("fit_main_window", { pageScale: pageScale() }).catch(() => {}); };
const stopPageScale = onPageScale(fitMainWindow);
onMounted(async () => {
  watchDebugState();
  fitMainWindow();
  try {
    settings.value = await getSettings();
    stopUpdates = followUpdates();
    refreshPrices(settings.value.prices);
    refreshModData();
    refreshSupporter();
    unlistenSettings = await listen<Settings>("settings-changed", ({ payload }) => {
      settings.value = payload;
      refreshSupporter();
      refreshPrices(payload.prices);
    });
    unlistenHelp = await listen<OpenedFrom | null>("open-help", ({ payload }) => {
      helpOpen.value = true;
      openedFrom = payload?.fromOverlay ? payload : null;
    });
    unlistenOptions = await listen<OpenedFrom | null>("open-options", ({ payload }) => {
      openedFrom = payload?.fromOverlay ? payload : null;
      optionsOpen.value = true;
      enterCode.value = false;
    });
    unlistenNotepad = await listen("open-notepad", openNotepad);
    unlistenSearch = await listen<string>("options-search", ({ payload }) => (optionsSearch.value = { text: payload }));
    unlisten = await listen<ItemCopyEvent>("item-copy", ({ payload }) => {
      if (payload.status === "copied") showItem(payload.text, true);
      else { shows++; error.value = t(payload.error); }
    });
    unlistenGame = await listen("game-closed", () => void setup.openWindow().catch(() => {}));
    // On the page before the window shows.
    await nextTick();
    await setup.openWindow();
  } catch {
    // Running in a plain browser (frontend development): no Tauri events.
  }
});
onUnmounted(() => {
  stopPageScale();
  leagues.stop();
  playedReturn.cancel();
  stopUpdates?.();
  unlisten?.();
  unlistenSettings?.();
  unlistenOptions?.();
  unlistenHelp?.();
  unlistenSearch?.();
  unlistenNotepad?.();
  unlistenGame?.();
});
</script>

<template>
  <div class="window">
  <TitleBar
    :played-pending="playedPending"
    @closing="dismissMainView"
    @abandon-played="playedReturn.cancel()"
    @pinned="(on) => (pinned = on)"
    :options-open="optionsOpen"
    :help-open="helpOpen"
    :back-open="wealthOpen || notepadOpen || stashOpen"
    :setup-open="setupOpen"
    :staying="setupShown"
    @toggle-options="optionsOpen = !optionsOpen; enterCode = false"
    @toggle-help="helpOpen = !helpOpen"
    @back="wealthOpen = false; notepadOpen = false; stashOpen = false"
  />
  <SetupView v-if="setupShown && settings" v-model:place="setupPlace" :settings="settings" :again="setupReopened" @saved="settings = $event" @end="endSetup" />
  <main v-else class="container">
    <!-- Wealth, Notepad and Stash search are left through the title bar's back arrow, so their buttons only show elsewhere. -->
    <template v-if="!wealthOpen && !notepadOpen && !stashOpen">
    <button class="wealth-access" @click="wealthOpen = true; optionsOpen = false; helpOpen = false"><AppIcon name="vault" /> {{ t("Wealth") }}</button>
    <button class="wealth-access" @click="openNotepad()"><AppIcon name="notebook-pen" /> {{ t("Notepad") }}</button>
    <button class="wealth-access" @click="openStash()"><AppIcon name="search" /> {{ t("Stash search") }}</button>
    </template>
    <NotepadPanel v-if="notepadOpen && settings" :settings="settings" :focus-note="noteToEdit" @saved="settings = $event" />
    <StashSearch v-else-if="stashOpen && settings" :check="settings.mapCheck" :game="item?.language" />
    <WealthPanel v-else-if="wealthOpen" :settings="settings" :pinned="pinned" @played-sending="playedReturn.begin()" @played-finished="playedReturn.finish()" @chat-options="optionsSearch = { text: t('Send /played') }; optionsOpen = true" />
    <template v-else>
    <div v-if="debugState.recording" class="note-bad recording-banner">
      <span class="dot"></span> {{ t("Recording a problem") }}
      <button @click="optionsOpen = true">{{ t("Options") }}</button>
    </div>
    <div v-if="languageFailed" class="note-bad update-banner" role="alert">
      {{ t("{language} couldn't be loaded.", { language: LANGUAGES[languageFailed] }) }}
      <button @click="languageReady()">{{ t("Try again") }}</button>
    </div>
    <div v-if="updateState.available" class="note-good update-banner">
      {{ t("LazyPoe2 {version} is available.", { version: updateState.available.version }) }}
      <button v-if="updateState.progress === null" class="primary" @click="installUpdate">{{ t("Install and restart") }}</button>
      <span v-else>{{ t("Downloading… {percent}%", { percent: updateState.progress }) }}</span>
    </div>
    <template v-if="optionsOpen">
      <h1 class="options-title">{{ t("Options") }}</h1>
      <OptionsPanel :start-unlock="enterCode" :start-search="optionsSearch" @open-setup="openSetup" />
    </template>
    <HelpPage v-else-if="helpOpen" :settings="settings" @open-options="optionsOpen = true" />
    <template v-else>
    <HelpGuide v-if="!item" :settings="settings" @open-options="optionsOpen = true" @open-help="helpOpen = true" />
    <details v-else class="guide-folded">
      <summary>{{ t("What LazyPoe2 does") }}</summary>
      <HelpGuide :settings="settings" @open-options="optionsOpen = true" @open-help="helpOpen = true" />
    </details>

    <p v-if="error" class="error note-bad">{{ error }}</p>
    <MarketView
      v-if="item && market"
      :item="item"
      :name="market"
      :units="settings?.prices?.units"
      :league="league"
      :sellers="false"
      :options="settings?.trade"
    />
    <ItemView v-else-if="item" :item="item" currency-bar :default-currencies="settings?.defaultCurrencies" :multi-currency="settings?.currencyMulti" :show-chances="settings?.showChances"
      :price-units="settings?.prices?.enabled ? settings.prices.units : []"
      :rules="profileRules(settings)"
      :score-levels="settings?.itemCheck?.showScore && !scoreSkipped(item, settings.itemCheck.scoreSkip) ? settings?.itemCheck?.levels : undefined"
      :show-shares="settings?.itemCheck?.enabled !== false && !!settings?.itemCheck?.showShares"
      :my-gear="settings?.myGear"
      :item-text="itemText"
      :compare="settings?.itemCheck?.compare !== false"
      @rules="saveRules"
      @save-gear="saveGear"
      :weapon-sets="settings?.itemCheck?.weaponSets"
      :active-set="settings?.itemCheck?.activeSet" />

    <details class="pane debug">
      <summary>{{ t("Test without the game: paste item text") }}</summary>
      <textarea v-model="pasted" rows="10" :placeholder="t('Paste the text copied with Ctrl+C')"></textarea>
      <button @click="showItem(pasted)">{{ t("Parse") }}</button>
    </details>
    <p class="hint data">{{ t("Mod data: RePoE PoE2 {version} ({date})", { version: modDataVersion.version, date: modDataVersion.date }) }}</p>
    </template>
    </template>
  </main>
  <DonateBar v-if="!supporter && !setupShown" @enter-code="openCodeForm" />
  <!-- Outside the scrolling content and the donate bar: always visible, for supporters too. -->
  <GggNotice class="window-notice" />
  <WhatsNew :setup="!settings || setupOpen" :crash="crashShown" />
  <SpanishNote />
  <CrashDialog @shown="(on) => (crashShown = on)" />
  </div>
</template>

<style scoped>
/* The title bar stays put; only the content scrolls. */
.window { display: flex; flex-direction: column; gap: 4px; height: 100vh; box-sizing: border-box; padding: 6px; background: var(--lead-solid); }
.container { flex: 1; min-height: 0; overflow-y: auto; padding: 1em 1.1em; background: var(--page); border-radius: 5px; }
.wealth-access { margin: 0 0.4em 0.8em 0; padding: 0.4em 0.9em; }
.window-notice { flex: none; padding: 0.35em 1em 0.4em; background: var(--page); border-radius: 5px 5px 11px 11px; text-align: center; }
.recording-banner, .update-banner { display: flex; flex-wrap: wrap; align-items: center; gap: 0.4em 0.6em; margin-bottom: 0.6em; }
.recording-banner button { margin-left: auto; }
.recording-banner .dot { width: 0.7em; height: 0.7em; border-radius: 50%; background: var(--rec); box-shadow: 0 0 0 1.5px var(--text); }
.guide-folded { margin-bottom: 0.6em; }
.guide-folded summary { margin-bottom: 0.4em; font-weight: 600; }
.data { margin: 1em 0 0; color: var(--muted); font-size: calc(var(--u) * 0.88); }
.options-title { margin: 0 0 0.3em; }
.debug { margin-top: 1em; background: var(--pane-solid); }
.debug textarea { width: 100%; margin: 0.5em 0; }
</style>
