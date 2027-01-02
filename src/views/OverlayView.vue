<!-- Lucide icons: ISC / Feather MIT; see public/lucide-LICENSE.txt. -->
<script setup lang="ts">
import AppIcon from "../components/AppIcon.vue";
import { glassOf, tintOf } from "../see-through";
import { useHiddenBeneath } from "../hidden-beneath";
import { OverlayLifetime } from "../overlay-lifetime";
import { OverlayKeyboard } from "../overlay-keyboard";
import { WindowDrag } from "../window-drag";
import { cursorPoint } from "../cursor-point";
import { pageScale, ScaleWatch, usableZoom, zoomToFit, type Room } from "../page-scale";
import { rememberItem } from "../item/item-work";
import { computed, nextTick, onMounted, onUnmounted, onUpdated, provide, ref, watch } from "vue";
import { OPEN_OPTIONS } from "../options-place";
import { invoke } from "@tauri-apps/api/core";
import { getCurrentWindow, PhysicalPosition, PhysicalSize } from "@tauri-apps/api/window";
import { listen as tauriListen, type UnlistenFn } from "@tauri-apps/api/event";
import ItemView from "../components/ItemView.vue";
import { scoreSkipped, type ItemRules } from "../item/item-rules";
import CraftingView from "../components/CraftingView.vue";
import AdvancedTrading from "../components/AdvancedTrading.vue";
import type { ItemStart } from "../item/advanced-trade";
import TradePanel from "../components/TradePanel.vue";
import ScreenReadView from "../components/ScreenReadView.vue";
import ExpeditionView from "../components/ExpeditionView.vue";
import MapCheckView from "../components/MapCheckView.vue";
import StashSearch from "../components/StashSearch.vue";
import { isMapItem } from "../item/map-check";
import { statColors } from "../item/waystone-stats";
import { editMapCheck, mapProfile, profileRules, saveProfileRules, waystoneStats } from "../profiles";
import type { MapCheck } from "../settings";
import { readCurrency } from "../wealth/reader";
import { shortPrice, stashLabels, type Stash } from "../wealth/stash-labels";
import { knownGem, type GemAsk } from "../item/gem-asking-price";
import { gemReward, noteAnchor, rewardRows, unpricedRewards, type ScreenLine } from "../item/screen-read";
import { hasModPool, readTiers, screenItem, type TierMatch } from "../item/screen-families";
import { besideOptions, inTheWay, offered, wellOpen, wellOptions, wellTiers, type WellRead } from "../item/well-options";
import { matchPriced } from "../item/screen-language";
import { columnHeader, screenMessage } from "../screen-message";
import MarketView from "../components/MarketView.vue";
import { exchangeUrl, marketName } from "../item/market";
import type { ParsedItem } from "../item/parser";
import { canPriceCheck } from "../item/gem-trade";
import { readCopied, readItem } from "../mod-data";
import { canRead, isLate, loadLanguage, LOCAL_FILES } from "../item/local-data";
import { applyLanguage, languageFailed, languageReady, t } from "../i18n";
import { debugState, watchDebugState } from "../debug";
import type { ItemCopyEvent } from "../events";
import { applyStrikeRemoved, applyTextColors, getSettings, saveSettings, type PriceView, type Settings } from "../settings";
import { priceLabel, prices, refreshPrices } from "../prices";
import { runePrice, runeRewards, type RuneTable } from "../item/rune-prices";
import { currencyIcon, elapsed } from "../item/listing";
import { followLeague, LEAGUE_UNKNOWN } from "../league";
import { modData } from "../mod-data";
import { getReady, tooltipMarks, type ReadTooltip } from "../item/tooltip-marks";
import type { TooltipLanguage } from "../item/tooltip-language";
import TooltipLanguageNote from "../components/TooltipLanguageNote.vue";
import { UNKNOWN_BASE, tradeSearch, tradeUrl } from "../item/trade";
import { debugLog } from "../debug";
import { openUrl } from "@tauri-apps/plugin-opener";
import { DONATE_URL } from "../links";
import { frameOwner } from "../frame-owner";
import { prepareRitual } from "../ritual/prepare";

type ResizeDirection = Parameters<ReturnType<typeof getCurrentWindow>["startResizeDragging"]>[0];

/** Default width of one column, in CSS pixels, at scale 1. */
const COLUMN_WIDTH = 520;
const BASE_FONT_SIZE = 15;
/** Extra width of the currency side bar (two 2.6em columns, 0.25em apart, + 0.5em gap), at scale 1. */
const CURRENCY_BAR_WIDTH = 6 * BASE_FONT_SIZE;
const RESIZE_EDGES: ResizeDirection[] = [
  "North", "South", "East", "West", "NorthEast", "NorthWest", "SouthEast", "SouthWest",
];

const item = ref<ParsedItem | null>(null);
/**
 * The last item copied that can get modifiers (kept when a later copy fails, or is currency
 * such as an omen): the screen read uses it when the item on screen can't be read.
 */
const lastItem = ref<ParsedItem | null>(null);
/** Its copied text, for another overlay window. */
let lastText = "";
/** What was asked to be shown, copies and screen reads: one still waiting for its language gives way to the next. */
let asks = 0;
/** The item checked a screen read may be about: the one shown if it can get modifiers, else the last. */
const tierItem = computed(() => screenItem(item.value, lastItem.value, modData));
/** The copied text of the item shown (saved as "my gear" on request). */
const itemText = ref("");
/** The shown item's colours (most frequent tier mark, gear score verdict), for the title bar or border. */
const frameColours = ref<{ grade?: string; score?: string }>({});
/** Only the view that set the colours clears them (the next view sends its own first). */
const frame = frameOwner((c) => (frameColours.value = c));
const ITEM_FRAME = Symbol("item");
const TRADE_FRAME = Symbol("price check");
/** The colour each spot gets, as the options place them. */
const frameAt = (spot: "title" | "border") => {
  const ic = settings.value?.itemCheck;
  if (ic?.gradeFrame === spot && frameColours.value.grade) return frameColours.value.grade;
  if (ic?.scoreFrame === spot && frameColours.value.score) return frameColours.value.score;
  return undefined;
};
/** Opened with the compare shortcut: the comparison is shown at once. */
const compareNow = ref(false);
/** "This is my gear": the copied item saved in the settings, by hand only. */
async function saveGear(slot: string, text: string | null) {
  settings.value = await saveSettings({ myGear: { [slot]: text || null } });
}
// Each item shown: prices refreshed if they're over an hour old (one request at most).
watch(item, () => {
  leagues.check();
  if (settings.value?.prices) refreshPrices(settings.value.prices);
});
const error = ref<string | null>(null);
const panel = ref<HTMLElement | null>(null);
const settings = ref<Settings | null>(null);
// Until the settings are there: the language last shown (main.ts).
watch(() => settings.value?.language, (setting) => setting && applyLanguage(setting), { immediate: true });
watch(() => settings.value?.textColors, applyTextColors, { immediate: true, deep: true });
// Every background lets the game show through as much as the user chose (theme.css: --glass).
const glass = computed(() => glassOf(settings.value?.overlay.opacity));
watch(glass, (value) => document.documentElement.style.setProperty("--glass", String(value)), { immediate: true });
const seeThrough = computed(() => glass.value < 1);
// Stained slate's header fades into the stone: nothing covers what scrolls under it, solid or not.
const fadedHead = computed(() => settings.value?.theme === "stained-slate");
useHiddenBeneath(panel, computed(() => seeThrough.value || fadedHead.value), fadedHead);
watch(() => settings.value?.overlay.strikeRemoved, applyStrikeRemoved, { immediate: true });
const columns = ref(1);
const pinned = ref(false);
/** Equipment, jewels and flasks: the items the trade search knows how to describe. */
/** Currency, essences, fragments…: priced by name (poe.ninja, the exchange), not searched by modifiers. */
const market = computed(() => (item.value ? marketName(item.value, modData, prices.snapshot?.values) : undefined));
const tradeable = computed(() => {
  const i = item.value;
  return !!i && canPriceCheck(i) && !market.value;
});
/** Set once pinned: the user owns the window's position and size until it closes. */
const detached = ref(false);
/** Size of text and columns; saved when the user resizes the overlay (pinned or not). */
const zoom = ref(1);
const dragging = ref(false);
const currencyBar = ref(false);
/** The price check is shown instead of the mods (Alt + F, or the magnifier). */
const tradeMode = ref(false);
/** Advanced Crafting shown, with an item or without one (its shortcut, the hammer, or the price check's button). */
const craftView = ref(false);
/** Advanced Trading shown, with an item or without one (its shortcut, or the price check's button). */
const tradingView = ref(false);
/** The price check's search, when Advanced Trading was opened from it. */
const tradingStart = ref<ItemStart | null>(null);
/** One of the two, over everything else: wider, when the screen has the room for it. */
const advancedView = computed(() => (craftView.value || tradingView.value) && !notice.value?.alone);
/** A waystone or tablet: the map check shown (its tab), rather than crafting or price. */
const mapView = ref(false);
/** With it, for a waystone: the text for the stash's search box instead of this waystone's lines. */
const stashView = ref(false);
const isMap = computed(() => !!item.value && isMapItem(item.value) && settings.value?.mapCheck?.enabled !== false);
const isWaystone = computed(() => isMap.value && /^Waystones?$/i.test(item.value!.itemClass));
/** A screen read shown (the screen read shortcut), over the item. */
let ocrRevision = 0;
const screenRead = ref<{ lines: ScreenLine[]; error: string | null; /** Recognised by another window. */ unique?: string; /** Uncharted Waters: every read of each rumour. */ rumours?: string[][] } | null>(null);
/** The options on screen, left and right: the window opens beside them, until the user moves it. */
let avoid: [number, number] | undefined;
/** Pinned on a screen read: a later one is sent to this window, even once checks go to another. */
const keepsScreenRead = computed(() => pinned.value && !!screenRead.value && !screenRead.value.rumours);
watch(keepsScreenRead, (on) => invoke("keep_screen_list", { on }).catch(() => {}));
/** Pinned, and the user keeps pinned overlays (Options → Overlay): nothing else takes this window's place. */
const kept = () => pinned.value && settings.value?.overlay.pinnedStays !== false;
/** Shows this in another overlay window, the pinned one left as it is. False: this window shows it. */
const showElsewhere = (event: "item-copy" | "screen-read-here", payload: object) => invoke<boolean>("show_elsewhere", { event, payload }).catch(() => true);
/**
 * Colours with Alt in a language of the game never tried: said once, the first time they are used there (alt_marks.rs).
 * `alone`: opened for it, with nothing else; closed too soon to be read, it comes with the next item instead.
 */
