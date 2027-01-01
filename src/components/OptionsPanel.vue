<script setup lang="ts">
import AppIcon from "./AppIcon.vue";
// The options: one section each, collapsible (click its title) and in the order the user likes
// (arrows on the title, drag a title onto another, or right-click it). Saved in the settings.
import { computed, nextTick, onBeforeUnmount, onMounted, onUnmounted, ref, watch, type Component } from "vue";
import { listen, type UnlistenFn } from "@tauri-apps/api/event";
import { getSettings, saveSettings, type Settings } from "../settings";
import { keepSpot, remembered } from "../options-place";
import { t } from "../i18n";
import ShortcutSettings from "./ShortcutSettings.vue";
import WindowSettings from "./WindowSettings.vue";
import OverlaySettings from "./OverlaySettings.vue";
import CurrencySettings from "./CurrencySettings.vue";
import PriceSettings from "./PriceSettings.vue";
import TradeSettings from "./TradeSettings.vue";
import MapCheckSettings from "./MapCheckSettings.vue";
import ExpeditionSettings from "./ExpeditionSettings.vue";
import ProfileSettings from "./ProfileSettings.vue";
import ItemCheckSettings from "./ItemCheckSettings.vue";
import ExperimentalSettings from "./ExperimentalSettings.vue";
import AboutSettings from "./AboutSettings.vue";
import BackupSettings from "./BackupSettings.vue";
import LeagueSetting from "./LeagueSetting.vue";
import ChatCommandSettings from "./ChatCommandSettings.vue";

const props = defineProps<{ startUnlock?: boolean; startSearch?: { text: string } | null }>();
const emit = defineEmits<{ openSetup: [] }>();

interface Section {
  id: string;
  title: string;
  component: Component;
}

const SECTIONS: Section[] = [
  { id: "shortcuts", title: "Shortcuts", component: ShortcutSettings },
  { id: "chat", title: "Chat commands", component: ChatCommandSettings },
  { id: "window", title: "Language and window", component: WindowSettings },
  { id: "overlay", title: "Overlay", component: OverlaySettings },
  { id: "currencies", title: "Currency bar", component: CurrencySettings },
  { id: "prices", title: "Prices", component: PriceSettings },
  { id: "trade", title: "Price check", component: TradeSettings },
  { id: "profiles", title: "Build profiles", component: ProfileSettings },
  { id: "items", title: "Item check", component: ItemCheckSettings },
  { id: "maps", title: "Map check", component: MapCheckSettings },
  { id: "expedition", title: "Expedition", component: ExpeditionSettings },
  { id: "experimental", title: "Experimental", component: ExperimentalSettings },
  { id: "backup", title: "Backup", component: BackupSettings },
  { id: "about", title: "About", component: AboutSettings },
];
/** The glass of each section's title; it stays the section's own when the user moves it. */
const ROLES = ["prefix", "defence", "suffix", "implicit"];

const settings = ref<Settings | null>(null);
const customizing = remembered("customizing", false);
// Compared by content: each save of any setting gives a new array, which must not clear the search.
watch(() => (settings.value ? (settings.value.optionsHidden ?? []).join() : undefined), (_, before) => {
  if (before === undefined) return; // The settings have just loaded: nothing changed.
  query.value = "";
  closeMenu();
});
/** Searching for a setting from the overlay: hidden sections are searched and shown too, for that search only. */
const searchingHidden = ref(false);
/** Ticked in "Customize sections". */
const chosen = (id: string) => !settings.value?.optionsHidden?.includes(id);
const visible = (id: string) => chosen(id) || searchingHidden.value || (id === "about" && !!props.startUnlock);
async function setVisible(id: string, shown: boolean) {
  query.value = "";
  closeMenu();
  const hidden = settings.value?.optionsHidden ?? [];
  await save({ optionsHidden: shown ? hidden.filter((x) => x !== id) : [...new Set([...hidden, id])] });
}


/** The saved order, then the sections it doesn't name yet (added by a newer version). */
const ordered = computed(() => {
  const saved = (settings.value?.optionsOrder ?? []).filter((id) => SECTIONS.some((s) => s.id === id));
  const ids = [...new Set(saved), ...SECTIONS.map((s) => s.id).filter((id) => !saved.includes(id))];
  return ids.map((id) => SECTIONS.find((s) => s.id === id)!);
});

