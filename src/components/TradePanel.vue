<script setup lang="ts">
// Price check in the overlay: the item as rows to tick (defences or DPS, totals, implicits,
// prefixes, suffixes), each with its lowest value, pre-ticked by tier; then one click opens the
// search on the official trade site. LazyPoe2 sends no request to the trade site itself.
import { listingItem, type ListingItem } from "../item/listing-item";
import { gradeColourOf, hasScores, itemGrades, itemVerdict, listingLinePoints, listingScore, verdict, type ItemRules } from "../item/item-rules";
import { tiersTooltip } from "../item/tiers-tooltip";
import { currentModTiers } from "../item/possible-mods";
import { computed, nextTick, onUnmounted, ref, watch } from "vue";
import { openUrl } from "@tauri-apps/plugin-opener";
import { invoke } from "@tauri-apps/api/core";
import { modData } from "../mod-data";
import { t } from "../i18n";
import type { ParsedItem } from "../item/parser";
import {
  DEFAULT_TRADE_OPTIONS,
  presetPicks,
  SALE_TYPES,
  tradeQuery,
  tradeRows,
  tradeUrl,
  type Picks,
  type Preset,
  type RowGroup,
  type TradeOptions,
  type TradeRow,
  startRarity,
  type SearchRarity,
} from "../item/trade";
import { debugLog } from "../debug";
import { age, currencyIcon, currencyName, errorText } from "../item/listing";

const props = defineProps<{
  item: ParsedItem;
  options?: Partial<TradeOptions>;
  league: string;
  /** Item check rules with points: each listing gets its gear score. */
  rules?: ItemRules;
  /** The item check's rules (its tier marks), for the title bar or border colour. */
  gradeRules?: ItemRules;
  /** The gear score verdicts, for this item's own score (undefined: the score is off). */
  ownLevels?: { min: number | null; max?: number | null; label: string; color?: string; listing?: string }[];
  /** Verdicts the listings are coloured by (undefined: not coloured). */
  scoreLevels?: { min: number | null; max?: number | null; label: string; color?: string; listing?: string }[];
}>();
/** A listing's gear score (undefined: no points apply, or the score is off). */
const scoreOf = (l: { item?: ListingItem }) => (props.rules && l.item ? listingScore(l.item.sections, props.item.itemClass, props.rules) : undefined);
/** Each line's points of a listing (for the opened item). */
const linePoints = (l: { item?: ListingItem }) => (props.rules && l.item ? listingLinePoints(l.item.sections, props.item.itemClass, props.rules) : []);
const showScores = computed(() => !!props.rules && hasScores(props.rules));
/** A listing's verdict (its colour; the worst one dimmed, the best one highlighted). */
const verdictOf = (l: { item?: ListingItem }) => {
  const s = scoreOf(l);
  return s === undefined || !props.scoreLevels ? undefined : verdict(s, props.scoreLevels);
};
function scoreClass(l: { item?: ListingItem }) {
  const v = verdictOf(l);
  return v ? { high: v.listing === "highlight", dim: v.listing === "dim" } : {};
}
/** The verdict's colour on the score badge and the row. */
function scoreStyle(l: { item?: ListingItem }) {
  const v = verdictOf(l);
  return v ? { "--verdict": v.color } : {};
}
const emit = defineEmits<{ back: []; layout: []; frame: [colours: { grade?: string; score?: string }] }>();

// This item's own gear score and verdict, and its colours for the title bar or border, as in the
// item view.
const ownScore = computed(() => (props.ownLevels && props.gradeRules ? itemVerdict(props.item, modData, props.gradeRules, props.ownLevels) : undefined));
const ownGrade = computed(() => (props.gradeRules ? gradeColourOf(itemGrades(props.item, modData, props.gradeRules)) : undefined));
watch(
  () => ({ grade: ownGrade.value, score: ownScore.value?.verdict?.color }),
  (colours) => emit("frame", colours),
  { immediate: true, deep: true },
);
onUnmounted(() => emit("frame", {}));

