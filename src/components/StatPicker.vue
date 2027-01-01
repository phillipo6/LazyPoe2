<script setup lang="ts">
// Finds a modifier among every stat of the trade site, and adds it to a group of the search.
import { computed, nextTick, ref, watch } from "vue";
import { t } from "../i18n";
import { tradeTexts } from "../i18n-game";
import { findStats, TRADE_DATA } from "../item/advanced-trade";

const PAGE = 20;
const emit = defineEmits<{ add: [id: string]; layout: [] }>();
const text = ref("");
const group = ref("");
const limit = ref(PAGE);
const shown = computed(tradeTexts);
const results = computed(() => findStats(text.value, group.value, limit.value, shown.value));
watch([text, group], () => (limit.value = PAGE));
watch(() => results.value.found.length, () => nextTick(() => emit("layout")));
function add(id: string) {
  emit("add", id);
  text.value = "";
}
</script>

<template>
  <div class="picker">
    <div class="line">
      <input
        type="search" :value="text" :placeholder="t('Add a modifier: fire resistance, empty prefix…')" :aria-label="t('Add a modifier')"
        @input="text = ($event.target as HTMLInputElement).value"
      />
      <select :value="group" :aria-label="t('Kind of modifier')" @change="group = ($event.target as HTMLSelectElement).value">
        <option value="">{{ t("Every kind") }}</option>
        <option v-for="g in TRADE_DATA.statGroups" :key="g.id" :value="g.label">{{ t(g.label) }}</option>
      </select>
    </div>
    <ul v-if="results.total" class="found">
      <li v-for="s in results.found" :key="s.id + s.text">
        <button type="button" class="stat" @click="add(s.id)"><span class="kind">{{ t(s.group) }}</span><span class="stat-text">{{ shown?.text(s.text) ?? s.text }}</span></button>
      </li>
      <li v-if="results.total > results.found.length">
        <button type="button" class="more" @click="limit += PAGE * 3">{{ t("Show more ({shown} of {total})", { shown: results.found.length, total: results.total }) }}</button>
      </li>
    </ul>
    <p v-else-if="text.trim()" class="none">{{ t("No modifier of the trade site has these words.") }}</p>
  </div>
</template>

<style scoped>
.picker { margin-top: 0.25em; }
.line { display: flex; gap: 0.25em; }
.line input { flex: 1; min-width: 0; }
select { max-width: 9em; }
.found { list-style: none; margin: 0.2em 0 0; padding: 0.2em; max-height: 15em; overflow-y: auto; background: var(--field); border: 1px solid var(--line2); border-radius: 0.5em; }
.stat { display: flex; align-items: baseline; gap: 0.5em; width: 100%; padding: 0.15em 0.5em; background: transparent; border-radius: 0.35em; text-align: left; font-weight: 400; }
.stat:focus-visible { outline-offset: -2px; }
.stat-text { white-space: pre-line; overflow-wrap: anywhere; min-width: 0; }
.kind { flex: none; width: 5.6em; color: var(--accent); font-size: 0.9em; }
.more { width: 100%; }
.none { margin: 0.2em 0 0; color: var(--muted); font-size: calc(var(--u) * 0.88); }
</style>