function isCollapsed(id: string): boolean {
  // Opened to enter a donor code: About stays open.
  if (id === "about" && props.startUnlock) return false;
  return settings.value?.optionsCollapsed?.includes(id) ?? false;
}

async function save(change: Partial<Pick<Settings, "optionsOrder" | "optionsCollapsed" | "optionsHidden">>) {
  if (settings.value) settings.value = { ...settings.value, ...change };
  await saveSettings(change);
}

function toggle(id: string) {
  const list = settings.value?.optionsCollapsed ?? [];
  save({ optionsCollapsed: list.includes(id) ? list.filter((x) => x !== id) : [...list, id] });
}

type Move = "up" | "down" | "top" | "bottom";
function move(id: string, how: Move) {
  const ids = ordered.value.map((s) => s.id);
  const i = ids.indexOf(id);
  const j = { up: i - 1, down: i + 1, top: 0, bottom: ids.length - 1 }[how];
  if (j < 0 || j >= ids.length || j === i) return;
  ids.splice(i, 1);
  ids.splice(j, 0, id);
  save({ optionsOrder: ids });
}

// Drag a title onto another: the dragged section takes its place.
const dragged = ref<string | null>(null);
/** Pressed on an arrow: no drag, even if the mouse moves a little (a Windows drag would start). */
let fromArrow = false;
function onHeadPointerDown(e: PointerEvent) {
  fromArrow = !!(e.target as HTMLElement).closest(".arrows");
}
function onDragStart(id: string, e: DragEvent) {
  if (fromArrow) {
    e.preventDefault();
    return;
  }
  dragged.value = id;
}
const over = ref<string | null>(null);
function drop(target: string) {
  const id = dragged.value;
  dragged.value = over.value = null;
  if (!id || id === target) return;
  const ids = ordered.value.map((s) => s.id).filter((x) => x !== id);
  const from = ordered.value.findIndex((s) => s.id === id);
  const to = ordered.value.findIndex((s) => s.id === target);
  // Dropped on a section below: goes after it; above: before it.
  ids.splice(ids.indexOf(target) + (from < to ? 1 : 0), 0, id);
  save({ optionsOrder: ids });
}

// Right-click menu on a title.
const menu = ref<{ id: string; x: number; y: number } | null>(null);
function openMenu(id: string, event: MouseEvent) {
  menu.value = { id, x: event.clientX, y: event.clientY };
}
const closeMenu = () => (menu.value = null);
function menuAction(action: Move | "toggle" | "collapseOthers" | "expandAll") {
  const id = menu.value?.id;
  closeMenu();
  if (!id) return;
  if (action === "toggle") toggle(id);
  else if (action === "collapseOthers") save({ optionsCollapsed: SECTIONS.map((s) => s.id).filter((x) => x !== id) });
  else if (action === "expandAll") save({ optionsCollapsed: [] });
  else move(id, action);
}
const indexOf = (id: string) => ordered.value.findIndex((s) => s.id === id);

// Search: only the sections whose title or content has the text, opened (without saving), with
// the matching lines outlined. The sections are all rendered (collapsed ones hidden), so their
// text is searched as shown, in the current language.
const query = ref("");
const bodies = ref<Record<string, HTMLElement | null>>({});
const found = ref<Set<string> | null>(null);
/** Lowercase, without accents: "Réglages" is found with "reglages". */
const fold = (text: string) => text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const LINES = "label, li, p, h3, tr, summary, .row, option";
/** The lines found, in order, and the one shown (arrows, Enter / Shift + Enter). */
const results = ref<Element[]>([]);
const current = ref(0);
watch(query, async (text) => {
  if (text !== props.startSearch?.text) searchingHidden.value = false;
  for (const el of document.querySelectorAll(".search-hit")) el.classList.remove("search-hit");
  const q = fold(text.trim());
  document.querySelector(".search-current")?.classList.remove("search-current");
  if (!q) {
    found.value = null;
    results.value = [];
    return;
  }
  const hits = new Set<string>();
  for (const sec of SECTIONS.filter((s) => visible(s.id))) {
    const body = bodies.value[sec.id];
    if (fold(t(sec.title)).includes(q) || (body && fold(body.textContent ?? "").includes(q))) hits.add(sec.id);
  }
  found.value = hits;
  await nextTick();
  const all: Element[] = [];
  // In the order shown: a section found by its title alone counts by its title.
  for (const { id } of ordered.value.filter((s) => hits.has(s.id))) {
    const body = bodies.value[id];
    if (!body) continue;
    const has = (el: Element) => fold(el.textContent ?? "").includes(q);
    // The innermost lines with the text.
    const lines = [...body.querySelectorAll(LINES)].filter((el) => has(el) && ![...el.querySelectorAll(LINES)].some(has));
    const head = body.parentElement?.querySelector(".option-head");
    all.push(...(lines.length ? lines.slice(0, 200) : head ? [head] : []));
  }
  for (const el of all) el.classList.add("search-hit");
  results.value = all;
  goTo(0);
});

