<script setup lang="ts">
// Price labels over the game, at the right of each line a screen read priced (the Runeshape
// tome's runes…). The mouse goes through. labels.rs hides them at the next key,
// click or scroll, after a while, or when the game is left; the screen is not read again meanwhile.
// A gem without a quote has a button: labels.rs keeps the click made on it from the game and tells it
// here (this window never gets the mouse), and that one gem is searched on the trade site.
// The Runeshape window's prices and the Well of Souls' tiers are in one panel past its edge instead: LabelColumn.vue.
import { computed, defineAsyncComponent, nextTick, onMounted, onUnmounted, ref, shallowRef, watch, type ComponentPublicInstance } from "vue";
import { invoke } from "@tauri-apps/api/core";
import { listen, type UnlistenFn } from "@tauri-apps/api/event";
import { chosenBestColor, getSettings, themeColor, type Settings } from "../settings";
import { bestOnTheme, chosenColumnColor, columnColors } from "../column-colors";
import type { Asked, GemAsk } from "../item/gem-asking-price";
import { applyLanguage, language, t } from "../i18n";
import { PRICE_UNITS, valueLabel } from "../prices";
import { glassOf } from "../see-through";
import LabelColumn, { type Column } from "../components/LabelColumn.vue";
import type { RitualShown } from "../ritual/ritual";

/** The Ritual's prices (src/ritual), loaded with the first ones: never while its option is off. */
const RitualLayer = defineAsyncComponent(() => import("../ritual/RitualLayer.vue"));
const ritual = shallowRef<RitualShown | null>(null);
const ritualUsed = ref(false);
/** The mouse is on a reward: the game writes about it there. */
const ritualAway = ref(false);

interface Label {
  x: number;
  y: number;
  height: number;
  text: string;
  /** A reward without a price: greyed. */
  muted?: boolean;
  /** The most expensive line: in the chosen colour. */
  best?: boolean;
  /** The width of the stash cell the price is written in; 0: beside a line. */
  cell?: number;
  /** A gem without a quote: "See the price". */
  gem?: GemAsk | null;
  /** The currency's picture, after the price. */
  icon?: string;
  /** Smaller, under the text. */
  detail?: string;
}
const settings = ref<Settings | null>(null);
const labels = ref<Label[]>([]);
const column = ref<Column | null>(null);
const glass = ref(1);
let enabled = false;
/** Beside the line read, or along the bottom of its cell, small enough to stay in it. */
const place = (l: Label) =>
  l.cell
    ? { left: `${l.x / dpr()}px`, width: `${l.cell / dpr()}px`, top: `${(l.y + l.height) / dpr()}px`, fontSize: `${(l.cell * 0.17) / dpr()}px` }
    : { left: `${l.x / dpr() + 10}px`, top: `${(l.y + l.height / 2) / dpr()}px`, ...(l.gem ? { maxWidth: `calc(100vw - ${l.x / dpr() + 20}px)` } : {}) };
const bestColor = ref("var(--accent)");
const background = ref<string>();
/** The column is as see-through as the overlay; the labels over the game's own texts stay solid. */
watch([column, glass], () => {
  const { style } = document.documentElement;
  if (column.value) style.setProperty("--glass", String(glass.value));
  else style.removeProperty("--glass");
});
const colors = computed<Record<string, string>>(() => {
  if (!background.value) return { "--best": bestColor.value };
  const accent = themeColor("--accent");
  return columnColors(background.value, glass.value, chosenBestColor(settings.value?.screenReadBestColor) ?? accent, accent);
});
let unlisten: UnlistenFn | undefined;
let unlistenSettings: UnlistenFn | undefined;
let unlistenPress: UnlistenFn | undefined;
let unlistenHover: UnlistenFn | undefined;
let unlistenRitual: UnlistenFn | undefined;
let unlistenRitualHover: UnlistenFn | undefined;
const dpr = () => window.devicePixelRatio || 1;

/** The read these labels are of (labels.rs). */
let session = 0;
/** The button under the mouse, by its place in `labels`. */
const hovered = ref<string | null>(null);
const now = ref(Date.now());
let timer: ReturnType<typeof setInterval> | undefined;

/**
 * What searches a gem's price, with the game data it needs (12 MB): loaded with the first gem without a
 * quote, not with this window, which mostly writes texts it is given.
 */
