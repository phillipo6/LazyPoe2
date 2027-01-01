<script setup lang="ts">
// Advanced Crafting, the guided recipes (experimental): a ring, an Energy Shield helmet or a body
// armour, what the user accepts on it, then the next thing to do. It only advises, as Method 1 does.
import { computed, ref, watch } from "vue";
import { openUrl } from "@tauri-apps/plugin-opener";
import AppIcon from "./AppIcon.vue";
import CraftAdvice from "./CraftAdvice.vue";
import { modData } from "../mod-data";
import { t } from "../i18n";
import { itemModText } from "../i18n-game";
import { anyModText, firstChoice, goalRules, slotProblem, tierProblem, wantedFamily, type Said, type SlotProblem, type WantedMod } from "../item/craft-method-goal";
import {
  acceptedMod, defaultGoal, keepRecipe, RECIPE_CREDIT, RECIPE_IDS, recipeBlocked, recipeFamilies, recipeFor, recipeOf, recipeProblems, RECIPES, recipeWarnings,
  type RecipeGoal,
} from "../item/craft-recipes";
import { planRecipe } from "../item/craft-recipe-plan";
import type { ParsedItem } from "../item/parser";
import type { AffixKind, ModFamily } from "../item/possible-mods";

const props = defineProps<{
  /** The item as the steps leave it. */
  item: ParsedItem;
  /** The item shown, before any step: the goal is kept with it. */
  source: ParsedItem;
  priced?: boolean;
  costOf: (materials: { name: string; count: number }[]) => string;
}>();
const emit = defineEmits<{ open: [action: { method: string; omens: string[] }]; layout: [] }>();

const shown = ref(false);
const goal = ref<RecipeGoal | null>(null);
const carried = ref(false);
const editing = ref(true);
/** What is ticked; null: the recipe's own proposal. */
const draft = ref<RecipeGoal | null>(null);
watch(() => props.source, (source) => {
  const kept = recipeOf(source, modData);
  shown.value = !!kept;
  goal.value = kept?.goal ?? null;
  carried.value = !!kept?.carried;
  draft.value = kept?.goal ?? null;
  editing.value = !kept;
  if (kept) keepRecipe(source, kept.goal, modData);
}, { immediate: true });

const blocked = computed(() => (shown.value ? recipeBlocked(props.item, modData) : undefined));
const suits = computed(() => (shown.value ? recipeFor(props.item, modData) : undefined));
const chosen = computed(() => (suits.value ? (draft.value?.recipe === suits.value ? draft.value : undefined) ?? defaultGoal(suits.value, props.item, modData) : undefined));
const rules = computed(() => (shown.value ? goalRules(props.item, modData) : undefined));
const choices = computed(() => rules.value?.choices);
/** Why the item can't have a modifier, whatever else is accepted. */
const whyNot = (wanted: WantedMod) => rules.value && slotProblem({}, "final", wanted, rules.value);
/** A modifier the user adds: also at the tier the item has it Fractured. */
const fitting = (family: ModFamily): WantedMod => { const w = acceptedMod(family, props.item); return { ...w, tier: Math.max(w.tier, firstChoice(family, rules.value!).tier) }; };
const because = (why?: SlotProblem) => (why ? ` — ${tell(why)}` : "");
const textOf = (family: ModFamily, tier = 1) => itemModText((family.allTiers.find((x) => x.tier === tier) ?? family.allTiers[0]!).text, props.item.language).split("\n").join(" / ");
const wantedOf = (family: ModFamily) => chosen.value?.wanted.find((w) => w.kind === family.kind && w.type === family.type);

/** The recipe's own modifiers, then the ones the user added. */
const groups = computed(() => {
  if (!editing.value || !suits.value || !choices.value || !chosen.value) return [];
  const own = recipeFamilies(suits.value, props.item, modData);
  const listed = [...own, ...chosen.value.wanted.flatMap((w) => (own.some((f) => f.kind === w.kind && f.type === w.type) ? [] : wantedFamily(w, choices.value!) ?? []))];
  const { usual } = choices.value;
  return (["prefix", "suffix"] as const).map((kind) => ({
    kind,
    title: kind === "prefix" ? "Prefixes" : "Suffixes",
    rows: listed.filter((f) => f.kind === kind).map((family) => ({
      family,
      key: `${kind}:${family.type}`,
      text: textOf(family, wantedOf(family)?.tier),
      wanted: wantedOf(family),
      why: whyNot(wantedOf(family) ?? fitting(family)),
    })),
    // Kept from another base: only to be unticked.
    strays: chosen.value!.wanted.filter((w) => w.kind === kind && !wantedFamily(w, choices.value!)).map((w) => ({ w, text: itemModText(anyModText(w, modData), props.item.language).split("\n").join(" / ") })),
    more: (kind === "prefix" ? usual.prefixes : usual.suffixes).filter((f) => !listed.some((x) => x.kind === kind && x.type === f.type))
      .map((f) => ({ type: f.type, text: textOf(f), why: whyNot(fitting(f)) })).sort((a, b) => a.text.localeCompare(b.text)),
  }));
});
const change = (wanted: WantedMod[]) => { draft.value = { recipe: suits.value!, wanted }; };
function toggle(family: ModFamily) {
  const { wanted } = chosen.value!;
  const at = wantedOf(family);
  change(at ? wanted.filter((w) => w !== at) : [...wanted, fitting(family)]);
}
const accept = (family: ModFamily, tier: number) => { const at = wantedOf(family); change(chosen.value!.wanted.map((w) => (w === at ? { ...w, tier } : w))); };
function add(kind: AffixKind, event: Event) {
  const select = event.target as HTMLSelectElement;
  const family = choices.value && wantedFamily({ kind, type: select.value }, choices.value);
  if (family) toggle(family);
  select.value = "";
}
const valueOf = (event: Event) => Number((event.target as HTMLSelectElement).value);

