<script setup lang="ts">
// Shown in the main window after an unexpected error (see src-tauri/src/crash.rs): the user
// can report it, with the diagnostic info already copied. Nothing is sent by itself.
import { diagnosticInfo } from "../diagnostic";
import { onMounted, onUnmounted, ref, watch } from "vue";
import { invoke } from "@tauri-apps/api/core";
import { listen, type UnlistenFn } from "@tauri-apps/api/event";
import { openUrl } from "@tauri-apps/plugin-opener";
import { REPO_URL } from "../links";
import { t } from "../i18n";

const error = ref<string | null>(null);
const note = ref("");
/** What's new waits until it is closed: never one over the other. */
const emit = defineEmits<{ shown: [on: boolean] }>();
watch(error, (text) => emit("shown", !!text));

async function takePending() {
  const pending = await invoke<string | null>("take_pending_crash").catch(() => null);
  if (pending) {
    error.value = pending;
    note.value = "";
  }
}

async function copyDiagnostic(): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(await diagnosticInfo());
    return true;
  } catch {
    return false;
  }
}

async function report() {
  const copied = await copyDiagnostic();
  await openUrl(`${REPO_URL}/issues/new?template=bug_report.yml`);
  note.value = copied
    ? t("The diagnostic info is copied: paste it (Ctrl + V) in the report.")
    : t("Couldn't copy the diagnostic info.");
}

async function copy() {
  note.value = (await copyDiagnostic())
    ? t(
        "Diagnostic info copied. Paste it (Ctrl + V) in your bug report on GitHub. It has your settings and the end of the log, nothing personal: read it before posting.",
      )
    : t("Couldn't copy the diagnostic info.");
}

let unlisten: UnlistenFn | undefined;
onMounted(async () => {
  unlisten = await listen("app-crash", takePending);
  await takePending(); // An error from the last session (one that closed the app).
});
onUnmounted(() => unlisten?.());
</script>

<template>
  <div v-if="error" class="backdrop" @click.self="error = null">
    <div class="dialog crash" role="alertdialog">
      <h2><span class="glyph">⚠</span> {{ t("Something went wrong") }}</h2>
      <p>{{ t("LazyPoe2 hit an unexpected error. The details were saved in the log. Reporting it helps fix it for everyone.") }}</p>
      <pre>{{ error }}</pre>
      <p v-if="note" class="note">{{ note }}</p>
      <div class="buttons">
        <button class="accent" @click="report">{{ t("Report the bug") }}</button>
        <button @click="copy">{{ t("Copy diagnostic info") }}</button>
        <button @click="error = null">OK</button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.backdrop { z-index: 900; }
.crash { width: min(36em, calc(100vw - 2em)); outline: 2px solid var(--bad-line); }
h2 { margin: 0 0 0.5em; color: var(--bad); }
.glyph { margin-right: 0.2em; }
p { margin: 0.4em 0; color: var(--text2); }
pre { margin: 0.6em 0; padding: 0.5em 0.7em; background: var(--field); border: 1px solid var(--line2); border-radius: 0.5em; font-size: 0.88em; white-space: pre-wrap; word-break: break-word; max-height: 10em; overflow: auto; }
.note { color: var(--good); font-weight: 600; }
.buttons { display: flex; flex-wrap: wrap; gap: 0.5em; justify-content: flex-end; margin-top: 0.9em; }
</style>
