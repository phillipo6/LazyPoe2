<script setup lang="ts">
// One side of the bulk exchange: what I want, or what I have, picked among the site's exchange items.
import { computed, nextTick, ref, watch } from "vue";
import { t } from "../i18n";
import { tradeTexts } from "../i18n-game";
import { exchangeIcon, exchangeName, TRADE_DATA } from "../item/advanced-trade";

const props = defineProps<{ title: string; chosen: string[] }>();
const emit = defineEmits<{ change: [ids: string[]]; layout: [] }>();
const text = ref("");
const group = ref("");
const shown = computed(tradeTexts);
const label = (name: string) => shown.value?.text(name) ?? name;
/** What is typed among every item, or a whole category of the site. */
const found = computed(() => {
  const words = text.value.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length && !group.value) return [];
  return TRADE_DATA.exchange
    .filter((g) => !group.value || g.id === group.value)
    .flatMap((g) => g.entries)
    .filter(([, name]) => words.every((w) => `${name} ${label(name)}`.toLowerCase().includes(w)));
});
const toggle = (id: string) => emit("change", props.chosen.includes(id) ? props.chosen.filter((x) => x !== id) : [...props.chosen, id]);
watch([() => found.value.length, () => props.chosen.length], () => nextTick(() => emit("layout")));
</script>

<template>
  <section class="side">
    <h3>{{ title }}</h3>
    <p v-if="!chosen.length" class="none">{{ t("Nothing chosen yet.") }}</p>
    <div v-else class="chosen">
      <button v-for="id in chosen" :key="id" type="button" class="chip" :title="t('Remove')" @click="toggle(id)">
        <img v-if="exchangeIcon(id)" :src="exchangeIcon(id)" alt="" />{{ label(exchangeName(id)) }} <span aria-hidden="true">✕</span>
      </button>
    </div>
    <div class="line">
      <input type="search" :value="text" :placeholder="t('Find an item by name')" :aria-label="t('Find an item by name')" @input="text = ($event.target as HTMLInputElement).value" />
      <select :value="group" :aria-label="t('Category')" @change="group = ($event.target as HTMLSelectElement).value">
        <option value="">{{ t("Every category") }}</option>
        <option v-for="g in TRADE_DATA.exchange" :key="g.id" :value="g.id">{{ t(g.label) }}</option>
      </select>
    </div>
    <div v-if="found.length" class="found">
      <button v-for="[id, name] in found" :key="id" type="button" class="pick" :class="{ on: chosen.includes(id) }" :aria-pressed="chosen.includes(id)" @click="toggle(id)">
        <img v-if="exchangeIcon(id)" :src="exchangeIcon(id)" alt="" loading="lazy" /><span>{{ label(name) }}</span>
      </button>
    </div>
    <p v-else-if="text.trim()" class="none">{{ t("No exchange item has these words.") }}</p>
  </section>
</template>

<style scoped>
h3 { margin: 0 0 0.25em; }
.side + .side { margin-top: 0.8em; }
.line { display: flex; gap: 0.25em; margin-top: 0.25em; }
.line input { flex: 1; min-width: 0; }
select { max-width: 10em; }
.chosen { display: flex; flex-wrap: wrap; gap: 0.25em; }
.chip { background: var(--prefix-lit); box-shadow: inset 0 0 0 1.5px var(--sel); }
.chip, .pick { display: flex; align-items: center; gap: 0.35em; font-size: calc(var(--u) * 0.88); }
.found { display: grid; grid-template-columns: repeat(auto-fill, minmax(12em, 1fr)); gap: 0.15em; margin-top: 0.25em; max-height: 14em; overflow-y: auto; background: var(--field); border: 1px solid var(--line2); border-radius: 0.5em; padding: 0.25em; }
.pick { padding: 0.12em 0.45em; background: transparent; text-align: left; font-weight: 400; }
.pick.on, .pick.on:hover:not(:disabled) { background: var(--prefix-lit); color: var(--text); }
.pick:focus-visible { outline-offset: -2px; }
.pick.on::after { content: "✓"; margin-left: auto; }
img { width: 1.4em; height: 1.4em; object-fit: contain; vertical-align: middle; flex: none; }
.none { margin: 0.2em 0 0; color: var(--muted); font-size: calc(var(--u) * 0.87); }
</style>
