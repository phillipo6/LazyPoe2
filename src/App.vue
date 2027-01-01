<script setup lang="ts">
import { defineAsyncComponent, onMounted, onUnmounted } from "vue";
import { followSettingsTheme, followStoredTheme } from "./theme-sync";
import { languageReady } from "./i18n";
import "./fonts.css";
import "./theme.css";
import "./glass.css";
import "./slate.css";
import "./stained-slate.css";
import AppTooltip from "./components/AppTooltip.vue";

// The overlay window loads index.html?view=overlay, the price labels index.html?view=labels.
const view = new URLSearchParams(window.location.search).get("view");
// Each window loads the code and the data of its own view only.
const load =
  view === "note" ? () => import("./views/NoteView.vue")
  : view === "labels" ? () => import("./views/LabelsView.vue")
  : view === "overlay" ? () => import("./views/OverlayView.vue")
  : () => import("./views/MainView.vue");
// Shown with the game's own names in its language, which its code asks for (mod-data.ts).
const View = defineAsyncComponent(async () => {
  const { default: shown } = await load();
  await languageReady();
  return shown;
});

// Screen notes may not read the settings nor listen to app events (capabilities/notes.json).
let releaseTheme: (() => void) | undefined;
let disposed = false;
onMounted(async () => {
  if (view === "note") { releaseTheme = followStoredTheme(); return; }
  releaseTheme = await followSettingsTheme(() => disposed);
});
onUnmounted(() => { disposed = true; releaseTheme?.(); });
</script>

<template>
  <View />
  <AppTooltip />
</template>
