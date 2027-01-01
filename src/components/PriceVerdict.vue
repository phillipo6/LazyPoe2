<script setup lang="ts">
// The simple view's answer: the price to start from, the prices it comes from and what the listings look
// like; or why there is no such price. Made from the listings already here (suggested-price.ts).
import { computed } from "vue";
import { t } from "../i18n";
import { currencyIcon, currencyName } from "../item/listing";
import { askingPrice, BROAD_NOTE, LOOKS, NO_PRICE, type Ask } from "../item/suggested-price";
import { shownAmount, type Listing } from "../item/trade-listing";

const props = defineProps<{
  /** The listings of the search, by price; undefined: there are none to show yet. */
  listings?: Listing[];
  total: number;
  league: string;
  /** Its name or its tier says what the item is: see askingPrice. */
  known: boolean;
  searching: boolean;
  /** Listed by a modifier, not by price: the cheapest ones aren't known. */
  sorted: boolean;
  /** The ticks changed since. */
  stale: boolean;
}>();

const found = computed(() => (props.listings?.length && !props.sorted ? askingPrice(props.listings, props.total, props.league, props.known) : undefined));
const missing = computed(() => (found.value?.why ? NO_PRICE[found.value.why] : undefined));
const inWords = (a: Ask) => `${shownAmount(a.amount).toLocaleString()} ${currencyName(a.currency)}`;
/** "4 to 7 Divine", "40 Exalted to 2 Divine", or the one price they all ask. */
const range = computed(() => {
  const { low, high } = found.value ?? {};
  if (!low || !high) return "";
  if (low.currency !== high.currency) return t("{low} to {high}", { low: inWords(low), high: inWords(high) });
  return low.amount === high.amount ? inWords(low) : t("{low} to {high}", { low: shownAmount(low.amount).toLocaleString(), high: inWords(high) });
});
/** Every listing found is among those read. */
const all = computed(() => !!found.value && props.total <= found.value.read);
</script>

<template>
  <section class="pane verdict" aria-live="polite">
    <template v-if="searching">
      <span class="label">{{ t("Suggested price") }}</span>
      <p class="big calm">{{ t("Searching…") }}</p>
      <p>{{ t("Asking the trade site for similar items.") }}</p>
    </template>
    <template v-else-if="found">
      <div class="top">
        <div class="what">
          <span class="label">{{ t("Suggested price") }}</span>
          <p v-if="found.price" class="big price"><img v-if="currencyIcon(found.price.currency)" :src="currencyIcon(found.price.currency)" alt="" /><b>{{ shownAmount(found.price.amount).toLocaleString() }}</b> {{ currencyName(found.price.currency) }}</p>
          <p v-else class="big none">{{ t(missing![0]) }}</p>
        </div>
        <div class="look" :class="found.look">
          <b v-if="!(found.why && found.look === 'few')">{{ t(LOOKS[found.look]) }}</b>
          <small>{{ t("{n} for sale", { n: total.toLocaleString() }) }}</small>
        </div>
      </div>
      <p v-if="missing" class="why">{{ t(missing[1]) }}</p>
      <p v-else-if="found.look === 'broad'" class="why">{{ t(BROAD_NOTE, { n: total.toLocaleString() }) }}</p>
      <p v-if="range" class="range">{{ all ? t("The {n} for sale ask", { n: found.read }) : t("The {n} cheapest ask", { n: found.read }) }} <b>{{ range }}</b>{{ range.endsWith(".") ? "" : "." }}</p>
      <p v-if="found.sellers < found.read" class="ask">{{ t("From {n} sellers: each one counts once in the price.", { n: found.sellers }) }}</p>
      <p v-if="found.unrated" class="ask">{{ t("{n} left out: the rate of their currency isn't known.", { n: found.unrated }) }}</p>
      <p class="ask">{{ t("Asking prices, not sales: it may sell for less.") }}</p>
      <p v-if="stale" class="stale">{{ t("The ticks changed: press Search prices for a new price.") }}</p>
    </template>
    <template v-else>
      <span class="label">{{ t("Suggested price") }}</span>
      <p class="big none">{{ sorted ? t("Not sorted by price") : total ? t("No usable price") : t("Nothing like it for sale") }}</p>
      <slot />
      <p v-if="stale" class="stale">{{ t("The ticks changed: press Search prices for a new price.") }}</p>
    </template>
  </section>
</template>

<style scoped>
/* As tall while it searches as with a price: the rows under it don't move when the price comes. */
.verdict { box-sizing: border-box; min-height: calc(var(--u) * 8.6); padding: 0.75em 0.95em 0.7em; line-height: 1.35; }
.verdict p { margin: 0; }
.verdict :slotted(p) { margin: 0; }
.verdict :slotted(p + p) { margin-top: 0.2em; }
.top { display: flex; align-items: flex-start; justify-content: space-between; gap: 1em; }
.what { flex: 0 1 auto; min-width: 0; }
.label { color: var(--text2); font-size: calc(var(--u) * 0.93); }
.verdict .big { margin: 0.02em 0 0.1em; font-size: calc(var(--u) * 1.55); font-weight: 800; line-height: 1.15; }
/* A narrow overlay: the words at the right wrap first. */
.what:has(.price) { flex-shrink: 0; max-width: 78%; }
.big.price { color: var(--accent); font-size: calc(var(--u) * 1.75); }
.big b { font-size: calc(var(--u) * 2.7); font-weight: 800; }
.big img { width: 1.5em; height: 1.5em; margin-right: 0.35em; vertical-align: -0.3em; }
.big.calm { color: var(--text2); }
.big.none { color: var(--warn); }
.look { display: flex; flex: 0 1 auto; flex-direction: column; padding-top: 0.25em; text-align: right; }
.look b { color: var(--warn); font-size: calc(var(--u) * 1.05); line-height: 1.2; }
.look.many b { color: var(--good); }
.look.some b { color: var(--text); }
.look small { color: var(--text2); font-size: calc(var(--u) * 0.9); white-space: nowrap; }
.range { font-size: calc(var(--u) * 1.03); }
.verdict .ask { margin-top: 0.15em; color: var(--text2); font-size: calc(var(--u) * 0.9); }
.verdict .stale { margin-top: 0.2em; color: var(--warn); font-weight: 600; }
</style>
