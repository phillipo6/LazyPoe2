<script setup lang="ts">
// Price labels over the game, at the right of each line a screen read priced (the Runeshape
// tome's runes…). The mouse goes through. Kept while those names are still on screen: a cheap
// look at their area every 150 ms (no text read) notices at once that it changed; then, or
// every 2 s anyway, the area is read again and the labels go once the names are gone.
import { onMounted, onUnmounted, ref } from "vue";
import { invoke } from "@tauri-apps/api/core";
import { listen, type UnlistenFn } from "@tauri-apps/api/event";
import { matchNames, type ScreenLine } from "../item/screen-read";
import { getSettings, type Settings } from "../settings";

interface Label {
  x: number;
  y: number;
  height: number;
  text: string;
  /** A reward without a price: greyed. */
  muted?: boolean;
  /** The note while the list is read again by itself: "OCR ON", green dot. */
  live?: boolean;
  /** The most expensive line: in the chosen colour. */
  best?: boolean;
}
interface Area {
  x: number;
  y: number;
  width: number;
  height: number;
}

const labels = ref<Label[]>([]);
/** Hidden while the game isn't in front (the window stays on top of everything). */
const away = ref(false);
let watch: Area | null = null;
let names: string[] = [];
let misses = 0;
let timer: number | undefined;
/** The area's look when the labels appeared (see region_signature). */
let reference: number[] | null = null;
let busy = false;
/** A read of the list is running: the dot blinks faster. */
const reading = ref(false);
/** Options → Experimental: read the whole screen again when the area changed (a new page). */
let follow = false;
/** Seconds between two reads of the list (Options → Experimental). */
let interval = 2;
/** Colour of the most expensive line's label (Options → Experimental). */
const bestColor = ref("#2fd6a6");
/** The previous look, to read again once the page has settled (not mid-animation). */
let previous: number[] | null = null;
let lastReread = 0;
let lastRead = 0;
/** Mean brightness change of the area's cells (0-255) worth reading the names again. */
const CHANGED = 8;
let unlisten: UnlistenFn | undefined;
let unlistenSettings: UnlistenFn | undefined;
const dpr = () => window.devicePixelRatio || 1;

/** How much the area changed since the labels appeared: mean change of its cells. */
function change(now: number[]): number {
  return reference ? diff(now, reference) : 0;
}
/** Share of the cells that clearly changed: new words on the same background barely move the mean. */
function changedCells(a: number[], b: number[]): number {
  if (a.length !== b.length || !a.length) return 0;
  let n = 0;
  for (let i = 0; i < a.length; i++) if (Math.abs(a[i] - b[i]) >= 10) n++;
  return n / a.length;
}
function diff(a: number[], b: number[]): number {
  if (a.length !== b.length || !a.length) return 0;
  let sum = 0;
  for (let i = 0; i < a.length; i++) sum += Math.abs(a[i] - b[i]);
  return sum / a.length;
}

/**
 * Every 150 ms: a cheap look; when the area changed (or 2 s went by), the names are read at
 * once. Not closed on the look alone: a rune's tooltip over the tome changes it too.
 */
async function tick() {
  if (!watch || !labels.value.length || busy) return;
  busy = true;
  try {
    const now = await invoke<number[]>("region_signature", { area: watch });
    away.value = !now.length;
    if (!now.length) return;
    if (!reference) {
      reference = now;
      return;
    }
    if (follow) {
      // Read again: every few seconds (Options → Experimental), or sooner when the list looks
      // different (another page: its text changed) once it has settled. The overlay then puts
      // new labels, or none (the list closed); then all this stops.
      const moving = previous ? diff(now, previous) >= 2 : true;
      previous = now;
      const since = Date.now() - lastReread;
      const newPage = !moving && changedCells(now, reference) >= 0.04 && since > 700;
      if ((newPage || since > interval * 1000) && watch) {
        lastReread = Date.now();
        reference = now;
        // The list's area, wider to the left (longer names) and down (more lines); not to
        // the right, where the labels are.
        const area = {
          x: Math.round(watch.x - watch.width * 0.5),
          y: Math.round(watch.y - watch.height * 0.1),
          width: Math.round(watch.width * 1.5),
          height: Math.round(watch.height * 1.4),
        };
        reading.value = true;
        window.setTimeout(() => (reading.value = false), 600);
        await invoke("screen_reread", { area });
      }
      return;
    }
    if (change(now) >= CHANGED || Date.now() - lastRead > 2000) {
      await check();
      // Still there: this is how it looks now (a tooltip came, the glow moved…).
      if (labels.value.length && misses === 0) reference = now;
    }
  } catch {
    misses++;
    if (misses >= 3) close();
  } finally {
    busy = false;
  }
}

