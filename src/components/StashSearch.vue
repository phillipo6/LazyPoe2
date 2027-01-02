<script setup lang="ts">
// Stash search: the text made from the map check's rules (stash-search.ts), what it keeps and what it leaves out,
// and the button that copies it. The player pastes it: LazyPoe2 never types or clicks in the game.
import { computed, inject, nextTick, onMounted, onUnmounted, ref, watch } from "vue";
import { invoke } from "@tauri-apps/api/core";
import { LANGUAGES, language, t } from "../i18n";
import { modText } from "../i18n-game";
import { modData } from "../mod-data";
import { OPEN_OPTIONS, remembered } from "../options-place";
import type { GameLanguage } from "../item/game-words";
import { activeProfile } from "../item/map-check";
import { SEARCH_LIMIT, shownRule, stashSearch, type RuleGroup, type SearchRule } from "../item/stash-search";
import { STATS, statName } from "../item/waystone-stats";
import type { MapCheck } from "../settings";

const props = defineProps<{
  check: MapCheck;
  /** The game's, from the item shown; missing: not known. */
  game?: GameLanguage;
}>();
const emit = defineEmits<{ layout: [] }>();
const openOptions = inject(OPEN_OPTIONS, undefined);

const ticks = { brick: remembered("stash.brick", true), danger: remembered("stash.danger", true), good: remembered("stash.good", true) };
const profile = computed(() => activeProfile(props.check));
const search = computed(() => stashSearch(profile.value, !!props.check.stats?.enabled, modData, { brick: ticks.brick.value, danger: ticks.danger.value, good: ticks.good.value }));
/** Its words are English: in another language nothing would be recognised, so nothing refused either. */
const otherGame = computed(() => (props.game && props.game !== "en" ? LANGUAGES[props.game] : ""));

const GROUPS: { id: RuleGroup; icon: string; title: string }[] = [
  { id: "brick", icon: "⛔", title: "Brick" },
  { id: "danger", icon: "⚠", title: "Dangerous" },
  { id: "good", icon: "★", title: "Good" },
];
const ICONS = Object.fromEntries(GROUPS.map((g) => [g.id, g.icon])) as Record<RuleGroup, string>;
/** Longer lists are folded: this many lines, and how many more. */
const SHOWN = 4;
const unfolded = ref<RuleGroup[]>([]);
const groups = computed(() => GROUPS.map((g) => {
  const rules = search.value.rules.filter((r) => r.group === g.id);
  const all = unfolded.value.includes(g.id) || rules.length <= SHOWN + 1;
  return { ...g, rules, shown: all ? rules : rules.slice(0, SHOWN), more: all ? 0 : rules.length - SHOWN };
}).filter((g) => g.rules.length));
const avoided = computed(() => groups.value.filter((g) => g.id !== "good"));
const good = computed(() => groups.value.find((g) => g.id === "good"));

function ruleText(r: SearchRule): string {
  if (!r.stat) return modText(shownRule(r.line!, modData));
  const unit = STATS.find((s) => s.key === r.stat)!.percent ? "%" : "";
  const [from, to] = [`${r.from}${unit}`, `${r.to}${unit}`];
  // "0 or less" revives: there is nothing less.
  const value = r.stat === "revives" && r.from === undefined && r.to === 0 ? to : r.to === undefined ? t("{value} or more", { value: from }) : r.from === undefined ? t("{value} or less", { value: to }) : r.from === r.to ? from : t("{from} to {to}", { from, to });
  return `${statName(r.stat, language.value)}: ${value}`;
}
const otherLine = (line: string) => modText(shownRule(line, modData));

const left = computed(() => [...search.value.tooLong, ...search.value.unknown]);
/** What a rule that isn't in the text means for the waystones that light up. */
const effects = computed(() => {
  const goodOnes = search.value.rules.filter((r) => r.group === "good").length;
  const lost = left.value.filter((r) => r.group === "good").length;
  return [
    ...(left.value.some((r) => r.group !== "good") ? [t("Careful: a waystone with one of these brick or dangerous lines can still light up.")] : []),
    ...(lost && lost + search.value.refused.length === goodOnes ? [t("None of your good rules is in the text: waystones without them light up too.")] : lost ? [t("A waystone that is good only by one of these doesn't light up.")] : []),
  ];
});
const ticked = computed(() => groups.value.some((g) => ticks[g.id].value));

const copied = ref(false);
const failed = ref(false);
let back: number | undefined;
async function copy() {
  window.clearTimeout(back);
  failed.value = false;
  try {
    await invoke("copy_stash_search", { text: search.value.text });
    copied.value = true;
    back = window.setTimeout(() => (copied.value = false), 4000);
  } catch {
    copied.value = false;
    failed.value = true;
  }
}
// Another text: the one copied is no longer this one.
watch(() => search.value.text, () => { copied.value = failed.value = false; });
onUnmounted(() => window.clearTimeout(back));

