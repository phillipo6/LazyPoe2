<script setup lang="ts">
// poe.ninja's price of one item, by name: one, the stack, the last 7 days and the volume, or that it
// has none. Shown for currency and other stackables, and for the gems poe.ninja follows. Nothing is
// sent for it: these are the prices the app already has.
import { computed, nextTick, watch } from "vue";
import { openUrl } from "@tauri-apps/plugin-opener";
import AppIcon from "./AppIcon.vue";
import { CATEGORY_NAMES, formatPrice, ninjaUrl, priceLabel, prices, pricesOf, unitPrice, valueLabel } from "../prices";
import { currencyIcon, currencyName, elapsed } from "../item/listing";
import { LEAGUE_UNKNOWN } from "../league";
import { t } from "../i18n";

const props = defineProps<{ name: string; units?: string[]; league: string; stack?: number;
  /** The price check's simple view: one price in large, the stack and the last 7 days. */
  simple?: boolean }>();
const emit = defineEmits<{ layout: [] }>();

/** This item's page on poe.ninja, in the prices' league. */
const ninjaPage = computed(() => ninjaUrl(props.name));
const units = computed(() => (props.units?.length ? props.units : ["exalted", "divine"]));
/** The prices kept can be another league's (prices off, or the league just changed): then none. */
const snapshot = computed(() => pricesOf(props.league));
const one = computed(() => (snapshot.value ? priceLabel(props.name, units.value) : ""));
/** The categories that didn't arrive: the item may be in one of them. */
const missing = computed(() => (snapshot.value ? (snapshot.value.missing ?? []) : prices.failed).map((c) => t(CATEGORY_NAMES[c] ?? c)).join(", "));
const total = computed(() => (props.stack && props.stack > 1 ? priceLabel(props.name, units.value, props.stack) : ""));
/** In the unit it reads best in, of those chosen. */
const best = computed(() => (snapshot.value ? unitPrice(props.name, units.value) : undefined));
const stackBest = computed(() => (snapshot.value && total.value ? unitPrice(props.name, units.value, props.stack) : undefined));
const trend = computed(() => snapshot.value?.trends?.[props.name]);
/** The line: one point a day, from the first day with data. */
const sparkline = computed(() => {
  const days = trend.value?.days ?? [];
  const points = days.map((v, i) => ({ i, v })).filter((p): p is { i: number; v: number } => p.v !== null);
  if (points.length < 2) return "";
  const lo = Math.min(...points.map((p) => p.v));
  const hi = Math.max(...points.map((p) => p.v));
  const span = hi - lo || 1;
  const x = (i: number) => (i / Math.max(days.length - 1, 1)) * 60;
  const y = (v: number) => 18 - ((v - lo) / span) * 16;
  return points.map((p, k) => `${k ? "L" : "M"}${x(p.i).toFixed(1)} ${y(p.v).toFixed(1)}`).join(" ");
});
const change = computed(() => {
  const c = trend.value?.change;
  return c === undefined ? "" : `${c > 0 ? "+" : ""}${Math.round(c)}%`;
});
const volume = computed(() => (trend.value?.volume ? valueLabel(trend.value.volume, units.value) : ""));
watch([one, total, sparkline], () => nextTick(() => emit("layout")));
</script>

