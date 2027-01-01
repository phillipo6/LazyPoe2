<script setup lang="ts">
// Screen read: the modifiers read on screen (Well of Souls' options…), with the tier each one
// would be on the item on screen. Heart of the Well's have one range each, and its whole list.
import { computed, nextTick, onMounted, ref, watch } from "vue";
import { modData } from "../mod-data";
import { tierClass } from "../glass";
import { t } from "../i18n";
import { gameName } from "../i18n-game";
import { frenchModText, localData } from "../item/french";
import type { ParsedItem } from "../item/parser";
import { readTiers, wellFamilies, wellText, type TierMatch } from "../item/screen-families";
import type { ScreenLanguage } from "../item/screen-language";
import { values, type ScreenLine } from "../item/screen-read";
import { screenMessage } from "../screen-message";
import type { Settings } from "../settings";
import UnreadGameNote from "./UnreadGameNote.vue";
import WellModList from "./WellModList.vue";

const props = defineProps<{
  lines: ScreenLine[];
  error?: string | null;
  /** The last item checked. */
  item: ParsedItem | null;
  settings?: Settings | null;
  /** The unique another window recognised in these lines. */
  unique?: string;
  pinned?: boolean;
}>();
const emit = defineEmits<{ back: []; layout: [] }>();

const read = computed(() => readTiers(props.item, props.lines, modData, props.unique));
const matches = computed(() => read.value.matches);
/** A tier in the words of the game on screen. */
const tierText = (m: TierMatch) => wellText(m.family, read.value.language) ?? frenchModText(m.tier?.text ?? "", localData(modData, read.value.language));
/** The item checked, when the tiers are its own. */
const checked = computed(() => read.value.target.item);
const message = computed(() => screenMessage(read.value.target, matches.value, props.settings));
const showLines = ref(false);

/** The unique whose list can be shown. Open, it stays through a read of something else, without its marks. */
const listed = ref<{ unique: string; language: ScreenLanguage } | null>(null);
const listOpen = ref(false);
watch(
  read,
  ({ target, language }) => {
    if (target.unique) listed.value = { unique: target.unique, language };
    else if (!listOpen.value) listed.value = null;
  },
  { immediate: true },
);
const listMatches = computed(() => (read.value.target.unique === listed.value?.unique ? matches.value : []));

const pct = (roll?: number) => (roll === undefined ? "" : `${Math.round(roll * 100)}%`);

watch([matches, showLines, listOpen], () => nextTick(() => emit("layout")));
onMounted(() => nextTick(() => emit("layout")));
</script>

