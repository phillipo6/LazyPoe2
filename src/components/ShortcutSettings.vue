<script setup lang="ts">
import { onMounted, onUnmounted, ref } from "vue";
import { listen, type UnlistenFn } from "@tauri-apps/api/event";
import { t } from "../i18n";
import { DEFAULT_SHORTCUTS, getSettings, NO_BINDING, saveSettings, type Settings } from "../settings";
import { bindingOf, ROWS, SLOTS } from "../shortcuts";
import { useShortcutKeys } from "../shortcut-keys";
import KeySlot from "./KeySlot.vue";

/** "chat": only the chat command shortcuts (their own section), without this section's title and buttons. */
const props = defineProps<{ section?: "chat" }>();

const settings = ref<Settings | null>(null);
const { message, isRecording, toggle, setBinding, keyWarning } = useShortcutKeys(settings);

async function resetOverlayLayout() {
  if (!settings.value) return;
  settings.value = await saveSettings({ overlay: { scale: 1, position: null } });
  message.value = t("Overlay size and position reset.");
}

async function resetDefaults() {
  if (!settings.value) return;
  settings.value = await saveSettings({
    shortcuts: DEFAULT_SHORTCUTS,
    altShortcuts: Object.fromEntries(Object.keys(DEFAULT_SHORTCUTS).map((id) => [id, NO_BINDING])) as Settings["shortcuts"],
  });
  message.value = t("Shortcuts reset to defaults.");
}

let unlisten: UnlistenFn | undefined;
onMounted(async () => {
  settings.value = await getSettings();
  unlisten = await listen<Settings>("settings-changed", ({ payload }) => (settings.value = payload));
});
onUnmounted(() => unlisten?.());
</script>

<template>
  <section v-if="settings" class="shortcuts">
    <h2 v-if="!props.section">{{ t("Shortcuts") }}</h2>
    <p v-if="!props.section" class="tip">
      {{ t("Tip: use keys that no other overlay or tool already uses (Exiled Exchange, Path of Building…). Two programs listening to the same key can get in each other's way.") }}
    </p>
    <table>
      <thead>
        <tr>
          <th></th>
          <th>{{ t("Main") }}</th>
          <th>{{ t("Alternate") }}</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="row in ROWS.filter((r) => !!r.chat === (props.section === 'chat'))" :key="row.id">
          <td>
            <div class="name">{{ t(row.name) }}</div>
            <div class="help">{{ t(row.help) }}</div>
            <div v-if="keyWarning(row.id)" class="warning">⚠ {{ keyWarning(row.id) }}</div>
          </td>
          <td v-for="slot in SLOTS" :key="slot" class="binding">
            <KeySlot
              :binding="bindingOf(settings, row.id, slot)"
              :recording="isRecording(row.id, slot)"
              :clearable="slot === 'alt' || !!row.optional"
              @record="toggle(row.id, slot)"
              @clear="setBinding(row.id, slot, NO_BINDING)"
            />
          </td>
        </tr>
      </tbody>
    </table>
    <p v-if="message" class="message">{{ message }}</p>
    <template v-if="!props.section">
      <button class="reset" @click="resetDefaults">{{ t("Reset shortcuts") }}</button>
      <button class="reset" @click="resetOverlayLayout">{{ t("Reset overlay size and position") }}</button>
    </template>
  </section>
</template>

<style scoped>
table { border-collapse: collapse; width: 100%; }
td { padding: 0.45em 0.6em 0.45em 0; border-bottom: 1px solid var(--line); vertical-align: middle; }
th { text-align: left; color: var(--muted); font-weight: 600; font-size: 0.88em; padding: 0 0.6em 0.2em 0; }
.warning { color: var(--warn); font-size: calc(var(--u) * 0.88); margin-top: 0.2em; }
.binding { width: 10.5em; }
.reset { margin: 0.6em 0.5em 0 0; }
</style>