const opts = computed<TradeOptions>(() => ({ ...DEFAULT_TRADE_OPTIONS, ...props.options }));
const found = computed(() => tradeRows(props.item, modData));
const sameBase = ref(opts.value.sameBase);
/** Only items needing at most this item's character level (levelling gear). */
const maxRequiredLevel = ref(false);
/** The level searched: the item's at first, changed by the user. */
const levelLimit = ref(props.item.requiredLevel ?? 1);
function setLevelLimit(text: string) {
  const n = Math.round(Number(text));
  if (Number.isFinite(n) && n >= 1) levelLimit.value = Math.min(n, 100);
  maxRequiredLevel.value = true;
}
/** The rarity searched: as the options say at first ("any": every rarity but unique). */
const rarity = ref<SearchRarity>(startRarity(props.item, opts.value.rarityFilter));
const preset = ref<Preset>("similar");
const picks = ref<Picks>({});

function apply(p: Preset) {
  preset.value = p;
  picks.value = presetPicks(found.value, p, { ...opts.value, sameBase: sameBase.value });
}
// A new item: back to the options' defaults.
watch(
  found,
  () => {
    sameBase.value = opts.value.sameBase;
    maxRequiredLevel.value = false;
    rarity.value = startRarity(props.item, opts.value.rarityFilter);
    levelLimit.value = props.item.requiredLevel ?? 1;
    apply("similar");
  },
  { immediate: true },
);
// Height changes only when a row is ticked or unticked (its slider shows): not on each value typed or slid.
watch(
  () => Object.entries(picks.value).filter(([, p]) => p.checked).map(([k]) => k).join(),
  () => nextTick(() => emit("layout")),
);

const GROUPS: { id: RowGroup; title: string }[] = [
  { id: "weapon", title: "Weapon" },
  { id: "defence", title: "Defences" },
  { id: "total", title: "Totals" },
  { id: "implicit", title: "Implicit" },
  { id: "prefix", title: "Prefixes" },
  { id: "suffix", title: "Suffixes" },
  { id: "unique", title: "Modifiers" },
  { id: "skill", title: "Granted skills" },
  { id: "rune", title: "Runes" },
];
const groups = computed(() =>
  GROUPS.map((g) => ({ ...g, rows: found.value.rows.filter((r) => r.group === g.id) })).filter((g) => g.rows.length),
);

/** A modifier's tier; for a total, a defence or a DPS, the tiers of the modifiers in it (best first). */
function tiersOf(r: TradeRow): number[] {
  if (r.tier) return [r.tier];
  const tiers = (r.parts ?? []).map((k) => found.value.rows.find((x) => x.key === k)?.tier).filter((t): t is number => !!t);
  return [...new Set(tiers)].sort((a, b) => a - b);
}

const labelOf = (r: TradeRow) => found.value.rows.find((x) => x.key === r.key)?.label ?? r.key;
/** "counted in Evasion Rating", for a modifier searched through a total or a defence. */
const countedIn = (r: TradeRow) =>
  r.partOf?.length ? t("Counted in {totals}", { totals: r.partOf.map((k) => t(labelOf({ key: k } as TradeRow))).join(", ") }) : "";
/** Every tier of each of the item's modifiers (as in the item view), for the rows' hover text. */
const modTiers = computed(() => currentModTiers(props.item, modData));
/** A modifier row's hover text: what it's counted in, then every tier of its family. */
function rowTitle(r: TradeRow): string {
  const m = /^m(\d+)l/.exec(r.key);
  const index = m ? Number(m[1]) : -1;
  const tiers = index >= 0 ? tiersTooltip(props.item, modTiers.value[index], props.item.mods[index]?.tier) : "";
  return [countedIn(r), tiers].filter(Boolean).join("\n\n");
}

/** A total or a defence shows its value; a modifier line already has it. */
const isComputed = (r: TradeRow) => r.group === "weapon" || r.group === "defence" || r.group === "total";
const shownValue = (r: TradeRow) => (Number.isInteger(r.value) ? r.value : r.value.toFixed(1));

