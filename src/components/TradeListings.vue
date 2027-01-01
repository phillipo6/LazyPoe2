<script setup lang="ts">
// The listings of a trade site search: price, age, seller, the listed item on request, a link to the
// trade site and, once the user turned it on, the site's Travel to Hideout. The price check and Advanced Trading show the same.
import { computed, nextTick, ref } from "vue";
import { openUrl } from "@tauri-apps/plugin-opener";
import AppIcon from "./AppIcon.vue";
import ItemCompare from "./ItemCompare.vue";
import { tierClass } from "../glass";
import { readable } from "../readable-color";
import TravelButton from "./TravelButton.vue";
import TravelInfo from "./TravelInfo.vue";
import { t } from "../i18n";
import { implicitLines } from "../item/implicits";
import { hasScores, implicitPoints, itemScore, listingLinePoints, listingScore, verdict, type ItemRules } from "../item/item-rules";
import { age, currencyIcon, currencyName } from "../item/listing";
import { listingAsItem } from "../item/listing-copy";
import { comparable, compareListing } from "../item/compare-listing";
import type { ParsedItem } from "../item/parser";
import { modData } from "../mod-data";
import { sellerQuery, shownAmount, type Listing } from "../item/trade-listing";
import { tradeUrl } from "../item/trade";
import { travelState, watchTravel } from "../travel";
import { PROPERTY_SORT_NAMES, type ListingSort } from "../item/listing-sort";

const props = defineProps<{
  listings: Listing[];
  league: string;
  /** The search as it is now, to open one seller's listings on the trade site. */
  query: () => object;
  /** Item check rules with points: each listing gets its gear score. */
  rules?: ItemRules;
  itemClass?: string;
  /** The copied item, to compare an opened listing with (none: no Compare button). */
  item?: ParsedItem | null;
  /** Verdicts the listings are coloured by (undefined: not coloured). */
  scoreLevels?: { min: number | null; max?: number | null; label: string; color?: string; listing?: string }[];
  /** The order of these listings (null: by price). Undefined: the lines of an opened item can't be clicked to sort. */
  sort?: ListingSort;
  /** A search is on its way: no other one is asked for. */
  busy?: boolean;
  /** These listings come from a click on a line: the first one opens, its lines in sight to click again. */
  openFirst?: boolean;
  /** The price check's simple view: the four cheapest, with their score, price, age and link only. */
  brief?: boolean;
}>();
const emit = defineEmits<{ layout: []; error: [text: string];
  /** A line of an opened item was clicked: the listings in its next order (see listing-sort.ts). */
  sort: [key: string] }>();
watchTravel();

/** The lines of an opened item that sort the listings, and the order they are in. */
const sortable = (key: string | undefined) => props.sort !== undefined && !!key;
const sortedBy = (key: string | undefined) => (key && props.sort?.key === key ? props.sort.dir : undefined);
/** What a click on the line does, and that it searches again. */
function sortTitle(key: string): string {
  const dir = sortedBy(key);
  const next = dir === "desc" ? t("Highest first. Click: lowest first.") : dir === "asc" ? t("Lowest first. Click: back to price order.") : t("Click: highest first.");
  return `${next} ${t("Each click searches the trade site again, unless the same order was answered in the last 2 minutes.")}`;
}
function clickSort(key: string) {
  if (!props.busy) emit("sort", key);
}
/** The value the site sorts by, when it isn't the one written on the line (20% quality, DPS). */
const sortedValue = (l: Listing, key: string | undefined) => (key && sortedBy(key) ? l.item?.sortValues?.[key] : undefined);

/** The rows of this table. */
const shown = computed(() => (props.brief ? props.listings.slice(0, 4) : props.listings));
/** Each listing's gear score and its lines' points, counted by modifier as on a copied item: the site
 *  writes a hybrid modifier on two lines, and two modifiers of one stat on a single one. */
