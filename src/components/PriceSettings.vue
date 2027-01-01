<script setup lang="ts">
// Currency prices (poe.ninja): on/off and the currencies they're shown in (the league is at the top of the options).
import { computed, onMounted, onUnmounted, ref } from "vue";
import { listen, type UnlistenFn } from "@tauri-apps/api/event";
import { getSettings, saveSettings, type Settings } from "../settings";
import { CATEGORY_NAMES, prices, PRICE_UNITS, refreshPrices, type PriceUnit } from "../prices";
import { t } from "../i18n";
import { gameName } from "../i18n-game";

const settings = ref<Settings | null>(null);
const refreshing = ref(false);

/** Fetches the prices now, without waiting for the hourly refresh. */
async function refreshNow() {
  if (!settings.value || refreshing.value) return;
  refreshing.value = true;
  try {
    await refreshPrices(settings.value.prices, true);
  } finally {
    refreshing.value = false;
  }
}

async function update(change: Partial<Settings["prices"]>) {
  if (!settings.value) return;
  settings.value = { ...settings.value, prices: { ...settings.value.prices, ...change } };
  const next = await saveSettings({ prices: change });
  refreshPrices(next.prices);
}
function toggleUnit(id: PriceUnit) {
  const units = settings.value!.prices.units;
  update({ units: units.includes(id) ? units.filter((u) => u !== id) : [...units, id] });
}

const updated = computed(() => {
  const s = prices.snapshot;
  return s ? new Date(s.fetchedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "";
});

const names = (categories: string[]) => categories.map((c) => t(CATEGORY_NAMES[c] ?? c)).join(", ");
/** What the last refresh didn't get, when complete earlier prices stay in its place. */
const kept = computed(() => (prices.snapshot && !prices.snapshot.missing?.length ? prices.failed : []));

let unlisten: UnlistenFn | undefined;
onMounted(async () => {
  settings.value = await getSettings();
  unlisten = await listen<Settings>("settings-changed", ({ payload }) => (settings.value = payload));
  refreshPrices(settings.value.prices);
});
onUnmounted(() => unlisten?.());
</script>

<template>
  <section v-if="settings" class="prices">
    <h2>{{ t("Prices") }}</h2>
    <label class="check">
      <input type="checkbox" :checked="settings.prices.enabled" @change="update({ enabled: !settings.prices.enabled })" />
      {{ t("Show the price of ticked currencies (poe.ninja)") }}
    </label>
    <template v-if="settings.prices.enabled">
      <div class="row">
        <span class="name">{{ t("Shown in") }}</span>
        <label v-for="u in PRICE_UNITS" :key="u.id" class="check unit">
          <input type="checkbox" :checked="settings.prices.units.includes(u.id)" @change="toggleUnit(u.id)" />
          {{ t(gameName(u.name)) }}
        </label>
      </div>
      <button class="refresh" :disabled="refreshing" @click="refreshNow">
        {{ refreshing ? t("Refreshing…") : t("Refresh prices now") }}
      </button>
      <p class="help">
        <template v-if="prices.error && !prices.failed.length">{{ t("Couldn't get the prices:") }} {{ t(prices.error) }}</template>
        <template v-else-if="prices.snapshot">{{ t("Prices of {league}, updated at {time}. Refreshed every hour.", { league: prices.snapshot.league, time: updated }) }}</template>
        <template v-else-if="prices.failed.length">{{ t("poe.ninja didn't answer. LazyPoe2 asks again later.") }}</template>
      </p>
      <p v-if="prices.snapshot?.missing?.length" class="help missing">{{ t("Missing for now: {list}. Items of these categories show no price. LazyPoe2 asks for them again later.", { list: names(prices.snapshot.missing) }) }}</p>
      <p v-else-if="kept.length" class="help missing">{{ t("The last refresh was incomplete ({list}): the earlier prices stay. LazyPoe2 asks again later.", { list: names(kept) }) }}</p>
    </template>
  </section>
</template>

<style scoped>
.row .name { min-width: 6em; }
.row .check { margin: 0; align-items: center; }
</style>