<template>
  <section class="screen-read">
    <header class="item-head">
      <h2>{{ t("Read on screen") }}</h2>
      <p class="experimental">{{ t("Experimental OCR: a line may be missed or misread") }}</p>
    </header>
    <p v-if="message" :class="message.kind === 'unknown' ? 'note-warn' : 'pane'">
      <strong>{{ message.text }}</strong
      ><template v-if="message.kind === 'item' && checked?.name && !read.target.unique"> · {{ checked.name }}</template
      ><template v-if="message.kind === 'item' && checked?.itemLevel"> · ilvl {{ checked.itemLevel }}</template>
    </p>
    <p v-if="error" class="error note-bad">{{ t(error) }}</p>

    <ul v-if="matches.length" class="found">
      <li v-for="(m, i) in matches" :key="i">
        <span v-if="m.range && m.tier" class="tier place">{{ pct(m.roll) || "=" }}</span>
        <span v-else class="tier" :class="[tierClass(m.rank), { unknown: !m.tier }]"
          >{{ m.rank ? `T${m.rank}` : m.range ? "?" : "T?" }}<span v-if="m.of" class="of">/{{ m.of }}</span></span
        >
        <span class="body">
          <span class="text" :class="{ abyssal: m.family.abyssal }"
            ><span v-if="m.family.abyssal" class="mark">◆ </span>{{ (m.shown ?? m.text).replace("\n", " · ") }}</span
          >
          <span class="detail">
            <template v-if="m.tier">{{ tierText(m).replace("\n", " · ") }}<template v-if="m.range && m.roll === undefined"> · {{ t("fixed value") }}</template><template v-else-if="m.roll !== undefined"> · {{ t("roll {pct}", { pct: pct(m.roll) }) }}</template></template>
            <template v-else-if="m.unsure">{{ t("The tier depends on the item.") }}</template>
            <template v-else-if="m.range && !values(m.text).length">{{ tierText(m) }} · {{ t("The value couldn't be read.") }}</template>
            <template v-else-if="m.range">{{ tierText(m) }} · {{ t("The value read is out of this range: it may be misread.") }}</template>
            <template v-else>{{ t("The value read fits no tier: it may be misread.") }}</template>
            <template v-if="m.family.lord"> · {{ m.family.lord }}</template>
            <template v-if="m.tier && !m.family.abyssal && checked?.itemLevel && m.tier.level > checked.itemLevel">
              · {{ t("needs item level {n}", { n: m.tier.level }) }}</template
            >
          </span>
        </span>
      </li>
    </ul>
    <p v-else-if="read.target.base && !error" class="pane none">
      {{ t("No modifier of this item recognised on screen ({n} lines read).", { n: lines.length }) }}
    </p>

    <p v-if="read.target.unique && matches.length" class="pane one-range">{{ t("Each of these modifiers has a single range, no tiers. The percentage is where the value falls in it.") }}</p>
    <template v-if="listed">
      <button class="show-list" :aria-expanded="listOpen" @click="listOpen = !listOpen">
        {{ t(listOpen ? "Hide the possible modifiers of {item}" : "All the possible modifiers of {item} ({n})", { item: gameName(listed.unique), n: wellFamilies(listed.unique, modData).length }) }}
      </button>
      <template v-if="listOpen">
        <WellModList :unique="listed.unique" :language="listed.language" :matches="listMatches" @layout="emit('layout')" />
        <p v-if="!pinned" class="pane one-range">{{ t("Pin this window (at the top) to keep the list on screen while you play.") }}</p>
      </template>
    </template>

    <UnreadGameNote v-if="!matches.length" class="pane" />

    <footer class="actions">
      <button @click="emit('back')">{{ t("Back to the item") }}</button>
      <button v-if="lines.length" class="quiet" @click="showLines = !showLines">
        {{ t(showLines ? "Hide the text read" : "Show the text read") }}
      </button>
    </footer>
    <pre v-if="showLines" class="pane raw">{{ lines.map((l) => l.text).join("\n") }}</pre>
  </section>
</template>

<style scoped>
.screen-read { display: flex; flex-direction: column; gap: 0.25em; }
.item-head { margin: 0; }
h2 { font-size: calc(var(--u) * 1.3); }
p { margin: 0; }
.experimental { font-size: calc(var(--u) * 0.87); }
.none { color: var(--text2); }
.found { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 0.15em; }
.found li { display: flex; gap: 0.6em; align-items: center; padding: 0.3em 0.7em; background: var(--pane); border-radius: 5px; }
.tier { min-width: 3.2em; }
.tier .of { font-weight: 400; font-size: 0.86em; }
.tier.unknown { border-style: dashed; color: var(--warn); }
.body { display: flex; flex-direction: column; }
.text { color: var(--current-mods); }
.text.abyssal, .mark { color: var(--abyssal); }
.detail { color: var(--muted); font-size: calc(var(--u) * 0.87); }
.tier.place { min-width: 3.6em; }
.one-range { color: var(--text2); font-size: calc(var(--u) * 0.87); }
.show-list { padding: 0.5em 0.9em; text-align: left; }
.actions { display: flex; gap: 0.25em; }
.actions button { padding: 0.5em 0.9em; }
.raw { margin: 0; max-height: 14em; overflow: auto; color: var(--text2); font: 400 calc(var(--u) * 0.84)/1.3 var(--font); white-space: pre-wrap; }
</style>