const scores = computed(() => new Map(shown.value.map((l) => [l.id, withImplicits(l, affixScore(l))])));
type ListingPoints = { total: number | undefined; lines: (number | undefined)[][] };
/** The score with the points of the listing's implicits, each on its line (the site writes their values, not their ranges). */
function withImplicits(l: Listing, score: ListingPoints | undefined): ListingPoints | undefined {
  if (score?.total === undefined || !l.item?.copy) return score;
  const item = listingAsItem(l.item.copy, modData), at = implicitLines(item, modData);
  const points = implicitPoints(item, modData, props.rules).flatMap((n, i) => (n === undefined ? [] : [{ n, line: at[i]!.line }]));
  if (!points.length) return score;
  const lines = l.item.sections.map((s, i) => (s.kind === "implicit" ? s.lines.map((_, j) => points.find((p) => p.line === j)?.n) : score.lines[i] ?? []));
  return { total: Math.round(points.reduce((sum, p) => sum + p.n, score.total) * 10) / 10, lines };
}
/** The points of its prefixes and suffixes. */
function affixScore(l: Listing): ListingPoints | undefined {
  const { rules, itemClass = "" } = props, sections = l.item?.sections ?? [];
  if (!rules || !l.item || l.item.unidentified) return undefined;
  const affixes = l.item.copy?.affixes ?? [];
  // Without the modifiers' names: by the text of each line.
  if (!affixes.length || affixes.some((a) => !a.mod.name)) return { total: listingScore(sections, itemClass, rules), lines: listingLinePoints(sections, itemClass, rules) };
  const { total, parts } = itemScore({ ...listingAsItem(l.item.copy!, modData), mods: affixes.map((a) => a.mod) }, modData, rules);
  const lines: (number | undefined)[][] = sections.map(() => []);
  affixes.forEach(({ section, line }, i) => {
    const points = lines[sections.findIndex((s) => s.kind === section)];
    if (points && parts[i] !== undefined) points[line] = Math.round(((points[line] ?? 0) + parts[i]!) * 10) / 10;
  });
  return { total: hasScores(rules) ? total : undefined, lines };
}
/** A listing's gear score (undefined: no points apply, or the score is off). */
const scoreOf = (l: Listing) => scores.value.get(l.id)?.total;
/** Each line's points of a listing (for the opened item). */
const linePoints = (l: Listing) => scores.value.get(l.id)?.lines ?? [];
/** No column for unidentified items only: their hidden modifiers have no score. */
const showScores = computed(() => !!props.rules && hasScores(props.rules) && shown.value.some((l) => !l.item?.unidentified));
/** A listing's verdict (its colour; the worst one dimmed, the best one highlighted). */
const verdictOf = (l: Listing) => {
  const s = scoreOf(l);
  return s === undefined || !props.scoreLevels ? undefined : verdict(s, props.scoreLevels);
};
function scoreClass(l: Listing) {
  const v = verdictOf(l);
  return v ? { high: v.listing === "highlight", dim: v.listing === "dim" } : {};
}
/** The verdict's colour on the score badge and the row. */
function scoreStyle(l: Listing) {
  const v = verdictOf(l);
  if (!v) return {};
  const color = readable(v.color);
  // Its channels too, for a wash of it: older WebView2 can't make a colour fainter itself.
  const channels = /^#[0-9a-f]{6}$/i.test(color) ? { "--verdict-rgb": [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16)).join(" ") } : {};
  return { "--verdict": color, ...channels };
}

/** The listings whose item is shown under their row. */
const first = props.listings[0];
const opened = ref<Record<string, boolean>>(props.openFirst && first?.item ? { [first.id]: true } : {});
function toggleItem(l: Listing) {
  opened.value[l.id] = !opened.value[l.id];
  nextTick(() => emit("layout"));
}

