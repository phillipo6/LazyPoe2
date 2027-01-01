<script setup lang="ts" generic="Slot extends string | number">
// The step to do now, as a guided craft of Advanced Crafting says it: Method 1 and the recipes.
import { modData } from "../mod-data";
import { t } from "../i18n";
import { gameName } from "../i18n-game";
import { formatChance } from "../item/chances";
import { iconByName } from "../item/currency";
import type { PlanAction } from "../item/craft-method";
import type { Said } from "../item/craft-method-goal";

const props = defineProps<{
  title: string;
  plan: { state: string; before?: PlanAction<Slot>; action?: PlanAction<Slot>; others: PlanAction<Slot>[]; why: Said[]; expected?: Said; failed?: Said; chance?: number };
  /** Modifiers to mark, all in one pass. */
  marks?: string[];
  /** What the other advices are: "Or:" when there is a first one. */
  othersTitle: string;
  slotName: (slot: Slot) => string;
  priced?: boolean;
  /** What several materials cost together, "" when a price is missing. */
  costOf: (materials: { name: string; count: number }[]) => string;
}>();
const emit = defineEmits<{ open: [action: { method: string; omens: string[] }] }>();

const tell = (s: Said) => t(s.text, s.vars);
const nameOf = (a: PlanAction<Slot>) => [a.reveal ? t("Reveal at the Well of Souls") : (a.count ?? 1) > 1 ? `${a.count} × ${gameName(a.method)}` : gameName(a.method), ...a.omens.map(gameName)].join(" + ");
const icon = (name: string) => (modData.icons[name] ? iconByName(name) : undefined);
function cost(a: PlanAction<Slot>): string {
  const materials = [...(a.reveal ? [] : [{ name: a.method, count: a.count ?? 1 }]), ...a.omens.map((name) => ({ name, count: 1 }))];
  return props.priced && materials.length ? props.costOf(materials) || t("price unknown") : "";
}
const riskOf = (a: PlanAction<Slot>) =>
  a.risk && (a.risk.chance === undefined
    ? t("Risk: it can remove {slots}, among {n} modifiers.", { slots: a.risk.slots.map(props.slotName).join(", "), n: a.risk.of })
    : t("Risk: it can remove {slots}, among {n} modifiers: {chance} to lose one of them.", { slots: a.risk.slots.map(props.slotName).join(", "), n: a.risk.of, chance: formatChance(a.risk.chance) }));
</script>

<template>
  <div class="now" :class="plan.state" role="status">
    <h4>{{ title }}</h4>
    <p v-if="plan.before" class="before">
      <strong>{{ t("First, if you want: {name}", { name: nameOf(plan.before) }) }}</strong> <span class="price">{{ cost(plan.before) }}</span>
      <button type="button" class="small" @click="emit('open', plan.before)">{{ t("Open") }}</button><br />
      <span class="hint">{{ tell(plan.before.note!) }}</span>
    </p>
    <template v-if="plan.action">
      <p class="action">
        <template v-for="name in [plan.action.method, ...plan.action.omens]" :key="name"><img v-if="icon(name)" :src="icon(name)" alt="" /></template>
        <strong>{{ nameOf(plan.action) }}</strong> <span class="price">{{ cost(plan.action) }}</span>
        <button type="button" class="apply" @click="emit('open', plan.action)">{{ t("Open this step") }}</button>
      </p>
      <p v-if="plan.chance !== undefined">{{ t("Chance: {chance}", { chance: formatChance(plan.chance) }) }}</p>
      <p v-if="riskOf(plan.action)" class="bad">{{ riskOf(plan.action) }}</p>
      <p v-if="plan.action.unconfirmed" class="warn">{{ tell(plan.action.unconfirmed) }}</p>
      <template v-if="marks?.length">
        <p><strong>{{ t("Mark all of these:") }}</strong></p>
        <ul><li v-for="(m, i) in marks" :key="i">✕ {{ m }}</li></ul>
      </template>
    </template>
    <p v-for="(w, i) in plan.why" :key="i"><strong v-if="!i && plan.action">{{ t("Why:") }}</strong> {{ tell(w) }}</p>
    <p v-if="plan.expected"><strong>{{ t("What you want:") }}</strong> {{ tell(plan.expected) }}</p>
    <p v-if="plan.failed"><strong>{{ t("If not:") }}</strong> {{ tell(plan.failed) }}</p>
    <div v-if="plan.others.length" class="others">
      <p class="hint">{{ othersTitle }}</p>
      <p v-for="(o, i) in plan.others" :key="i">
        <strong>{{ nameOf(o) }}</strong> <span class="price">{{ cost(o) }}</span> <button type="button" class="small" @click="emit('open', o)">{{ t("Open") }}</button>
        <template v-if="o.note"><br /><span class="hint">{{ tell(o.note) }}</span></template>
        <template v-if="riskOf(o)"><br /><span class="bad">{{ riskOf(o) }}</span></template>
        <template v-if="o.unconfirmed"><br /><span class="warn">{{ tell(o.unconfirmed) }}</span></template>
      </p>
    </div>
  </div>
</template>

<style scoped>
p, li { margin: 0.3em 0; font-size: calc(var(--u) * 0.93); line-height: 1.32; }
h4 { margin: 0 0 0.2em; font-size: calc(var(--u) * 1.06); }
ul { list-style: none; margin: 0.3em 0; padding: 0 0 0 0.6em; overflow-wrap: anywhere; }
li { margin: 0.1em 0; }
.hint { color: var(--muted); font-size: calc(var(--u) * 0.88); font-weight: 400; }
.price { color: var(--accent); font-weight: 600; white-space: nowrap; }
/* Its own pane, whose title says how it stands. */
.now { margin: 0.45em 0; padding: 0.55em 0.9em; border-radius: 9px; background: var(--info-pane); }
.now.done { background: var(--good-pane); }
.now.restart, .now.stuck { background: var(--bad-pane); }
.now :is(.hint, .bad, .warn) { color: var(--text2); }
.now .bad { font-weight: 600; }
.now .bad::before { content: "⚠ "; }
.action { display: flex; flex-wrap: wrap; align-items: center; gap: 0.2em 0.5em; font-size: calc(var(--u) * 1); }
.action img { width: 1.75em; height: 1.75em; object-fit: contain; }
.others { border-top: 1px solid var(--line2); margin-top: 0.45em; }
</style>
