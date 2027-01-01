<script setup lang="ts">
import AppIcon from "./AppIcon.vue";
// Currency, essences, fragments, soul cores, runes…: items traded by name.
// Alt + V: poe.ninja's price (one, the stack), its last 7 days and its volume,
// and the currency that pays the most or costs the least.
// Alt + F (sellers): also the trade site's exchange offers, cheapest first, as the price check.
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from "vue";
import { invoke } from "@tauri-apps/api/core";
import { openUrl } from "@tauri-apps/plugin-opener";
import type { ParsedItem } from "../item/parser";
import { exchangeOffers, exchangeQuery, exchangeRates, exchangeUrl, sortOffers, type Offer } from "../item/market";
import ExchangeOffers from "./ExchangeOffers.vue";
import PriceViewSwitch from "./PriceViewSwitch.vue";
import type { PriceView } from "../settings";
import NinjaPrice from "./NinjaPrice.vue";
import PairRates from "./PairRates.vue";
import { errorText } from "../item/listing";
import TradeError from "./TradeError.vue";
import { isOwnAccount } from "../item/trade-listing";
import { LEAGUE_UNKNOWN } from "../league";
import { priceLabel, prices, pricesOf } from "../prices";
import { modData } from "../mod-data";
import type { TradeOptions } from "../item/trade";
import { t } from "../i18n";

const props = defineProps<{
  item: ParsedItem;
  name: string;
  units?: string[];
  league: string;
  /** Show the exchange's sellers (Alt + F, or the magnifier). */
  sellers: boolean;
  options?: Partial<TradeOptions>;
  /** The price check's simple view: poe.ninja's price, and the sellers only when asked for. */
  simple?: boolean;
}>();
const emit = defineEmits<{ layout: [];
  /** Simple or Full chosen. */
  view: [view: PriceView];
  /** Advanced Trading, on its bulk exchange. */
  advanced: [] }>();
const layout = () => nextTick(() => emit("layout"));

const units = computed(() => (props.units?.length ? props.units : ["exalted", "divine"]));
const one = computed(() => (pricesOf(props.league) ? priceLabel(props.name, units.value) : ""));
const exchange = computed(() => props.league && exchangeUrl(props.name, modData, props.league, props.options?.saleType));

// --- Sellers (the trade site's exchange) -------------------------------------------------------
/** As answered: sorted below, again when prices arrive after them. */
const received = ref<{ list: Offer[]; league: string } | null>(null);
const offers = computed(() => received.value && sortOffers(received.value.list, exchangeRates(prices.snapshot, received.value.league, modData)).slice(0, props.options?.listings === 20 ? 20 : 10));
const total = ref(0);
const loading = ref(false);
const error = ref("");
let sellerGeneration = 0;
onUnmounted(() => { sellerGeneration++; });
async function loadSellers() {
  const mine = ++sellerGeneration;
  const id = modData.exchange?.[props.name];
  if (!id) return;
  // Searched once the league is known (watched below).
  if (!props.league) {
    error.value = t(LEAGUE_UNKNOWN);
    return layout();
  }
  loading.value = true;
  error.value = "";
  const league = props.league;
  try {
    const answer = await invoke<{ total?: number; result?: Record<string, unknown> }>("trade_exchange", {
      league,
      query: exchangeQuery(id, props.options?.saleType),
    });
    if (mine !== sellerGeneration) return;
    total.value = answer.total ?? 0;
    received.value = { list: exchangeOffers(answer).filter((o) => !isOwnAccount(o.account, props.options?.account)), league };
  } catch (e) {
    if (mine !== sellerGeneration) return;
    error.value = errorText(e);
  } finally {
    if (mine !== sellerGeneration) return;
    loading.value = false;
    layout();
  }
}

// Sellers asked for: searched once per item (one request). Not by the simple view, nor by leaving it: a button
// asks for them. Each source on its own: another setting saved changes none of them, and searches nothing.
watch(
  [() => props.sellers, () => props.name, () => props.league, () => props.item, () => props.options?.saleType] as const,
  ([sellers]) => {
    sellerGeneration++;
    loading.value = false;
    received.value = null;
    total.value = 0;
    error.value = "";
    if (sellers && !props.simple) loadSellers();
    layout();
  },
  { immediate: true },
);
onMounted(layout);
</script>

<template>
  <section class="market">
    <header class="item-head">
      <h2>{{ item.name ?? item.baseLabel ?? item.baseType }}</h2>
      <p class="meta">
        {{ item.itemClassLabel ?? item.itemClass }}<span v-if="item.stackSize"> · {{ t("Stack of {n}", { n: item.stackSize }) }}</span>
      </p>
    </header>
    <PriceViewSwitch v-if="sellers" :simple="!!simple" @view="(v) => emit('view', v)" />

    <NinjaPrice :simple="simple" :name="name" :units="units" :league="league" :stack="item.stackSize" @layout="layout" />

    <PairRates v-if="one && !simple" :name="name" :stack="item.stackSize" @layout="layout" />

    <section v-if="sellers && (error || loading || offers)" class="prices">
      <TradeError v-if="error" :key="error" :error="error" @site="exchange && openUrl(exchange)" />
      <p v-if="loading" class="total">{{ t("Searching…") }}</p>
      <template v-else-if="offers">
        <p class="total">{{ t("{n} sellers on the exchange", { n: total.toLocaleString() }) }}</p>
        <ExchangeOffers v-if="offers.length" :offers="simple ? offers.slice(0, 4) : offers" @layout="layout" @error="(text) => (error = text)" />
      </template>
    </section>

    <div class="actions">
      <button v-if="sellers && !offers && !loading && (!simple || !one)" :title="t('One search on the trade site\'s exchange.')" @click="loadSellers">{{ t("Show the sellers") }}</button>
      <button v-if="!simple && sellers && offers && !loading" @click="loadSellers">{{ t("Search again") }}</button>
      <button v-if="!simple" :title="t('Every option of the bulk exchange')" @click="emit('advanced')">{{ t("Advanced Trading") }}</button>
      <button v-if="exchange" :class="{ primary: simple }" @click="openUrl(exchange)">{{ t("Exchange on the trade site") }} <AppIcon name="external-link" /></button>
    </div>
  </section>
</template>

<style scoped>
.market { display: flex; flex-direction: column; gap: 0.25em; }
.item-head { margin: 0; }
h2 { font-size: calc(var(--u) * 1.3); }
p { margin: 0; }
.meta { color: var(--text); font-size: calc(var(--u) * 0.87); }
.actions { display: flex; flex-wrap: wrap; gap: 0.25em; }
.actions button { padding: 0.5em 0.9em; }
.actions .primary { flex: 1; font-size: calc(var(--u) * 1.03); }
.prices { display: flex; flex-direction: column; gap: 0.2em; }
.prices .total { padding: 0.2em 0.9em 0; font-weight: 700; font-size: calc(var(--u) * 0.97); }
</style>