const notice = ref<{ language: Exclude<TooltipLanguage, "en">; readable: boolean; alone: boolean } | null>(null);
let noticeSince = 0;
const NOTICE_READ = 3000;
/** Its words fit the window again, or the overlay goes when there was nothing else in it. */
async function closeNotice() {
  const closed = notice.value;
  if (!closed) return;
  noticeSince = 0;
  // Gone from the screen first: the last item isn't seen behind it for a moment.
  if (closed.alone) await hide();
  notice.value = null;
  await noticeClosed(closed.language);
  if (!closed.alone) await onLayout();
}
async function noticeClosed(language: TooltipLanguage) {
  const told = (await getSettings()).tooltipNotices ?? [];
  if (!told.includes(language)) settings.value = await saveSettings({ tooltipNotices: [...told, language] });
}
async function noticeOptions() {
  await closeNotice();
  await openOptions();
}
/** The league searched (the one chosen at the top of the options, or the current one); "" while unknown. */
const leagues = followLeague(
  () => (settings.value ? (settings.value.prices?.league ?? "") : undefined),
  () => refreshPrices(settings.value?.prices),
);
const league = leagues.league;
/**
 * Before a search of `start` on the trade site: without a league, says so and nothing opens. Nothing
 * either once the user moved on while it was awaited: another item, or the overlay closed. Alt + T
 * searches before the overlay is on screen: only a closing counts, not being hidden.
 */
async function leagueKnown(start: ParsedItem): Promise<boolean> {
  const closings = lifetime.closings;
  const known = await leagues.resolve();
  if (item.value !== start || lifetime.closings !== closings) return false;
  if (known) return true;
  error.value = t(LEAGUE_UNKNOWN);
  onLayout();
  return false;
}
watch(league, (name) => {
  if (!name || error.value !== t(LEAGUE_UNKNOWN)) return;
  error.value = null;
  onLayout();
});
/** Donors don't see the "Support LazyPoe2" line at the bottom. */
const supporter = ref(true);
const refreshSupporter = async () => (supporter.value = await invoke<boolean>("supporter_status"));

/** The price check of an item is shown (TradePanel): neither the exchange nor another view. */
const priceView = computed(() => !!item.value && tradeMode.value && !market.value && !screenRead.value && !craftView.value && !tradingView.value && !(isMap.value && mapView.value) && !notice.value?.alone);
/**
 * The price check's simple view (Options → Price check, or its own buttons): this window's, so that a pinned one
 * doesn't change under the user's eyes when another does; the next item shown in it takes the last choice.
 */
const simple = ref(false);
const takeView = () => { simple.value = settings.value?.trade?.view === "simple"; };
watch(item, takeView, { flush: "sync" });
watch(() => settings.value?.trade?.view, () => { if (!pinned.value) takeView(); }, { flush: "sync" });
/** The price of an item, or of a currency, in the simple view: only what goes with it stays at the top. */
const simpleShown = computed(() => simple.value && !!item.value && tradeMode.value && !screenRead.value && !advancedView.value && !(isMap.value && mapView.value) && !notice.value?.alone);
/** Where its prices are: in a second panel at the right of the filters, or under them. Null: they haven't come yet. */
const side = ref<"beside" | "below" | null>(null);
const beside = computed(() => priceView.value && side.value === "beside");
/** The game has the room for both, at this text size; under a pinned window's filters otherwise: its width is the user's. */
const roomForBoth = ref(false);
const besideFits = () => !simple.value && !detached.value && settings.value?.overlay.twoColumns !== false && roomForBoth.value;
/** The window already has the width of two columns: the prices take the second one at once, and nothing moves. */
const startSide = () => (priceView.value && !simple.value && columns.value === 2 ? "beside" : null);
watch(priceView, () => (side.value = startSide()), { flush: "sync" });
const sidePanel = ref<HTMLElement | null>(null);

/** Unscaled width of the content: columns, plus the currency bar when open. */
const contentWidth = () => beside.value ? COLUMN_WIDTH * 2 : COLUMN_WIDTH * columns.value + (currencyBar.value && !notice.value?.alone && !tradeMode.value && !advancedView.value ? CURRENCY_BAR_WIDTH : 0);

const savedScale = () => usableZoom(settings.value?.overlay.scale);

/**
 * Room kept free for the buttons at the top right (their number varies: currencies, price check,
 * pin, close…), from the content's right edge to the first button, plus a gap. The item's name
 * and the price check's title wrap before it instead of running under the buttons.
 */
const actions = ref<HTMLElement | null>(null);
const actionsRoom = ref(0);
const ACTIONS_GAP = 8;
function measureActions() {
  const first = actions.value?.firstElementChild;
  const box = panel.value;
  if (!first || !box) return;
  const style = getComputedStyle(box);
  const contentRight = box.getBoundingClientRect().right - parseFloat(style.borderRightWidth) - parseFloat(style.paddingRight);
  const room = Math.ceil(Math.max(0, contentRight - first.getBoundingClientRect().left)) + ACTIONS_GAP;
  if (room !== actionsRoom.value) actionsRoom.value = room;
}
onUpdated(measureActions);
onMounted(() => { measureActions(); window.addEventListener("resize", measureActions); });
onUnmounted(() => window.removeEventListener("resize", measureActions));

/** The width of a panel: the whole window, or its half beside the prices. */
const panelWidth = computed(() => (detached.value ? (beside.value ? "50vw" : "100vw") : `${(beside.value ? COLUMN_WIDTH : contentWidth()) * zoom.value}px`));
const panelStyle = computed(() => ({
  ...(actionsRoom.value ? { "--actions-room": `${actionsRoom.value}px` } : {}),
  "--wide": panelWidth.value,
  width: panelWidth.value,
  height: detached.value || beside.value ? "100vh" : undefined,
  fontSize: `${BASE_FONT_SIZE * zoom.value}px`,
  ...tintOf(frameAt("title")),
  ...(frameAt("border") ? { "--frame": frameAt("border") } : {}),
}));

const pricesStyle = computed(() => ({ ...panelStyle.value, "--actions-room": "0px", left: panelWidth.value }));

/** Full height of the content, borders included, without scrolling: of the taller panel with the prices beside. */
function measure(): number {
  if (!panel.value) return 200;
  if (beside.value && sidePanel.value) return Math.max(naturalHeight(panel.value), naturalHeight(sidePanel.value));
  return fullHeight(panel.value);
}
const fullHeight = (el: HTMLElement) => Math.ceil(el.scrollHeight + (el.offsetHeight - el.clientHeight)) + 1;
/** Height of its content alone, even when the panel is taller (pinned, or beside the other: it fills the window). */
function naturalHeight(el: HTMLElement): number {
  const height = el.style.height;
  el.style.height = "auto";
  const natural = fullHeight(el);
  el.style.height = height;
  return natural;
}

/** The overlay is on screen. */
const shown = ref(false);
const lifetime = new OverlayLifetime();
// Pending registrations belong to this component even when they finish after HMR.
function listen<T>(...args: Parameters<typeof tauriListen<T>>) {
  return lifetime.track(tauriListen<T>(...args));
}

/** Resizes made by the app itself (fitting the content) aren't the user's: ignored until then. */
let autoResizeUntil = 0;
const markAutoResize = () => (autoResizeUntil = performance.now() + 600);
/** Where the app last put the overlay, to tell whether the user's resize moved it. */
let placedAt: { x: number; y: number } | null = null;
/** refit: only the content changed; inPlace: the window stays where it is. stays: moving the mouse away doesn't close it. */
interface How { refit?: boolean; inPlace?: boolean }
/** Being opened, and not placed yet: a change of content that overtakes the opening opens it in its stead. */
let opening = false;
/** The last fit was the price check's, with its prices beside or to come there: the left edge stays in place. */
let fittedForBoth = false;
async function fitWindow(contentWidth: number, contentHeight: number, how: How, ticket = lifetime.ticket(), ocrSession?: number) {
  if (!lifetime.current(ticket)) return;
  markAutoResize();
  const asked = opening ? {} : how;
  opening = false;
  const both = beside.value || (priceView.value && !side.value && besideFits());
  // Placed for both columns before the prices come: the filters don't move under the cursor when they do.
  const prices = both || fittedForBoth ? { hold: fittedForBoth || beside.value, down: beside.value, room: both ? COLUMN_WIDTH * 2 * zoom.value : undefined } : {};
  fittedForBoth = both;
  await invoke("show_overlay", { contentWidth, contentHeight, pageScale: pageScale(), ocrSession, how: { ...asked, ...prices, stays: advancedView.value, avoid: screenRead.value ? avoid : undefined } });
  const pos = await getCurrentWindow().outerPosition();
  placedAt = { x: pos.x, y: pos.y };
}