async function loadAsking() {
  const { askGemPrice, gemPrice, worth } = await import("../item/gem-asking-price");
  const { currencyName } = await import("../item/listing");
  return { askGemPrice, gemPrice, worth, currencyName };
}
type Asking = Awaited<ReturnType<typeof loadAsking>>;
const asking = shallowRef<Asking>();
let loading: Promise<Asking> | undefined;
const needAsking = async () => asking.value ?? (loading ??= loadAsking().then((loaded) => (asking.value = loaded)).finally(() => (loading = undefined)));

const amountText = ({ amount, currency }: Asked) => `${Number(amount.toFixed(amount < 1 ? 3 : 2))} ${asking.value!.currencyName(currency)}`;
/** "asked ≈ 1 Regal (0.02 ex)": in the currency it is asked in, then in the first of the chosen units. */
function askedText(price: Asked, gem: GemAsk) {
  const units = settings.value?.prices?.units ?? [];
  const value = asking.value!.worth(price, gem.league);
  const converted = value !== undefined && PRICE_UNITS.find((u) => units.includes(u.id))?.id !== price.currency ? valueLabel(value, units) : "";
  return t("asked ≈ {price}", { price: amountText(price) + (converted && ` (${converted})`) });
}
/** What a gem's label says; `press`: it is a button, a click on it searches. */
function gemLabel(gem: GemAsk): { text: string; more?: string; press?: boolean; busy?: boolean; asked?: boolean } {
  const levels = gem.level == null ? [t("all levels")] : [];
  // A moment without its button, the first time.
  if (!asking.value) return { text: t("See the price"), more: levels[0] };
  const found = asking.value.gemPrice(gem, settings.value?.trade, now.value);
  if (!found) return { text: t("See the price"), more: levels[0], press: true };
  switch (found.state) {
    case "searching":
      return { text: t("Searching…"), busy: true };
    case "none":
      return { text: [t("no listing"), ...levels].join(" · ") };
    case "wait":
      return { text: t("trade site limit: wait {secs} s", { secs: Math.max(1, Math.ceil((found.until - now.value) / 1000)) }) };
    case "error":
      return { text: found.login ? t("the trade site wants your login: Options → Price check") : t("search failed: try again"), press: true };
    case "price": {
      const { price, lowest, total } = found;
      const same = price.amount === lowest.amount && price.currency === lowest.currency;
      const count = total === 1 ? t("1 listing") : t("{n} listings", { n: total.toLocaleString(language.value) });
      return { text: askedText(price, gem), asked: true, more: [...(same ? [] : [t("from {price}", { price: amountText(lowest) })]), count, ...levels].join(" · ") };
    }
  }
}
const shown = computed(() => labels.value.map((label, i) => ({ label, id: String(i), gem: label.gem ? gemLabel(label.gem) : undefined })));

const elements = new Map<string, Element>();
const keep = (id: string) => (el: Element | ComponentPublicInstance | null) => { el ? elements.set(id, el as Element) : elements.delete(id); };
/** Tells labels.rs where the buttons are. A second click while one searches still isn't for the game. */
function placeButtons() {
  if (!shown.value.some((s) => s.gem)) return;
  const buttons = shown.value.filter((s) => s.gem?.press || s.gem?.busy).flatMap(({ id }) => {
    const box = elements.get(id)?.getBoundingClientRect();
    return box ? [{ id, x: Math.round(box.left * dpr()), y: Math.round(box.top * dpr()), width: Math.round(box.width * dpr()), height: Math.round(box.height * dpr()) }] : [];
  });
  invoke("label_buttons", { session, buttons, busy: shown.value.some((s) => s.gem?.busy) }).catch(() => {});
}
watch(shown, (list) => {
  clearInterval(timer);
  // Seconds to count down, or an answer to forget: only while labels are on screen.
  if (list.some((s) => s.gem)) timer = setInterval(() => (now.value = Date.now()), 1000);
}, { flush: "post" });
watch(() => shown.value.map((s) => [s.gem?.text, s.gem?.more, s.gem?.press, s.gem?.busy].join()).join("|"), () => void nextTick(placeButtons), { flush: "post" });

function press(id: string) {
  const gem = labels.value[Number(id)]?.gem;
  now.value = Date.now();
  // Nothing to ask (already asked, or under way): labels.rs hears that nothing waits.
  if (gem) void asking.value?.askGemPrice(gem, settings.value?.trade).then(() => (now.value = Date.now())).finally(() => nextTick(placeButtons));
}

