<script setup lang="ts">
// Features still being tested (marked beta).
import { onMounted, onUnmounted, ref } from "vue";
import { listen, type UnlistenFn } from "@tauri-apps/api/event";
import { getSettings, saveSettings, type Settings } from "../settings";
import { t } from "../i18n";

const settings = ref<Settings | null>(null);

async function toggleChances() {
  if (!settings.value) return;
  const next: Settings = { ...settings.value, showChances: !settings.value.showChances };
  await saveSettings(next);
  settings.value = next;
}

async function toggleScreenRead() {
  if (!settings.value) return;
  const next: Settings = { ...settings.value, screenRead: !settings.value.screenRead };
  await saveSettings(next);
  settings.value = next;
}

async function setReadInterval(e: Event) {
  if (!settings.value) return;
  const value = Number((e.target as HTMLInputElement).value);
  if (!Number.isFinite(value)) return;
  const screenReadInterval = Math.min(30, Math.max(0.5, value));
  const next: Settings = { ...settings.value, screenReadInterval };
  await saveSettings(next);
  settings.value = next;
}

async function setBest(patch: Partial<Settings>) {
  if (!settings.value) return;
  const next: Settings = { ...settings.value, ...patch };
  await saveSettings(next);
  settings.value = next;
}

async function toggleFollow() {
  if (!settings.value) return;
  const next: Settings = { ...settings.value, screenReadFollow: !settings.value.screenReadFollow };
  await saveSettings(next);
  settings.value = next;
}

let unlisten: UnlistenFn | undefined;
onMounted(async () => {
  settings.value = await getSettings();
  unlisten = await listen<Settings>("settings-changed", ({ payload }) => (settings.value = payload));
});
onUnmounted(() => unlisten?.());
</script>

<template>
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
            "For what can't be copied. On the Well of Souls: the tier of each option, for the last item you checked. On the Runeshape tome: the price of each rune beside its line, until you close it. LazyPoe2 reads the screen with Windows' text recognition only when you press the key, and sends nothing to the game. Turned off, the key goes back to the game.",
          )
        }}</span>
      </span>
    </label>
    <label class="check sub" :class="{ off: !settings.screenRead }">
      <input type="checkbox" :checked="settings.screenReadFollow" :disabled="!settings.screenRead" @change="toggleFollow" />
      <span>
        <span class="name">{{ t("Read again when the page changes") }}</span>
        <span class="help">{{
          t(
            "While price labels are shown, the list (stash tab, tome…) is read again by itself, without pressing the key: at once when its page changes, and every few seconds anyway. Only the list's part of the screen: about a quarter of a second of one processor core each read. Nothing runs once the labels are gone (list closed, or nothing priced left).",
          )
        }}</span>
      </span>
    </label>
    <div v-if="settings.screenRead && settings.screenReadFollow" class="interval">
      <label>
        {{ t("Read every") }}
        <input type="number" min="0.5" max="30" step="0.5" :value="settings.screenReadInterval ?? 2" @change="setReadInterval" />
        {{ t("seconds") }}
      </label>
      <span class="help">{{ t("Shorter: prices follow sooner, more processor use (2 s: about an eighth of one core while the labels are shown).") }}</span>
    </div>
    <label class="check sub" :class="{ off: !settings.screenRead }">
      <input type="checkbox" :checked="settings.screenReadBest" :disabled="!settings.screenRead" @change="setBest({ screenReadBest: !settings.screenReadBest })" />
      <span>
        <span class="name"
          >{{ t("Highlight the most expensive line") }}
          <input
            type="color"
            class="color"
            :value="settings.screenReadBestColor || '#2fd6a6'"
            :disabled="!settings.screenRead || !settings.screenReadBest"
            :title="t('Colour of the highlight')"
            @click.stop
            @change="setBest({ screenReadBestColor: ($event.target as HTMLInputElement).value })"
        /></span>
        <span class="help">{{ t("Its price label is drawn in this colour, so the best reward of a list (tome, stash tab…) shows at a glance.") }}</span>
      </span>
    </label>
  </section>
</template>

<style scoped>
.experimental { margin-top: 1.2rem; }
h2 { font-size: 1.1rem; color: #d8b36a; margin: 0 0 0.4rem; }
.badge {
  font-size: 0.65em; vertical-align: middle; padding: 0.05em 0.45em; border-radius: 3px;
  color: #14110e; background: #e0a84a; text-transform: uppercase; letter-spacing: 0.05em;
}
.check + .check { margin-top: 0.6rem; }
.check { display: flex; align-items: flex-start; gap: 0.5rem; cursor: pointer; }
.check input { margin-top: 0.25rem; }
.check.sub { margin-left: 1.6rem; }
.interval { margin: 0.4rem 0 0 3.2rem; color: #e8e2d0; }
.interval input { width: 4.5em; margin: 0 0.3em; background: #1e1a15; color: #e8e2d0; border: 1px solid #3a342a; border-radius: 4px; padding: 0.1rem 0.3rem; }
.color { width: 2.2em; height: 1.4em; margin-left: 0.4em; padding: 0; border: 1px solid #3a342a; background: none; vertical-align: middle; cursor: pointer; }
.check.off { opacity: 0.5; cursor: default; }
.name { display: block; color: #e8e2d0; }
.help { display: block; color: #8a8170; font-size: 0.85em; max-width: 42rem; }
</style>