/**
 * keepColumns: a refit while the user works in the overlay keeps its width, so what they click stays under the cursor.
 * how.refit: only for an overlay already on screen (one closed meanwhile isn't opened again).
 */
async function show(keepColumns = false, ocrSession?: number, how: How = {}) {
  const ticket = lifetime.open();
  if (!lifetime.current(ticket)) return;
  shown.value = true;
  if (!how.refit) {
    opening = true;
    side.value = keepColumns || pinned.value ? startSide() : null;
  }
  if (notice.value) noticeSince ||= performance.now();
  if (pinned.value) {
    opening = false;
    // Pinned: keep the user's position, size and layout (the backend ignores the size).
    await invoke("show_overlay", { contentWidth: window.innerWidth, contentHeight: window.innerHeight, pageScale: pageScale(), ocrSession, how: { ...how, stays: advancedView.value } });
    placeWaiting();
    return;
  }
  detached.value = false;
  zoom.value = savedScale();
  // Before waiting for anything: another change of content meanwhile keeps the columns it finds.
  if (advancedView.value) columns.value = advancedColumns();
  else if (!keepColumns) columns.value = 1;
  const room = await overlayRoom();
  if (!lifetime.current(ticket)) return;
  /** Both columns side by side stay inside the game, at the text size wanted. */
  const twoFit = COLUMN_WIDTH * 2 * zoom.value <= room.width;
  if (!twoFit) columns.value = 1;
  // Never smaller text for the prices to be beside (one pixel: the window's own width, rounded).
  roomForBoth.value = COLUMN_WIDTH * 2 * zoom.value <= room.width + 1;
  if (beside.value && !roomForBoth.value) side.value = "below";
  zoom.value = zoomToFit(zoom.value, contentWidth(), room);
  await nextTick();
  // The room for the buttons is the one of this width, not of the window before: the title wraps as it will.
  measureActions();
  await nextTick();
  let height = measure();
  if (height > room.height && twoFit && settings.value?.overlay.twoColumns !== false && !tradeMode.value && !advancedView.value && !screenRead.value) {
    // Too tall for the game window: prefixes and suffixes side by side.
    columns.value = 2;
    zoom.value = zoomToFit(savedScale(), contentWidth(), room);
    await nextTick();
    height = measure();
  }
  await fitWindow(contentWidth() * zoom.value, Math.min(height, room.height), how, ticket, ocrSession);
  if (lifetime.current(ticket)) placeWaiting();
}
/** Prices that came before the window was in its place. */
function placeWaiting() {
  if (!side.value && tradePanel.value?.priced) onPrices(performance.now());
}

/** The last time the user did something in this window: the view never moves by itself after that. */
let touchedAt = 0;
const onTouch = () => (touchedAt = performance.now());
const TOUCHES = ["pointerdown", "wheel", "keydown"];
/** The price check has prices, or why there are none: beside its filters if the game has the room, else under them, in sight. */
async function onPrices(since: number | null) {
  if (!shown.value || opening) return; // Once the window is there: placeWaiting.
  if (priceView.value) side.value ??= besideFits() ? "beside" : "below";
  await nextTick();
  await onLayout();
  if (since === null || !shown.value) return;
  if (beside.value) sidePanel.value?.scrollTo?.(0, 0);
  else if (!simple.value && touchedAt <= since) goToPrices();
}
/** Under the filters: down to the first prices, "Search prices" just under the item's name. */
function goToPrices() {
  const box = panel.value, prices = box?.querySelector(".prices");
  if (!box || !prices) return;
  const height = (selector: string) => box.querySelector<HTMLElement>(selector)?.offsetHeight ?? 0;
  const { top, bottom } = box.getBoundingClientRect(), from = prices.getBoundingClientRect().top;
  const row = prices.querySelector(".listings tr"), first = (row ?? prices).getBoundingClientRect();
  const foot = bottom - height(":scope > .donate") - ACTIONS_GAP;
  if (first.bottom <= foot && first.top >= top + height(".item-head")) return;
  const under = top + height(".item-head") + height(".trade > .actions") + ACTIONS_GAP * 1.5;
  box.scrollTop += row ? Math.max(from - under, first.bottom - foot) : from - under;
}
const overlayRoom = () => invoke<Room>("overlay_room", { pageScale: pageScale() });

/** Advanced Crafting and Advanced Trading: two columns side by side, when the screen has the room for it. */
const advancedColumns = () => (settings.value?.overlay.twoColumns !== false && COLUMN_WIDTH * 2 * zoom.value <= window.screen.availWidth * 0.75 ? 2 : 1);

let saveTimer: number | undefined;
const scaleWatch = new ScaleWatch();
let rescaled = false;
/** The page's scale or the pinned window's content just changed: the resizes that come with it aren't the user's. */
let settlingUntil = 0;
const settle = () => (settlingUntil = performance.now() + 800);
/** The window's width at its last resize: the text size is saved only when the user changes it. */
let lastWidth = window.innerWidth;
/**
 * Windows' text size, the display or its resolution changed: the window follows the page, which keeps
 * its text size. Never saved: the user resized nothing. Pinned, the window stays and the text follows it.
 */
function onScaleChanged() {
  window.clearTimeout(saveTimer);
  settle();
  if (!shown.value) return;
  if (detached.value) zoom.value = window.innerWidth / contentWidth();
  else if (scaleWatch.mayFit()) show(true, undefined, { refit: true, inPlace: true });
}
/**
 * The window was resized. By the user (from its edges, pinned or not): the text follows the
 * width, and the size is saved once they stop. Not pinned, the height then fits the content again.
 */
function onResize() {
  const wider = window.innerWidth !== lastWidth;
  lastWidth = window.innerWidth;
  if (scaleWatch.changed()) return onScaleChanged();
  // Only the user resizes a shown overlay: a hidden one (at startup…) is never saved.
  if (!shown.value || (!detached.value && performance.now() < autoResizeUntil)) return;
  const settling = performance.now() < settlingUntil;
  if (settling && !detached.value) return;
  zoom.value = window.innerWidth / contentWidth();
  if (settling) return;
  rescaled ||= wider;
  window.clearTimeout(saveTimer);
  const ticket = lifetime.ticket();
  saveTimer = window.setTimeout(async () => {
    if (!lifetime.current(ticket)) return;
    const fresh = await getSettings();
    if (!lifetime.current(ticket)) return;
    // Pinned, a change of content or of height changes no text size.
    if (rescaled && Number.isFinite(zoom.value) && Math.abs(fresh.overlay.scale - zoom.value) > 0.01) {
      settings.value = await saveSettings({ overlay: { scale: zoom.value } });
    }
    rescaled = false;
    // Resizing from the top or left edges moves the window too. A pinned one whose height follows its content didn't: beside another, its place isn't the usual one.
    const pos = await getCurrentWindow().outerPosition();
    if (!lifetime.current(ticket)) return;
    if (!placedAt || pos.x !== placedAt.x || pos.y !== placedAt.y) await rememberPosition();
    if (!detached.value && shown.value) await (side.value ? onLayout() : show());
  }, 400);
}

const rememberPosition = () => invoke("remember_overlay_position");
/** Dropped by the user: the place kept is that one, then the prices come back in sight if they are past the screen's edge. */
async function onDropped() {
  if (dragging.value) return;
  const ticket = lifetime.ticket();
  await rememberPosition();
  if (dragging.value || !lifetime.current(ticket) || !(beside.value || (priceView.value && !side.value && besideFits()))) return;
  await invoke("prices_in_sight", { contentWidth: COLUMN_WIDTH * 2 * zoom.value, pageScale: pageScale() });
  const pos = await getCurrentWindow().outerPosition();
  placedAt = { x: pos.x, y: pos.y };
}

// Dragging the overlay (from anywhere except its buttons). Done by hand so the
// "move" cursor only shows while the mouse button is down.
const drag = new WindowDrag();
let dragScale = 1;
async function onPointerDown(e: PointerEvent) {
  // Controls keep their own drag (sliders, number boxes, checkboxes…): only the rest moves the window.
  if (e.button !== 0 || (e.target as HTMLElement).closest("button, input, select, textarea, label, a, .rule-click")) return;
  panel.value?.setPointerCapture(e.pointerId);
  dragging.value = true;
  dragScale = pageScale();
  const at = await cursorPoint(e, dragScale);
  if (!dragging.value) return;
  drag.press(at);
  drag.placed(at, await getCurrentWindow().outerPosition());
}
let moveFrame = 0;
function onPointerMove(e: PointerEvent) {
  if (!dragging.value) return;
  cancelAnimationFrame(moveFrame);
  moveFrame = requestAnimationFrame(async () => {
    const to = drag.move(await cursorPoint(e, dragScale), dragScale);
    if (to) await getCurrentWindow().setPosition(new PhysicalPosition(to.x, to.y));
  });
}
function onPointerUp(e: PointerEvent) {
  if (!dragging.value) return;
  dragging.value = false;
  drag.release();
  panel.value?.releasePointerCapture(e.pointerId);
  // Remember where the user put it, once the last move has been applied.
  if (drag.moved) avoid = undefined;
  if (drag.moved) requestAnimationFrame(() => setTimeout(onDropped, 50));
}

function startResize(direction: ResizeDirection) {
  getCurrentWindow().startResizeDragging(direction);
}