/** Slider bounds: the tier's roll range, or half the value up to the value. */
function bounds(r: TradeRow): [number, number] | null {
  // A negative roll with its range ("-13(-15--10)%"): a slider too; a "reduced" line: none.
  if (r.flag || (r.value <= 0 && !(r.negative && r.range))) return null;
  const min = picks.value[r.key]?.min ?? r.value;
  if (r.range) return [Math.min(r.range[0], r.value, min), Math.max(r.range[1], r.value)];
  return [Math.min(Math.floor(r.value / 2), min), Math.ceil(r.value)];
}
const step = (r: TradeRow) => (Math.abs(r.value) < 10 ? 0.1 : 1);

function toggle(r: TradeRow) {
  const p = picks.value[r.key];
  picks.value[r.key] = { ...p, checked: !p.checked };
}
/** The lowest or highest value searched (empty: no bound). Typing one ticks the row. */
function setBound(r: TradeRow, bound: "min" | "max", raw: string) {
  const n = raw.trim() === "" ? undefined : Number(raw.replace(",", "."));
  picks.value[r.key] = { ...picks.value[r.key], [bound]: Number.isFinite(n) ? n : undefined, checked: true };
}

/** How far the slider's handle is, for the coloured part of its bar ("40%"). */
function fill(r: TradeRow): string {
  const b = bounds(r);
  if (!b || b[1] === b[0]) return "100%";
  const v = picks.value[r.key]?.min ?? r.value;
  return `${Math.min(100, Math.max(0, ((v - b[0]) / (b[1] - b[0])) * 100))}%`;
}

/** Ticks or unticks every row at once, values kept. */
function tickAll(on: boolean) {
  const next: Picks = {};
  for (const r of found.value.rows) next[r.key] = { ...picks.value[r.key], checked: on };
  picks.value = next;
}

const checkedCount = computed(() => found.value.rows.filter((r) => picks.value[r.key]?.checked).length);
const saleLabel = computed(() => t(SALE_TYPES.find((s) => s.id === opts.value.saleType)?.label ?? ""));

const currentQuery = () =>
  tradeQuery(found.value, picks.value, { ...opts.value, sameBase: sameBase.value, rarity: rarity.value, maxRequiredLevel: maxRequiredLevel.value ? levelLimit.value : undefined }, props.item);

defineExpose({ search });
/** Opens the search on the trade site, in the browser. */
async function search() {
  const query = currentQuery();
  debugLog(`price check search in ${props.league}: ${JSON.stringify(query)}`);
  await openUrl(tradeUrl(query, props.league));
}