const problems = computed(() => (editing.value && chosen.value ? recipeProblems(chosen.value, props.item, modData) : []));
const warnings = computed(() => (chosen.value && !blocked.value ? recipeWarnings(editing.value ? chosen.value : goal.value ?? chosen.value, props.item, modData) : []));
function start() {
  if (!chosen.value || problems.value.length) return;
  goal.value = chosen.value;
  carried.value = false;
  editing.value = false;
  keepRecipe(props.source, goal.value, modData);
}
function edit() {
  draft.value = goal.value;
  editing.value = true;
}
function forget() {
  goal.value = draft.value = null;
  carried.value = false;
  editing.value = true;
  keepRecipe(props.source, undefined, modData);
}

const plan = computed(() => (shown.value && goal.value && !editing.value ? planRecipe(props.item, goal.value, modData) : undefined));
const title = computed(() => {
  const p = plan.value;
  return !p ? "" : p.state === "done" ? t("End of the recipe") : p.state === "restart" ? t("This item is lost for the recipe") : t("Step {n} of {total}", { n: p.step, total: RECIPES[goal.value!.recipe].steps });
});
/** A modifier of the item: a simulated one is in English, as the possible ones. */
function modName(index: number): string {
  const mod = props.item.mods[index]!;
  return ("family" in mod ? mod.lines.map((line) => itemModText(line, props.item.language)) : mod.lines).join(" / ");
}
const affixes = computed(() => props.item.mods.flatMap((m, index) => (m.kind === "prefix" || m.kind === "suffix" ? [{ index, got: !!plan.value?.got.includes(index), said: plan.value?.got.includes(index) ? t("Accepted") : plan.value?.hidden.includes(index) ? t("Not revealed yet") : plan.value?.unread.includes(index) ? t("Not recognised") : t("Not in your choice"), fractured: !!m.qualifier?.includes("Fractured") }] : [])));
const tell = (s: Said) => t(s.text, s.vars);

watch([shown, editing, draft, plan], () => emit("layout"), { flush: "post" });
</script>