/** The opened listings compared with the copied item: read from the answer already here, no request. */
const compared = ref<Record<string, boolean>>({});
const canCompare = (l: Listing) => !!l.item?.copy && comparable(props.item);
function toggleCompare(l: Listing) {
  compared.value[l.id] = !compared.value[l.id];
  nextTick(() => emit("layout"));
}
const comparisons = computed(() => new Map(props.listings.filter((l) => opened.value[l.id] && compared.value[l.id] && canCompare(l)).map((l) => {
  const mine = props.item!, here = scoreOf(l);
  const scores = here !== undefined && props.rules ? { here, mine: itemScore(mine, modData, props.rules).total } : undefined;
  return [l.id, { ...compareListing(listingAsItem(l.item!.copy!, modData), mine, modData), scores }];
})));

/**
 * One listing on the trade site: the trade site can't open a single listing, so the search is
 * opened limited to its seller (their item first, with its Travel to Hideout or whisper button).
 */
const openListing = (l: Listing) => openUrl(tradeUrl(sellerQuery(props.query(), l.account), props.league));
</script>

<template>
  <table class="listings" :class="{ brief }">
    <template v-for="l in shown" :key="l.id">
    <tr :class="{ open: opened[l.id], ...scoreClass(l) }" :style="scoreStyle(l)">
      <td v-if="showScores" class="score" :title="verdictOf(l) ? `${t(verdictOf(l)!.label)} · ${t('Gear score of this listing, by your item check points')}` : t('Gear score of this listing, by your item check points')">{{ scoreOf(l) ?? "–" }}</td>
      <td class="amount" :title="l.amount === undefined || shownAmount(l.amount) === l.amount ? undefined : String(l.amount)">{{ l.amount === undefined ? "–" : shownAmount(l.amount) }}</td>
      <td class="currency">
        <template v-if="l.amount === undefined">{{ t("No price") }}</template>
          <template v-else><img v-if="currencyIcon(l.currency)" :src="currencyIcon(l.currency)" alt="" />{{ currencyName(l.currency) }}</template>
      </td>
      <td class="age">{{ brief ? t("listed {age} ago", { age: age(l.indexed) }) : age(l.indexed) }}</td>
      <td v-if="!brief" class="seller" :title="l.seller">
        <span v-if="l.instant" class="instant" :title="t('Instant Buyout')">⚡</span>{{ l.seller }}
      </td>
      <td class="go">
        <button
          v-if="l.item && !brief"
          class="see"
          :class="{ on: opened[l.id] }"
          :title="t(opened[l.id] ? 'Hide the item' : 'Show the item')"
          @click="toggleItem(l)"
        >
          <AppIcon name="eye" style="width:13px;height:13px" />
        </button>
        <TravelButton v-if="l.instant && !brief" :ticket="l.hideoutToken" @layout="emit('layout')" @error="(text) => emit('error', text)" />
        <button
          :title="t('Open on the trade site, to see the item or travel to the seller\'s hideout')"
          @click="openListing(l)"
        >
          <AppIcon name="external-link" />
        </button>
      </td>
    </tr>
    <tr v-if="opened[l.id] && l.item" class="item">
      <td :colspan="showScores ? 6 : 5">
        <div class="listed">
          <p class="title">
            <span v-if="l.item.name">{{ l.item.name }} · </span>{{ l.item.base }}
            <span v-if="l.item.ilvl" class="ilvl">{{ t("ilvl {n}", { n: l.item.ilvl }) }}</span>
          </p>
          <p v-if="l.note" class="prop">{{ t("Seller's note: {note}", { note: l.note }) }}</p>
          <p v-for="(p, i) in l.item.properties" :key="'p' + i" class="prop">
            <button
              v-if="sortable(l.item.propertySorts?.[i])" type="button" class="sort-line" :class="{ sorted: sortedBy(l.item.propertySorts[i]) }"
              :disabled="busy" :aria-pressed="!!sortedBy(l.item.propertySorts[i])" :title="sortTitle(l.item.propertySorts[i]!)" @click="clickSort(l.item.propertySorts[i]!)"
            >{{ p }}<AppIcon v-if="sortedBy(l.item.propertySorts[i])" class="sort-arrow" :name="sortedBy(l.item.propertySorts[i]) === 'asc' ? 'chevron-up' : 'chevron-down'" /></button>
            <template v-else>{{ p }}</template>
            <span v-if="sortedValue(l, l.item.propertySorts?.[i]) !== undefined" class="sorted-value">{{ t(PROPERTY_SORT_NAMES[l.item.propertySorts[i]!]!) }}: {{ sortedValue(l, l.item.propertySorts[i]) }}</span>
          </p>
          <p v-if="scoreOf(l) !== undefined" class="listed-score" :style="scoreStyle(l)">
            {{ t("Gear score") }} {{ scoreOf(l) }}<template v-if="verdictOf(l)"> · {{ t(verdictOf(l)!.label) }}</template>
          </p>
          <div v-for="(s, si) in l.item.sections" :key="s.kind" class="mods" :class="s.kind">
            <p v-for="(m, i) in s.lines" :key="i">
              <span v-if="m.tier" class="tier" :class="tierClass(m.tier)">{{ m.tier }}</span>
              <button
                v-if="sortable(m.sort)" type="button" class="sort-line" :class="{ sorted: sortedBy(m.sort) }"
                :disabled="busy" :aria-pressed="!!sortedBy(m.sort)" :title="sortTitle(m.sort!)" @click="clickSort(m.sort!)"
              >{{ m.text }}<AppIcon v-if="sortedBy(m.sort)" class="sort-arrow" :name="sortedBy(m.sort) === 'asc' ? 'chevron-up' : 'chevron-down'" /></button>
              <template v-else>{{ m.text }}</template>
              <span v-if="linePoints(l)[si]?.[i] != null" class="pts">+{{ linePoints(l)[si][i] }}</span>
            </p>
          </div>
          <p v-if="l.item.unidentified" class="prop">{{ t("Unidentified") }}</p>
          <p v-if="l.item.corrupted" class="corrupted">{{ t("Corrupted") }}</p>
          <button
            v-if="canCompare(l)" type="button" class="compare-button" :class="{ on: compared[l.id] }" :aria-expanded="!!compared[l.id]"
            :title="t('Compare this listing with the item you copied: what you gain and lose by taking it.')" @click="toggleCompare(l)"
          >⇄ {{ t("Compare with my item") }}</button>
          <ItemCompare
            v-for="c in [comparisons.get(l.id)].filter((x) => !!x)" :key="'c' + l.id" class="against"
            :here="t('This listing')" :mine="t('Your item: {name}', { name: item!.name || item!.baseType })" :scores="c.scores" :rows="c.rows" :effects="c.effects"
          >
            <p v-if="!c.effects.length && !c.unread.length && c.rows.every((r) => !r.diff)" class="none">{{ t("No difference between these two items.") }}</p>
            <div v-if="c.unread.length" class="unread">
              <b>{{ t("Not compared: lines of your item LazyPoe2 doesn't recognise. A gain above can be one of them.") }}</b>
              <p v-for="(line, i) in c.unread" :key="i">{{ line }}</p>
            </div>
            <p class="manual">{{ t("The difference is this listing − your item. Defences and DPS are those at 20% quality while the item can still be improved. Under Changes, green is better, red is worse, and any other colour means LazyPoe2 can't tell. This is about one line at a time: nothing here says which item is better for your character.") }}</p>
          </ItemCompare>
        </div>
      </td>
    </tr>
    </template>
  </table>
  <!-- Its risk and its explanation, wherever the button is. -->
  <template v-if="travelState.on && !brief && listings.some((l) => l.instant)">
    <p class="note-bad risk">⚠ {{ t("The house button travels to the seller's hideout: at your own risk.") }}</p>
    <TravelInfo @layout="emit('layout')" />
  </template>
