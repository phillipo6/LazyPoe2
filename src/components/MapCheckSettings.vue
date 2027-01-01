<script setup lang="ts">
// Map check: on/off and every waystone and tablet modifier, to mark brick, dangerous or wanted
// for the active build profile (the same marks as clicking them in the overlay).
import { computed, onMounted, onUnmounted, ref } from "vue";
import { listen, type UnlistenFn } from "@tauri-apps/api/event";
import { getSettings, type MapCheck, type Settings, type StatMarks } from "../settings";
import { editMapCheck } from "../profiles";
import { modData } from "../mod-data";
import { activeProfile, mapModTexts, markCount, markOf, withMark, withProfile, type Mark } from "../item/map-check";
import { marksOf, STAT_ICONS, statColors, STATS, statName, withoutStats, withStat, withStats, type StatMark, type WaystoneStat } from "../item/waystone-stats";
import StatLimits from "./StatLimits.vue";
import { remembered } from "../options-place";
import { language, t } from "../i18n";
import { modText } from "../i18n-game";

const settings = ref<Settings | null>(null);
const search = remembered("maps.search", "");
const onlyMarked = remembered("maps.onlyMarked", false);
/** Clearing asks for a second click (no browser dialog in this window). */
const armed = ref<"clear" | "limits" | null>(null);
let disarm: number | undefined;
function confirmed(action: "clear" | "limits"): boolean {
  window.clearTimeout(disarm);
  if (armed.value === action) {
    armed.value = null;
    return true;
  }
  armed.value = action;
  disarm = window.setTimeout(() => (armed.value = null), 4000);
  return false;
}

const check = computed(() => settings.value!.mapCheck);
const profile = computed(() => activeProfile(check.value));
const all = computed(() => mapModTexts(modData));
const shown = (text: string) => modText(text);

/** The list, filtered: the search in any word, or only the marked ones. */
const rows = computed(() => {
  const words = search.value.toLowerCase().split(/\s+/).filter(Boolean);
  return all.value
    .map((m) => ({ ...m, label: shown(m.text), mark: markOf(profile.value, m.key) }))
    .filter((m) => (!onlyMarked.value || m.mark) && words.every((w) => m.label.toLowerCase().includes(w) || m.key.includes(w)));
});
const groups = computed(() =>
  (["waystone", "tablet"] as const).map((g) => ({ id: g, title: g === "waystone" ? "Waystones" : "Tablets", rows: rows.value.filter((r) => r.group === g) })).filter((g) => g.rows.length),
);

const save = (next: MapCheck) => editMapCheck(settings, next);

const setMark = (key: string, mark: Mark | undefined) => save(withProfile(check.value, withMark(profile.value, key, mark)));
const pick = (index: number) => save({ ...check.value, active: index });

const statsOn = computed(() => !!check.value.stats?.enabled);
const setStat = (key: WaystoneStat, marks: StatMarks) => save(withProfile(check.value, withStat(profile.value, key, marks)));
/** The columns: a mark's name and its colour, the same for every profile. */
const COLUMNS: { mark: StatMark; title: string }[] = [
  { mark: "good", title: "Good from" },
  { mark: "best", title: "Best from" },
  { mark: "danger", title: "Dangerous" },
  { mark: "brick", title: "Brick" },
];
const COLOUR_NAMES: Record<StatMark, string> = { good: "Good stats", best: "Best stats", danger: "Dangerous", brick: "Brick" };
const colours = computed(() => statColors(settings.value));
const setColour = (mark: StatMark, event: Event) => save(withStats(check.value, { colors: { ...check.value.stats?.colors, [mark]: (event.target as HTMLInputElement).value } }));
function defaultLimits() {
  if (confirmed("limits")) save(withProfile(check.value, withoutStats(profile.value)));
}

function clearMarks() {
  if (!confirmed("clear")) return;
  save(withProfile(check.value, { ...profile.value, brick: [], danger: [], wanted: [] }));
}

let unlisten: UnlistenFn | undefined;
onMounted(async () => {
  settings.value = await getSettings();
  unlisten = await listen<Settings>("settings-changed", ({ payload }) => (settings.value = payload));
});
onUnmounted(() => unlisten?.());
</script>

