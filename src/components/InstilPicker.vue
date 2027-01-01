<script setup lang="ts">
// Advanced Crafting, instilling an amulet: the passive skill, found by its name, by its effect or by
// the emotions placed. Choosing one only selects it: the button under it adds the step.
import { computed, ref, watch } from "vue";
import { modData } from "../mod-data";
import { readiness } from "../item/local-data";
import { language, t } from "../i18n";
import { gameName, itemModText } from "../i18n-game";
import { iconByName } from "../item/currency";
import {
  emotionMaterials, INSTIL_PASSIVES, instilledLimit, instilledOn, INSTILLING_EMOTIONS, INSTILLING_SOURCE, otherOrders, passiveName, searchPassives, withEmotions,
  type InstilPassive,
} from "../item/instilling";
import { INSTIL_REPLACES } from "../item/craft-simulation";
import type { ParsedItem } from "../item/parser";

const props = defineProps<{
  item: ParsedItem;
  /** The replacement is already explained beside the item. */
  told?: boolean;
  /** Prices are shown. */
  priced?: boolean;
  priceOf: (name: string) => string;
  /** What several materials cost together, "" when a price is missing. */
  costOf: (materials: { name: string; count: number }[]) => string;
}>();
const emit = defineEmits<{ pick: [passive: InstilPassive]; layout: [] }>();

const PAGE = 20;
const query = ref("");
const placed = ref<string[]>([]);
const selected = ref<number | null>(null);
const shown = ref(PAGE);
/** The item's language, like its other lines. */
const lang = computed(() => (props.item.language && props.item.language !== "en" ? props.item.language : language.value));
const nameOf = (p: InstilPassive) => passiveName(p, lang.value);
const effectOf = (effect: string) => itemModText(effect, props.item.language);
/** Homonyms: each one says its effect, and the item only their name. */
const on = computed(() => instilledOn(props.item));
const alreadyOn = (p: InstilPassive) => on.value.some((x) => x.passives.length === 1 && x.passives[0]!.skill === p.skill);
const limit = computed(() => instilledLimit(props.item));

const exact = computed(() => withEmotions(placed.value));
const reordered = computed(() => otherOrders(placed.value));
/** A passive is found by its name in any language: the one typed is read first. */
const found = computed(() => readiness(query.value) && searchPassives(placed.value.length === 3 ? [...exact.value, ...reordered.value] : exact.value, query.value, effectOf));
const matches = (p: InstilPassive) => placed.value.every((name, i) => p.emotions[i] === name);

function place(name: string) {
  if (placed.value.length < 3) placed.value = [...placed.value, name];
}
const take = (index: number) => { placed.value = placed.value.filter((_, i) => i !== index); };
const select = (p: InstilPassive) => { selected.value = selected.value === p.skill ? null : p.skill; };
watch([query, placed], () => { shown.value = PAGE; selected.value = null; });
watch(() => props.item, () => { selected.value = null; });
watch([query, placed, selected, shown], () => emit("layout"), { flush: "post" });
const icon = (name: string) => (modData.icons[name] ? iconByName(name) : undefined);
</script>

