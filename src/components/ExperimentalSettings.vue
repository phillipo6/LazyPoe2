<script setup lang="ts">
// Features still being tested (marked beta).
import { computed, defineAsyncComponent, onMounted, onUnmounted, ref } from "vue";
import { listen, type UnlistenFn } from "@tauri-apps/api/event";
import { chosenBestColor, getSettings, saveSettings, themeColor, type Changes, type Settings } from "../settings";
import { chosenColumnColor } from "../column-colors";
import { t } from "../i18n";
import UnreadGameNote from "./UnreadGameNote.vue";

// Beta only (src/ritual): a released version has none of it.
const RitualSettings = import.meta.env.DEV ? defineAsyncComponent(() => import("../ritual/RitualSettings.vue")) : null;

const settings = ref<Settings | null>(null);

async function toggleChances() {
  if (!settings.value) return;
  settings.value = await saveSettings({ showChances: !settings.value.showChances });
}

async function toggleScreenRead() {
  if (!settings.value) return;
  settings.value = await saveSettings({ screenRead: !settings.value.screenRead });
}

async function setBest(patch: Changes<Settings>) {
  if (!settings.value) return;
  settings.value = await saveSettings(patch);
}

/** The theme's own, for the swatch: the lead behind the panes. */
const themeBackground = computed(() => {
  const theme = settings.value?.theme;
  const channels = theme && themeColor("--lead-rgb").match(/\d+/g);
  return channels ? `#${channels.map((c) => Number(c).toString(16).padStart(2, "0")).join("")}` : "#050509";
});
let unlisten: UnlistenFn | undefined;
onMounted(async () => {
  settings.value = await getSettings();
  unlisten = await listen<Settings>("settings-changed", ({ payload }) => (settings.value = payload));
});
onUnmounted(() => unlisten?.());
</script>

<template>
  <p class="help">{{ t("Named Skill/Support rewards may have no poe.ninja economy quote. Their level, quality and sockets affect trade prices. Copy the obtained gem and use Price check for a matching trade search; no trade searches are sent automatically for OCR reward rows.") }}</p>
  <section v-if="settings" class="experimental">
    <h2>{{ t("Experimental") }} <span class="badge">{{ t("beta") }}</span></h2>
    <label class="check">
      <input type="checkbox" :checked="settings.showChances" @change="toggleChances" />
      <span>
        <span class="name">{{ t("Show the chance of each possible mod") }}</span>
        <span class="help">{{
          t(
            "From the spawn weights published by poe2db. The chance is for one modifier added by each picked currency (or by any currency when none is picked). Approximate: some modifiers have no known weight, and the game may have changed.",
          )
        }}</span>
      </span>
    </label>
    <label class="check">
      <input type="checkbox" :checked="settings.screenRead" @change="toggleScreenRead" />
      <span>
        <span class="name">{{ t("Read the screen ({key})", { key: settings.shortcuts.screenRead?.label || t("Not set") }) }}</span>
        <span class="help">{{
          t(
            "For what can't be copied. On the Well of Souls: the tier of each option, for the item shown on screen. On the Runeshape tome: the price of each rune in a column beside the window, until you press a key, click or scroll (10 seconds at most). LazyPoe2 reads the screen with Windows' text recognition only when you press the key, and sends nothing to the game. Turned off, the key goes back to the game.",
          )
        }}</span>
      </span>
    </label>
    <UnreadGameNote />
    <p class="help">{{ t("On the Runeshape tome, a gem poe.ninja has no price for has a button: one click searches the trade site for it, once. The labels then stay up to 20 seconds, longer while it searches.") }}</p>
    <p class="help">{{ t("On the game's Currency tab: the price of each stack in its cell, and the total.") }}</p>
    <p class="help">{{ t("On the Atlas' Uncharted Waters: the tier, zone and description of each island rumour, as set in Options → Expedition.") }}</p>
    <p class="help">{{ t("Each screen read needs its own key press. The labels hide as soon as you press a key, click or scroll, when you leave the game, and after 10 seconds at most. Press the shortcut again to read the page again.") }}</p>
    <label class="check sub" :class="{ off: !settings.screenRead }">
      <input type="checkbox" :checked="settings.screenReadBest" :disabled="!settings.screenRead" @change="setBest({ screenReadBest: !settings.screenReadBest })" />
      <span>
        <span class="name"
          >{{ t("Highlight the most expensive line") }}
          <input
            type="color"
            class="color"
            :value="chosenBestColor(settings.screenReadBestColor) ?? themeColor('--accent')"
            :disabled="!settings.screenRead || !settings.screenReadBest"
            :title="t('Colour of the highlight')"
            @click.stop
            @change="setBest({ screenReadBestColor: ($event.target as HTMLInputElement).value })"
        /></span>
        <span class="help">{{ t("Its price is drawn in this colour, so the best reward of a list (tome, stash tab…) shows at a glance.") }}</span>
      </span>
    </label>
    <div class="background" :class="{ off: !settings.screenRead }">
      <p class="row">
        <label class="name" for="column-color">{{ t("Background of the prices") }}</label>
        <input
          id="column-color"
          type="color"
          :value="chosenColumnColor(settings.screenReadColumnColor) ?? themeBackground"
          :disabled="!settings.screenRead"
          @change="setBest({ screenReadColumnColor: ($event.target as HTMLInputElement).value })"
        />
        <button v-if="chosenColumnColor(settings.screenReadColumnColor)" type="button" class="small" :disabled="!settings.screenRead" @click="setBest({ screenReadColumnColor: '' })">{{ t("Your theme's background") }}</button>
      </p>
      <p class="help">{{ t("Of the column beside the Runeshape window, and of the tiers' at the Well of Souls. It is as see-through as the overlay. Without a colour of your own, it is your theme's.") }}</p>
      <p class="help">{{ t("The column of prices: from an idea and code by Crystilac.") }}</p>
    </div>
    <component :is="RitualSettings" v-if="RitualSettings" :settings />
  </section>
</template>

<style scoped>
.check + .check { margin-top: 0.7em; }
.background { margin: 0.7em 0 0 1.7em; }
.color { margin-left: 0.4em; vertical-align: middle; }
</style>