function invalidateWindowWork() {
  lifetime.close();
  shown.value = opening = false;
  keyboard.closed();
  // What was typed counts (its change event), and the next click in the box takes the keyboard again.
  (document.activeElement as HTMLElement | null)?.blur?.();
  window.clearTimeout(saveTimer);
}
const hide = () => { invalidateWindowWork(); return invoke("hide_overlay"); };
/** "?" button: closes the overlay and opens the help in the main window. */
async function openHelp() {
  await hide();
  await invoke("open_help");
}
/** Gear button: closes the overlay and opens the options in the main window. */
async function openOptions(search?: string) {
  await hide();
  await invoke("open_options", { search: search ?? null });
}
provide(OPEN_OPTIONS, openOptions);

async function toggleCurrencyBar() {
  const textSize = zoom.value;
  settle();
  currencyBar.value = !currencyBar.value;
  settings.value = await saveSettings({ overlay: { currencyBar: currencyBar.value } });
  if (detached.value) {
    // Keep the text size: widen or narrow the window by the bar's width.
    settle();
    await getCurrentWindow().setSize(new PhysicalSize(Math.ceil(contentWidth() * textSize * pageScale()), Math.round(window.innerHeight * pageScale())));
  }
}

/**
 * The content changed size (currency bar, picked currency): fit the window again. Pinned, only
 * its height follows, as far as the game window allows; its place and width stay the user's.
 */
async function onLayout() {
  if (!shown.value || (!item.value && !advancedView.value && !screenRead.value && !notice.value)) return;
  if (!detached.value) return show(true, undefined, { refit: true, inPlace: true });
  markAutoResize();
  await invoke("fit_overlay_height", { contentHeight: beside.value || !panel.value ? measure() : naturalHeight(panel.value), pageScale: pageScale(), stays: advancedView.value });
}

/** A tooltip taller than the window: grow it (down to the game's height), then back. */
async function onTooltipSpace(event: Event) {
  if (!shown.value || detached.value || (!item.value && !advancedView.value)) return;
  const ticket = lifetime.ticket();
  const wanted = (event as CustomEvent<{ height: number }>).detail.height;
  const room = await overlayRoom();
  if (!lifetime.current(ticket)) return;
  const height = Math.min(Math.max(measure(), wanted), room.height);
  if (Math.abs(height - window.innerHeight) < 2) return;
  await fitWindow(contentWidth() * zoom.value, height, { refit: true, inPlace: !!side.value }, ticket);
}
/** See OverlayKeyboard. A list keeps the keyboard after a box: giving it back would close the list. */
const TYPED = "input:not([type=checkbox]):not([type=radio]):not([type=range]), textarea";
const LIST = "select";
const isA = (el: EventTarget | null, kind: string) => !!(el as Element | null)?.matches?.(kind);
const keyboard = new OverlayKeyboard({
  send: (on) => { invoke("overlay_keyboard", { on }).catch(() => {}); },
  inFront: () => document.hasFocus(),
  inBox: () => isA(document.activeElement, `${TYPED}, ${LIST}`),
});
let unlistenReopen: (() => void) | undefined;
/** A click in a box to type in: the window isn't active yet, so this comes before any focus. */
function onPointerDownType(e: PointerEvent) {
  if ((e.target as Element | null)?.closest?.(TYPED)) keyboard.take();
}
function onFocusIn(e: FocusEvent) {
  if (isA(e.target, TYPED)) keyboard.take();
}
const onFocusOut = (e: FocusEvent) => keyboard.leave(isA(e.relatedTarget, `${TYPED}, ${LIST}`));
/** Chosen in a list after typing: nothing is typed any more. */
function onListChange(e: Event) {
  if (keyboard.typing && isA(e.target, LIST)) (e.target as HTMLElement).blur();
}
const onBlur = () => keyboard.settle();
/** A box can go from the page with the focus in it (a name picked, a rename done), without a word. */
const boxes = new MutationObserver(() => {
  if (keyboard.typing && !isA(document.activeElement, `${TYPED}, ${LIST}`)) keyboard.settle();
});

async function togglePin() {
  pinned.value = !pinned.value;
  if (pinned.value) {
    detached.value = true;
    // Its width stays, whatever is shown in it next.
    if (beside.value) columns.value = 2;
  }
  await invoke("set_overlay_pinned", { pinned: pinned.value });
}

/** Several overlay windows can be open (pinned ones stay): each event says which one it is for. */
const myLabel = (() => {
  try {
    return getCurrentWindow().label;
  } catch {
    return "overlay";
  }
})();
const forMe = (target?: string | null) => !target || target === myLabel;

/**
 * Simple or Full: the same price check, its search, ticks and prices untouched. The simple one is one column; the
 * full one has its prices at the right again, when there is the room. Pinned, the window's width follows, at the
 * same text size, as with the currencies' button.
 */
async function setView(view: PriceView) {
  if (simple.value === (view === "simple")) return;
  const textSize = zoom.value, wasTwo = columns.value === 2 || beside.value;
  settle();
  simple.value = view === "simple";
  saveSettings({ trade: { view } }).then((saved) => (settings.value = saved)).catch(() => {});
  if (!priceView.value) return nextTick(onLayout);
  if (!detached.value) {
    side.value = !simple.value && tradePanel.value?.priced ? (besideFits() ? "beside" : "below") : null;
    columns.value = 1;
    await nextTick();
    return onLayout();
  }
  const two = !simple.value && settings.value?.overlay.twoColumns !== false && COLUMN_WIDTH * 2 * textSize <= (await overlayRoom()).width + 1;
  side.value = two ? "beside" : "below";
  columns.value = two ? 2 : 1;
  if (two !== wasTwo) {
    settle();
    await getCurrentWindow().setSize(new PhysicalSize(Math.ceil(contentWidth() * textSize * pageScale()), Math.round(window.innerHeight * pageScale())));
    if (two) await invoke("prices_in_sight", { contentWidth: contentWidth() * textSize, pageScale: pageScale() });
  }
  await nextTick();
  await onLayout();
}

const tradePanel = ref<InstanceType<typeof TradePanel> | null>(null);
/** Magnifier: opens the price check; once in it, searches the ticked rows on the trade site. */
async function onMagnifier() {
  if (advancedView.value) {
    tradeMode.value = true;
    return leaveAdvanced();
  }
  if (tradeMode.value && market.value) return openExchange();
  if (tradeMode.value && tradePanel.value) return tradePanel.value.search();
  await toggleTrade();
}