</template>

<style scoped>
.listings { width: 100%; border-collapse: separate; border-spacing: 0 0.15em; margin: -0.15em 0; font-size: calc(var(--u) * 0.93); }
td { padding: 0.08em 0.35em; background: var(--pane); color: var(--text2); }
tr > td:first-child { border-radius: 5px 0 0 5px; }
tr > td:last-child { border-radius: 0 5px 5px 0; }
.amount { text-align: right; color: var(--text); font-size: calc(var(--u) * 1.03); font-weight: 800; width: 3em; }
.currency { white-space: nowrap; }
.currency img { width: 1.4em; height: 1.4em; vertical-align: -0.32em; margin-right: 0.25em; }
.age { color: var(--muted); white-space: nowrap; }
.seller { max-width: 9em; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.instant { margin-right: 0.2em; }
.go { width: 7.2em; text-align: right; white-space: nowrap; }
.go button { padding: 0.28em 0.55em; line-height: 1; vertical-align: middle; }
.go button + button { margin-left: 0.2em; }
/* The verdict's colour fills the score; a dimmed listing keeps a hollow one and readable greys. */
tr > td.score { width: 3.1em; border-radius: 9px 3px 3px 9px; background: var(--verdict, var(--muted)); color: var(--sel-ink); font-weight: 800; text-align: center; }
tr.dim > td { background: var(--page); color: var(--muted); }
tr.dim > td.amount { font-weight: 600; }
tr.dim > td.score { background: var(--field); color: var(--verdict); box-shadow: inset 0 0 0 2px var(--verdict); }
tr.high > td:not(.score) { box-shadow: inset 0 1px 0 var(--verdict), inset 0 -1px 0 var(--verdict); }
tr.item > td { padding: 0; background: none; }
.listed { background: var(--info-pane); border-radius: 5px 5px 12px 12px; padding: 0.5em 0.95em; }
.listed p { margin: 0; line-height: 1.28; }
.listed .title { font-size: calc(var(--u) * 1.06); font-weight: 800; color: var(--text); }
.listed .ilvl { margin-left: 0.4em; font-weight: 400; font-size: 0.87em; }
.listed .mods { margin-top: 0.35em; color: var(--current-mods); }
.listed .mods p { display: flex; align-items: center; gap: 0.55em; }
.listed .mods p + p { margin-top: 0.15em; }
.listed .mods.fractured { color: var(--fractured); }
.listed .mods.desecrated { color: var(--abyssal); }
.listed .tier { height: 1.8em; min-width: 1.8em; }
.listed .tier.t1 { height: 1.5em; min-width: 1.5em; }
.listed .corrupted { margin-top: 0.2em; color: var(--bad); font-weight: 600; }
.listed-score { color: var(--verdict, var(--muted)); font-weight: 700; }
.listed .pts { margin-left: auto; color: var(--good); font-weight: 700; }
.compare-button { margin-top: 0.4em; padding: 0.15em 0.6em; font-size: calc(var(--u) * 0.87); }
.against { margin-top: 0.4em; padding-top: 0.35em; border-top: 1px solid var(--line); }
.against .none { color: var(--good); font-weight: 600; }
.against .unread { margin-top: 0.4em; color: var(--warn); }
/* The simple view: no seller nor eye, so the age goes to the right. */
.brief td { padding-block: 0.2em; }
.brief .age { width: auto; text-align: right; }
.brief .go { width: 3em; }
.risk { margin: 0; font-size: calc(var(--u) * 0.9); }
/* A line that sorts the listings: its own text and colour, underlined on hover, with the order's arrow. */
.listed .sort-line { display: inline; padding: 0; border: 0; border-radius: 3px; background: none; box-shadow: none; color: inherit; font: inherit; font-weight: inherit; line-height: inherit; text-align: left; cursor: pointer; }
.listed .sort-line:hover:not(:disabled) { text-decoration: underline dotted 1px; text-underline-offset: 3px; }
.listed .sort-line:disabled { cursor: progress; opacity: 1; }
.listed .sort-line.sorted { color: var(--accent); font-weight: 700; }
.listed .sort-arrow { margin-left: 0.3em; }
.listed .sorted-value { margin-left: 0.5em; color: var(--muted); font-size: 0.9em; }
</style>