function close() {
  ritual.value = null;
  labels.value = [];
  column.value = null;
  invoke("hide_labels").catch(() => {});
}

onMounted(async () => {
  document.documentElement.classList.add("labels");
  const applySettings = (s: Settings | null) => {
    settings.value = s;
    if (s) applyLanguage(s.language);
    enabled = s?.screenRead ?? false;
    if (!enabled) close();
    const own = chosenBestColor(s?.screenReadBestColor);
    bestColor.value = bestOnTheme(own);
    glass.value = glassOf(s?.overlay?.opacity);
    background.value = chosenColumnColor(s?.screenReadColumnColor);
  };
  applySettings(await getSettings().catch(() => null));
  unlistenSettings = await listen<Settings>("settings-changed", ({ payload }) => applySettings(payload));
  unlistenPress = await listen<string>("label-press", ({ payload }) => press(payload));
  unlistenHover = await listen<string | null>("label-hover", ({ payload }) => (hovered.value = payload));
  unlistenRitual = await listen<RitualShown>("ritual", ({ payload }) => {
    ritualAway.value = false;
    ritual.value = payload;
    ritualUsed.value = true;
  });
  unlistenRitualHover = await listen<boolean>("ritual-hover", ({ payload }) => (ritualAway.value = payload));
  window.addEventListener("resize", placeButtons);
  unlisten = await listen<{ session: number; labels: Label[]; names: string[]; column?: Column | null }>("labels", ({ payload }) => {
    ritual.value = null;
    if (!enabled) return;
    session = payload.session;
    hovered.value = null;
    now.value = Date.now();
    if (payload.labels.some((l) => l.gem)) void needAsking();
    labels.value = payload.labels;
    column.value = payload.column ?? null;
    // Also when they read as the last ones: labels.rs forgot those.
    void nextTick(placeButtons);
    void document.fonts?.ready.then(placeButtons);
  });
});
onUnmounted(() => {
  unlisten?.();
  unlistenSettings?.();
  unlistenPress?.();
  unlistenHover?.();
  unlistenRitual?.();
  unlistenRitualHover?.();
  window.removeEventListener("resize", placeButtons);
  clearInterval(timer);
});
</script>

<template>
  <div class="layer">
    <RitualLayer v-if="ritualUsed" :shown="ritual" :away="ritualAway" :glass :colors />
    <LabelColumn v-if="column" :column :rows="shown" :hovered :keep :glass :colors @placed="placeButtons" />
    <template v-else>
    <span
      v-for="{ label: l, id, gem } in shown"
      :key="id"
      :ref="gem && keep(id)"
      class="tag"
      :class="{ muted: gem ? !gem.press && !gem.more : l.muted, best: l.best, cell: l.cell, gem, press: gem?.press, hover: gem?.press && hovered === id }"
      :role="gem?.press ? 'button' : undefined"
      :style="{ '--best': bestColor, ...place(l) }"
      ><template v-if="gem">{{ gem.text }}<span v-if="gem.more" class="more"> · {{ gem.more }}</span></template
      ><template v-else>{{ l.text }}</template></span
    >
    </template>
  </div>
</template>

<style>
html.labels, html.labels body { background: transparent !important; overflow: hidden; }
</style>

<style scoped>
.layer { position: fixed; inset: 0; pointer-events: none; }
.tag { position: absolute; transform: translateY(-50%); padding: 0.1em 0.6em; border-radius: 0.5em; background: var(--raised); border: 1px solid var(--line2); box-shadow: 0 0 0 2px var(--lead-solid); color: var(--text); font-weight: 600; font-size: calc(var(--u) * 1); white-space: nowrap; }
/* A gem's label: cut at the edge of the screen rather than drawn outside. */
.tag.gem { overflow: hidden; text-overflow: ellipsis; }
.tag.press { background: var(--btn); border-color: var(--accent); }
.tag.press.hover { background: var(--btn-hover); box-shadow: 0 0 0 2px var(--accent); }
.more { color: var(--muted); font-weight: 400; }
/* The best one: its colour, a thick rim and a heavier text. */
.tag.best { color: var(--best); border: 2px solid var(--best); font-weight: 800; background: var(--lead-solid); }
.tag.cell { box-sizing: border-box; transform: translateY(-100%); padding: 0.05em 0; border-radius: 0.3em; text-align: center; box-shadow: none; }
.tag.muted { color: var(--muted); background: var(--pane-solid); font-weight: 400; font-size: calc(var(--u) * 0.9); }
</style>