const unlisteners: UnlistenFn[] = [];
onMounted(async () => {
  watchDebugState();
  document.documentElement.classList.add("overlay");
  window.addEventListener("blur", onBlur);
  window.addEventListener("focusin", onFocusIn);
  // Back from the options or help opened with the gear or "?": the same item, as it was.
  listen("reopen-overlay", () => (item.value || advancedView.value) && show(true)).then((u) => (unlistenReopen = u));
  window.addEventListener("pointerdown", onPointerDownType, true);
  window.addEventListener("focusout", onFocusOut);
  window.addEventListener("change", onListChange);
  if (panel.value) boxes.observe(panel.value, { childList: true, subtree: true });
  window.addEventListener("resize", onResize);
  for (const name of TOUCHES) window.addEventListener(name, onTouch, { capture: true, passive: true });
  window.addEventListener("tooltip-space", onTooltipSpace);
  settings.value = await getSettings();
  leagues.check();
  currencyBar.value = settings.value.overlay.currencyBar !== false;
  await refreshSupporter();
  refreshPrices(settings.value.prices);
  unlisteners.push(
    await listen<Settings>("settings-changed", ({ payload }) => {
      settings.value = payload;
      leagues.check();
      currencyBar.value = payload.overlay.currencyBar !== false;
      refreshSupporter();
      refreshPrices(payload.prices);
    }),
  );
  unlisteners.push(
    await listen<string | null>("overlay-hidden", ({ payload }) => {
      if (!forMe(payload)) return;
      invalidateWindowWork();
      pinned.value = false;
      detached.value = false;
      dragging.value = false;
      screenRead.value = null;
      if (notice.value && noticeSince) {
        // On screen long enough to be read: it doesn't come back.
        if (performance.now() - noticeSince >= NOTICE_READ) {
          noticeClosed(notice.value.language).catch(() => {});
          notice.value = null;
        } else notice.value.alone = false;
        noticeSince = 0;
      }
    }),
  );
  // Labels taken off the screen, or another overlay closed: a pinned read stays.
  unlisteners.push(await listen("ocr-cancelled", () => { ocrRevision++; if (!pinned.value) screenRead.value = null; }));
  unlisteners.push(
    // Pinned with a unique's list, and read again while checks go to another window: the new options.
    await listen<{ window: string; lines: ScreenLine[]; unique: string }>("screen-list", ({ payload }) => {
      if (payload.window !== myLabel || !keepsScreenRead.value) return;
      screenRead.value = { lines: payload.lines, error: null, unique: payload.unique };
    }),
  );
  unlisteners.push(
    // The image of a screen read, before its text: is the game's Currency tab on it?
    await listen<{ session: number; window: string; stash: Stash }>("screen-stash", ({ payload }) => {
      if (forMe(payload.window)) stashRead = { session: payload.session, shown: showStashLabels(payload.stash, payload.session) };
    }),
  );
  unlisteners.push(
    await listen<{ lines: ScreenLine[]; error: string | null; window: string; session: number; rumours?: { rows: string[][]; sides: [number, number] } | null; runeshape?: RuneTable | null; ritual?: import("../ritual/ritual").Favours | null }>("screen-read", async ({ payload }) => {
      if (!forMe(payload.window)) return;
      const revision = ocrRevision;
      // The game's Currency tab: its prices are already there, or about to be.
      if (stashRead?.session === payload.session && (await stashRead.shown)) return;
      if (revision !== ocrRevision) return;
      // The Atlas' Uncharted Waters (expedition.rs): the island rumours. Before the prices, as it names a priced item too.
      if (payload.rumours) {
        await openScreenRead({ lines: payload.lines, error: null, rumours: payload.rumours.rows }, payload.session, payload.rumours.sides);
        return;
      }
      // The Ritual's Favours window (src/ritual), only with its option on.
      if (payload.ritual) {
        const { showRitual } = await import("../ritual/show");
        if (revision === ocrRevision) await showRitual(payload.ritual, payload.session, settings.value);
        return;
      }
      // Priced items on screen (the Runeshape tome's runes…): their prices beside each line,
      // over the game, instead of this panel.
      if (payload.runeshape && (await showRunePrices(payload.runeshape, payload.session))) return;
      if (await showPriceLabels(payload.lines, payload.session)) return;
      // The Well of Souls' options: the tier of each, beside its line on screen. A unique with modifiers
      // of its own (Heart of the Well) has no tiers: its options and its whole list, in the panel.
      const { target, matches } = readTiers(tierItem.value, payload.lines, modData);
      const list = !!target.unique && matches.length > 0;
      if (list) {
        if (await invoke<boolean>("update_screen_list", { session: payload.session, lines: payload.lines, unique: target.unique })) return;
      } else if (await showTierLabels(payload.lines, payload.session)) return;
      if (revision !== ocrRevision) return;
      await openScreenRead({ lines: payload.lines, error: payload.error }, payload.session, list ? besideOptions(matches) : undefined, list);
    }),
  );
  unlisteners.push(
    // A screen read asked to another window, which is pinned: with the item its tiers are for.
    await listen<{ window: string; read: NonNullable<typeof screenRead.value>; session: number; sides?: [number, number] | null; text: string }>("screen-read-here", async ({ payload }) => {
      if (!forMe(payload.window)) return;
      if (payload.text && !canRead(payload.text)) {
        const ask = ++asks;
        // Without its words: the read is shown, without the item.
        const read = await readCopied(payload.text).catch(() => null);
        if (ask !== asks) return;
        lastItem.value = read;
      } else if (payload.text) lastItem.value = readItem(payload.text);
      lastText = payload.text;
      avoid = payload.sides ?? undefined;
      showScreenRead(payload.read, payload.session);
    }),
  );
  unlisteners.push(await prepareRitual(() => settings.value));
  // The first press as fast as the next ones: the modifiers are made ready in small steps, once the start is over.
  let readyTimer = 0;
  const stopReady = watch(
    () => !!settings.value?.tooltipMarks?.enabled,
    (on) => {
      clearTimeout(readyTimer);
      if (!on) return;
      const steps = getReady(modData, profileRules(settings.value), settings.value!.tooltipMarks);
      const go = () => {
        const start = performance.now();
        while (performance.now() - start < 8) if (steps.next().done) return;
        readyTimer = window.setTimeout(go, 30);
      };
      readyTimer = window.setTimeout(go, 4000);
    },
    { immediate: true },
  );
  unlisteners.push(stopReady, () => clearTimeout(readyTimer));
  unlisteners.push(
    await listen<{ window: string; language: Exclude<TooltipLanguage, "en">; readable: boolean }>("tooltip-notice", ({ payload }) => {
      if (!forMe(payload.window) || notice.value) return;
      const { language, readable } = payload;
      notice.value = { language, readable, alone: !shown.value };
      if (shown.value) {
        noticeSince = performance.now();
        onLayout();
      } else show();
    }),
  );
  // Alt held on an item: the game's own tooltip, read once, gets the colours of the user's marks.
  unlisteners.push(
    await listen<{ session: number; window: string; tooltip: ReadTooltip; language: TooltipLanguage | null }>("tooltip-read", async ({ payload }) => {
      const colors = settings.value?.tooltipMarks;
      if (!forMe(payload.window) || !colors?.enabled) return;
      const start = performance.now();
      // Only the first time, when no item was copied yet in this language.
      const spoken = payload.language ?? undefined;
      if (isLate(spoken) && !LOCAL_FILES[spoken]) {
        try { await loadLanguage(spoken); } catch (e) { return debugLog(`Alt colours: ${e}`); }
      }
      const marks = tooltipMarks(payload.tooltip, modData, profileRules(settings.value), colors, mapProfile(settings.value), payload.language, waystoneStats(settings.value));
      // Told even with nothing to colour: a problem recording says why nothing shows.
      invoke("show_tooltip_marks", { session: payload.session, took: Math.round(performance.now() - start), ...marks }).catch((e) => debugLog(`Alt colours: ${e}`));
    }),
  );
  // Its tiers weren't on screen yet: said in the user's language, nothing is read again.
  unlisteners.push(
    await listen<{ session: number; window: string }>("tooltip-early", ({ payload }) => {
      if (forMe(payload.window)) invoke("show_tooltip_early", { session: payload.session, text: t("No tier seen: release Alt and press it again") }).catch(() => {});
    }),
  );
  unlisteners.push(
    await listen<ItemCopyEvent>("item-copy", async ({ payload }) => {
      if (!forMe(payload.window)) return;
      const ask = ++asks;
      if (languageFailed.value) void languageReady();
      if (payload.status !== "copied" && kept()) {
        // Nothing copied: what is pinned stays, and Advanced Crafting or Trading opens in another window, on the same item.
        const { trade } = payload;
        if (trade !== "craft" && trade !== "advanced") return;
        if (await showElsewhere("item-copy", itemText.value ? { status: "copied", text: itemText.value, trade } : { ...payload })) return;
      }
      let read: ParsedItem | null = null;
      let failed = "";
      if (payload.status === "copied") {
        if (canRead(payload.text)) read = readItem(payload.text);
        else {
          // The first item in its language: nothing changes on screen until its words are there.
          const { closings } = lifetime;
          try { read = await readCopied(payload.text); } catch (e) { failed = String(e); }
          if (ask !== asks || closings !== lifetime.closings) return;
        }
      }
      if (notice.value) notice.value.alone = false;
      screenRead.value = null;
      if (payload.status === "copied") {
        item.value = read;
        if (item.value) rememberItem(item.value, payload.text);
        if (item.value && hasModPool(item.value, modData)) {
          lastItem.value = item.value;
          lastText = payload.text;
        }
        itemText.value = payload.text;
        error.value = item.value ? null : t(failed || "This text is not a Path of Exile 2 item.");
        tradeMode.value = payload.trade === "panel" && !!item.value && (tradeable.value || !!market.value);
        // A waystone or tablet copied with the mod check: the map check first.
        stashView.value = false;
        mapView.value = isMap.value && payload.trade !== "panel" && payload.trade !== "site" && payload.trade !== "craft" && payload.trade !== "advanced";
        compareNow.value = payload.trade === "compare";
        craftView.value = payload.trade === "craft";
        tradingStart.value = null;
        tradingView.value = payload.trade === "advanced";
        if (advancedView.value) error.value = null;
        if (payload.trade === "site" && item.value && tradeable.value) searchTrade();
        if (payload.trade === "site" && market.value) openExchange();
      } else if (item.value && shown.value) {
        // A failed copy while an item is shown (the cursor left the item): keep it, and open
        // Advanced Crafting on it if that is the shortcut pressed.
        if (payload.trade === "craft" && !craftView.value) await toggleCraft();
        if (payload.trade === "advanced" && !tradingView.value) await openTrading(null);
        return;
      } else if (advancedView.value && shown.value && !payload.trade) {
        // Another shortcut over nothing, Advanced Trading or Crafting open without an item: kept too.
        return;
      } else if (payload.trade === "advanced" || payload.trade === "craft") {
        // No item under the cursor: an empty search or the saved crafts, not an error.
        item.value = null;
        tradeMode.value = false;
        error.value = null;
        tradingStart.value = null;
        tradingView.value = payload.trade === "advanced";
        craftView.value = payload.trade === "craft";
      } else {
        item.value = null;
        craftView.value = tradingView.value = false;
        error.value = t(payload.error);
      }
      show();
    }),
  );
  // Listening: checks can be sent to this window.
  invoke("overlay_ready").catch(() => {});
});
onUnmounted(() => {
  leagues.stop();
  lifetime.dispose();
  invalidateWindowWork();
  unlisteners.forEach((unlisten) => unlisten());
  window.removeEventListener("blur", onBlur);
  window.removeEventListener("focusin", onFocusIn);
  unlistenReopen?.();
  window.removeEventListener("pointerdown", onPointerDownType, true);
  window.removeEventListener("focusout", onFocusOut);
  window.removeEventListener("change", onListChange);
  boxes.disconnect();
  window.removeEventListener("resize", onResize);
  for (const name of TOUCHES) window.removeEventListener(name, onTouch, true);
  window.removeEventListener("tooltip-space", onTooltipSpace);
});
/** The last screen read whose image was looked at for the Currency tab. */
let stashRead: { session: number; shown: Promise<boolean> } | undefined;
/**
 * The Currency tab, from the image of the same screen read: a price in each stack's cell, the total
 * above. False when that tab isn't on screen, or without prices: the read goes on as for anything else.
 */
