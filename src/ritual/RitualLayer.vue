<script setup lang="ts">
// The Ritual's prices over the game, in the labels' window (LabelsView.vue): a thin band at the bottom of
// each reward, and a small column past the window. The mouse goes through all of it. It leaves as every label does
// (labels.rs), and hides while the mouse is on a reward: the game writes about it there.
import { computed, onUnmounted, watch } from "vue";
import { t } from "../i18n";
import type { Layer, RitualShown } from "./ritual";
import { say } from "./words";

const props = defineProps<{ shown: RitualShown | null; away: boolean; glass: number; colors: Record<string, string> }>();
const layer = computed(() => props.shown?.layer);
const dpr = () => window.devicePixelRatio || 1;

const across = (x: number) => (x - props.shown!.left) / dpr();
const down = (y: number) => (y - props.shown!.top) / dpr();
const box = (b: Layer["bands"][number]) => ({ left: `${across(b.x)}px`, top: `${down(b.y)}px`, width: `${b.width / dpr()}px`, height: `${b.height / dpr()}px`, fontSize: `${(layer.value!.cell * 0.2) / dpr()}px` });
const place = (l: Layer) => ({ left: `${across(l.x)}px`, top: `${down(l.top)}px`, maxHeight: `${window.innerHeight - Math.max(0, down(l.top)) - 4}px`, fontSize: `${(l.cell * 0.225) / dpr()}px` });

/** As see-through as the overlay, as the other columns (LabelsView.vue). */
const clear = () => document.documentElement.style.removeProperty("--glass");
watch([layer, () => props.glass], () => {
  if (layer.value) document.documentElement.style.setProperty("--glass", String(props.glass));
  else clear();
}, { immediate: true, flush: "sync" });
onUnmounted(clear);
</script>

<template>
  <div v-if="layer" class="ritual" :class="{ away }" :style="colors">
    <div v-for="(b, i) in layer.bands" :key="i" class="reward" :class="{ best: b.best }" :style="box(b)">
      <span v-if="b.best" class="star" aria-hidden="true">★</span>
      <span class="band" :class="{ muted: b.muted }"><i v-if="b.number">{{ b.number }}</i>{{ b.text }}</span>
    </div>
    <section class="panel column" :class="{ 'see-through': glass < 1, own: colors.background }" :style="{ ...place(layer), background: colors.background }">
      <header class="item-head">
        <h2>{{ t("Price") }} <span class="badge">{{ t("Experimental") }}</span></h2>
        <p>{{ layer.note }}</p>
      </header>
      <div v-if="layer.line" class="pane">{{ layer.line }}</div>
      <div v-if="layer.best" class="pane best"><span aria-hidden="true">★</span><span class="price"><b>{{ layer.best.text }}</b><small>{{ say("best") }}</small><small>{{ layer.best.name }}</small></span></div>
      <div v-for="c in layer.cases" :key="c.number" class="pane case">
        <i>{{ c.number }}</i>
        <span><b>{{ c.name ?? c.title }}</b><em v-if="c.name">{{ c.title }}</em><small v-if="c.text">{{ c.text }}</small></span>
      </div>
      <p v-if="layer.hint" class="hint">{{ layer.hint }}</p>
    </section>
  </div>
</template>

<style scoped>
.ritual { --best: var(--accent); pointer-events: none; }
.away { visibility: hidden; }
.reward { position: absolute; box-sizing: border-box; }
.reward.best { border: 2px solid var(--best); }
.star { position: absolute; top: 0.1em; right: 0.2em; color: var(--best); text-shadow: 0 0 3px #000, 0 0 2px #000; }
.band { position: absolute; left: 1px; right: 1px; bottom: 1px; box-sizing: border-box; display: flex; justify-content: center; align-items: center; gap: 0.25em; overflow: hidden; border: 1px solid var(--line2); border-radius: 0.3em; background: var(--lead-solid); color: var(--text); font-weight: 700; line-height: 1.2; white-space: nowrap; }
.best .band { color: var(--best); border-color: transparent; font-weight: 800; }
.band.muted { color: var(--muted); font-weight: 600; }
i { flex: none; display: inline-flex; justify-content: center; align-items: center; min-width: 1.25em; height: 1.25em; border-radius: 50%; background: var(--text); color: #101216; font: inherit; font-weight: 800; font-size: 0.82em; line-height: 1; text-shadow: none; }
.panel { position: absolute; box-sizing: border-box; width: 16em; padding: 0.4em; overflow: hidden; background: var(--lead); border: 1px solid var(--edge); border-radius: 16px; color: var(--text); line-height: 1.25; --actions-room: 6em; }
.panel.see-through { text-shadow: 0 0 2px var(--edge-ink), 0 0 3px var(--edge-ink), 0 1px 2px var(--edge-ink); }
.panel .badge { text-shadow: none; }
.panel .item-head { position: relative; isolation: isolate; box-sizing: border-box; padding: 0.45em 0.7em; border-radius: 12px 12px 5px 5px; }
h2, p { display: flex; justify-content: space-between; align-items: center; margin: 0; }
h2 { font-size: 1.05em; }
p { color: var(--text2); font-size: 0.85em; }
.panel .pane { box-sizing: border-box; display: flex; gap: 0.6em; margin: 0.35em 0 0; padding: 0.45em 0.7em; font-size: 1em; }
.pane.case i { margin-top: 0.1em; }
.pane b, .pane small, .pane em { display: block; }
.pane em { font-style: normal; font-weight: 600; font-size: 0.92em; }
.pane small { color: var(--text2); font-size: 0.85em; }
.panel .pane.best { justify-content: space-between; align-items: center; color: var(--best); font-weight: 800; font-size: 1.1em; box-shadow: inset 0 0 0 2px var(--best); }
.hint { display: block; padding: 0.5em 0.6em 0.2em; color: var(--text); }
.price { text-align: right; }
.price b { font-size: 1.2em; }
/* As LabelColumn.vue: the art of the header under the tag, and none on a background of the user's own. */
.panel .item-head, .panel.see-through .item-head::before { background: linear-gradient(90deg, var(--head) 0 66%, transparent 140%), var(--head-art) var(--head-art-place) / var(--head-art-size) no-repeat, var(--head); }
:root[data-theme="slate"] .panel .item-head::after, :root[data-theme="stained-slate"] .panel.see-through .item-head::before, :root[data-theme="slate"] .panel.see-through .item-head::before { background: none; box-shadow: none; }
:root[data-theme$="slate"] .panel .item-head { background: none; }
:root[data-theme="stained-slate"] .panel .item-head::after { width: 7.5em; }
.panel.own { text-shadow: 0 0 2px var(--edge-ink), 0 0 3px var(--edge-ink); }
.panel.own .item-head { background: var(--pane); text-shadow: inherit; }
.panel.own h2 { text-shadow: inherit; }
.panel.own .item-head::before, .panel.own .item-head::after { content: none !important; }
</style>
