<script lang="ts">
import type { ParsedItem as Item } from "../item/parser";
/** The saved craft shown, and the copied item it was opened over: found again after the price check. */
const shown: { over: Item | null; item: Item | null } = { over: null, item: null };
</script>

<script setup lang="ts">
// Advanced Crafting with its saved crafts: the item copied, or a saved craft in its place, or only
// the list when there is neither.
import { computed, nextTick, ref, shallowRef, watch } from "vue";
import AppIcon from "./AppIcon.vue";
import AdvancedCrafting from "./AdvancedCrafting.vue";
import SavedList from "./SavedList.vue";
import { modData } from "../mod-data";
import { languagesOf, loadLanguages } from "../item/local-data";
import { t } from "../i18n";
import { gameName } from "../i18n-game";
import { prices, valueLabel } from "../prices";
import type { ParsedItem } from "../item/parser";
import { craftSessions, currentState, stepsCost } from "../item/craft-simulation";
import { INSTILLING } from "../item/craft-catalogue";
import { workOf } from "../item/item-work";
import { aboutCraft, itemLabel, mainMethod, openCraft, packCraft, type SavedEntry } from "../item/saved-work";

const props = defineProps<{ item: ParsedItem | null; units?: string[]; showChances?: boolean }>();
const emit = defineEmits<{ layout: []; back: [] }>();

const over = () => props.item && workOf(props.item);
const loaded = shallowRef<ParsedItem | null>(shown.over === over() ? shown.item : null);
function show(item: ParsedItem | null) {
  loaded.value = item;
  Object.assign(shown, { over: over(), item });
}
// The same item copied again keeps the saved craft opened over it.
watch(over, () => show(null));
const current = computed(() => loaded.value ?? props.item);
const craft = ref<InstanceType<typeof AdvancedCrafting> | null>(null);

const session = computed(() => craft.value?.session);
/** The item as the steps leave it. */
const simulated = computed(() => (session.value ? currentState(session.value).item : current.value));
const about = computed(() => (session.value ? aboutCraft(session.value) : null));
const suggested = computed(() => {
  if (!session.value) return "";
  const method = mainMethod(session.value);
  return itemLabel(session.value.start.item) + (method ? `: ${method === INSTILLING ? t(method) : gameName(method)}` : "");
});
const pack = () => packCraft(craft.value!.session, craft.value!.draft());
/** The steps, or the marks of the one being prepared: the item alone can be copied again. */
function work(): string {
  if (!craft.value) return "";
  const { marks } = craft.value.draft();
  const { start, steps } = craft.value.session;
  return steps.length || marks.length ? JSON.stringify([start, steps, marks]) : "";
}
async function open(entry: SavedEntry) {
  // Its item can be in a language not met yet since the start.
  await loadLanguages(languagesOf(JSON.stringify(entry.data)));
  const read = openCraft(entry.data, entry.version, modData);
  if (!read) return null;
  // Kept by its own item: the copied item's steps stay where they are.
  const { item } = read.session.start;
  craftSessions.set(item, read.session);
  show(item);
  await nextTick();
  await craft.value?.prepare(read.draft);
  return read.problems;
}
function cost(materials: { name: string; count: number }[]): string {
  if (!props.units?.length) return "";
  const { total, missing } = stepsCost([{ materials }], prices.snapshot?.values);
  if (!total) return t("price unknown");
  const price = valueLabel(total, props.units);
  return missing.length ? t("{price}, some prices missing", { price }) : price;
}
</script>

<template>
  <section class="crafting">
    <header class="item-head">
      <h2>{{ t("Advanced Crafting") }}</h2>
      <p v-if="simulated" class="meta">
        <template v-if="simulated.name">{{ simulated.name }} · </template>{{ simulated.baseLabel ?? gameName(simulated.baseType) }} · {{ t(simulated.rarity) }}<template v-if="simulated.itemLevel"> · ilvl {{ simulated.itemLevel }}</template>
      </p>
    </header>
    <SavedList kind="craft" :suggested="suggested" :about="about" :pack="pack" :work="work" :open="open" :cost="cost" :unfolded="!current" :leave="loaded && item ? t('Back to the copied item') : undefined" @leave="show(null)" @layout="emit('layout')" />
    <AdvancedCrafting v-if="current" ref="craft" :item="current" :units="units" :show-chances="showChances" :saved="!!loaded" @back="emit('back')" @layout="emit('layout')" />
    <template v-else>
      <p class="pane">{{ t("No item copied: open a saved craft above, or put the cursor over an item in the game and press the shortcut again.") }}</p>
      <p><button type="button" class="back" @click="emit('back')"><AppIcon name="chevron-left" /> {{ t("Close Advanced Crafting") }}</button></p>
    </template>
  </section>
</template>

<style scoped>
.crafting { display: flex; flex-direction: column; gap: 0.25em; color: var(--text2); }
.item-head { margin: 0; }
h2 { font-size: calc(var(--u) * 1.3); }
p { margin: 0; font-size: calc(var(--u) * 0.93); line-height: 1.32; }
.meta { margin-top: 0.1em; color: var(--text); font-size: calc(var(--u) * 0.87); }
</style>