async function showStashLabels(stash: Stash, session: number): Promise<boolean> {
  const units = settings.value?.prices?.enabled ? settings.value.prices.units : [];
  try {
    const data = new Uint8Array(await invoke<ArrayBuffer>("screen_read_stash", { session }));
    const quote = prices.snapshot;
    if (!quote || !units.length) return false;
    const rows = readCurrency({ width: stash.width, height: stash.height, data, game: stash.game });
    const { labels, total, unreadable, unpriced } = stashLabels(rows, stash, quote, units, !!settings.value?.screenReadBest);
    if (!labels.length) return false;
    const left = [unreadable && t("{n} unreadable", { n: unreadable }), unpriced && t("{n} without a price", { n: unpriced })].filter(Boolean).join(", ");
    const { size } = rows[0]!;
    const x = Math.min(...rows.map((r) => r.x)) + stash.x, y = Math.min(...rows.map((r) => r.y)) + stash.y;
    const height = Math.round(size / 4);
    const above = (text: string, line: number, muted: boolean) => labels.push({ x, y: Math.round(y - line * size * 0.36), height, text, muted });
    above([t("Total: {price}", { price: shortPrice(total, units, quote.units) || "?" }), left].filter(Boolean).join(" · "), 1, false);
    above(t("Experimental OCR: a line may be missed or misread"), 2, true);
    // A rejected label session must never fall back to reopening the OCR panel.
    await invoke("show_labels", { session, labels, names: [] }).catch(() => {});
    return true;
  } catch {
    return false;
  }
}

/**
 * The Runeshape window's rewards: their prices in a column past the window's edge, level with each reward.
 * Nothing goes over the window, so it can still be read when the OCR fails.
 */
async function showRunePrices(table: RuneTable, session: number): Promise<boolean> {
  const { snapshot } = prices;
  const units = settings.value?.prices?.enabled ? settings.value.prices.units : [];
  if (!snapshot || !units.length) return false;
  const rewards = runeRewards(table, Object.keys(snapshot.values), modData);
  if (!rewards.length) return false;
  const priced = rewards.map((r) => (r.name ? runePrice(r.name, r.count, units, snapshot.units.divine, snapshot.values[r.name]!) : undefined));
  const worth = rewards.map((r, i) => (priced[i] ? snapshot.values[r.name!]! * r.count : 0));
  // The highest price stands out (Options → Experimental), when there are several.
  const highest = settings.value?.screenReadBest && priced.filter(Boolean).length > 1 ? Math.max(...worth) : undefined;
  const labels = rewards.map(({ y, height }, i) => ({
    x: table.side, y, height,
    // A gem poe.ninja has no price for: its button, as beside a line. Never the best: what sellers ask isn't a quote.
    ...(priced[i] ? { text: priced[i]!.text } : unquoted(rewards[i]!.text)),
    muted: !priced[i],
    best: highest !== undefined && worth[i] === highest,
    icon: (priced[i] && currencyIcon(priced[i]!.unit)) || "",
  }));
  const column = { x: table.side, left: table.left - Math.round(table.row / 8), row: table.row, title: t("Price"), tag: t("Experimental"), note: `poe.ninja · ${t("{age} ago", { age: elapsed(Date.now() - snapshot.fetchedAt) })}` };
  // Refused (the page was touched meanwhile): nothing else is shown in its place.
  await invoke("show_labels", { session, labels, names: rewards.map((r) => r.name ?? r.text), column }).catch(() => {});
  return true;
}

/**
 * Price labels beside the priced items a screen read found, over the game (labels window).
 * False when there's none: the screen read panel shows the modifiers instead.
 */
type PriceTag = { x: number; y: number; height: number; text: string; muted: boolean; value?: number; gem?: GemAsk };
function unquoted(line: string): { text: string; gem?: GemAsk } {
  const reward = gemReward(line);
  if (!reward) return { text: t("no price") };
  // Never a guess: another level, or another gem, has another price.
  if (Number.isNaN(reward.level)) return { text: t("gem level not read") };
  const name = knownGem(reward.name);
  if (!name) return { text: t("gem not recognised") };
  return { text: t("See the price"), gem: { name, level: reward.level, league: league.value || prices.snapshot!.league } };
}
async function showPriceLabels(lines: ScreenLine[], session: number): Promise<boolean> {
  const units = settings.value?.prices?.enabled ? settings.value.prices.units : [];
  const values = prices.snapshot?.values;
  if (!values || !units.length) return false;
  const matched = matchPriced(lines, Object.keys(values), modData);
  const rewards = unpricedRewards(lines, matched);
  if (!matched.length && !rewards.length) return false;
  // The list's lines only: not the loot on the ground, nor a name read elsewhere on screen (the minimap…).
  const kept = new Set<object>(rewardRows<ScreenLine>(lines, [...matched, ...rewards]));
  const found = matched.filter((m) => kept.has(m));
  const unpriced = rewards.filter((l) => kept.has(l));
  if (!found.length && !unpriced.length) return false;
  const tags: PriceTag[] = [
    ...found.map((m) => ({ x: m.x + m.width, y: m.y, height: m.height, text: priceLabel(m.name, units, m.count) || "?", muted: false, value: values[m.name] === undefined ? undefined : values[m.name] * m.count })),
    // Rewards poe.ninja has no price for: said so, greyed. A gem (skill or support) gets a button: its
    // price is only searched, on the trade site, when the user clicks on it (LabelsView.vue).
    ...unpriced.map((l) => ({ x: l.x + l.width, y: l.y, height: l.height, ...unquoted(l.text), muted: true })),
  ];
  // The most expensive line stands out (Options → Experimental), when there are several.
  const priced = tags.filter((tag) => tag.value !== undefined);
  const highest = settings.value?.screenReadBest && priced.length > 1 ? Math.max(...priced.map((tag) => tag.value!)) : undefined;
  const labels: { x: number; y: number; height: number; text: string; muted: boolean; best?: boolean; gem?: GemAsk }[] = tags.map(({ x, y, height, text, muted, value, gem }) => ({
    x, y, height, text, muted, gem, best: highest !== undefined && value === highest,
  }));
  // Above the first line: the prices come from an experimental screen read.
  const first = noteAnchor(tags.map((tag) => ({ ...tag, width: 0 })))!;
  labels.push({
    x: first.x,
    y: Math.round(first.y - first.height * 1.4),
    height: first.height,
    text: t("Experimental OCR: a line may be missed or misread"),
    muted: true,
  });
  try {
    await invoke("show_labels", { session, labels, names: [...found.map((m) => m.name), ...unpriced.map(l=>l.text)] });
    return true;
  } catch {
    // A rejected label session must never fall back to reopening the OCR panel.
    return true;
  }
}

/**
 * The Well of Souls' options: their tiers in a column past the window's edge, level with each option. Nothing goes
 * over the window, so it can still be read when the OCR fails. False when they aren't the Well's: another list.
 */
async function showTierColumn(lines: ScreenLine[], found: TierMatch[], session: number): Promise<boolean> {
  const options = wellOptions(found, lines);
  if (!options || !wellOpen(lines, found, options.row)) return false;
  const again = await invoke<WellRead | null>("well_options", { session, options }).catch(() => null);
  if (!again) return false;
  const { target, options: tiers, row } = wellTiers(tierItem.value, lines, found, again, modData);
  const ranks = tiers.flatMap((m) => m.rank ?? []);
  const { height } = options;
  const labels = tiers.map((m) => ({
    x: again.side, y: Math.round((m.y + m.bottom - height) / 2), height,
    text: m.rank ? `T${m.rank}${m.of ? `/${m.of}` : ""}${m.family.abyssal ? " ◆" : ""}` : "T?",
    detail: m.rank && m.roll !== undefined ? t("roll {pct}", { pct: `${Math.round(m.roll * 100)}%` }) : "",
    muted: !m.rank,
    best: ranks.length > 1 && m.rank === Math.min(...ranks),
  }));
  const column = { x: again.side, left: options.left, before: inTheWay(lines, options, again.side), row, size: Math.round(height * 1.12), ...columnHeader(target, tiers, settings.value) };
  // Refused (the page was touched meanwhile): nothing else is shown in its place.
  await invoke("show_labels", { session, labels, names: tiers.map((m) => m.text), column }).catch(() => {});
  return true;
}

/**
 * Modifiers read on screen (the Well of Souls' options): "T2/5" beside each, over the game, for
 * the item on screen, named above them. "T?" and what to do when the item isn't known and the
 * tier depends on it. False when no modifier was recognised.
 */
async function showTierLabels(lines: ScreenLine[], session?: number): Promise<boolean> {
  const { target, matches } = readTiers(tierItem.value, lines, modData);
  // The item's tooltip may be on screen too: only the lines under its "Well of Souls" note.
  const found = offered(matches, lines);
  if (!found.length) return false;
  if (session !== undefined && (await showTierColumn(lines, found, session))) return true;
  const ranks = found.flatMap((m) => m.rank ?? []);
  const labels: { x: number; y: number; height: number; text: string; muted: boolean; best?: boolean }[] = found.map((m) => ({
    x: m.x + m.width,
    y: m.y,
    height: m.height,
    text: m.rank ? `T${m.rank}${m.of ? `/${m.of}` : ""}${m.roll !== undefined ? ` · ${Math.round(m.roll * 100)}%` : ""}${m.family.abyssal ? " ◆" : ""}` : "T?",
    muted: !m.rank,
    best: ranks.length > 1 && m.rank === Math.min(...ranks),
  }));
  const first = noteAnchor(found)!;
  const above = (text: string, y: number, muted: boolean) => labels.push({ x: first.x, y: Math.round(y), height: first.height, text, muted });
  const message = screenMessage(target, found, settings.value);
  let y = first.y - first.height * 1.4;
  // What to do comes alone: nothing else to read above the options.
  if (message?.kind !== "unknown") {
    above(t("Experimental OCR: a line may be missed or misread"), y, true);
    y -= Math.max(first.height * 1.2, 26 * (window.devicePixelRatio || 1));
  }
  if (message) above(message.text, y, false);
  try {
    await invoke("show_labels", { session, labels, names: found.map((m) => m.text) });
    return true;
  } catch {
    // A rejected label session must never fall back to reopening the OCR panel.
    return true;
  }
}

