<script setup lang="ts">
// Advanced Crafting, "Method 1" (experimental): the item wanted, then the next thing to do for it.
// It only advises: the steps are opened and added in Advanced Crafting, as any other.
import { computed, ref, watch } from "vue";
import AppIcon from "./AppIcon.vue";
import CraftAdvice from "./CraftAdvice.vue";
import { modData } from "../mod-data";
import { t } from "../i18n";
import { itemModText } from "../i18n-game";
import { planMethod } from "../item/craft-method";
import {
  anyModText, firstChoice, GOAL_SLOTS, goalOf, goalProblems, goalRules, goalWarnings, keepGoal, methodBlocked, SLOT_LABELS, slotProblem, tierProblem, wantedFamily,
  type GoalSlot, type MethodGoal, type Said, type SlotProblem, type WantedMod,
} from "../item/craft-method-goal";
import type { ParsedItem } from "../item/parser";
import type { AffixKind, ModFamily } from "../item/possible-mods";

const props = defineProps<{
  /** The item as the steps leave it. */
  item: ParsedItem;
  /** The item shown, before any step: the goal is kept with it. */
  source: ParsedItem;
  priced?: boolean;
  /** What several materials cost together, "" when a price is missing. */
  costOf: (materials: { name: string; count: number }[]) => string;
}>();
const emit = defineEmits<{ open: [action: { method: string; omens: string[] }]; layout: [] }>();

const kept = goalOf(props.source, modData);
const shown = ref(!!kept);
const goal = ref<MethodGoal | null>(kept?.goal ?? null);
const carried = ref(!!kept?.carried);
const draft = ref<MethodGoal>({ ...kept?.goal });
const editing = ref(!kept);
if (kept) keepGoal(props.source, kept.goal, modData);
watch(() => props.source, (source) => {
  const next = goalOf(source, modData);
  shown.value = !!next;
  goal.value = next?.goal ?? null;
  carried.value = !!next?.carried;
  draft.value = { ...next?.goal };
  editing.value = !next;
  if (next) keepGoal(source, next.goal, modData);
});

const blocked = computed(() => methodBlocked(props.item, modData));
const rules = computed(() => (shown.value ? goalRules(props.item, modData) : undefined));
const choices = computed(() => rules.value?.choices);
/** The goal followed, once the item can't have it any more: it is shown to be corrected. A Fractured
 *  modifier is the plan's business: it says to take another base. */
const broken = computed(() => !!goal.value && !blocked.value && shown.value && goalProblems(goal.value, props.item, modData).some((p) => !p.fixed));
const choosing = computed(() => editing.value || broken.value);
const textOf = (family: ModFamily, tier = 1) => itemModText((family.allTiers.find((x) => x.tier === tier) ?? family.allTiers[0]!).text, props.item.language).split("\n").join(" / ");
const keyOf = (w?: Pick<WantedMod, "kind" | "type">) => (w ? `${w.kind}:${w.type}` : "");
/** The lists of a slot, each choice with what keeps it out: FINAL MOD also has the modifiers only a bone gives. */
function groupsOf(slot: GoalSlot) {
  const { usual, final } = choices.value!;
  const group = (title: string, families: ModFamily[]) => {
    const rows = families.map((f) => {
      const first = firstChoice(f, rules.value!);
      return { key: keyOf(first), text: textOf(f, first.tier), why: slotProblem(draft.value, slot, first, rules.value!) };
    }).sort((a, b) => a.text.localeCompare(b.text));
    // A full side is said once, on its title.
    return { title, rows, full: rows.find((r) => r.why?.side)?.why };
  };
  const only = (families: ModFamily[]) => families.filter((f) => f.abyssal);
  const groups = [group("Prefixes", usual.prefixes), group("Suffixes", usual.suffixes)];
  if (slot === "final") groups.push(group("Desecrated-only prefixes", only(final.prefixes)), group("Desecrated-only suffixes", only(final.suffixes)));
  return groups.filter((g) => g.rows.length);
}
const titleOf = (g: { title: string; full?: SlotProblem }) => (g.full && /^(Pre|Suf)fixes$/.test(g.title) ? tell(g.full) : t(g.title) + because(g.full));
const lists = computed(() => (choices.value && choosing.value ? new Map(GOAL_SLOTS.map((slot) => [slot, groupsOf(slot)])) : undefined));
/** A choice its list doesn't have, kept from another item: shown, so that it can be changed. */
const stray = (slot: GoalSlot) => draft.value[slot] && !lists.value?.get(slot)?.some((g) => g.rows.some((r) => r.key === keyOf(draft.value[slot])));
const strayText = (slot: GoalSlot) => itemModText(anyModText(draft.value[slot]!, modData), props.item.language).split("\n").join(" / ");
const familyOf = (slot: GoalSlot, of: MethodGoal | null) => (of?.[slot] && choices.value ? wantedFamily(of[slot]!, choices.value) : undefined);
const valueOf = (event: Event) => (event.target as HTMLSelectElement).value;
function choose(slot: GoalSlot, key: string) {
  const { [slot]: _, ...rest } = draft.value;
  const [kind, type] = key.split(":") as [AffixKind, string];
  const family = key && choices.value ? wantedFamily({ kind, type }, choices.value) : undefined;
  draft.value = family ? { ...rest, [slot]: firstChoice(family, rules.value!) } : rest;
}
const accept = (slot: GoalSlot, tier: number) => { draft.value = { ...draft.value, [slot]: { ...draft.value[slot]!, tier } }; };
const tiersOf = (slot: GoalSlot) => {
  const family = familyOf(slot, draft.value);
  return family?.allTiers.map((x) => ({ ...x, why: tierProblem({ ...draft.value[slot]!, tier: x.tier }, family, rules.value!) })) ?? [];
};
const problems = computed(() => (choosing.value && shown.value ? goalProblems(draft.value, props.item, modData) : []));
const problemOf = (slot: GoalSlot) => problems.value.find((p) => p.slot === slot);
const warnings = computed(() => {
  if (!shown.value) return [];
  const said: Said[] = goalWarnings(choosing.value ? draft.value : goal.value ?? {}, props.item, modData);
  // Said before the plan does: this goal asks for another base.
  const plan = choosing.value && !problems.value.length ? planMethod(props.item, draft.value, modData) : undefined;
  return plan?.state === "restart" ? [...plan.why, ...said] : said;
});

