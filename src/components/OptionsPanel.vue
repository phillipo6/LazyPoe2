<script setup lang="ts">
// The options: one section each, collapsible (click its title) and in the order the user likes
// (arrows on the title, drag a title onto another, or right-click it). Saved in the settings.
import { computed, nextTick, onMounted, onUnmounted, ref, watch, type Component } from "vue";
import { listen, type UnlistenFn } from "@tauri-apps/api/event";
import { getSettings, saveSettings, type Settings } from "../settings";
import { t } from "../i18n";
import ShortcutSettings from "./ShortcutSettings.vue";
import WindowSettings from "./WindowSettings.vue";
import OverlaySettings from "./OverlaySettings.vue";
import CurrencySettings from "./CurrencySettings.vue";
import PriceSettings from "./PriceSettings.vue";
import TradeSettings from "./TradeSettings.vue";
import MapCheckSettings from "./MapCheckSettings.vue";
import ProfileSettings from "./ProfileSettings.vue";
import ItemCheckSettings from "./ItemCheckSettings.vue";
import ExperimentalSettings from "./ExperimentalSettings.vue";
import AboutSettings from "./AboutSettings.vue";
import BackupSettings from "./BackupSettings.vue";
import LeagueSetting from "./LeagueSetting.vue";
import ChatCommandSettings from "./ChatCommandSettings.vue";

const props = defineProps<{ startUnlock?: boolean; startSearch?: { text: string } | null }>();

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
  { id: "experimental", title: "Experimental", component: ExperimentalSettings },
  { id: "backup", title: "Backup", component: BackupSettings },
  { id: "about", title: "About", component: AboutSettings },
];

const settings = ref<Settings | null>(null);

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

