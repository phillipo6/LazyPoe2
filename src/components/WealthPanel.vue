<script setup lang="ts">
import AppIcon from "./AppIcon.vue";
// Wealth: what the game's fixed stash tabs are worth, read from the screen on each click on Refresh.
import { computed, nextTick, onMounted, onUnmounted, ref } from "vue";
import { invoke } from "@tauri-apps/api/core";
import { openUrl } from "@tauri-apps/plugin-opener";
import { loadLeagues, prices, refreshPrices } from "../prices";
import UnreadGameNote from "./UnreadGameNote.vue";
import { language, short, t } from "../i18n";
import { gameName } from "../i18n-game";
import { shownColor, type Settings } from "../settings";
import { DISCORD_URL } from "../links";
import { unpack } from "../wealth/capture";
import icons from "../wealth/icons.json";
import { isNewSize, savedSize, type GameSize } from "../wealth/new-size";
import { readStash } from "../wealth/stash-reader";
import { CURRENCY, TAB_NAMES, type TabKind } from "../wealth/tab-kinds";
import { refresh, wealthLeague } from "../wealth/refresh";
import { clientLog, rateOf, sendPlayed } from "../wealth/played";
import { ariaSort, nextSort, savedSort, sortRows, type Sort, type SortColumn } from "../wealth/sort";
import { dateLabels, duration, num, signed, when } from "../wealth/format";
import {
  addTab, deleteAll, emptyArchive, firstNames, kindOf, latest, loadArchive, pointsOf, removeTab, sameLeague, savedText, saveArchive, series, slotValue,
  tabsOf, totalOf, uncounted, unitPrice, type Archive, type Point,
} from "../wealth/history";

const props = defineProps<{ settings: Settings | null; pinned?: boolean }>();
const emit = defineEmits<{ chatOptions: []; playedSending: []; playedFinished: [] }>();

const error = ref("");
const busy = ref(false);
const archive = ref<Archive>(emptyArchive());
const damaged = ref(false);
const say = (e: unknown) => (error.value = e instanceof Error ? e.message : String(e));
try {
  archive.value = loadArchive(localStorage);
} catch (e) {
  say(e);
  damaged.value = true;
}

/** Choices of this panel, kept on this PC: the line's colour, the Currency tab last read in each league, the
 * tables' order, the game's size at the last reading. */