function start() {
  if (problems.value.length) return;
  goal.value = { ...draft.value };
  carried.value = false;
  editing.value = false;
  keepGoal(props.source, goal.value, modData);
}
function keepCurrent() {
  draft.value = { ...goal.value };
  editing.value = false;
}
function change() {
  draft.value = { ...goal.value };
  editing.value = true;
}
function forget() {
  goal.value = null;
  draft.value = {};
  carried.value = false;
  editing.value = true;
  keepGoal(props.source, undefined, modData);
}

const plan = computed(() => (shown.value && goal.value && !choosing.value ? planMethod(props.item, goal.value, modData) : undefined));
const wanted = computed(() =>
  GOAL_SLOTS.flatMap((slot) => {
    const family = familyOf(slot, goal.value);
    return family ? [{ slot, text: textOf(family, goal.value![slot]!.tier), tier: goal.value![slot]!.tier, got: plan.value?.got[slot] !== undefined, fractured: plan.value?.got[slot] !== undefined && !!props.item.mods[plan.value.got[slot]!]?.qualifier?.includes("Fractured"), why: rules.value && slotProblem(goal.value!, slot, goal.value![slot]!, rules.value) }] : [];
  }),
);
const tell = (s: Said) => t(s.text, s.vars);
const because = (why?: SlotProblem) => (why ? ` — ${tell(why)}` : "");
const title = computed(() => {
  const p = plan.value;
  return !p ? "" : p.state === "done" ? t("Goal reached") : p.state === "restart" ? t("Start again with another base") : t("Step {n} of 12", { n: p.step });
});

watch([shown, choosing, draft, plan], () => emit("layout"), { flush: "post" });
</script>

