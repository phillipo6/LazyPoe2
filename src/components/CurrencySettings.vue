<script setup lang="ts">
import { t } from "../i18n";
import { gameName } from "../i18n-game";
import { onMounted, onUnmounted, ref } from "vue";
import { listen, type UnlistenFn } from "@tauri-apps/api/event";
import { getSettings, saveSettings, type Settings } from "../settings";
import { BASIC_CURRENCIES, AVAILABLE_CURRENCIES, type CurrencyId } from "../item/currency";

const settings = ref<Settings | null>(null);

async function save(defaultCurrencies: CurrencyId[]) {
  if (!settings.value) return;
  settings.value = await saveSettings({ defaultCurrencies });
}

/** One at a time: one default currency, the Exalted Orb if it was ticked (the most used), else the first. */
const oneOf = (list: CurrencyId[]): CurrencyId[] => (list.includes("exalted") ? ["exalted"] : list.slice(0, 1));

async function setMulti(currencyMulti: boolean) {
  if (!settings.value) return;
  const defaultCurrencies = currencyMulti ? settings.value.defaultCurrencies : oneOf(settings.value.defaultCurrencies);
  settings.value = await saveSettings({ currencyMulti, defaultCurrencies });
}

function toggle(id: CurrencyId) {
  const list = settings.value?.defaultCurrencies ?? [];
  if (list.includes(id)) save(list.filter((c) => c !== id));
  else save(settings.value?.currencyMulti ? [...list, id] : [id]);
}

let unlisten: UnlistenFn | undefined;
onMounted(async () => {
  settings.value = await getSettings();
  // Several defaults left from "several at once" (or the first start): one, as the bar takes one.
  if (!settings.value.currencyMulti && settings.value.defaultCurrencies.length > 1) await save(oneOf(settings.value.defaultCurrencies));
  unlisten = await listen<Settings>("settings-changed", ({ payload }) => (settings.value = payload));
});
onUnmounted(() => unlisten?.());
</script>

<template>
  <section v-if="settings" class="currencies">
    <h2>{{ t("Currency bar") }}</h2>
    <div class="mode">
      <label><input type="radio" :checked="!settings.currencyMulti" @change="setMulti(false)" /> {{ t("One currency at a time: clicking one unticks the other") }}</label>
      <label><input type="radio" :checked="settings.currencyMulti" @change="setMulti(true)" /> {{ t("Several at once: their lists are combined") }}</label>
    </div>
    <h2 class="next">{{ t("Default currencies") }}</h2>
    <p class="help">
      {{
        t(
          settings.currencyMulti
            ? "Ticked in the overlay's currency bar when an item is shown, if they can be used on it."
            : "Ticked in the overlay's currency bar when an item is shown, if it can be used on it: one at most, as the bar takes one at a time.",
        )
      }}
    </p>
    <div class="list">
      <button
        v-for="c in AVAILABLE_CURRENCIES"
        :key="c.id"
        class="currency"
        :class="{ active: settings.defaultCurrencies.includes(c.id) }"
        :title="`${t(gameName(c.name))}\n${t(c.effect)}`"
        @click="toggle(c.id)"
      >
        <img :src="c.icon" :alt="t(gameName(c.name))" />
        <span>{{ t(gameName(c.name)) }}</span>
      </button>
    </div>
    <button v-if="settings.currencyMulti" class="reset" @click="save([...BASIC_CURRENCIES])">{{ t("Reset to basic currencies") }}</button>
    <button v-else-if="settings.defaultCurrencies.length" class="reset" @click="save([])">{{ t("None by default") }}</button>
  </section>
</template>

<style scoped>
.mode { display: flex; flex-direction: column; gap: 0.3em; }
.mode label { display: flex; align-items: center; gap: 0.5em; cursor: pointer; }
.list { display: grid; grid-template-columns: repeat(auto-fill, minmax(12em, 1fr)); gap: 0.25em; margin-top: 0.5em; }
.currency { display: flex; align-items: center; gap: 0.55em; padding: 0.3em 0.6em; border-radius: 5px; background: var(--raised); text-align: left; }
.currency img { flex: none; width: 1.8em; height: 1.8em; object-fit: contain; }
.currency:not(.active) img { opacity: 0.6; }
.currency.active, .currency.active:hover:not(:disabled) { background: var(--prefix-lit); color: var(--text); box-shadow: inset 0 0 0 1.5px var(--sel); }
.currency.active::after { content: "✓"; margin-left: auto; }
.reset { margin-top: 0.6em; }
</style>