/** The panel of a screen read, instead of what this window showed. */
/** A screen read's panel. `same`: a unique's options, for the list this window may be pinned on. */
async function openScreenRead(read: NonNullable<typeof screenRead.value>, session: number, sides?: [number, number], same = false) {
  if (kept() && !(same && keepsScreenRead.value) && (await showElsewhere("screen-read-here", { read, session, sides, text: lastText }))) return;
  avoid = sides;
  showScreenRead(read, session);
}
function showScreenRead(read: NonNullable<typeof screenRead.value>, session: number) {
  asks++;
  if (notice.value) notice.value.alone = false;
  screenRead.value = read;
  tradeMode.value = false;
  craftView.value = tradingView.value = false;
  error.value = null;
  show(false, session);
}
/** Back from a screen read: the item again, or nothing to show. */
async function closeScreenRead() {
  screenRead.value = null;
  if (!item.value) return hide();
  await nextTick();
  onLayout();
}

/** The tabs of a waystone or tablet: map check, stash search, crafting (the mods view) or price. */
async function showTab(tab: "map" | "stash" | "craft" | "price") {
  mapView.value = tab === "map" || tab === "stash";
  stashView.value = tab === "stash";
  await leaveAdvanced();
  tradeMode.value = tab === "price";
  await nextTick();
  onLayout();
}

/** The tiers wanted on a modifier, set on an item. */
const saveRules = (rules: ItemRules) => saveProfileRules(settings, rules);
/** A mark or the profile changed in the map check. */
async function saveMapCheck(check: MapCheck) {
  await editMapCheck(settings, check);
}

/** Hammer, or the price check's button: Advanced Crafting instead of what is shown, and back. */
async function toggleCraft() {
  craftView.value = !craftView.value;
  tradingView.value = false;
  await refit();
}
/** Advanced Trading, from the price check's search as it is, or from the item. */
async function openTrading(start: ItemStart | null) {
  tradingStart.value = start;
  tradingView.value = true;
  craftView.value = false;
  await refit();
}
/** Back from either: what was shown before, or nothing when there was no item. */
async function leaveAdvanced() {
  if (!advancedView.value) return;
  craftView.value = tradingView.value = false;
  if (!item.value) return hide();
  await refit();
}
/** Their width differs from the other views'; pinned, the window stays the user's. */
async function refit() {
  await nextTick();
  if (detached.value) await onLayout();
  else await show();
}

/** Magnifier: the price check instead of the mods, and back. */
async function toggleTrade() {
  tradeMode.value = !tradeMode.value;
  mapView.value = false;
  await nextTick();
  onLayout();
}

/** Opens the item's search on the official trade site with the usual ticks (Alt + T). */
async function openExchange() {
  const start = item.value;
  const name = market.value;
  if (!start || !name || !(await leagueKnown(start))) return;
  const url = exchangeUrl(name, modData, league.value, settings.value?.trade?.saleType);
  if (url) await openUrl(url);
}

async function searchTrade() {
  const start = item.value;
  if (!start || !(await leagueKnown(start))) return;
  const search = tradeSearch(start, modData, settings.value?.trade);
  if (!search.found.searchable) {
    error.value = t(UNKNOWN_BASE);
    return;
  }
  const unknown = search.found.unknown;
  debugLog(`trade search in ${league.value}: ${JSON.stringify(search.query)}${unknown.length ? ` (not on the trade site: ${unknown.join(" | ")})` : ""}`);
  await openUrl(tradeUrl(search.query, league.value));
}
</script>

<template>
  <div
    ref="panel"
    class="panel"
    :class="{ pinned, detached, dragging, beside, 'see-through': seeThrough, 'with-donate': !supporter }"
    :style="panelStyle"
    @pointerdown="onPointerDown"
    @pointermove="onPointerMove"
    @pointerup="onPointerUp"
    @pointercancel="onPointerUp"
  >
    <span v-if="debugState.recording" class="recording" :title="t('Recording a problem')"></span>
    <div ref="actions" class="actions">
      <button
        v-if="item && !notice?.alone && !tradeMode && !advancedView"
        class="icon currency-toggle"
        :class="{ active: currencyBar }"
        :title="t(currencyBar ? 'Hide currencies' : 'Currencies: see what each one can add')"
        @click="toggleCurrencyBar"
      >
        <AppIcon name="coins" style="width:18px;height:18px" />
      </button>
      <button
        v-if="item && !notice?.alone && !simpleShown && (tradeable || market)"
        class="icon trade"
        :class="{ active: tradeMode && !advancedView }"
        :title="t(tradeMode && !advancedView ? 'Search on the trade site (opens your browser)' : 'Price check: tick what to search on the trade site')"
        :aria-label="t(tradeMode && !advancedView ? 'Search on the trade site (opens your browser)' : 'Price check')"
        @click="onMagnifier"
      >
        <AppIcon name="search" style="width:18px;height:18px" />
      </button>
      <button
        v-if="item && !notice?.alone && !screenRead && !simpleShown"
        class="icon craft-toggle"
        :class="{ active: craftView }"
        :title="t(craftView ? 'Close Advanced Crafting' : 'Advanced Crafting: every crafting method, simulated on this item')"
        :aria-label="t(craftView ? 'Close Advanced Crafting' : 'Advanced Crafting')"
        :aria-pressed="craftView"
        @click="toggleCraft"
      >
        <AppIcon name="hammer" style="width:18px;height:18px" />
      </button>
      <button v-if="!simpleShown" class="icon help" :title="t('Help')" :aria-label="t('Help')" @click="openHelp">
        <AppIcon name="circle-question-mark" style="width:18px;height:18px" />
      </button>
      <button class="icon gear" :title="t('Options')" :aria-label="t('Options')" @click="openOptions()">
        <AppIcon name="settings" style="width:18px;height:18px" />
      </button>
      <button
        class="icon pin"
        :class="{ active: pinned }"
        :title="t(pinned ? 'Unpin (close automatically again)' : 'Pin: keep this window open')"
        @click="togglePin"
      >
        <AppIcon :name="pinned ? 'pin-off' : 'pin'" style="width:18px;height:18px" />
      </button>
      <!-- In every view, pinned or not: closes this window only. -->
      <button class="icon close" :title="t('Close')" :aria-label="t('Close')" @click="notice?.alone ? closeNotice() : hide()">
        <AppIcon name="x" style="width:18px;height:18px" />
      </button>
    </div>
    <TooltipLanguageNote v-if="notice" class="notice" closable :game="notice.language" :readable="notice.readable" @close="closeNotice" @options="noticeOptions" />
    <template v-if="!notice?.alone">
    <p v-if="error" class="error">{{ error }}</p>
    <nav v-if="isMap && !screenRead" class="tabs">
      <button :class="{ active: mapView && !stashView && !advancedView }" @click="showTab('map')">{{ t("Map check") }}</button>
      <button :class="{ active: !mapView && !tradeMode && !advancedView }" @click="showTab('craft')">{{ t("Crafting") }}</button>
      <!-- Third: two lines of two in a narrow overlay, whatever the theme. -->
      <button v-if="isWaystone" :class="{ active: mapView && stashView && !advancedView }" @click="showTab('stash')">{{ t("Stash search") }}</button>
      <button v-if="tradeable" :class="{ active: !mapView && tradeMode && !advancedView }" @click="showTab('price')">{{ t("Price") }}</button>
    </nav>
    <ExpeditionView v-if="screenRead?.rumours" :rows="screenRead.rumours" :edits="settings?.expedition" :back="!!item" @back="closeScreenRead" @layout="onLayout" />
    <ScreenReadView
      v-else-if="screenRead"
      :lines="screenRead.lines"
      :error="screenRead.error"
      :item="tierItem"
      :settings="settings"
      :unique="screenRead.unique"
      :pinned="pinned"
      @back="closeScreenRead"
      @layout="onLayout"
    />
    <AdvancedTrading
      v-else-if="tradingView"
      :item="item"
      :start="tradingStart"
      :options="settings?.trade"
      :league="league"
      :back="!item ? t('Close') : tradeMode ? t('Back to the price check') : t('Back to the item')"
      :rules="item && settings?.itemCheck?.showScore && !scoreSkipped(item, settings.itemCheck.tradeSkip) ? profileRules(settings) : undefined"
      :score-levels="settings?.itemCheck?.tradeVerdicts !== false ? settings?.itemCheck?.levels : undefined"
      @back="leaveAdvanced"
      @layout="onLayout"
    />
    <CraftingView
      v-else-if="craftView"
      :item="item"
      :units="settings?.prices?.enabled ? settings.prices.units : []"
      :show-chances="settings?.showChances"
      @back="leaveAdvanced"
      @layout="onLayout"
    />
    <StashSearch v-else-if="item && isWaystone && mapView && stashView && settings" :check="settings.mapCheck" :game="item.language" @layout="onLayout" />
    <MapCheckView
      v-else-if="item && isMap && mapView && settings"
      :item="item"
      :check="settings.mapCheck"
      :colors="statColors(settings)"
      @change="saveMapCheck"
      @layout="onLayout"
    />
    <MarketView
      v-else-if="item && market"
      :item="item"
      :name="market"
      :units="settings?.prices?.units"
      :league="league"
      :sellers="tradeMode"
      :simple="simple && tradeMode"
      @view="setView"
      :options="settings?.trade"
      @advanced="openTrading(null)"
      @layout="onLayout"
    />
    <TradePanel
      v-else-if="item && tradeMode"
      ref="tradePanel"
      :item="item"
      :prices-to="beside ? sidePanel : null"
      :waiting="!side"
      :simple="simple"
      @view="setView"
      :options="settings?.trade"
      :league="league"
      :price-units="settings?.prices?.enabled ? settings.prices.units : undefined"
      :rules="settings?.itemCheck?.showScore && !scoreSkipped(item, settings.itemCheck.tradeSkip) ? profileRules(settings) : undefined"
      :grade-rules="profileRules(settings)"
      :own-levels="settings?.itemCheck?.showScore && !scoreSkipped(item, settings.itemCheck.scoreSkip) ? settings?.itemCheck?.levels : undefined"
      @frame="(c) => frame.set(TRADE_FRAME, c)"
      :score-levels="settings?.itemCheck?.tradeVerdicts !== false ? settings?.itemCheck?.levels : undefined"
      @back="toggleTrade"
      @craft="toggleCraft"
      @advanced="openTrading"
      @prices="onPrices"
      @layout="onLayout"
    />
    <ItemView v-else-if="item" :item="item" :columns="columns" :currency-bar="currencyBar"
      :default-currencies="settings?.defaultCurrencies"
      :multi-currency="settings?.currencyMulti"
      :price-units="settings?.prices?.enabled ? settings.prices.units : []"
      :hidden="settings?.overlay.hiddenSections"
      :show-chances="settings?.showChances"
      :rules="profileRules(settings)"
      :score-levels="settings?.itemCheck?.showScore && !scoreSkipped(item, settings.itemCheck.scoreSkip) ? settings?.itemCheck?.levels : undefined"
      :show-shares="settings?.itemCheck?.enabled !== false && !!settings?.itemCheck?.showShares"
      :my-gear="settings?.myGear"
      :item-text="itemText"
      :compare-now="compareNow"
      :compare="settings?.itemCheck?.compare !== false"
      @rules="saveRules"
      @save-gear="saveGear"
      :weapon-sets="settings?.itemCheck?.weaponSets"
      :active-set="settings?.itemCheck?.activeSet"
      @frame="(c) => frame.set(ITEM_FRAME, c)"
      @open-option="openOptions"
      @layout="onLayout"
    />
    </template>
    <!-- Kept at the bottom while the overlay scrolls; hidden for donors. -->
    <footer v-if="!supporter" class="donate">
      <button :title="t('LazyPoe2 is free. If it helps you, a small donation of any amount keeps it going.')" @click="openUrl(DONATE_URL)">
        <span class="heart">♥</span> {{ t("Support LazyPoe2") }}
      </button>
    </footer>
  </div>
  <!-- The price check's results, sent here by TradePanel: beside its filters, each scrolling on its own. -->
  <div
    v-show="beside"
    ref="sidePanel"
    class="panel prices-panel"
    :class="{ detached, dragging, 'see-through': seeThrough }"
    :style="pricesStyle"
    @pointerdown="onPointerDown"
  ></div>
  <!-- Resize edges, pinned or not; the corner grip only when pinned. -->
  <div
    v-for="edge in RESIZE_EDGES"
    :key="edge"
    :class="['resize', edge]"
    @mousedown.prevent="startResize(edge)"
  ></div>
  <div v-if="pinned" class="grip" aria-hidden="true"></div>