const VIEW_KEY = "lazypoe2-wealth-view";
const view = ref<{ color?: string; sort?: Sort; size?: GameSize; tabs: Record<string, string> }>({ tabs: {} });
try {
  const saved = JSON.parse(localStorage.getItem(VIEW_KEY) ?? "null");
  if (/^#[0-9a-f]{6}$/i.test(saved?.color)) view.value.color = saved.color;
  view.value.sort = savedSort(saved?.sort);
  view.value.size = savedSize(saved?.size);
  if (saved?.tabs && typeof saved.tabs === "object") view.value.tabs = saved.tabs;
} catch {
  // Nothing remembered.
}
function remember(change: Partial<typeof view.value>) {
  view.value = { ...view.value, ...change };
  localStorage.setItem(VIEW_KEY, JSON.stringify(view.value));
}

const league = computed(() => wealthLeague(props.settings?.prices.league, prices.leagues, prices.snapshot?.league));
const tabs = computed(() => tabsOf(archive.value, league.value));
/** There can be several Currency tabs, told apart by the user; the other tabs are recognised, one of each kind. */
const currencyTabs = computed(() => tabs.value.filter((t) => kindOf(t) === CURRENCY));
const otherTabs = computed(() => tabs.value.filter((t) => kindOf(t) !== CURRENCY));
const selected = computed(() => {
  const last = view.value.tabs[league.value.toLowerCase()];
  return currencyTabs.value.some((t) => t.id === last) ? last! : (currencyTabs.value[0]?.id ?? "");
});
const select = (id: string) => remember({ tabs: { ...view.value.tabs, [league.value.toLowerCase()]: id } });
/** Tabs of the old format may share a name: numbered, to tell them apart. */
const tabName = (id: string) => {
  const tab = tabs.value.find((t) => t.id === id);
  if (tab && kindOf(tab) !== CURRENCY) return t(TAB_NAMES[kindOf(tab)] ?? tab.name);
  const name = tab?.name ?? "";
  const same = currencyTabs.value.filter((t) => sameLeague(t.name, name));
  return same.length > 1 ? `${name} (${same.findIndex((t) => t.id === id) + 1})` : name;
};

const points = computed(() => pointsOf(archive.value, league.value));
const last = computed<Point | undefined>(() => latest(points.value));
const total = computed(() => (last.value ? totalOf(last.value) : null));
const rate = computed(() => rateOf(archive.value, league.value, canSend.value ? "Send /played, then Refresh." : clientLog.hint));
const read = computed(() => tabs.value.filter((t) => last.value?.readings[t.id]));
const rows = (point: Point, tabId: string) =>
  sortRows(
    Object.entries(point.readings[tabId]?.counts ?? {}).map(([name, count]) => ({
      name, label: gameName(name), count, icon: icon(name), each: unitPrice(point, name, "exalted"), value: slotValue(point, tabId, name),
    })),
    view.value.sort,
    language.value,
  );
/** One order for every tab's table. */
const COLUMNS: { by: SortColumn; title: string }[] = [
  { by: "name", title: "Item" },
  { by: "quantity", title: "Quantity" },
  { by: "each", title: "Each (ex)" },
  { by: "total", title: "Total (div)" },
];
/** The official CDN, as for the other currency icons. */
const icon = (name: string) => {
  const path = (icons as Record<string, string>)[name];
  return path && `https://web.poecdn.com/gen/image/${path}`;
};
/** What the total leaves out, named: "Regal Orb, Vaal Orb (unreadable) · Orb of Alchemy (no price)". */
const missing = computed(() => {
  if (!last.value) return "";
  const { unreadable, unpriced } = uncounted(last.value);
  const names = (list: string[]) => firstNames(list.map(gameName));
  return [unreadable.length && t("{names} (unreadable)", { names: names(unreadable) }), unpriced.length && t("{names} (no price)", { names: names(unpriced) })].filter(Boolean).join(" · ");
});
/** Opens the lists of the tabs it is about, the first one in view. */
const lists = ref<HTMLElement>();
function showMissing() {
  const all = [...(lists.value?.querySelectorAll("details") ?? [])];
  const about = all.filter((_, i) => {
    const { unreadable, unpriced } = uncounted(last.value!, read.value[i]?.id);
    return unreadable.length + unpriced.length > 0;
  });
  for (const list of about) list.open = true;
  about[0]?.scrollIntoView({ block: "start" });
  about[0]?.querySelector("summary")?.focus({ preventScroll: true });
}

function persist(next: Archive) {
  if (damaged.value) throw new Error("The saved Wealth data is damaged. Export it, then delete it to start again.");
  archive.value = saveArchive(localStorage, next);
}
function run(action: () => void) {
  error.value = "";
  try {
    action();
  } catch (e) {
    say(e);
  }
}

const draft = ref("");
const adding = ref(false);
const nameBox = ref<HTMLInputElement>();
async function startAdding() {
  adding.value = true;
  await nextTick();
  nameBox.value?.focus();
}
const add = () =>
  run(() => {
    const added = addTab(archive.value, draft.value, league.value);
    persist(added.archive);
    select(added.id);
    draft.value = "";
    adding.value = false;
  });

/** What waits for a confirmation: a tab's id, or "all". */
const asking = ref("");
const keepButton = ref<HTMLButtonElement>();
async function ask(what: string) {
  asking.value = what;
  await nextTick();
  keepButton.value?.focus();
}
const confirmed = () =>
  run(() => {
    if (asking.value === "all") {
      archive.value = deleteAll(localStorage);
      damaged.value = false;
    } else persist(removeTab(archive.value, asking.value));
    asking.value = "";
  });

/** "Send /played" is turned on (Options → Chat commands). */
const canSend = computed(() => !!props.settings?.playedCommand);
const sending = ref(false);
const played = ref<{ text: string; failed?: boolean } | null>(null);
async function sendNow() {
  if (sending.value || busy.value) return;
  sending.value = true;
  emit("playedSending");
  played.value = null;
  justRead.value = "";
  try {
    // Only reached from its own button: one click, sent once. The screen isn't read.
    await sendPlayed();
    played.value = { text: "Played time received. Now Refresh." };
  } catch (e) {
    played.value = { text: e instanceof Error ? e.message : String(e), failed: true };
  } finally {
    sending.value = false;
    emit("playedFinished");
  }
}

/** The tab recognised by the last click on Refresh. */
const justRead = ref("");
async function refreshNow() {
  if (busy.value || sending.value) return;
  busy.value = true;
  justRead.value = "";
  error.value = "";
  played.value = null;
  const at = league.value;
  try {
    // Only reached from the button: one click, one screen read.
    const next = await refresh(archive.value, at, selected.value, {
      capture: async () => {
        const image = unpack(await invoke<ArrayBuffer>("wealth_capture"));
        remember({ size: image.game });
        return image;
      },
      read: readStash,
      prices: async () => {
        await refreshPrices(props.settings?.prices);
        return prices.snapshot;
      },
      played: clientLog,
      now: () => Date.now(),
    });
    persist(next);
    justRead.value = latest(next.points)!.tabId!;
    if (currencyTabs.value.some((t) => t.id === justRead.value)) select(justRead.value);
  } catch (e) {
    say(e);
  } finally {
    busy.value = false;
  }
}

function exportArchive() {
  const text = damaged.value ? savedText(localStorage) : JSON.stringify(archive.value, null, 2);
  const url = URL.createObjectURL(new Blob([text], { type: "application/json" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = "lazypoe2-wealth.json";
  link.click();
  URL.revokeObjectURL(url);
}

// The chart is drawn at its real width, so its text keeps its size in a narrow window.
const box = ref<HTMLElement>();
const width = ref(600);
let observer: ResizeObserver | undefined;
onMounted(() => {
  if (!prices.leagues.length) loadLeagues().catch(() => {});
  observer = new ResizeObserver(([entry]) => (width.value = Math.max(220, Math.floor(entry!.contentRect.width))));
  if (box.value) observer.observe(box.value);
});
onUnmounted(() => observer?.disconnect());

const HEIGHT = 190, TOP = 14, BOTTOM = 158;
const SUPPORTED = Object.keys(TAB_NAMES) as TabKind[];
const chart = computed(() => {
  const list = series(archive.value, league.value);
  if (!list.length) return null;
  const values = list.map((p) => p.value);
  let low = Math.min(...values), high = Math.max(...values);
  const room = (high - low) * 0.1 || Math.max(high * 0.05, 0.5);
  low = Math.max(0, low - room);
  high += room;
  const left = Math.max(...[low, high].map((v) => num(v).length)) * 6.5 + 14, right = width.value - 10;
  const first = list[0]!.at, span = latest(list)!.at - first;
  const y = (v: number) => BOTTOM - ((v - low) / (high - low)) * (BOTTOM - TOP);
  const dots = list.map((p) => ({ ...p, x: span ? left + 6 + ((p.at - first) / span) * (right - left - 12) : (left + right) / 2, y: y(p.value) }));
  return {
    left, right, dots,
    line: dots.map((d) => `${d.x.toFixed(1)},${d.y.toFixed(1)}`).join(" "),
    levels: [low, (low + high) / 2, high].map((v) => ({ y: y(v), text: num(v) })),
    dates: dateLabels(dots, left, right),
  };
});
/** The trade window's sliders' colour (Options → Overlay), unless another one was chosen. */
const defaultColor = computed(() => shownColor("priceBars", props.settings?.textColors?.priceBars));
</script>

<template>
  <section class="wealth" :aria-busy="busy">
    <header class="title">
      <h1>{{ t("Wealth") }}</h1>
      <span v-if="league" class="dim" :title="t('Chosen in Options')">{{ league }}</span>
    </header>

    <div v-if="last && total" class="summary">
      <div>
        <p class="total">
          <template v-if="total.divine !== null">{{ num(total.divine) }} <img :src="icon('Divine Orb')" :alt="t('Divine Orbs')" :title="t('Divine Orbs')" /></template>
          <template v-else>— <small>{{ t("no divine rate") }}</small></template>
        </p>
        <p class="dim">{{ when(last.at) }}</p>
        <button v-if="missing" class="link missing" :title="t('Show the list')" @click="showMissing">{{ t("not counted: {list}", { list: missing }) }}</button>
      </div>
      <div class="rate">
        <p v-if="'perHour' in rate" :title="t('{gain} divine, {n} counters compared', { gain: signed(rate.gain), n: rate.compared })">
          <strong>{{ signed(rate.perHour) }}</strong> <img :src="icon('Divine Orb')" :alt="t('Divine Orbs')" /> {{ t("per hour") }}
        </p>
        <p v-else><strong>—</strong> <img :src="icon('Divine Orb')" :alt="t('Divine Orbs')" /> {{ t("per hour") }}</p>
        <p class="dim">
          <template v-if="'perHour' in rate">{{ t("over {time} played", { time: duration(rate.seconds) }) }}<template v-if="tabs.length > 1"> · {{ tabName(rate.tabId) }}</template></template>
          <template v-else>{{ t(rate.reason) }}</template>
        </p>
      </div>
    </div>

    <fieldset v-if="currencyTabs.length" class="controls" :disabled="busy || sending || damaged || !league">
      <legend class="dim">{{ currencyTabs.length > 1 ? t("Currency tab open in the game") : t("Currency tab") }}</legend>
      <span v-for="tab in currencyTabs" :key="tab.id" class="tab" :class="{ on: currencyTabs.length > 1 && tab.id === selected }">
        <label v-if="currencyTabs.length > 1"><input type="radio" name="wealth-tab" :checked="tab.id === selected" @change="select(tab.id)" />{{ tabName(tab.id) }}</label>
        <span v-else class="only">{{ tab.name }}</span>
        <button class="remove" :title="t('Remove {name}', { name: tabName(tab.id) })" :aria-label="t('Remove {name}', { name: tabName(tab.id) })" @click="ask(tab.id)">
          <AppIcon name="x" />
        </button>
      </span>
      <form v-if="adding" class="add" @submit.prevent="add">
        <input ref="nameBox" v-model="draft" maxlength="40" :placeholder="t('Tab name')" :aria-label="t('Tab name')" />
        <button :disabled="!draft.trim()">{{ t("Add tab") }}</button>
        <button type="button" @click="adding = false">{{ t("Cancel") }}</button>
      </form>
      <button v-else @click="startAdding">{{ t("Add another Currency tab") }}</button>
    </fieldset>
    <fieldset v-if="otherTabs.length" class="controls" :disabled="busy || sending || damaged || !league">
      <legend class="dim">{{ t("Other tabs, recognised by themselves") }}</legend>
      <span v-for="tab in otherTabs" :key="tab.id" class="tab">
        <span class="only">{{ tabName(tab.id) }}</span>
        <button class="remove" :title="t('Remove {name}', { name: tabName(tab.id) })" :aria-label="t('Remove {name}', { name: tabName(tab.id) })" @click="ask(tab.id)">
          <AppIcon name="x" />
        </button>
      </span>
    </fieldset>
    <div v-if="!damaged" class="steps">
      <span class="step">
        <b>1</b>
        <button v-if="canSend" :disabled="busy || sending || damaged" @click="sendNow">{{ sending ? t("Sending…") : t("Send /played") }}</button>
        <span v-else>{{ t("Type /played in the game") }} <span class="dim">{{ t("(or") }} <button class="link" @click="emit('chatOptions')">{{ t("turn on a button") }}</button> {{ t("in Options, Chat commands)") }}</span></span>
      </span>
      <span class="step"><b>2</b><button class="refresh" :disabled="busy || sending || damaged || !league" @click="refreshNow">{{ busy ? t("Reading…") : t("Refresh") }}</button></span>
      <span v-if="justRead" role="status" class="received">{{ t("Read: {name}", { name: tabName(justRead) }) }}</span>
      <span v-else-if="played" role="status" :class="played.failed ? 'error' : 'received'">{{ t(played.text) }}</span>
      <span v-else class="dim">{{ t("Step 1 is only for the rate per hour.") }}<template v-if="canSend && !pinned">{{ " " + t("Pin this window to keep it in view.") }}</template></span>
    </div>
    <UnreadGameNote class="dim" />
    <p v-if="!last && !damaged" class="dim">{{ t("Open one of these stash tabs in the game, then click Refresh.") }}</p>
    <details class="supported" :open="!last">
      <summary>{{ t("Stash tabs that can be read") }}</summary>
      <p>{{ SUPPORTED.map((kind) => t(TAB_NAMES[kind])).join(", ") }}.</p>
      <p class="dim">{{ t("Open the tab, or the page of it, then click Refresh once for each. One tab of each kind is kept, except for Currency.") }}</p>
      <p class="dim">{{ t("Not yet: the Wombgifts page of Breach, the Tablets and Trials pages of Fragments.") }}</p>
    </details>

    <div v-if="asking" class="confirm" role="alertdialog" :aria-label="t('Confirm')">
      <span v-if="asking === 'all'">{{ t("Delete all Wealth data, in every league?") }}</span>
      <span v-else>{{ t("Remove “{name}” and its history?", { name: tabName(asking) }) }}</span>
      <button class="danger" @click="confirmed">{{ asking === "all" ? t("Delete") : t("Remove") }}</button>
      <button ref="keepButton" @click="asking = ''">{{ t("Cancel") }}</button>
    </div>
    <p v-if="error" role="alert" class="error note-bad">{{ t(error) }}</p>

    <!-- Until a real capture of the 1.0.1 tab at 1080 has been compared, by eye, with what the reader says. -->
    <aside v-if="view.size?.height === 1080" class="note-warn testing">
      <p>{{ t("Patch 1.0.1 changed the look of the game's stash tabs. LazyPoe2's reading was checked on them in a window 1440 px high, not yet at 1080: compare the counts with the game. Some empty slots are shown as unreadable.") }}</p>
    </aside>
    <aside v-if="view.size && isNewSize(view.size)" class="note-warn testing">
      <p>{{ t(`Reading at this size ({size}) is new and still being tested: compare the counts with the game. Unreadable counters are left out of the total, so it can be too low. “Unreadable” (“Unknown” in the list) is not a wrong count.`, { size: `${view.size.width} × ${view.size.height}` }) }}</p>
      <p>{{ t(`Is a count wrong? Report it on Discord with two screenshots: the full game screen with that stash tab open (PNG, not resized or cropped), and LazyPoe2's result showing the error. Also give your screen resolution and whether HDR is on. Hide the names, not the numbers.`) }}</p>
      <p class="dim">{{ t("You take the screenshots: LazyPoe2 sends and saves none.") }}</p>
      <button class="small" @click="openUrl(DISCORD_URL)">{{ t("Discord server") }} <AppIcon name="external-link" /></button>
    </aside>

    <div ref="box" class="chart">
      <template v-if="chart">
        <div class="chart-head">
          <h2>{{ t("History") }} <img :src="icon('Divine Orb')" :alt="t('in Divine Orbs')" /></h2>
          <label class="color">{{ t("Line") }} <input type="color" :value="view.color ?? defaultColor" @change="remember({ color: ($event.target as HTMLInputElement).value })" /></label>
          <button v-if="view.color" class="small" @click="remember({ color: undefined })">{{ t("Default color") }}</button>
        </div>
        <svg :viewBox="`0 0 ${width} ${HEIGHT}`" :width="width" :height="HEIGHT" role="img" :aria-label="t('Wealth in divines over time')">
          <g v-for="l in chart.levels" :key="l.y" class="level">
            <path :d="`M${chart.left} ${l.y}H${chart.right}`" />
            <text :x="chart.left - 6" :y="l.y + 4" text-anchor="end">{{ l.text }}</text>
          </g>
          <g :style="{ color: view.color ?? 'var(--price-bars)' }">
            <polyline :points="chart.line" class="line" />
            <circle v-for="d in chart.dots" :key="d.id" :cx="d.x" :cy="d.y" :r="chart.dots.length > 60 ? 2 : 3.5"><title>{{ when(d.at) }} · {{ num(d.value) }} {{ short("div") }}</title></circle>
          </g>
          <text v-for="d in chart.dates" :key="d.x" class="date" :x="d.x" :y="HEIGHT - 12" :text-anchor="d.anchor">{{ d.text }}</text>
        </svg>
      </template>
    </div>

    <div v-if="last" ref="lists">
      <details v-for="tab in read" :key="tab.id">
        <summary>
          {{ tabName(tab.id) }} · {{ when(last.readings[tab.id]!.at) }}<template v-if="totalOf(last, tab.id).divine !== null"> · {{ num(totalOf(last, tab.id).divine!) }} {{ short("div") }}</template>
        </summary>
        <div class="scroll">
          <table>
            <thead>
              <tr>
                <th v-for="c in COLUMNS" :key="c.by" scope="col" :aria-sort="ariaSort(view.sort, c.by)">
                  <button class="sort" :title="t('Sort by this column')" @click="remember({ sort: nextSort(view.sort, c.by) })">
                    {{ t(c.title) }}<span class="arrow" aria-hidden="true"><AppIcon v-if="view.sort?.by === c.by" :name="view.sort.descending ? 'chevron-down' : 'chevron-up'" /></span>
                  </button>
                </th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="r in rows(last, tab.id)" :key="r.name" :class="{ unknown: r.count.kind === 'unknown' }">
                <td><img v-if="r.icon" :src="r.icon" alt="" />{{ r.label }}</td>
                <td>{{ r.count.kind === "exact" ? num(r.count.value) : r.count.kind === "approximate" ? `${num(r.count.lower)}+` : t("Unknown") }}</td>
                <td>{{ r.each === null ? t("No price") : num(r.each) }}</td>
                <td>{{ r.value === null ? "—" : num(r.value) }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </details>
      <p v-if="last.quote" class="dim">{{ t("Prices: poe.ninja, {time}", { time: when(last.quote.fetchedAt) }) }}</p>
    </div>

    <footer v-if="archive.tabs.length || archive.points.length || damaged">
      <button class="small" @click="exportArchive">{{ t("Export") }}</button>
      <button class="small" :disabled="busy" @click="ask('all')">{{ t("Delete all…") }}</button>
    </footer>
  </section>
</template>

<style scoped>
.wealth { max-width: 62em; color: var(--text2); line-height: 1.4; }
p { margin: 0; }
.dim { color: var(--muted); font-size: 0.93em; }
.title { display: flex; flex-wrap: wrap; align-items: baseline; gap: 0.2em 0.7em; margin-bottom: 0.5em; }
h2 { font-size: calc(var(--u) * 1.2); }
img { width: 1.5em; height: 1.5em; object-fit: contain; vertical-align: middle; }
.summary { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(16em, 100%), 1fr)); gap: 0.25em; margin-bottom: 0.7em; padding: 0.25em; border-radius: 13px; background: var(--lead-solid); }
.summary > div { min-width: 0; padding: 0.6em 1.1em; border-radius: 9px; background: var(--defence-lit); color: var(--text); }
.summary > .rate { background: var(--implicit-lit); }
.summary .dim { color: inherit; }
/* A whole sentence that can be clicked: it wraps like the text it is. */
.missing { display: block; max-width: 100%; margin: 0.15em 0 0; padding: 0; background: none; color: inherit; font: inherit; font-size: 0.93em; line-height: 1.4; text-align: left; white-space: normal; overflow-wrap: anywhere; text-decoration: underline; text-decoration-style: dotted; text-underline-offset: 0.2em; }
.missing:hover { text-decoration-style: solid; }
.total { font-size: calc(var(--u) * 2.2); font-weight: 800; line-height: 1.25; }
.total small { font-size: 0.5em; font-weight: 600; }
.total img { width: 1.1em; height: 1.1em; }
.rate p:first-child { font-size: calc(var(--u) * 1.1); line-height: calc(var(--u) * 2.75); }
.rate strong { font-size: calc(var(--u) * 1.6); font-weight: 800; }
.controls { display: flex; flex-wrap: wrap; align-items: center; gap: 0.4em; border: none; padding: 0; margin: 0 0 0.6em; min-width: 0; }
.controls legend { padding: 0; margin-bottom: 0.3em; }
.steps { display: flex; flex-wrap: wrap; align-items: center; gap: 0.5em 1em; margin-bottom: 0.7em; }
.step { display: inline-flex; align-items: center; gap: 0.5em; min-width: 0; }
.step b { flex: none; width: 1.6em; height: 1.6em; border-radius: 50%; background: var(--sel); color: var(--sel-ink); font-size: 0.88em; line-height: 1.6em; text-align: center; font-weight: 800; }
.step .refresh { padding: 0.5em 1.2em; font-size: calc(var(--u) * 1); }
.received { color: var(--good); font-weight: 600; }
.steps .error { color: var(--bad); font-weight: 600; }
.tab { display: inline-flex; align-items: stretch; max-width: 100%; border-radius: 0.55em; background: var(--raised); color: var(--text); }
.tab.on { background: var(--prefix-lit); box-shadow: inset 0 0 0 1.5px var(--sel); }
.tab label, .tab .only { display: flex; align-items: center; gap: 0.5em; padding: 0.3em 0.2em 0.3em 0.7em; min-width: 0; overflow-wrap: anywhere; font-weight: 600; }
.tab label { cursor: pointer; }
.tab .remove { display: flex; align-items: center; background: none; padding: 0 0.6em; color: inherit; }
.tab .remove:disabled { color: var(--muted); }
.remove svg { width: 0.8em; height: 0.8em; }
.add { display: flex; flex-wrap: wrap; gap: 0.4em; min-width: 0; }
.add input { width: 12em; }
.confirm, .note-bad { margin: 0.2em 0 0.6em; overflow-wrap: anywhere; }
.testing { padding: 0.7em 1em; margin-bottom: 0.7em; font-size: 0.95em; overflow-wrap: anywhere; }
.testing p { margin-bottom: 0.4em; }
.testing .dim { color: inherit; font-size: 1em; }
.chart-head { display: flex; flex-wrap: wrap; align-items: center; gap: 0.4em 0.8em; margin: 0.4em 0; }
.color { display: flex; align-items: center; gap: 0.5em; margin-left: auto; }
.chart { min-width: 0; overflow: hidden; }
svg[role="img"] { display: block; background: var(--field); border-radius: 9px; }
.level path { stroke: var(--line); }
.level text, .date { fill: var(--muted); font-size: 12px; }
.line { fill: none; stroke: currentColor; stroke-width: 3; stroke-linejoin: round; }
circle { fill: currentColor; }
details { margin-top: 0.5em; }
.supported { margin: 0.3em 0 0.6em; }
.supported p { margin-bottom: 0.3em; }
.supported summary { font-weight: 600; }
summary { padding: 0.3em 0; color: var(--text); font-weight: 700; }
.scroll { overflow-x: auto; }
table { width: 100%; border-collapse: separate; border-spacing: 0 0.2em; }
th { color: var(--text); }
/* The whole header is the button. The arrow's room is always kept: nothing moves when it shows. */
.sort { display: flex; align-items: center; width: 100%; background: none; padding: 0.3em 0.7em; font-weight: 800; text-align: left; white-space: nowrap; }
.sort:focus-visible { outline-offset: -2px; }
.arrow { flex: none; width: 1.4em; font-size: 0.7em; text-align: center; }
th:not(:first-child) .sort { flex-direction: row-reverse; }
th, td { text-align: right; white-space: nowrap; }
th { padding: 0; }
td { padding: 0.3em 0.7em; background: var(--pane-solid); }
td:last-child { color: var(--text); font-weight: 700; border-radius: 0 5px 5px 0; }
th:first-child, td:first-child { text-align: left; white-space: normal; }
td:first-child { border-radius: 5px 0 0 5px; }
td img { margin-right: 0.5em; }
tr.unknown td { color: var(--muted); font-weight: 400; }
footer { display: flex; flex-wrap: wrap; gap: 0.4em; margin-top: 1em; }
@media (max-width: 580px) { .sort, td { padding: 0.3em 0.3em; } th, td { font-size: 0.93em; } }
</style>