<template>
  <div v-if="simple && best" class="pane quote large">
    <div class="top">
      <div>
        <span class="label">{{ t("Price of one") }}</span>
        <p class="big"><img v-if="currencyIcon(best.unit)" :src="currencyIcon(best.unit)" alt="" /><b>{{ formatPrice(best.amount) }}</b> {{ currencyName(best.unit) }}</p>
      </div>
      <div v-if="trend" class="week" :class="{ down: trend.change < 0 }">
        <p><svg v-if="sparkline" viewBox="0 0 60 20" width="90" height="30" aria-hidden="true"><path :d="sparkline" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" /></svg><b>{{ change }}</b></p>
        <small>{{ t("Last 7 days") }}</small>
      </div>
    </div>
    <p v-if="stackBest" class="stack">{{ t("The stack ({n})", { n: stack ?? 0 }) }}: <b>{{ formatPrice(stackBest.amount) }} {{ currencyName(stackBest.unit) }}</b></p>
    <p class="note">{{ t("poe.ninja price, updated {age} ago. The game's exchange can differ.", { age: elapsed(Date.now() - snapshot!.fetchedAt) }) }}</p>
  </div>
  <div v-else-if="one" class="pane quote">
    <p class="price">
      <span class="label">{{ t("Price") }}</span> <b>{{ one }}</b>
    </p>
    <p v-if="total" class="price">
      <span class="label">{{ t("The stack ({n})", { n: stack ?? 0 }) }}</span> <b>{{ total }}</b>
    </p>
    <p v-if="trend" class="price trend">
      <span class="label">{{ t("Last 7 days") }}</span>
      <svg v-if="sparkline" viewBox="0 0 60 20" width="60" height="20" aria-hidden="true">
        <path :d="sparkline" fill="none" :stroke="trend.change < 0 ? 'var(--bad)' : 'var(--good)'" stroke-width="1.6" stroke-linejoin="round" />
      </svg>
      <b :class="{ down: trend.change < 0 }">{{ change }}</b>
    </p>
    <p v-if="volume" class="price">
      <span class="label">{{ t("Volume an hour") }}</span> <span class="volume">{{ volume }}</span>
    </p>
    <p class="source">
      <a v-if="ninjaPage" :href="ninjaPage" :title="t('Open this item on poe.ninja')" @click.prevent="openUrl(ninjaPage)"
        >{{ t("Price on poe.ninja ({league})", { league }) }} <AppIcon name="external-link" /></a
      >
      <template v-else>{{ t("Price on poe.ninja ({league})", { league }) }}</template>
    </p>
  </div>
  <p v-else class="pane source">
    {{ prices.error && !prices.failed.length ? t(prices.error) : t(league ? "No poe.ninja price for this item yet." : LEAGUE_UNKNOWN) }}
    <template v-if="missing">{{ t("Missing for now: {list}. Items of these categories show no price. LazyPoe2 asks for them again later.", { list: missing }) }}</template>
  </p>
</template>

<style scoped>
p { margin: 0; }
.quote { padding-block: 0.5em; }
.price { display: flex; align-items: center; gap: 0.5em; padding: 0.12em 0; }
.price .label { color: var(--text2); min-width: 8em; }
.price b { color: var(--accent); font-size: calc(var(--u) * 1.15); font-weight: 800; }
.price.trend b { color: var(--good); }
.price.trend b.down { color: var(--bad); }
.large { padding: 0.75em 0.95em 0.7em; line-height: 1.35; }
.large .top { display: flex; align-items: flex-start; justify-content: space-between; gap: 1em; }
.large .label, .large .note, .week small { color: var(--text2); font-size: calc(var(--u) * 0.93); }
.large .big { margin: 0.02em 0 0.1em; color: var(--accent); font-size: calc(var(--u) * 1.75); font-weight: 800; line-height: 1.15; }
.large .big b { font-size: calc(var(--u) * 2.7); font-weight: 800; }
.large .big img { width: 1.5em; height: 1.5em; margin-right: 0.35em; vertical-align: -0.3em; }
.large .stack { font-size: calc(var(--u) * 1.03); }
.large .note { margin-top: 0.15em; font-size: calc(var(--u) * 0.9); }
.week { flex: none; padding-top: 0.2em; color: var(--good); text-align: right; }
.week.down { color: var(--bad); }
.week p { display: flex; align-items: center; justify-content: flex-end; gap: 0.6em; font-size: calc(var(--u) * 1.1); }
.source { color: var(--muted); font-size: calc(var(--u) * 0.88); }
.quote .source { margin-top: 0.25em; }
.source a { color: var(--link); text-underline-offset: 2px; cursor: pointer; }
</style>