/** Saved over the settings as they are now (another section may have just saved its own). */
async function save(change: Partial<Pick<Settings, "optionsOrder" | "optionsCollapsed">>) {
  const next = { ...(await getSettings()), ...change };
  settings.value = next;
  await saveSettings(next);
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
  for (const el of document.querySelectorAll(".search-hit")) el.classList.remove("search-hit");
  const q = fold(text.trim());
  document.querySelector(".search-current")?.classList.remove("search-current");
  if (!q) {
    found.value = null;
    results.value = [];
    return;
  }
  const hits = new Set<string>();
  for (const sec of SECTIONS) {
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
const foundSections = computed(() => (found.value ? ordered.value.filter((s) => found.value!.has(s.id)) : []));
function goToSection(id: string) {
  const body = bodies.value[id];
  const i = results.value.findIndex((el) => body?.parentElement?.contains(el));
  if (i >= 0) goTo(i);
}
const open = (id: string) => (found.value ? true : !isCollapsed(id));

let unlisten: UnlistenFn | undefined;
onMounted(async () => {
  settings.value = await getSettings();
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
  for (let i = 0; i < 20; i++) {
    query.value = "";
    await nextTick();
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
  <div class="search-bar">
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
      <button v-if="results.length > 1" class="nav" :title="t('Previous result (Shift + Enter)')" @click="goTo(current - 1)">▲</button>
      <button v-if="results.length > 1" class="nav" :title="t('Next result (Enter)')" @click="goTo(current + 1)">▼</button>
    </template>
  </div>
  <div v-if="foundSections.length > 1" class="found-sections">
    <button v-for="s in foundSections" :key="s.id" @click="goToSection(s.id)">{{ t(s.title) }}</button>
  </div>
  </div>
  <LeagueSetting />
  <p v-if="!found" class="tip">{{ t("Click a title to collapse it; drag it, use its arrows or right-click it to move it.") }}</p>
  <div
    v-for="(s, i) in ordered"
    v-show="!found || found.has(s.id)"
    :key="s.id"
    class="option"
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
      <span class="chevron" aria-hidden="true">{{ open(s.id) ? "▾" : "▸" }}</span>
      <!-- The tooltip on the title only: the arrows have their own. -->
      <h2 :title="t(isCollapsed(s.id) ? 'Expand' : 'Collapse')">{{ t(s.title) }}<span v-if="s.id === 'experimental'" class="badge">{{ t("beta") }}</span></h2>
      <span class="arrows">
        <button :disabled="i === 0" :title="t('Move up')" @click.stop="move(s.id, 'up')">▲</button>
        <button :disabled="i === ordered.length - 1" :title="t('Move down')" @click.stop="move(s.id, 'down')">▼</button>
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
.tip { color: #8a8170; font-size: 0.85em; margin: 0 0 0.8rem; }
.search-bar { position: sticky; top: -1rem; z-index: 5; margin: 0 0 0.4rem; padding: 0.4rem 0 0.2rem; background: #14110e; }
.search-bar .found-sections { margin-bottom: 0.2rem; }
.search { display: flex; align-items: center; gap: 0.6rem; margin: 0 0 0.6rem; }
.search input {
  flex: 1; max-width: 28rem; padding: 0.35rem 0.6rem; font-size: inherit;
  background: #1e1a15; color: #e8e2d0; border: 1px solid #3a342a; border-radius: 4px;
}
.search input:focus { outline: none; border-color: #d8b36a; }
.search .count { color: #8a8170; font-size: 0.85em; min-width: 3.5em; }
.search .nav {
  background: #1e1a15; color: #c9c2ad; border: 1px solid #3a342a; border-radius: 4px;
  padding: 0.15rem 0.5rem; cursor: pointer; font-size: 0.8em;
}
.search .nav:hover { border-color: #d8b36a; color: #d8b36a; }
.found-sections { display: flex; flex-wrap: wrap; gap: 0.35rem; margin: -0.2rem 0 0.6rem; }
.found-sections button {
  background: #1e1a15; color: #d8b36a; border: 1px solid #3a342a; border-radius: 12px;
  padding: 0.1rem 0.6rem; cursor: pointer; font-size: 0.85em;
}
.found-sections button:hover { border-color: #d8b36a; }
:deep(.search-current) { outline-width: 2px !important; background: rgba(216, 179, 106, 0.18) !important; }
.option-body :deep(.search-hit) { outline: 1px solid #d8b36a; outline-offset: 2px; border-radius: 3px; background: rgba(216, 179, 106, 0.08); }
.option { border: 1px solid #2a251e; border-radius: 6px; margin-bottom: 0.6rem; background: #17140f; }
/* Sections off screen are neither laid out nor painted while scrolling (the page is long). */
.option { content-visibility: auto; contain-intrinsic-size: auto 400px; }
.option.over { border-color: #d8b36a; }
.option.dragging { opacity: 0.5; }
.option-head {
  display: flex; align-items: center; gap: 0.5rem; padding: 0.45rem 0.7rem;
  cursor: pointer; user-select: none;
}
.option-head:hover { background: #1e1a15; }
.option-head h2 { flex: 1; font-size: 1.1rem; color: #d8b36a; margin: 0; }
.chevron { color: #8a7c60; width: 0.8rem; }
.badge { margin-left: 0.5rem; font-size: 0.7rem; color: #2fd6a6; border: 1px solid #2fd6a6; border-radius: 3px; padding: 0 0.3rem; vertical-align: middle; }
.arrows { display: flex; gap: 0.2rem; opacity: 0.35; }
.option-head:hover .arrows { opacity: 1; }
.arrows button {
  width: 1.5rem; height: 1.4rem; padding: 0; font-size: 0.7rem; line-height: 1;
  background: #1e1a15; color: #c9c2ad; border: 1px solid #3a342a; border-radius: 3px; cursor: pointer;
}
.arrows button:disabled { opacity: 0.3; cursor: default; }
.option-body { padding: 0 0.9rem 0.6rem; }
/* Each section's own first title is the header above. */
.option-body :deep(> section) { margin-top: 0; }
.option-body :deep(> section > h2:first-child) { display: none; }
.menu {
  position: fixed; z-index: 20; list-style: none; margin: 0; padding: 0.25rem 0; min-width: 12rem;
  background: #1e1a15; border: 1px solid #4a4234; border-radius: 4px; box-shadow: 0 4px 12px #0008;
}
.menu button {
  display: block; width: 100%; text-align: left; padding: 0.3rem 0.8rem;
  background: none; border: none; color: #e8e2d0; cursor: pointer; font: inherit;
}
.menu button:hover:not(:disabled) { background: #2a251e; }
.menu button:disabled { color: #5a5244; cursor: default; }
.menu .sep { border-top: 1px solid #2a251e; margin: 0.25rem 0; }
</style>