<template>
  <div class="guide">
    <button type="button" class="toggle" :aria-expanded="shown" @click="shown = !shown">
      <AppIcon :name="shown ? 'chevron-down' : 'chevron-right'" /> <strong>{{ t("Method 1") }}</strong> <span class="badge">{{ t("Experimental") }}</span>
      <span class="hint">{{ t("Choose the item you want: LazyPoe2 says what to do next, step by step.") }}</span>
    </button>
    <div v-if="shown" class="pane body">
      <p v-if="blocked && choosing" class="warn note-warn">{{ tell(blocked) }}</p>
      <!-- The item wanted. -->
      <template v-else-if="choosing">
        <p class="hint">{{ t("Pick each modifier and the worst tier you accept. BIG MOD 1 is the one that will be Fractured: take the hardest to get. NICE MODS and FINAL MOD are optional.") }}</p>
        <div v-for="slot in GOAL_SLOTS" :key="slot" class="slot">
          <span class="name">{{ SLOT_LABELS[slot] }}</span>
          <select class="family" :class="{ wrong: problemOf(slot) }" :aria-label="SLOT_LABELS[slot]" :value="keyOf(draft[slot])" @change="choose(slot, valueOf($event))">
            <option value="">{{ !draft[slot] && (slot === "big1" || slot === "big2") ? t("Choose a modifier…") : t("None") }}</option>
            <option v-if="stray(slot)" :value="keyOf(draft[slot])">{{ strayText(slot) }}</option>
            <optgroup v-for="g in lists?.get(slot)" :key="g.title" :label="titleOf(g)">
              <option v-for="r in g.rows" :key="r.key" :value="r.key" :disabled="!!r.why && r.key !== keyOf(draft[slot])">{{ r.text }}{{ r.why?.side || r.key === keyOf(draft[slot]) ? "" : because(r.why) }}</option>
            </optgroup>
          </select>
          <select v-if="familyOf(slot, draft)" class="worst" :aria-label="t('Worst tier accepted: {slot}', { slot: SLOT_LABELS[slot] })" :value="String(draft[slot]!.tier)" @change="accept(slot, Number(valueOf($event)))">
            <option v-for="x in tiersOf(slot)" :key="x.tier" :value="String(x.tier)" :disabled="!!x.why && x.tier !== draft[slot]!.tier">{{ x.tier === 1 ? t("T1 only (level {level})", { level: x.level }) : t("T{tier} or better (level {level})", { tier: x.tier, level: x.level }) }}{{ x.why?.fixed ? because(x.why) : "" }}</option>
          </select>
          <p v-if="problemOf(slot)" class="warn why">{{ tell(problemOf(slot)!) }}</p>
        </div>
        <template v-for="(p, i) in problems" :key="`p${i}`"><p v-if="!p.slot" class="warn">{{ tell(p) }}</p></template>
        <p v-for="(w, i) in warnings" :key="`w${i}`" class="hint">{{ tell(w) }}</p>
        <p class="buttons">
          <button type="button" class="apply" :disabled="!!problems.length" @click="start">{{ t("Guide me") }}</button>
          <button v-if="goal && !broken" type="button" @click="keepCurrent">{{ t("Keep the current goal") }}</button>
        </p>
      </template>

      <template v-else-if="plan">
        <p v-if="carried" class="hint">{{ t("Goal kept from the last item of the same base and item level. The plan is read again from this copy.") }}</p>
        <ul class="wanted">
          <li v-for="w in wanted" :key="w.slot" :class="{ got: w.got }">
            <span class="mark" aria-hidden="true">{{ w.got ? "✓" : "–" }}</span>
            <span><strong>{{ SLOT_LABELS[w.slot] }}</strong> {{ w.text }} <span class="hint">{{ w.tier === 1 ? t("T1 only") : t("T{tier} or better", { tier: w.tier }) }} · {{ t(w.fractured ? "Fractured" : w.got ? "On the item" : "Missing") }}</span><span v-if="w.why && !w.got" class="warn">{{ because(w.why) }}</span></span>
          </li>
        </ul>
        <p class="buttons">
          <button type="button" @click="change">{{ t("Change the goal") }}</button>
          <button type="button" @click="forget">{{ t("Forget it") }}</button>
        </p>

        <CraftAdvice :plan="plan" :title="title" :others-title="t('Or:')" :slot-name="(slot) => SLOT_LABELS[slot]" :priced="priced" :cost-of="costOf" @open="emit('open', $event)" />
        <p v-for="(w, i) in warnings" :key="`w${i}`" class="hint">{{ tell(w) }}</p>
        <p class="hint">{{ t("Do the step in the game, then add the result you got below, or copy the item again: the plan follows the item. It is advice, never a promise of the result.") }}</p>
      </template>
    </div>
  </div>
</template>

<style scoped>
p { margin: 0.3em 0; font-size: calc(var(--u) * 0.93); line-height: 1.32; }
ul { list-style: none; margin: 0.3em 0; padding: 0; }
.hint { color: var(--muted); font-size: calc(var(--u) * 0.88); font-weight: 400; }
.warn { color: var(--warn); }
.toggle { display: flex; flex-wrap: wrap; align-items: center; gap: 0 0.5em; width: 100%; padding: 0.4em 0.95em; background: var(--pane); border-radius: 5px; }
.toggle .hint { color: var(--text2); }
.body { margin-top: 0.15em; }
.slot { display: flex; flex-wrap: wrap; align-items: center; gap: 0.2em 0.6em; margin-top: 0.3em; }
.slot .name { flex: 0 0 7em; font-size: calc(var(--u) * 0.93); font-weight: 700; }
.slot .family { flex: 1 1 14em; min-width: 0; }
.slot .worst { flex: 0 1 auto; }
.slot .wrong { border-color: var(--warn); }
.slot .why { flex: 1 0 100%; margin: 0; }
.buttons { display: flex; flex-wrap: wrap; gap: 0.35em; }
.wanted li { display: flex; gap: 0.5em; padding: 0.1em 0; font-size: calc(var(--u) * 0.93); line-height: 1.3; overflow-wrap: anywhere; }
.wanted .got, .wanted .got strong { color: var(--good); }
.wanted strong { color: var(--text); }
.mark { flex: none; width: 1em; text-align: center; font-weight: 800; }
</style>