<template>
  <section v-if="settings" class="map-check">
    <h2>{{ t("Map check") }}</h2>
    <label class="check">
      <input type="checkbox" :checked="check.enabled" @change="save({ ...check, enabled: !check.enabled })" />
      <span>
        <span class="name">{{ t("Show the map check for waystones and tablets") }}</span>
        <span class="help">{{
          t("With the mod check shortcut, a waystone or tablet opens on its map check: bricks (can't run it) in red, dangerous modifiers in orange, wanted ones in green. Tabs switch to crafting or price. Click a modifier in the overlay, or here, to mark it.")
        }}</span>
      </span>
    </label>

    <template v-if="check.enabled">
      <div class="row">
        <span class="label">{{ t("Profile") }}</span>
        <select :value="Math.min(check.active, check.profiles.length - 1)" @change="pick(Number(($event.target as HTMLSelectElement).value))">
          <option v-for="(p, i) in check.profiles" :key="i" :value="i">{{ p.name }}</option>
        </select>
        <span class="help inline">{{ t("Create, copy or rename profiles in Build profiles.") }}</span>
      </div>

      <label class="check">
        <input type="checkbox" :checked="statsOn" @change="save(withStats(check, { enabled: !statsOn }))" />
        <span>
          <span class="name">{{ t("Colour a waystone's stats by their values") }}</span>
          <span class="help">{{ t("What a waystone shows at its top, such as item rarity, revives or drop chance: in the map check, where a click on a stat opens these same limits, and on the game's tooltip while Alt is held.") }}</span>
        </span>
      </label>
      <div v-if="statsOn" class="stats-block">
        <div class="stats">
          <span class="head"></span>
          <span v-for="c in COLUMNS" :key="c.mark" class="head" :style="{ color: colours[c.mark] }">{{ STAT_ICONS[c.mark] }} {{ t(c.title) }}</span>
          <template v-for="s in STATS" :key="s.key">
            <span class="label">{{ statName(s.key, language) }}</span>
            <StatLimits :name="statName(s.key, language)" :marks="marksOf(profile, s.key)" :percent="s.percent" @change="setStat(s.key, $event)" />
          </template>
        </div>
        <p class="help">{{ t("These limits are the active profile's. Good and best: empty or 0, never. Dangerous and brick: an empty box has no limit, both empty is never. When several fit: brick, then dangerous, best, good. The limits set at first are only a starting point: adjust them to your maps.") }}</p>
        <button type="button" :disabled="!profile.stats" :class="{ armed: armed === 'limits' }" @click="defaultLimits">{{ armed === "limits" ? t("Click again to confirm") : t("Default limits") }}</button>
        <div class="colors">
          <span class="name">{{ t("Colours, for every profile") }}</span>
          <label v-for="c in COLUMNS" :key="c.mark"><input type="color" :value="colours[c.mark]" @change="setColour(c.mark, $event)" /> {{ STAT_ICONS[c.mark] }} {{ t(COLOUR_NAMES[c.mark]) }}</label>
          <button type="button" :disabled="!Object.keys(check.stats?.colors ?? {}).length" :title="t('The colours set at first: those of your tier marks on the game\'s tooltip (Options → Item check), and an orange closer to red for dangerous')" @click="save(withStats(check, { colors: {} }))">{{ t("Default colours") }}</button>
        </div>
        <p class="help">{{ t("Good and best limits: from an idea and code by Crystilac.") }}</p>
      </div>

      <div class="row">
        <input v-model="search" class="search" type="search" :placeholder="t('Search a modifier…')" />
        <label class="check small"><input v-model="onlyMarked" type="checkbox" /> {{ t("Only marked") }}</label>
        <span class="count">⛔ {{ profile.brick?.length ?? 0 }} · ⚠ {{ profile.danger.length }} · ★ {{ profile.wanted.length }}</span>
        <button :disabled="!markCount(profile)" :class="{ armed: armed === 'clear' }" @click="clearMarks">
          {{ armed === "clear" ? t("Click again to clear") : t("Clear marks") }}
        </button>
      </div>

      <div v-for="g in groups" :key="g.id" class="group">
        <h3>{{ t(g.title) }}</h3>
        <div v-for="r in g.rows" :key="r.key" class="mod" :class="r.mark">
          <span class="marks">
            <button class="brick" :class="{ on: r.mark === 'brick' }" :title="t('Brick: can\'t run it with this build')" @click="setMark(r.key, r.mark === 'brick' ? undefined : 'brick')">⛔</button>
            <button class="danger" :class="{ on: r.mark === 'danger' }" :title="t('Dangerous')" @click="setMark(r.key, r.mark === 'danger' ? undefined : 'danger')">⚠</button>
            <button class="wanted" :class="{ on: r.mark === 'wanted' }" :title="t('Wanted')" @click="setMark(r.key, r.mark === 'wanted' ? undefined : 'wanted')">★</button>
          </span>
          <span class="text">{{ r.label }}</span>
        </div>
      </div>
      <p v-if="!groups.length" class="help">{{ t("No modifier matches.") }}</p>
    </template>
  </section>
</template>

<style scoped>
.label { color: var(--text); font-weight: 600; }
.stats-block { container-type: inline-size; display: grid; grid-template-columns: minmax(0, 1fr); justify-items: start; gap: 0.5em; margin: 0.2em 0 0.8em 1.7em; }
.stats-block p { margin: 0; }
.stats { display: grid; grid-template-columns: repeat(5, auto); justify-items: start; align-items: center; gap: 0.3em 1em; }
.head { font-weight: 600; white-space: nowrap; }
.colors { display: flex; flex-wrap: wrap; align-items: center; gap: 0.5em 1.2em; }
/* A narrow window: each stat's name above its boxes, each with its mark (StatLimits.vue). */
@container (max-width: 46em) {
  .stats { grid-template-columns: repeat(2, auto); gap: 0.3em 1.6em; }
  .head { display: none; }
  .stats .label { grid-column: 1 / -1; margin-top: 0.4em; }
}
input.search { width: 16em; }
.count { font-size: calc(var(--u) * 0.88); }
.group { display: grid; gap: 0.15em; }
.mod { display: flex; align-items: center; gap: 0.6em; padding: 0.2em 0.6em; border-radius: 5px; background: var(--raised); color: var(--current-mods); }
.mod.brick { background: var(--bad-pane); color: var(--text); font-weight: 600; }
.mod.danger { background: var(--defence); color: var(--defence-text); font-weight: 600; }
.mod.wanted { background: var(--implicit); color: var(--implicit-text); font-weight: 600; }
.marks { display: flex; gap: 0.2em; flex: none; }
.marks button { width: 2em; padding: 0.1em 0; background: var(--field); box-shadow: inset 0 0 0 1px var(--line2); }
/* Emojis keep their colour: the ones not chosen are grey. */
.marks button:not(.on) { filter: grayscale(1); color: var(--muted); }
.marks button.on, .marks button.on:hover:not(:disabled) { background: var(--field); color: inherit; box-shadow: inset 0 0 0 2px var(--sel); }
</style>