// Prices: the same search, sent from the app (the trade site's public API), cheapest first.
interface Listing {
  id: string;
  amount: number;
  currency: string;
  seller: string;
  /** Full account name ("Name#1234"), for the trade site's seller filter. */
  account: string;
  /** Instant Buyout (the trade site's "Travel to Hideout"). */
  instant: boolean;
  hideoutToken?: string;
  indexed: string;
  ilvl?: number;
  corrupted?: boolean;
  /** The listed item, from the same fetch answer. */
  item?: ListingItem;
}
const results = ref<{ id: string; total: number; ids: string[]; fetched: number; listings: Listing[]; query: string } | null>(null);
/** The user saved their trade-site login: Instant Buyout prices get a Travel to Hideout button. */
const loggedIn = ref(false);
invoke<boolean>("trade_login_status").then((v) => (loggedIn.value = v), () => {});
/** "Name#1234" or "Name": the user's own account, whose listings are left out. */
const own = computed(() => opts.value.account?.trim().toLowerCase() ?? "");
const isOwn = (account: string) => {
  if (!own.value) return false;
  const a = account.toLowerCase();
  return own.value.includes("#") ? a === own.value : a.replace(/#\d+$/, "") === own.value;
};
const travelled = ref<Record<string, string>>({});
/** The listings whose item is shown under their row. */
const opened = ref<Record<string, boolean>>({});
function toggleItem(l: Listing) {
  opened.value[l.id] = !opened.value[l.id];
  nextTick(() => emit("layout"));
}
const loading = ref(false);
const priceError = ref("");
/** The ticks changed since the prices were searched. */
const stale = computed(() => !!results.value && results.value.query !== JSON.stringify(currentQuery()));


async function fetchMore() {
  const r = results.value;
  if (!r) return;
  const next = r.ids.slice(r.fetched, r.fetched + 10);
  r.fetched += next.length;
  if (!next.length) return;
  loading.value = true;
  try {
    const raw = await invoke<any[]>("trade_fetch", { searchId: r.id, ids: next });
    r.listings.push(
      ...raw.filter((x) => x && !isOwn(x.listing?.account?.name ?? "")).map((x) => ({
        id: x.id,
        amount: x.listing?.price?.amount ?? 0,
        currency: x.listing?.price?.currency ?? "",
        seller: (x.listing?.account?.name ?? "").replace(/#\d+$/, ""),
        account: x.listing?.account?.name ?? "",
        // Instant Buyout listings have no whisper: the trade site offers Travel to Hideout instead.
        instant: !x.listing?.whisper,
        // Only with the user's login: the ticket the trade site's Travel to Hideout button sends.
        hideoutToken: x.listing?.hideout_token,
        indexed: x.listing?.indexed ?? "",
        ilvl: x.item?.ilvl,
        corrupted: x.item?.corrupted,
        item: listingItem(x.item),
      })),
    );
  } catch (e) {
    priceError.value = errorText(e);
  } finally {
    loading.value = false;
    nextTick(() => emit("layout"));
  }
}

async function searchPrices() {
  if (loading.value) return;
  const query = currentQuery();
  loading.value = true;
  priceError.value = "";
  try {
    const r = await invoke<{ id: string; total: number; result: string[] }>("trade_search", { league: props.league, query });
    results.value = { id: r.id, total: r.total, ids: r.result ?? [], fetched: 0, listings: [], query: JSON.stringify(query) };
    loading.value = false;
    // The listings chosen in the options: 10 a request.
    const wanted = opts.value.listings === 20 ? 20 : 10;
    // Your own listings are left out: one more request when they took room (3 at most).
    for (let i = 0; i < 3 && results.value.listings.length < wanted && results.value.fetched < results.value.ids.length && !priceError.value; i++) {
      await fetchMore();
    }
    results.value.listings.splice(wanted);
  } catch (e) {
    priceError.value = errorText(e);
  } finally {
    loading.value = false;
    nextTick(() => emit("layout"));
  }
}
// Each new item: its prices searched once, right away (two requests).
watch(found, () => {
  results.value = null;
  searchPrices();
}, { immediate: true });

/** The search on the trade site (to see the item, or use its Travel to Hideout button). */
/** Travel to the seller's hideout, as the trade site's button (one click, one request). */
async function travel(l: Listing) {
  if (!loggedIn.value || !l.hideoutToken) {
    priceError.value = t("To travel to hideouts from here, add your pathofexile.com login in Options → Price check.");
    nextTick(() => emit("layout"));
    return;
  }
  travelled.value[l.id] = "…";
  try {
    await invoke("trade_travel", { token: l.hideoutToken });
    travelled.value[l.id] = t("Travelling…");
    // On the way: the overlay steps aside.
    await invoke("hide_overlay");
  } catch (e) {
    travelled.value[l.id] = "";
    priceError.value = errorText(e);
  }
}

/**
 * One listing on the trade site: the trade site can't open a single listing, so the search is
 * opened limited to its seller (their item first, with its Travel to Hideout or whisper button).
 */
function openListing(l: Listing) {
  const query = currentQuery() as { query: { filters?: Record<string, any> } };
  const filters = (query.query.filters ??= {});
  filters.trade_filters = { filters: { ...filters.trade_filters?.filters, account: { input: l.account } } };
  openUrl(tradeUrl(query, props.league));
}

</script>

<template>
  <section class="trade">
    <header class="head item-head">
      <h2>{{ item.name ?? item.baseLabel ?? item.baseType }}</h2>
      <p class="meta">{{ t("Price check") }} · {{ league }} · {{ saleLabel }}</p>
    </header>
    <p v-if="ownScore" class="own-score" :style="{ color: ownScore.verdict?.color ?? '#a59d8a' }">
      <b>{{ t("Gear score") }} {{ ownScore.total }}</b><template v-if="ownScore.verdict"> · {{ t(ownScore.verdict.label) }}</template>
    </p>

    <div class="presets">
      <button :class="{ active: preset === 'similar' }" :title="t('The good tiers, values a bit lowered (Options → Price check)')" @click="apply('similar')">
        {{ t("Similar") }}
      </button>
      <button :class="{ active: preset === 'exact' }" :title="t('Every modifier, at its exact value')" @click="apply('exact')">{{ t("Exact") }}</button>
      <button :class="{ active: preset === 'base' }" :title="t('Nothing ticked: the base alone')" @click="apply('base')">{{ t("Base only") }}</button>
      <button class="all" @click="tickAll(true)">{{ t("Tick all") }}</button>
      <button @click="tickAll(false)">{{ t("Untick all") }}</button>
    </div>
    <label v-if="!found.unique && found.category" class="check base">
      <input v-model="sameBase" type="checkbox" />
      {{ t("Only {base}", { base: found.base }) }}
    </label>
    <label v-if="!found.unique" class="check base" :title="t('Only items of this rarity, as on the trade site')">
      {{ t("Rarity") }}
      <select v-model="rarity" class="rarity">
        <option value="any">{{ t("Any rarity (no filter)") }}</option>
        <option value="normal">{{ t("Normal") }}</option>
        <option value="magic">{{ t("Magic") }}</option>
        <option value="rare">{{ t("Rare") }}</option>
      </select>
    </label>
    <label v-if="item.requiredLevel" class="check base" :title="t('Only items your character can use at the same level: for levelling gear.')">
      <input v-model="maxRequiredLevel" type="checkbox" />
      {{ t("Requires level") }}
      <input
        class="level"
        type="number"
        min="1"
        max="100"
        :value="levelLimit"
        @change="setLevelLimit(($event.target as HTMLInputElement).value)"
        @click.stop
      />
      {{ t("or less") }}
    </label>

    <div v-for="g in groups" :key="g.id" class="group">
      <h3>{{ t(g.title) }}</h3>
      <div
        v-for="r in g.rows"
        :key="r.key"
        class="row"
        :class="{ on: picks[r.key]?.checked, covered: r.partOf?.length && !picks[r.key]?.checked }"
        :title="rowTitle(r)"
      >
        <label class="line">
          <input type="checkbox" :checked="picks[r.key]?.checked" @change="toggle(r)" />
          <span class="text">
            <template v-if="isComputed(r)">{{ t(r.label) }}: <strong>{{ shownValue(r) }}</strong></template>
            <template v-else>{{ r.label }}</template>
            <span
              v-if="r.note === 'Q20'"
              class="note q20"
              :title="t('Searched at 20% quality, as the trade site counts it. The item has less quality: {now} now.', { now: Math.round((r.now ?? 0) * 10) / 10 })"
            >{{ t("at 20% quality") }}</span>
            <span v-if="r.note === 'Q20' && r.now !== undefined" class="now">{{ t("now {value}", { value: Math.round(r.now * 10) / 10 }) }}</span>
          </span>
          <span v-for="tier in tiersOf(r)" :key="tier" class="tier">T{{ tier }}</span>
          <template v-if="!r.flag">
            <input
              class="min"
              type="number"
              :step="step(r)"
              :value="picks[r.key]?.min"
              :title="t('Lowest value searched')"
              @change="setBound(r, 'min', ($event.target as HTMLInputElement).value)"
              @click.stop
            />
            <input
              class="min"
              type="number"
              :step="step(r)"
              :value="picks[r.key]?.max"
              :placeholder="t('max')"
              :title="t('Highest value searched')"
              @change="setBound(r, 'max', ($event.target as HTMLInputElement).value)"
              @click.stop
            />
          </template>
        </label>
        <input
          v-if="picks[r.key]?.checked && bounds(r)"
          class="slider"
          type="range"
          :min="bounds(r)![0]"
          :max="bounds(r)![1]"
          :step="step(r)"
          :value="picks[r.key]?.min"
          :style="{ '--fill': fill(r) }"
          @input="setBound(r, 'min', ($event.target as HTMLInputElement).value)"
        />
        <p v-if="r.partOf?.length && !picks[r.key]?.checked" class="counted">{{ countedIn(r) }}</p>
      </div>
    </div>

    <p v-if="found.unknown.length" class="unknown">{{ t("Not on the trade site:") }} {{ found.unknown.join(" · ") }}</p>

    <footer class="actions">
      <button class="primary" :disabled="loading" @click="searchPrices">
        {{ loading ? t("Searching…") : t("Search prices") }} ({{ checkedCount }})
      </button>
      <button :title="t('Search on the trade site (opens your browser)')" @click="search">{{ t("Trade site") }} ↗</button>
      <button @click="emit('back')">{{ t("Back to the mods") }}</button>
    </footer>

    <section v-if="results || priceError" class="prices">
      <p v-if="priceError" class="error">{{ priceError }}</p>
      <template v-if="results">
        <p class="total">
          {{ t("{n} results", { n: results.total.toLocaleString() }) }}
          <span v-if="stale" class="stale">· {{ t("ticks changed: search again") }}</span>
        </p>
        <table v-if="results.listings.length">
          <template v-for="l in results.listings" :key="l.id">
          <tr :class="{ open: opened[l.id], ...scoreClass(l) }" :style="scoreStyle(l)">
            <td v-if="showScores" class="score" :title="verdictOf(l) ? `${t(verdictOf(l)!.label)} · ${t('Gear score of this listing, by your item check points')}` : t('Gear score of this listing, by your item check points')">{{ scoreOf(l) ?? "–" }}</td>
            <td class="amount">{{ l.amount }}</td>
            <td class="currency">
              <img v-if="currencyIcon(l.currency)" :src="currencyIcon(l.currency)" alt="" />{{ currencyName(l.currency) }}
            </td>
            <td class="age">{{ age(l.indexed) }}</td>
            <td class="seller" :title="l.seller">
              <span v-if="l.instant" class="instant" :title="t('Instant Buyout')">⚡</span>{{ l.seller }}
            </td>
            <td class="go">
              <button
                v-if="l.item"
                class="see"
                :class="{ on: opened[l.id] }"
                :title="t(opened[l.id] ? 'Hide the item' : 'Show the item')"
                @click="toggleItem(l)"
              >
                <svg viewBox="0 0 24 24" width="13" height="13" aria-hidden="true">
                  <path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12Z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" />
                  <circle cx="12" cy="12" r="2.8" fill="currentColor" />
                </svg>
              </button>
              <span v-if="travelled[l.id]" class="travelled">{{ travelled[l.id] }}</span>
              <button
                v-else-if="l.instant"
                class="hideout"
                :class="{ off: !loggedIn }"
                :title="t(loggedIn ? 'Travel to the seller\'s hideout (with your trade-site login)' : 'Travel to the seller\'s hideout: needs your pathofexile.com login (Options → Price check)')"
                @click="travel(l)"
              >
                <svg viewBox="0 0 24 24" width="13" height="13" aria-hidden="true">
                  <path d="M3 11.5 12 4l9 7.5M5.5 9.5V20h13V9.5M10 20v-5.5h4V20" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" />
                </svg>
              </button>
              <button
                :title="t(l.instant ? 'Open on the trade site, to see the item or travel to the seller\'s hideout' : 'Open on the trade site, to see the item and whisper the seller')"
                @click="openListing(l)"
              >
                ↗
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
                <p v-for="(p, i) in l.item.properties" :key="'p' + i" class="prop">{{ p }}</p>
                <p v-if="scoreOf(l) !== undefined" class="listed-score" :style="scoreStyle(l)">
                  {{ t("Gear score") }} {{ scoreOf(l) }}<template v-if="verdictOf(l)"> · {{ t(verdictOf(l)!.label) }}</template>
                </p>
                <div v-for="(s, si) in l.item.sections" :key="s.kind" class="mods" :class="s.kind">
                  <p v-for="(m, i) in s.lines" :key="i">
                    <span v-if="m.tier" class="tier">{{ m.tier }}</span>{{ m.text }}
                    <span v-if="linePoints(l)[si]?.[i] != null" class="pts">+{{ linePoints(l)[si][i] }}</span>
                  </p>
                </div>
                <p v-if="l.item.corrupted" class="corrupted">{{ t("Corrupted") }}</p>
              </div>
            </td>
          </tr>
          </template>
        </table>

      </template>
    </section>
  </section>
</template>

<style scoped>
.rarity { margin-left: 0.4em; background: #1e1a15; color: #e8e2d0; border: 1px solid #3a342a; border-radius: 4px; padding: 0.1rem 0.3rem; font: inherit; }
.trade { display: flex; flex-direction: column; gap: 0.3rem; }
.head h2 { margin: 0; font-size: 1.15em; color: #e8c477; }
.meta { margin: 0.1rem 0 0.2rem; color: #8a8170; font-size: 0.8em; }
.presets { display: flex; gap: 0.3rem; }
.presets button, .actions button {
  background: #1e1a15; color: #c9c2ad; border: 1px solid #3a342a; border-radius: 4px; padding: 0.2rem 0.6rem; cursor: pointer; font: inherit; font-size: 0.85em;
}
.presets button.active { border-color: #2fd6a6; color: #2fd6a6; }
.presets button.all { margin-left: auto; }
.check .level { width: 3.4em; padding: 0.05rem 0.2rem; background: #1d1913; color: #e8e2d0; border: 1px solid #3a342a; border-radius: 3px; font: inherit; }
.check { display: flex; align-items: center; gap: 0.4rem; color: #c9c2ad; font-size: 0.85em; cursor: pointer; }
.group h3 { margin: 0.5rem 0 0.15rem; font-size: 0.8em; text-transform: uppercase; letter-spacing: 0.05em; color: #8a7c60; }
.row { padding: 0.15rem 0.3rem; border-radius: 3px; }
.row.on { background: #1f2a24; }
.row.covered { opacity: 0.55; }
.line { display: flex; align-items: center; gap: 0.4rem; cursor: pointer; }
.text { flex: 1; color: var(--current-mods, #8888ff); font-size: 0.9em; line-height: 1.25; }
.row .text strong { color: #e8e2d0; }
.group:has(h3) .row:not(.on) .text { color: #a59e8a; }
.note { margin-left: 0.3rem; font-size: 0.75em; color: #8a8170; border: 1px solid #3a342a; border-radius: 3px; padding: 0 0.2rem; }
.note.q20 { color: #d9b45a; border-color: #6b5a2e; cursor: help; white-space: nowrap; }
.now { margin-left: 0.3rem; font-size: 0.75em; color: #8a8170; white-space: nowrap; }
.tier + .tier { margin-left: -0.25rem; }
.tier { font-size: 0.75em; color: #d8b36a; border: 1px solid #5a4a2a; border-radius: 3px; padding: 0 0.25rem; }
.min {
  width: 3.9rem; background: #17140f; color: #e8e2d0; border: 1px solid #3a342a; border-radius: 3px; padding: 0.1rem 0.25rem; font: inherit; font-size: 0.85em; text-align: right;
}
/* A thin bar in the user's colour (Options → Overlay), filled up to the handle. */
.slider {
  --bar: var(--price-bars, #4f8f7b);
  -webkit-appearance: none;
  appearance: none;
  display: block;
  width: calc(100% - 1.6rem);
  height: 0.7rem;
  margin: 0 0 0.05rem 1.4rem;
  background: transparent;
  cursor: pointer;
}
.slider::-webkit-slider-runnable-track {
  height: 3px;
  border-radius: 2px;
  background: linear-gradient(to right, var(--bar) var(--fill, 0%), #3a342a var(--fill, 0%));
}
.slider::-webkit-slider-thumb {
  -webkit-appearance: none;
  width: 9px;
  height: 9px;
  margin-top: -3px;
  border-radius: 50%;
  background: var(--bar);
  border: 1px solid #1b1713;
}
.slider:hover::-webkit-slider-thumb { filter: brightness(1.25); }
.counted { margin: 0 0 0 1.6rem; font-size: 0.72em; color: #8a8170; }
.unknown { color: #8a8170; font-size: 0.75em; margin: 0.3rem 0 0; }
.actions { display: flex; gap: 0.4rem; margin-top: 0.5rem; }
.actions .primary { flex: 1; background: #1f3a2f; color: #2fd6a6; border-color: #2fd6a6; font-weight: 600; }
.min::placeholder { color: #5a5446; }
.prices { margin-top: 0.4rem; border-top: 1px solid #3a342a; padding-top: 0.3rem; }
.prices .total { margin: 0 0 0.2rem; color: #c9c2ad; font-size: 0.85em; }
.prices .stale { color: #d8b36a; }
.prices .error { margin: 0; color: #ff8a7a; font-size: 0.85em; }
.prices table { width: 100%; border-collapse: collapse; font-size: 0.85em; }
.prices td { padding: 0.12rem 0.25rem; border-bottom: 1px solid #241f18; color: #c9c2ad; }
.prices .amount { text-align: right; color: #e8e2d0; font-weight: 600; width: 3.5rem; }
.prices .currency { white-space: nowrap; }
.prices .currency img { width: 1.4em; height: 1.4em; vertical-align: middle; margin-right: 0.25rem; }
.prices .age { color: #8a8170; white-space: nowrap; }
.prices .seller { max-width: 9rem; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: #a59e8a; }
.prices .instant { margin-right: 0.2rem; }
.prices .go { width: 5rem; text-align: right; white-space: nowrap; }
.prices .go button { vertical-align: middle; line-height: 1; }
.prices .go .see { color: #a59e8a; padding: 0.1rem 0.3rem; }
.prices .go .see.on { color: #e8c477; border-color: #6b5a2e; }
.prices tr.open td { border-bottom-color: transparent; }
.prices tr.item td { padding: 0 0.25rem 0.35rem; }
.listed { background: #15120e; border: 1px solid #3a342a; border-radius: 3px; padding: 0.3rem 0.45rem; }
.listed p { margin: 0; line-height: 1.35; }
.listed .title { color: #e8c477; font-weight: 600; }
.listed .ilvl { margin-left: 0.4rem; color: #8a8170; font-weight: 400; font-size: 0.9em; }
.listed .prop { color: #a59e8a; font-size: 0.95em; }
.listed .mods { margin-top: 0.2rem; padding-top: 0.2rem; border-top: 1px solid #2a251e; color: var(--current-mods, #8888ff); }
.listed .mods.implicit, .listed .mods.enchant, .listed .mods.rune { color: #b9b4ff; }
.listed .mods.fractured { color: #c8a36a; }
.listed .mods.desecrated { color: #c58ad8; }
.listed .tier { margin-right: 0.35rem; font-size: 0.8em; color: #8a8170; border: 1px solid #3a342a; border-radius: 3px; padding: 0 0.2rem; }
.listed .corrupted { margin-top: 0.2rem; color: #e05a4f; }
.prices .go button + button { margin-left: 0.2rem; }
.prices .go .hideout { color: #e8c477; vertical-align: middle; line-height: 1; padding: 0.1rem 0.3rem; }
.prices .go .hideout.off { opacity: 0.45; }
.prices .travelled { color: #2fd6a6; font-size: 0.85em; }
.prices .go button, .prices .more { background: #1e1a15; color: #2fd6a6; border: 1px solid #3a342a; border-radius: 3px; cursor: pointer; font: inherit; padding: 0 0.35rem; }
.prices .more { margin-top: 0.3rem; color: #c9c2ad; padding: 0.1rem 0.6rem; }
td.score {
  --c: var(--verdict, #8fc8e8);
  color: var(--c); font-size: 0.85em; font-weight: 700; text-align: center; padding: 0 0.3em;
  border: 1px solid var(--c); border-radius: 3px; background: color-mix(in srgb, var(--c) 15%, transparent);
}
tr.high { background: color-mix(in srgb, var(--verdict) 10%, transparent); }
tr.dim { opacity: 0.45; }
.listed-score { margin: 0.1rem 0 0.2rem; color: var(--verdict, #8fc8e8); font-weight: 600; }
.listed .pts { color: #8fc8e8; font-size: 0.85em; margin-left: 0.4em; }
.own-score { margin: 0.2rem 0 0.3rem; font-size: 0.95em; }
</style>