function goTo(index: number) {
  const list = results.value;
  document.querySelector(".search-current")?.classList.remove("search-current");
  if (!list.length) return;
  current.value = (index + list.length) % list.length;
  const el = list[current.value];
  el.classList.add("search-current");
  el.scrollIntoView({ block: "center", behavior: "smooth" });
}
/** The sections found, in order: a click goes to the first line found in it. */
const foundSections = computed(() => (found.value ? ordered.value.filter((s) => visible(s.id) && found.value!.has(s.id)) : []));
function goToSection(id: string) {
  const body = bodies.value[id];
  const i = results.value.findIndex((el) => body?.parentElement?.contains(el));
  if (i >= 0) goTo(i);
}
const open = (id: string) => (found.value ? true : !isCollapsed(id));

// The spot where the options were last left, brought back when they open again (every way of
// closing them takes this panel off the page). Opened for a search or a donor code: shown instead.
const searchBar = ref<HTMLElement>();
let place: ReturnType<typeof keepSpot> | undefined;
onBeforeUnmount(() => place?.stop());

let unlisten: UnlistenFn | undefined;
onMounted(async () => {
  const scroller = searchBar.value?.closest("main");
  if (scroller) {
    place = keepSpot(scroller, () => ordered.value.map((s) => bodies.value[s.id]?.parentElement).filter((el) => !!el));
  }
  settings.value = await getSettings();
  // The collapsed, hidden and moved sections are known from here on.
  await nextTick();
  if (!props.startSearch && !props.startUnlock) place?.restore();
  unlisten = await listen<Settings>("settings-changed", ({ payload }) => (settings.value = payload));
  window.addEventListener("click", closeMenu);
  window.addEventListener("blur", closeMenu);
});
onUnmounted(() => {
  unlisten?.();
  window.removeEventListener("click", closeMenu);
  window.removeEventListener("blur", closeMenu);
});
// Opened from a line of the overlay: searched for its setting. The sections load their settings
// once shown: until the text is there, the search runs again (2 s at most).
async function startSearch(text: string) {
  place?.stopRestoring();
  for (let i = 0; i < 20; i++) {
    query.value = "";
    await nextTick();
    searchingHidden.value = true;
    query.value = text;
    await new Promise((r) => setTimeout(r, 100));
    if (results.value.length || props.startSearch?.text !== text) return;
  }
}
watch(
  () => props.startSearch,
  (search) => search && startSearch(search.text),
  { immediate: true },
);
</script>