<template>
  <div class="guide">
    <button type="button" class="toggle" :aria-expanded="shown" @click="shown = !shown">
      <AppIcon :name="shown ? 'chevron-down' : 'chevron-right'" /> <strong>{{ t("Guided recipes") }}</strong> <span class="badge">{{ t("Experimental") }}</span>
      <span class="hint">{{ t("Ring, Energy Shield helmet, body armour: LazyPoe2 reads the item and says the next step.") }}</span>
    </button>
    <div v-if="shown" class="pane body">
      <ul class="recipes">
        <li v-for="id in RECIPE_IDS" :key="id" :class="{ mine: id === suits }">
          <span class="mark" aria-hidden="true">{{ id === suits ? "✓" : "–" }}</span>
          <span><strong>{{ t(RECIPES[id].name) }}</strong> <span class="hint">{{ id === suits ? t("Suits this item") : t("Made for {what}", { what: t(RECIPES[id].needs) }) }}</span></span>
        </li>
      </ul>
      <p v-if="blocked && editing" class="warn note-warn">{{ tell(blocked) }}</p>
      <!-- What is accepted. -->
      <template v-else-if="editing && chosen">
        <p class="hint">{{ t("Tick the modifiers you accept, each with the worst tier. The recipe looks for any of them, three prefixes and three suffixes at most.") }}</p>
        <fieldset v-for="g in groups" :key="g.kind">
          <legend>{{ t(g.title) }}</legend>
          <div v-for="r in g.rows" :key="r.key" class="row">
            <label :class="{ off: !r.wanted }"><input type="checkbox" :checked="!!r.wanted" :disabled="!!r.why && !r.wanted" @change="toggle(r.family)" /> <span>{{ r.text }} <span v-if="r.family.abyssal" class="hint">{{ t("Bones only") }}</span> <span v-if="r.why" :class="r.wanted ? 'warn' : 'hint'">{{ tell(r.why) }}</span></span></label>
            <select v-if="r.wanted" :aria-label="t('Worst tier accepted: {slot}', { slot: r.text })" :value="String(r.wanted.tier)" @change="accept(r.family, valueOf($event))">
              <option v-for="x in r.family.allTiers" :key="x.tier" :value="String(x.tier)" :disabled="x.tier !== r.wanted.tier && !!tierProblem({ ...r.wanted, tier: x.tier }, r.family, rules!)">{{ x.tier === 1 ? t("T1 only") : t("T{tier} or better", { tier: x.tier }) }}</option>
            </select>
          </div>
          <div v-for="s in g.strays" :key="s.w.type" class="row">
            <label><input type="checkbox" checked @change="change(chosen!.wanted.filter((w) => w !== s.w))" /> <span>{{ s.text }} <span class="warn">{{ t("Not on this base") }}</span></span></label>
          </div>
          <select v-if="g.more.length" class="more" :aria-label="g.kind === 'prefix' ? t('Accept another prefix…') : t('Accept another suffix…')" @change="add(g.kind, $event)">
            <option value="">{{ g.kind === "prefix" ? t("Accept another prefix…") : t("Accept another suffix…") }}</option>
            <option v-for="m in g.more" :key="m.type" :value="m.type" :disabled="!!m.why">{{ m.text }}{{ because(m.why) }}</option>
          </select>
        </fieldset>
        <p v-for="(p, i) in problems" :key="`p${i}`" class="warn">{{ tell(p) }}</p>
        <p v-for="(w, i) in warnings" :key="`w${i}`" class="hint">{{ tell(w) }}</p>
        <p class="buttons">
          <button type="button" class="apply" :disabled="!!problems.length" @click="start">{{ t("Guide me") }}</button>
          <button v-if="goal" type="button" @click="editing = false">{{ t("Keep the current goal") }}</button>
        </p>
      </template>

      <template v-else-if="plan">
        <p v-if="carried" class="hint">{{ t("Goal kept from the last item of the same base and item level. The plan is read again from this copy.") }}</p>
        <ul v-if="affixes.length" class="affixes">
          <li v-for="m in affixes" :key="m.index" :class="{ got: m.got }">
            <span class="mark" aria-hidden="true">{{ m.got ? "✓" : "–" }}</span>
            <span>{{ modName(m.index) }} <span class="hint">{{ m.said }}<template v-if="m.fractured"> · {{ t("Fractured") }}</template></span></span>
          </li>
        </ul>
        <p class="buttons">
          <button type="button" @click="edit">{{ t("Change the goal") }}</button>
          <button type="button" @click="forget">{{ t("Forget it") }}</button>
        </p>
        <CraftAdvice :plan="plan" :title="title" :marks="plan.marks?.map(modName)" :others-title="plan.action ? t('Or:') : t('If you want:')" :slot-name="modName" :priced="priced" :cost-of="costOf" @open="emit('open', $event)" />
        <p v-for="(w, i) in warnings" :key="`w${i}`" class="hint">{{ tell(w) }}</p>
        <p class="hint">{{ t("Do the step in the game, then add the result you got below, or copy the item again: the plan follows the item. It is advice, never a promise of the result.") }}</p>
      </template>
      <p class="hint credit">
        {{ RECIPE_CREDIT.author ? t("Adapted from a Reddit post by {author}.", { author: RECIPE_CREDIT.author }) : t("Adapted from a Reddit post by a player of the community.") }}
        <button v-if="RECIPE_CREDIT.url" type="button" class="small" @click="openUrl(RECIPE_CREDIT.url)">{{ t("Open the post") }}</button>
      </p>
    </div>
  </div>
</template>

<style scoped>
p { margin: 0.3em 0; font-size: calc(var(--u) * 0.93); line-height: 1.32; }
ul { list-style: none; margin: 0.3em 0; padding: 0; }
.guide { margin-top: 0.3em; }
.hint { color: var(--muted); font-size: calc(var(--u) * 0.88); font-weight: 400; }
.warn { color: var(--warn); }
.toggle { display: flex; flex-wrap: wrap; align-items: center; gap: 0 0.5em; width: 100%; padding: 0.4em 0.95em; background: var(--pane); border-radius: 5px; }
.toggle .hint { color: var(--text2); }
.body { margin-top: 0.15em; }
li { display: flex; gap: 0.5em; padding: 0.1em 0; font-size: calc(var(--u) * 0.93); line-height: 1.3; overflow-wrap: anywhere; }
.recipes li:not(.mine) { color: var(--muted); }
.mine, .got { color: var(--good); }
.mine strong { color: var(--text); }
.mark { flex: none; width: 1em; text-align: center; font-weight: 800; }
fieldset { margin: 0.4em 0 0; padding: 0; border: 0; min-width: 0; }
legend { padding: 0; font-size: calc(var(--u) * 0.93); font-weight: 700; }
.row { display: flex; align-items: center; gap: 0.6em; margin-top: 0.15em; }
.row label { display: flex; flex: 1 1 auto; align-items: baseline; gap: 0.45em; min-width: 0; font-size: calc(var(--u) * 0.93); line-height: 1.3; overflow-wrap: anywhere; }
.row label.off { color: var(--muted); }
.row select { flex: 0 0 auto; }
.more { width: 100%; margin-top: 0.3em; }
.buttons { display: flex; flex-wrap: wrap; gap: 0.35em; }
.credit { border-top: 1px solid var(--line2); margin-top: 0.5em; padding-top: 0.3em; }
</style>