<template>
  <div class="instil">
    <div v-if="on.length" class="now">
      <h4>{{ t("Instilled now") }}</h4>
      <div v-for="x in on" :key="x.index">
        <p v-if="!x.passives.length"><strong>{{ x.name }}</strong> <span class="hint">{{ t("Not in LazyPoe2's data: its effect and its emotions aren't known.") }}</span></p>
        <p v-for="p in x.passives" :key="p.skill"><strong>{{ nameOf(p) }}</strong> <span class="hint">{{ effectOf(p.effect).split("\n").join(" / ") }} · {{ p.emotions.map(gameName).join(" → ") }}</span></p>
        <p v-if="x.passives.length > 1" class="hint">{{ t("Several passive skills have this name: the item doesn't say which one it has.") }}</p>
      </div>
      <p v-if="on.length >= limit && !told" class="warn">{{ t(INSTIL_REPLACES) }}</p>
    </div>

    <h4>{{ t("Which passive skill is instilled?") }}</h4>
    <input v-model="query" type="search" :placeholder="t('Search a passive skill, by name or effect…')" :aria-label="t('Search a passive skill, by name or effect…')" />
    <p class="hint">{{ t("Or place the emotions, in order, to see what they give: the order matters.") }}</p>
    <div class="slots">
      <button v-for="n in 3" :key="n" type="button" class="slot" :disabled="!placed[n - 1]" :title="placed[n - 1] ? t('Click to take it out') : undefined" @click="take(n - 1)">
        <span class="hint">{{ n }}.</span>
        <template v-if="placed[n - 1]"><img v-if="icon(placed[n - 1]!)" :src="icon(placed[n - 1]!)" alt="" />{{ gameName(placed[n - 1]!) }} <span aria-hidden="true">✕</span></template>
        <span v-else class="hint">{{ t("empty") }}</span>
      </button>
    </div>
    <div v-if="placed.length < 3" class="emotions">
      <button v-for="name in INSTILLING_EMOTIONS" :key="name" type="button" class="emotion" @click="place(name)">
        <img v-if="icon(name)" :src="icon(name)" alt="" loading="lazy" />{{ gameName(name) }}<span v-if="priced" class="price">{{ priceOf(name) }}</span>
      </button>
    </div>

    <p v-if="placed.length === 3 && !exact.length" class="warn">{{ reordered.length ? t("No passive skill takes these three emotions in this order. In another order, they give:") : t("No passive skill takes these three emotions, in any order.") }}</p>
    <p class="hint" role="status">{{ t("{n} passive skills of {total}", { n: found.length, total: INSTIL_PASSIVES.length }) }}</p>
    <ul>
      <li v-for="p in found.slice(0, shown)" :key="p.skill" :class="{ picked: selected === p.skill }">
        <button type="button" class="passive" :aria-expanded="selected === p.skill" @click="select(p)">
          <span class="head">
            <strong>{{ nameOf(p) }}</strong>
            <span v-if="p.only" class="badge">{{ t("Not on the passive tree") }}</span>
            <span v-if="alreadyOn(p)" class="badge">{{ t("Already on the item") }}</span>
            <span v-if="!matches(p)" class="badge">{{ t("Other order") }}</span>
            <span v-if="priced" class="price">{{ costOf(emotionMaterials(p)) || t("price unknown") }}</span>
          </span>
          <span v-for="(line, i) in effectOf(p.effect).split('\n')" :key="i" class="effect">{{ line }}</span>
          <span class="recipe">
            <span v-for="(name, i) in p.emotions" :key="i" class="step"><template v-if="i">→ </template><img v-if="icon(name)" :src="icon(name)" alt="" loading="lazy" />{{ gameName(name) }}<span v-if="priced && selected === p.skill" class="price">{{ priceOf(name) || t("no price") }}</span></span>
          </span>
        </button>
        <button v-if="selected === p.skill && !alreadyOn(p)" type="button" class="apply" @click="emit('pick', p)">{{ t("Add this step") }}</button>
      </li>
    </ul>
    <button v-if="found.length > shown" type="button" class="more" @click="shown += PAGE">{{ t("Show {n} more", { n: Math.min(PAGE, found.length - shown) }) }}</button>
    <p class="hint">{{ t("Recipes: GGG's own passive tree data {version}, of {date}. The game's text sets no condition on the amulet's rarity.", { version: INSTILLING_SOURCE.version, date: INSTILLING_SOURCE.date }) }}</p>
  </div>
</template>

<style scoped>
h4 { margin: 0.6em 0 0.25em; }
p { margin: 0.25em 0; font-size: calc(var(--u) * 0.93); line-height: 1.32; }
ul { list-style: none; margin: 0; padding: 0; }
.hint { color: var(--muted); font-size: calc(var(--u) * 0.88); font-weight: 400; }
.warn { color: var(--warn); }
.price { color: var(--accent); font-weight: 600; white-space: nowrap; }
input { width: 100%; }
img { width: 1.4em; height: 1.4em; object-fit: contain; flex: none; vertical-align: middle; }
.slots { display: grid; grid-template-columns: repeat(auto-fit, minmax(11em, 1fr)); gap: 0.25em; }
.slot { display: flex; align-items: center; gap: 0.35em; min-height: 2.2em; text-align: left; font-size: calc(var(--u) * 0.9); }
.slot:disabled { background: var(--field); outline: 1px dashed var(--line2); outline-offset: -1px; }
.emotions { display: flex; flex-wrap: wrap; gap: 0.25em; margin-top: 0.3em; }
.emotion { display: inline-flex; align-items: center; gap: 0.3em; padding: 0.15em 0.6em; font-size: calc(var(--u) * 0.86); font-weight: 400; }
li { margin-top: 0.2em; }
.passive { display: block; width: 100%; padding: 0.35em 0.75em; border-radius: 5px; background: var(--pane); text-align: left; font-weight: 400; line-height: 1.3; overflow-wrap: anywhere; }
.picked .passive { background: var(--prefix-lit); box-shadow: inset 0 0 0 2px var(--sel); }
.picked .passive :is(.effect, .recipe) { color: var(--text); }
.head { display: flex; flex-wrap: wrap; align-items: baseline; gap: 0 0.5em; }
.head strong { color: var(--text); }
.head .price { margin-left: auto; }
.effect { display: block; color: var(--can-roll); }
.recipe { display: flex; flex-wrap: wrap; gap: 0 0.4em; color: var(--muted); font-size: 0.93em; }
.step { white-space: nowrap; }
.step .price { margin-left: 0.3em; }
.apply { margin: 0.25em 0 0.35em; }
.more { margin-top: 0.3em; background: var(--btn); }
</style>