</template>

<style>
html.overlay, html.overlay body { background: transparent; overflow: hidden; }
</style>

<style scoped>
.panel {
  box-sizing: border-box; position: relative; min-height: 2.9em; max-height: 100vh; overflow-y: auto; user-select: none;
  padding: 0.4em; background: var(--lead); border: 1px solid var(--frame, var(--edge)); border-radius: 16px; line-height: 1.3;
  /* Behind what stays in place, over the panel's own padding. */
  --cover: var(--lead);
}
/* Letters keep a dark edge, stronger as the backgrounds fade: they stay readable over a bright scene. */
.panel.see-through { text-shadow: 0 0 2px var(--edge-ink), 0 0 3px var(--edge-ink), 0 1px 2px var(--edge-ink); }
.panel.see-through :deep(:is(button:is(.on, .active, .primary, .apply, .refresh, .accent), .tier.t1, .tier.t2, .badge, .count, .change, .fractured-badge, td.score)) { text-shadow: none; }
/* The item's colour around the window (Options → Item check): twice as thick as the plain edge. */
.panel[style*="--frame"] { box-shadow: inset 0 0 0 2px var(--frame); }
/* What a view keeps at the bottom edge stays above "Support LazyPoe2". */
.panel.with-donate { --above-donate: 2.2em; }
.panel.detached { max-height: none; }
/* The filters keep their place on screen while the window takes the prices' width. */
.panel.prices-panel { position: absolute; top: 0; }
.panel.dragging { cursor: move; }
/* Its first lines leave the room of the buttons at the top right. */
.notice { margin: 0 0 0.5em; }
.notice::before { content: ""; float: right; width: var(--actions-room, 8.4rem); height: 2.4em; }
.error { box-sizing: border-box; display: flex; align-items: center; min-height: 2.7em; margin: 0; padding: 0.4em var(--actions-room, 8.4rem) 0.4em 0.9em; background: var(--pane); border-radius: 12px 12px 5px 5px; color: var(--bad); }
/* A narrow overlay: the tabs wrap before the buttons. */
.tabs { display: flex; flex-wrap: wrap; gap: 0.3rem; margin: 0 var(--actions-room, 8.4rem) 0.5rem 0; }
.tabs { min-height: 2.3em; align-items: center; margin-bottom: 0.3em; padding-left: 0.3em; }
/* Above the header, whose dark edge would hide the foot of a second line of tabs. */
.tabs { position: relative; z-index: 3; }
.recording {
  position: absolute; top: 5px; left: 5px; z-index: 5; width: 9px; height: 9px; border-radius: 50%;
  background: var(--rec); box-shadow: 0 0 0 2px var(--lead-solid); pointer-events: none;
}
/* Titles stop before the buttons (measured, see actionsRoom); the item's header as a whole, so its
   second line (base type, or the price check's league) does too. */
.panel :deep(h2) { padding-right: var(--actions-room, 10.2rem); }
.panel :deep(.item-head) { padding-right: var(--actions-room, 10.2rem); }
.panel :deep(.item-head h2) { padding-right: 0; }
.panel :deep(h2) { overflow-wrap: break-word; }
/* Buttons stay at the top right while the overlay scrolls: a zero-height sticky row, first in the panel. */
.actions {
  /* Above the resize edges: a click on the corner of the last button never starts a resize. */
  position: sticky; top: 0.4em; z-index: 11; height: 0;
  margin: 0; padding-right: 0.45em; display: flex; justify-content: flex-end; gap: 0.25rem;
}
/* "Support LazyPoe2", kept at the bottom edge (sticky offsets count from inside the panel's padding). */
.donate { position: sticky; bottom: 0; z-index: 2; margin-top: 0.25em; border-radius: 5px 5px 12px 12px; box-shadow: 0 0.4em 0 0.3em var(--cover); }
.donate button { width: 100%; text-align: left; font-size: calc(var(--u) * 0.86); font-weight: 400; padding: 0.35em 1em; border-radius: 5px 5px 12px 12px; background: var(--pane); }
.donate .heart { color: var(--heart); }
/* The currency icons stay where they are while the content scrolls, under the item's name.
   Too tall for the window: they scroll on their own. */
.panel :deep(.currency-bar) {
  position: sticky; top: calc(var(--head-h) + 0.3em); z-index: 1; align-self: flex-start;
  max-height: calc(100vh - var(--head-h) - 3.4em); overflow-y: auto; scrollbar-width: none;
}
/* The same before Chromium 121. */
.panel :deep(.currency-bar)::-webkit-scrollbar { display: none; }
/* The item's name and base stay at the top too, over what scrolls under them (its shadow hides the
   strip of the panel's padding above and beside it). */
.panel :deep(.item-head) {
  position: sticky; top: 0; z-index: 2; box-sizing: border-box; min-height: 2.7em; margin: 0 0 0.25em; padding-top: 0.35em; padding-bottom: 0.4em; padding-left: 0.95em;
  display: flex; flex-direction: column; justify-content: center; border-radius: 12px 12px 5px 5px; box-shadow: 0 -0.4em 0 0.4em var(--cover);
}
.icon {
  display: flex; align-items: center; justify-content: center;
  /* Smaller only in an overlay narrower than its default width, to leave room for the title. From the panel's
     width, not the window's: that one is still the last view's when the height is measured. */
  --icon: clamp(20px, calc(var(--wide) * 0.054), 28px); width: var(--icon); height: var(--icon); padding: 0; flex: none;
  border-radius: 50%; box-shadow: 0 0 0 1px var(--line2);
}
/* A solid disc with its own rim: the icon reads the same over any piece of the glass. */
.icon:not(.active, :hover) { background: var(--disc); }
/* Red like the main window's close button. */
.actions .icon.close:hover { background: var(--close); color: var(--bad-text); }
.resize { position: fixed; z-index: 10; }
.North, .South { left: 8px; right: 8px; height: 6px; cursor: ns-resize; }
.East, .West { top: 8px; bottom: 8px; width: 6px; cursor: ew-resize; }
.North { top: 0; } .South { bottom: 0; } .East { right: 0; } .West { left: 0; }
.NorthEast, .NorthWest, .SouthEast, .SouthWest { width: 14px; height: 14px; }
.NorthEast { top: 0; right: 0; cursor: nesw-resize; }
.SouthWest { bottom: 0; left: 0; cursor: nesw-resize; }
.NorthWest { top: 0; left: 0; cursor: nwse-resize; }
.SouthEast { bottom: 0; right: 0; cursor: nwse-resize; }
.grip {
  position: fixed; right: 6px; bottom: 6px; width: 10px; height: 10px; pointer-events: none;
  border-right: 2px solid var(--accent); border-bottom: 2px solid var(--accent); border-bottom-right-radius: 7px;
}
</style>