/** Reads the lines' area again: two reads in a row without most names, and the labels go. */
async function check() {
  if (!watch || !labels.value.length) return;
  lastRead = Date.now();
  try {
    const read = await invoke<{ focused: boolean; lines: ScreenLine[] }>("read_region", { area: watch });
    away.value = !read.focused;
    if (!read.focused) return;
    const found = new Set(matchNames(read.lines, names).map((m) => m.name));
    const still = names.filter((n) => found.has(n)).length;
    // No name found at all: closed. Some of them: maybe hidden for a moment (a tooltip).
    misses = still >= Math.max(1, Math.ceil(names.length / 2)) ? 0 : still === 0 ? 2 : misses + 1;
    if (misses >= 2) close();
  } catch {
    misses++;
    if (misses >= 3) close();
  }
}

function close() {
  stop();
  labels.value = [];
  invoke("hide_labels").catch(() => {});
}

function stop() {
  if (timer !== undefined) window.clearInterval(timer);
  timer = undefined;
}

onMounted(async () => {
  document.documentElement.classList.add("labels");
  const applySettings = (s: Settings | null) => {
    follow = s?.screenReadFollow ?? false;
    interval = Math.max(0.5, s?.screenReadInterval ?? 2);
    bestColor.value = s?.screenReadBestColor || "#2fd6a6";
  };
  applySettings(await getSettings().catch(() => null));
  unlistenSettings = await listen<Settings>("settings-changed", ({ payload }) => applySettings(payload));
  unlisten = await listen<{ labels: Label[]; watch: Area | null; names: string[] }>("labels", ({ payload }) => {
    stop();
    previous = null;
    labels.value = payload.labels;
    watch = payload.watch;
    names = [...new Set(payload.names)];
    misses = 0;
    reference = null;
    lastRead = Date.now();
    away.value = false;
    if (labels.value.length && watch) timer = window.setInterval(tick, 150);
  });
});
onUnmounted(() => {
  stop();
  unlisten?.();
  unlistenSettings?.();
});
</script>

<template>
  <div class="layer" :class="{ away }">
    <span
      v-for="(l, i) in labels"
      :key="i"
      class="tag"
      :class="{ muted: l.muted, best: l.best }"
      :style="{ '--best': bestColor, left: `${l.x / dpr() + 10}px`, top: `${(l.y + l.height / 2) / dpr()}px` }"
      ><template v-if="l.live"><span class="dot" :class="{ reading }" aria-hidden="true"></span><b class="on">OCR ON</b> · </template>{{ l.text }}</span
    >
  </div>
</template>

<style>
html.labels, html.labels body { background: transparent !important; overflow: hidden; }
</style>

<style scoped>
.layer { position: fixed; inset: 0; pointer-events: none; }
.layer.away { visibility: hidden; }
.tag {
  position: absolute;
  transform: translateY(-50%);
  padding: 0.1rem 0.45rem;
  border-radius: 4px;
  background: rgba(20, 17, 14, 0.92);
  border: 1px solid #6b5a2e;
  color: #e8c477;
  font-weight: 600;
  font-size: 0.95rem;
  white-space: nowrap;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.6);
}
.dot {
  display: inline-block; width: 0.55rem; height: 0.55rem; margin-right: 0.3rem; border-radius: 50%;
  background: #3ddc84; box-shadow: 0 0 4px #3ddc84; vertical-align: 0.05rem;
  animation: pulse 2s ease-in-out infinite;
}
.dot.reading { animation-duration: 0.4s; }
@keyframes pulse { 50% { opacity: 0.35; } }
.on { color: #3ddc84; font-weight: 700; }
.tag.best { color: var(--best); border-color: var(--best); box-shadow: 0 0 8px var(--best); }
.tag.muted { color: #9a9283; border-color: #4a4338; font-weight: 400; font-size: 0.85rem; }
</style>