/** The sentence, around its keys. */
const paste = computed(() => t("Then, in the game: click the search box of your stash and press {keys}.", { keys: "\n" }).split("\n"));
const changeRules = () => openOptions?.(t("Map check"));

watch([search, unfolded, otherGame, failed], () => nextTick(() => emit("layout")), { deep: true });
onMounted(() => nextTick(() => emit("layout")));
</script>

<template>
  <section class="stash-search">
    <header class="item-head">
      <h2>{{ t("Stash search") }}</h2>
      <p>{{ t("From your map check rules") }} · {{ t("Profile") }} <b>{{ profile.name }}</b></p>
    </header>

    <template v-if="!groups.length">
      <div class="pane none">
        <p><b>{{ t("No rule yet.") }}</b></p>
        <p>{{ t("Mark the waystone modifiers you want or refuse in the map check. Their text for the search box of your stash is then written here.") }}</p>
        <p v-if="search.tablets">{{ t("Your marks are on tablets: this text is for waystones only.") }}</p>
      </div>
      <div class="actions-row"><button type="button" class="primary" @click="changeRules">{{ t("Set my rules") }}</button></div>
    </template>

    <template v-else>
      <template v-for="part in [{ title: 'Never light up', groups: avoided }, { title: 'Light up', groups: good ? [good] : [] }]" :key="part.title">
        <h3 v-if="part.groups.length" class="tab-label">{{ t(part.title) }}</h3>
        <div v-for="g in part.groups" :key="g.id" class="rule" :class="[g.id, { off: !ticks[g.id].value }]">
          <label>
            <input v-model="ticks[g.id].value" type="checkbox" />
            <span class="icon">{{ g.icon }}</span>
            <b>{{ t(g.title) }}</b>
            <span v-if="g.id === 'good' && g.rules.length > 1" class="any">{{ t("at least one of these") }}</span>
          </label>
          <ul>
            <li v-for="(r, i) in g.shown" :key="i">{{ ruleText(r) }}</li>
            <li v-if="g.more"><button type="button" class="link" @click="unfolded.push(g.id)">{{ t("…and {n} more", { n: g.more }) }}</button></li>
          </ul>
        </div>
      </template>
      <p v-if="!otherGame && ticked && !(good && ticks.good.value)" class="pane small">{{ t("Every waystone without these lines lights up.") }}</p>

      <div v-if="otherGame" class="notice warn" role="status">
        <b>⚠ {{ t("Your game is in {language}: this only works with the game in English for now.", { language: otherGame }) }}</b>
        <p>{{ t("LazyPoe2 isn't sure enough of the other languages' texts: a brick could light up.") }}</p>
      </div>
      <p v-else-if="!ticked" class="pane small">{{ t("Tick at least one of them to get a text.") }}</p>
      <div v-else-if="search.impossible" class="notice warn" role="status">
        <b>⚠ {{ t("No waystone can light up: your rules contradict each other.") }}</b>
        <p>{{ t("Your dangerous or brick limits refuse every value you marked good.") }}</p>
      </div>
      <template v-else>
        <div v-if="search.tooLong.length" class="notice warn">
          <b>⚠ {{ search.tooLong.length === 1 ? t("Too many rules for the game: 1 was left out.") : t("Too many rules for the game: {n} were left out.", { n: search.tooLong.length }) }}</b>
          <ul><li v-for="(r, i) in search.tooLong" :key="i"><span class="icon">{{ ICONS[r.group] }}</span>{{ ruleText(r) }}</li></ul>
        </div>
        <div v-if="search.unknown.length" class="notice warn">
          <b>⚠ {{ t("Not in the text: the game's search couldn't recognise them for certain.") }}</b>
          <ul><li v-for="(r, i) in search.unknown" :key="i"><span class="icon">{{ ICONS[r.group] }}</span>{{ ruleText(r) }}</li></ul>
        </div>
        <div v-if="effects.length" class="notice warn so"><p v-for="e in effects" :key="e">{{ e }}</p></div>
        <div v-if="search.refused.length" class="notice warn">
          <b>⚠ {{ t("These good values never light up: your own limits refuse them.") }}</b>
          <ul><li v-for="(r, i) in search.refused" :key="i"><span class="icon">{{ ICONS[r.group] }}</span>{{ ruleText(r) }}</li></ul>
        </div>
        <div v-if="search.confused.length" class="pane small">
          <template v-for="(c, i) in search.confused" :key="i">
            <p v-if="c.older" :title="c.with.map(otherLine).join('\n')">{{ t("“{rule}” also matches lines almost the same, from older patches ({n}).", { rule: ruleText(c.rule), n: c.with.length }) }}</p>
            <p v-else>{{ t("“{rule}” also matches: {lines}", { rule: ruleText(c.rule), lines: c.with.map(otherLine).join(" · ") }) }}</p>
          </template>
        </div>

        <template v-if="search.text">
          <div class="pane field">
            <div class="top"><b>{{ t("Text for the stash search") }}</b><span>{{ t("{n} / {limit} characters", { n: search.text.length, limit: SEARCH_LIMIT }) }}</span></div>
            <code>{{ search.text }}</code>
          </div>
          <div class="actions-row">
            <button type="button" class="primary" aria-live="polite" @click="copy">{{ copied ? `${t("Copied")} ✓` : t("Copy the text") }}</button>
            <button type="button" @click="changeRules">{{ t("Change my rules") }}</button>
          </div>
          <p v-if="failed" class="notice warn" role="alert">{{ t("The text couldn't be copied. Please try again.") }}</p>
          <div class="pane how">
            <p>{{ paste[0] }}<span class="keys"><kbd>{{ "Ctrl" }}</kbd> + <kbd>V</kbd></span>{{ paste[1] }}</p>
            <p class="small">{{ t("LazyPoe2 never types or clicks in the game.") }} {{ t("For the game in English.") }}</p>
            <p v-if="avoided.some((g) => ticks[g.id].value)" class="small">{{ t("An unidentified waystone can light up: its modifiers can't be read yet.") }}</p>
            <p v-if="search.tablets" class="small">{{ t("Your marks on tablets aren't used: this text is for waystones only.") }}</p>
          </div>
        </template>
      </template>
      <div v-if="otherGame || !search.text" class="actions-row"><button type="button" @click="changeRules">{{ t("Change my rules") }}</button></div>
    </template>
  </section>
