<script setup lang="ts">
// Said above listings that aren't sorted by price: by what they are, and that the first ones aren't
// the cheapest; one click goes back to the price order.
import { computed } from "vue";
import { t } from "../i18n";
import { tradeTexts } from "../i18n-game";
import { PROPERTY_SORT_NAMES, type ListingSort } from "../item/listing-sort";
import { SORTS, statText } from "../item/advanced-trade";

const props = defineProps<{ sort: NonNullable<ListingSort>; busy?: boolean }>();
const emit = defineEmits<{ price: [] }>();

/** What the listings are sorted by, in words. */
const name = computed(() => {
  const { key } = props.sort;
  if (key.startsWith("stat.")) {
    const id = key.slice(5), text = statText(id);
    return text === id ? t("a modifier") : (tradeTexts()?.text(text) ?? text).split("\n")[0]!;
  }
  const known = PROPERTY_SORT_NAMES[key] ?? SORTS.find((s) => s.key === key)?.name;
  return known ? t(known) : key;
});
</script>

<template>
  <div class="note-warn listing-sort" role="status">
    <p>{{ t(sort.dir === "desc" ? "Sorted by {stat}, highest first: not by price, so the first listings are not the cheapest." : "Sorted by {stat}, lowest first: not by price, so the first listings are not the cheapest.", { stat: name }) }}</p>
    <button type="button" class="small sort-price" :disabled="busy" :title="t('Lists them by price again, cheapest first. Searches the trade site again, unless that order was answered in the last 2 minutes.')" @click="emit('price')">{{ t("Back to price order") }}</button>
  </div>
</template>

<style scoped>
.listing-sort { display: flex; flex-wrap: wrap; align-items: center; gap: 0.3em 0.6em; margin: 0; padding: 0.3em 0.9em; font-size: calc(var(--u) * 0.9); line-height: 1.25; }
.listing-sort p { flex: 1 1 16em; min-width: 0; margin: 0; }
.listing-sort button { flex: none; }
</style>