<template>
  <!-- Stays at the top of the window while the options scroll, like the title bar. -->
  <div ref="searchBar" class="search-bar">
  <div class="search">
    <input
      v-model="query"
      type="search"
      :placeholder="t('Search the options…')"
      :aria-label="t('Search the options')"
      @keydown.enter.prevent="goTo(current + ($event.shiftKey ? -1 : 1))"
    />
    <template v-if="found">
      <span v-if="results.length" class="count">{{ current + 1 }} / {{ results.length }}</span>
      <span v-else class="count">{{ t("Nothing found") }}</span>
      <button v-if="results.length > 1" class="nav" :title="t('Previous result (Shift + Enter)')" @click="goTo(current - 1)"><AppIcon name="chevron-up" /></button>
      <button v-if="results.length > 1" class="nav" :title="t('Next result (Enter)')" @click="goTo(current + 1)"><AppIcon name="chevron-down" /></button>
    </template>
  </div>
  <div v-if="foundSections.length > 1" class="found-sections">
    <button v-for="s in foundSections" :key="s.id" @click="goToSection(s.id)">{{ t(s.title) }}</button>
  </div>
  </div>
  <section v-if="!found" class="pane setup-again">
    <span>
      <span class="name">{{ t("First setup") }}</span>
      <span class="help">{{ t("Language, main shortcuts and the price check's default view, on one screen. Your settings stay as they are until you change one.") }}</span>
    </span>
    <button type="button" @click="emit('openSetup')">{{ t("Open the setup") }}</button>
  </section>
  <section class="customize option pane">
    <p class="tip customize-help">{{ t("Choose which sections appear in Options.") }}</p>
    <div class="customize-actions">
      <button :aria-expanded="customizing" aria-controls="options-customization" @click="customizing = !customizing">
        <span class="chevron" aria-hidden="true"><AppIcon :name="customizing ? 'chevron-down' : 'chevron-right'" /></span>{{ t("Customize sections") }}
      </button>
      <button @click="query = ''; save({ optionsHidden: [] })">{{ t("Show all sections") }}</button>
    </div>
    <div v-if="customizing" id="options-customization" class="option-body">
      <p class="tip">{{ t("Check a section to show it; uncheck it to hide it. Hidden sections keep their settings, features and shortcuts active.") }}</p>
      <p class="tip">{{ t("Use Show all sections to make every section visible again.") }}</p>
      <div class="section-checks">
        <label v-for="s in ordered" :key="s.id" class="check">
          <input type="checkbox" :checked="chosen(s.id)" @change="setVisible(s.id, ($event.target as HTMLInputElement).checked)" />
          <span>{{ t(s.title) }}</span>
        </label>
      </div>
    </div>
  </section>
  <LeagueSetting />
  <p v-if="!found" class="tip">{{ t("Click a title to collapse it; drag it, use its arrows or right-click it to move it.") }}</p>
  <div
    v-for="(s, i) in ordered"
    v-show="visible(s.id) && (!found || found.has(s.id))"
    :key="s.id"
    :data-section="s.id"
    class="option"
    :data-role="ROLES[SECTIONS.indexOf(s) % ROLES.length]"
    :class="{ collapsed: !open(s.id), over: over === s.id && dragged !== s.id, dragging: dragged === s.id }"
  >
    <header
      class="option-head"
      draggable="true"
      @click="toggle(s.id)"
      @contextmenu.prevent.stop="openMenu(s.id, $event)"
      @pointerdown="onHeadPointerDown"
      @dragstart="onDragStart(s.id, $event)"
      @dragend="dragged = over = null"
      @dragover.prevent="over = s.id"
      @dragleave="over === s.id && (over = null)"
      @drop.prevent="drop(s.id)"
    >
      <span class="chevron" aria-hidden="true"><AppIcon :name="open(s.id) ? 'chevron-down' : 'chevron-right'" /></span>
      <!-- The tooltip on the title only: the arrows have their own. -->
      <h2 :title="t(isCollapsed(s.id) ? 'Expand' : 'Collapse')">{{ t(s.title) }}<span v-if="s.id === 'experimental'" class="badge">{{ t("beta") }}</span></h2>
      <span class="arrows">
        <button :disabled="i === 0" :title="t('Move up')" @click.stop="move(s.id, 'up')"><AppIcon name="chevron-up" /></button>
        <button :disabled="i === ordered.length - 1" :title="t('Move down')" @click.stop="move(s.id, 'down')"><AppIcon name="chevron-down" /></button>
      </span>
    </header>
    <div v-show="open(s.id)" :ref="(el) => (bodies[s.id] = el as HTMLElement | null)" class="option-body">
      <component :is="s.component" v-bind="s.id === 'about' ? { startUnlock: props.startUnlock } : {}" />
    </div>
  </div>

  <ul v-if="menu" class="menu" :style="{ left: `${menu.x}px`, top: `${menu.y}px` }" @click.stop>
    <li><button :disabled="indexOf(menu.id) === 0" @click="menuAction('up')">{{ t("Move up") }}</button></li>
    <li><button :disabled="indexOf(menu.id) === ordered.length - 1" @click="menuAction('down')">{{ t("Move down") }}</button></li>
    <li class="sep"></li>
    <li><button :disabled="indexOf(menu.id) === 0" @click="menuAction('top')">{{ t("Move to the top") }}</button></li>
    <li><button :disabled="indexOf(menu.id) === ordered.length - 1" @click="menuAction('bottom')">{{ t("Move to the bottom") }}</button></li>
    <li class="sep"></li>
    <li><button @click="menuAction('toggle')">{{ t(isCollapsed(menu.id) ? "Expand" : "Collapse") }}</button></li>
    <li><button @click="menuAction('collapseOthers')">{{ t("Collapse all the others") }}</button></li>
    <li><button @click="menuAction('expandAll')">{{ t("Expand all") }}</button></li>
  </ul>