</template>

<style scoped>
.stash-search { display: flex; flex-direction: column; gap: 0.35em; }
.stash-search > * { flex: none; margin-block: 0; }
.item-head h2 { margin: 0; font-size: calc(var(--u) * 1.3); }
.item-head p { margin: 0.1em 0 0; color: var(--text2); font-size: calc(var(--u) * 0.92); overflow-wrap: anywhere; }
p, ul { margin: 0; }
.rule { padding: 0.45em 0.8em 0.5em; border-radius: 7px; }
.rule label { display: flex; flex-wrap: wrap; align-items: center; gap: 0.2em 0.6em; cursor: pointer; }
.rule.brick { background: var(--bad-pane); }
.rule.danger { background: var(--danger-wash, var(--defence)); }
.rule.danger b { color: var(--warn); }
.rule.good { background: var(--wanted-wash, var(--implicit)); }
.rule.good b { color: var(--good); }
.rule.off { background: var(--pane); }
.rule.off :is(b, ul, .any) { color: var(--muted); }
.any { color: var(--text2); font-size: calc(var(--u) * 0.88); }
ul { list-style: none; padding: 0; overflow-wrap: anywhere; font-size: calc(var(--u) * 0.94); line-height: 1.35; }
.rule ul { padding-left: 2.1em; }
.icon { flex: none; width: 1.4em; text-align: center; }
.notice { padding: 0.5em 0.9em 0.55em; border-radius: 7px; }
.notice.warn { background: var(--warn-pane); color: var(--text); }
.notice b { color: var(--warn); }
.notice li { display: flex; gap: 0.3em; }
.notice.so { font-weight: 600; }
.small { color: var(--text2); font-size: calc(var(--u) * 0.9); }
.none { display: grid; gap: 0.35em; }
.field { padding: 0.55em 0.9em 0.75em; }
.top { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 0 1em; margin-bottom: 0.4em; }
.top span { color: var(--text2); }
code { display: block; padding: 0.5em 0.7em; border-radius: 6px; border: 1px solid var(--line2); background: var(--field-solid); color: var(--current-mods); font: 400 calc(var(--u) * 0.95) / 1.45 Consolas, monospace; overflow-wrap: anywhere; user-select: text; text-shadow: none; }
.actions-row { display: flex; flex-wrap: wrap; align-items: center; gap: 0.6em; padding: 0.35em 0.15em; }
.actions-row .primary { min-width: 8.6em; padding: 0.45em 1.4em; font-size: calc(var(--u) * 1.12); font-weight: 800; }
.how { display: grid; gap: 0.25em; padding: 0.55em 0.9em 0.65em; line-height: 1.5; }
.keys { white-space: nowrap; }
</style>