</template>

<style scoped>
.customize { content-visibility: visible; contain-intrinsic-size: none; }
.setup-again { display: flex; align-items: center; justify-content: space-between; gap: 1em; margin-bottom: 0.4em; padding: 0.6em 0.95em; }
.setup-again :is(.name, .help) { display: block; }
.setup-again .name { color: var(--text); font-weight: 800; }
.setup-again .help { margin-top: 0.15em; color: var(--muted); font-size: calc(var(--u) * 0.9); line-height: 1.35; }
.setup-again button { flex: none; }
.customize-actions { display: flex; flex-wrap: wrap; gap: 0.4em; padding: 0.35em 0; }
.section-checks { display: grid; grid-template-columns: repeat(auto-fit, minmax(12em, 1fr)); gap: 0 1em; }
.tip { color: var(--muted); font-size: calc(var(--u) * 0.9); margin: 0 0 0.6em; }
.customize .tip { margin: 0.2em 0; }
.search-bar { position: sticky; top: calc(var(--u) * -1); z-index: 5; margin: 0 0 0.4em; padding: 0.5em 0 0.3em; background: var(--page); }
.search { display: flex; align-items: center; gap: 0.5em; margin: 0; }
.search input { flex: 1; max-width: 30em; }
.search .count { color: var(--text2); font-size: calc(var(--u) * 0.9); min-width: 3.5em; }
.found-sections { display: flex; flex-wrap: wrap; gap: 0.3em; margin: 0.4em 0 0.1em; }
.found-sections button { border-radius: 1em; padding: 0.15em 0.8em; font-size: calc(var(--u) * 0.88); }
.option-body :deep(.search-hit) { outline: 1px dashed var(--accent); outline-offset: 2px; border-radius: 3px; }
.option-body :deep(.search-current) { outline: 3px solid var(--accent); }
.option { border-radius: 9px; margin-bottom: 0.4em; background: var(--pane-solid); }
/* Sections off screen are neither laid out nor painted while scrolling (the page is long). */
.option { content-visibility: auto; contain-intrinsic-size: auto 400px; }
.option.over { box-shadow: inset 0 0 0 2px var(--sel); }
.option.dragging { opacity: 0.5; }
/* An open section's title is lit; a collapsed one stays calm. */
.option-head { display: flex; align-items: center; gap: 0.5em; padding: 0.4em 0.5em 0.4em 0.9em; border-radius: 9px 9px 4px 4px; background: var(--lit); border-bottom: 3px solid var(--lead-solid); cursor: pointer; user-select: none; }
.collapsed .option-head { background: var(--role); border-radius: 9px; border-bottom: 0; }
.option-head:hover h2 { text-decoration: underline; text-decoration-thickness: 1px; text-underline-offset: 3px; }
.option-head h2 { flex: 1; margin: 0; }
.chevron { width: 0.9em; }
.badge { margin-left: 0.5em; }
.arrows { display: flex; gap: 0.2em; }
.arrows button { padding: 0.3em 0.55em; background: var(--disc); line-height: 1; }
.arrows button:hover:not(:disabled) { background: var(--btn-hover); }
.arrows button:disabled { color: var(--line2); }
.option-body { padding: 0.5em 1em 0.8em; }
.customize .option-body { padding: 0; }
/* Each section's own first title is the header above. */
.option-body :deep(> section) { margin-top: 0; }
.option-body :deep(> section > h2:first-child) { display: none; }
.menu { position: fixed; z-index: 20; list-style: none; margin: 0; padding: 0.3em; min-width: 12em; background: var(--raised); border: 1px solid var(--line2); border-radius: 9px; box-shadow: 0 0 0 2px var(--lead-solid); }
.menu button { display: block; width: 100%; text-align: left; background: transparent; font-weight: 400; }
.menu .sep { border-top: 1px solid var(--line2); margin: 0.3em 0; }
</style>
