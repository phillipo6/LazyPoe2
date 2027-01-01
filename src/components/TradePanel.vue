<script setup lang="ts">
import AppIcon from "./AppIcon.vue";
import { roleOf, tierClass } from "../glass";
// Price check in the overlay: the item as rows to tick (defences or DPS, totals, implicits,
// prefixes, suffixes), each with its lowest value, pre-ticked by tier. The cheapest listings are
// searched on the trade site (addresses GGG doesn't document), without a login unless Travel to hideout is on; one click opens the same search in
// the browser.
import { latestSearch } from "../item/latest-search";
import { instantBuyoutFromSearch } from "../item/listing-sale-type";
import { withPriceCurrency, filterListingCurrencies, SEARCH_PRICE_CURRENCIES, fetchBoundedBatches, hasListingPrice } from "../item/listing-currency-filter";
import { answeredAt, isOwnAccount, toListing, type Listing, type SearchAnswer } from "../item/trade-listing";
import NinjaPrice from "./NinjaPrice.vue";
import { quotedGem } from "../prices";
import LoginNote from "./LoginNote.vue";
import SearchAge from "./SearchAge.vue";
import TradeError from "./TradeError.vue";
import TradeListings from "./TradeListings.vue";
import GearScore from "./GearScore.vue";
import ListingSortNote from "./ListingSortNote.vue";
import { nextSort, recentAnswers, withSort, type ListingSort } from "../item/listing-sort";
import ValueSlider from "./ValueSlider.vue";
import PriceVerdict from "./PriceVerdict.vue";
import PriceViewSwitch from "./PriceViewSwitch.vue";
import { simpleRows, withoutRanges } from "../item/simple-rows";
import type { PriceView } from "../settings";
import { adjustable } from "../item/value-slider";
import { gradeColourOf, itemMarks, shownScore, type ItemRules } from "../item/item-rules";
import { basesTooltip } from "../item/bases-tooltip";
import { tiersTooltip } from "../item/tiers-tooltip";
import { currentModTiers } from "../item/possible-mods";
import { computed, nextTick, onUnmounted, ref, shallowRef, watch } from "vue";
import { openUrl } from "@tauri-apps/plugin-opener";
import { invoke } from "@tauri-apps/api/core";
import { modData } from "../mod-data";
import { t } from "../i18n";
import { tradeTexts } from "../i18n-game";
import { LEAGUE_UNKNOWN } from "../league";
import type { ParsedItem } from "../item/parser";
import {
  DEFAULT_TRADE_OPTIONS,
  GEM_STATES,
  ITEM_STATES,
  followsPercent,
  LOWEST_PERCENT,
  picksAt,
  presetPicks,
  startPercent,
  boundsAt,
  itemRarity,
  SALE_TYPES,
  UNKNOWN_BASE,
  NO_UNIDENTIFIED,
  unidentifiedNotes,
  impliedTotals,
  tradeQuery,
  tradeRows,
  tradeUrl,
  type Picks,
  type Preset,
  type RowGroup,
  type TradeOptions,
  type TradeRow,
  startItemLevel,
  startRarity,
  startSameBase,
  startStates,
  type ItemState,
  type ItemStates,
  type StateChoice,
  type SearchRarity,
} from "../item/trade";
import { chooseState, chosenStates } from "../item/item-work";
import { possibleUniques, UNIQUES_READ_ON, type PossibleUnique } from "../item/possible-uniques";
import { activeFilters, searchFromQuery, startFromPriceCheck, type ItemStart } from "../item/advanced-trade";
import { debugLog } from "../debug";
import { currencyName, errorText, isHeavy } from "../item/listing";

const props = defineProps<{
  item: ParsedItem;
  options?: Partial<TradeOptions>;
  league: string;
  /** The units poe.ninja's prices are shown in (undefined: these prices are turned off). */
  priceUnits?: string[];
  /** Item check rules with points: each listing gets its gear score. */
  rules?: ItemRules;
  /** The item check's rules (its tier marks), for the title bar or border colour. */
  gradeRules?: ItemRules;
  /** The gear score verdicts, for this item's own score (undefined: the score is off). */
  ownLevels?: { min: number | null; max?: number | null; label: string; color?: string; listing?: string }[];
  /** Verdicts the listings are coloured by (undefined: not coloured). */
  scoreLevels?: { min: number | null; max?: number | null; label: string; color?: string; listing?: string }[];
  /** The column beside the filters, where the prices go (none: under the filters). */
  pricesTo?: HTMLElement | null;
  /** The simple view: the price, a few rows and the cheapest listings, all in one column. Only what is shown
   *  changes: the same search, ticks and prices as in the full one. */
  simple?: boolean;
  /** Where the prices go isn't decided yet: they aren't shown under the filters for a moment first. */
  waiting?: boolean;
}>();
const emit = defineEmits<{ back: [];
  /** Simple or Full chosen. */
  view: [view: PriceView];
  /** Advanced Crafting, on the same item. */
  craft: [];
  /** Advanced Trading, from this search as it is ticked now. */
  advanced: [start: ItemStart];
  /** Prices, or why there are none, came: when their search began (null: the listings only changed order). */
  prices: [since: number | null]; layout: []; frame: [colours: { grade?: string; score?: string } | null] }>();

// This item's own gear score and verdict, and its colours for the title bar or border, as in the
// item view.
// Hidden modifiers have none.
const ownScore = computed(() => (!props.item.unidentified && props.ownLevels && props.gradeRules ? shownScore(props.item, modData, props.gradeRules, props.ownLevels) : undefined));
const ownGrade = computed(() => (props.gradeRules ? gradeColourOf(itemMarks(props.item, modData, props.gradeRules)) : undefined));
watch(
  () => ({ grade: ownGrade.value, score: ownScore.value?.verdict?.color }),
  (colours) => emit("frame", colours),
  { immediate: true, deep: true },
);
onUnmounted(() => emit("frame", null));

const opts = computed<TradeOptions>(() => ({ ...DEFAULT_TRADE_OPTIONS, ...props.options }));
const found = computed(() => tradeRows(props.item, modData));
/** On the item's name, as in the item view: the bases of the same kind, by level. */
const baseTooltip = computed(() => basesTooltip(props.item, modData));
const sameBase = ref(startSameBase(props.item, opts.value.sameBase));
/** Only items needing at most this item's character level (levelling gear). */
const maxRequiredLevel = ref(false);
/** Ticked at first for a base still to be crafted: its item level decides the modifiers it can get. */
const levelTicked = () => startItemLevel(props.item, opts.value.startTicks) !== undefined;
const useItemLevel = ref(levelTicked());
const itemLevelInput = ref(String(props.item.itemLevel ?? ""));
const minimumItemLevel = computed(() => {
  const n = Number(itemLevelInput.value);
  return useItemLevel.value && Number.isInteger(n) && n >= 1 && n <= 100 ? n : undefined;
});
/** Unidentified items: the lowest tier searched, the item's own at first; offered, never ticked by itself. */
const useTier = ref(false);
const tierInput = ref(String(props.item.unidentifiedTier ?? ""));
const minimumTier = computed(() => {
  const n = Number(tierInput.value);
  return useTier.value && Number.isInteger(n) && n >= 1 ? n : undefined;
});
/** Whether the search asks for the item's own base (its kind of item otherwise). */
const baseSearched = computed(() => found.value.resolved && (sameBase.value || found.value.unique || !found.value.category));
/** The level searched: the item's at first, changed by the user. */
const levelLimit = ref(props.item.requiredLevel ?? 1);
function setLevelLimit(text: string) {
  const n = Math.round(Number(text));
  if (Number.isFinite(n) && n >= 1) levelLimit.value = Math.min(n, 100);
  maxRequiredLevel.value = true;
}
/** The rarity searched: as the options say at first ("any": every rarity but unique). */
const rarity = ref<SearchRarity>(startRarity(props.item, opts.value.rarityFilter));
/** Corrupted, Mirrored, Sanctified, Fractured: where the search started (a unique: on its own Corrupted
 *  state), and what the user chose since, kept as long as the item is the same. */
const firstStates = ref<ItemStates>(startStates(props.item, opts.value.uniqueCorrupted));
const handStates = ref<Partial<ItemStates>>(chosenStates(props.item));
const states = computed<ItemStates>(() => ({ ...firstStates.value, ...handStates.value }));
const setState = (id: ItemState, value: string) => { handStates.value = chooseState(props.item, { [id]: value as StateChoice }); };
/** Said under Corrupted while it filters by itself. */
const stateNote = computed(() =>
  firstStates.value.corrupted === "any" || handStates.value.corrupted ? "" : firstStates.value.corrupted === "true"
    ? "Set by default: only corrupted copies are searched, like your item. Choose “With or without” to see all. To change this default: Options → Price check."
    : "Set by default: only uncorrupted copies are searched, like your item. Choose “With or without” to see all. To change this default: Options → Price check.");
/** An unidentified unique: what it can be, and the one whose identified copies are searched instead (a click only). */
const uniques = computed(() => possibleUniques(props.item, found.value));
const asUnique = shallowRef<PossibleUnique>();
/** Its name in the interface language, when the data has it. */
const uniqueName = (u: PossibleUnique) => tradeTexts()?.text(u.name) ?? u.name;
const preset = ref<Preset>("similar");
const picks = ref<Picks>({});
/** The share of the item's values searched from, for this item only: the options keep theirs. */
const percent = ref(100);
/** The rows whose value was set by hand: the share leaves them alone, until a preset is chosen. */
const byHand = new Set<string>();
/** Something on the item the share can change. */
const percentShown = computed(() => found.value.rows.some(followsPercent));
/** Moves every lowest value at once. Nothing is searched. */
function setPercent(value: number) {
  percent.value = value;
  picks.value = picksAt(found.value.rows, picks.value, value, byHand);
}

function apply(p: Preset) {
  preset.value = p;
  percent.value = startPercent(p, opts.value);
  byHand.clear();
  picks.value = presetPicks(found.value, p, { ...opts.value, sameBase: sameBase.value });
}
// A new item: back to the options' defaults.
watch(
  found,
  () => {
    sameBase.value = startSameBase(props.item, opts.value.sameBase);
    useTier.value = false;
    tierInput.value = String(props.item.unidentifiedTier ?? "");
    maxRequiredLevel.value = false;
    useItemLevel.value = levelTicked();
    itemLevelInput.value = String(props.item.itemLevel ?? "");
    rarity.value = startRarity(props.item, opts.value.rarityFilter);
    firstStates.value = startStates(props.item, opts.value.uniqueCorrupted);
    handStates.value = chosenStates(props.item);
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
  { id: "map", title: "Waystone" },
  { id: "weapon", title: "Weapon" },
  { id: "defence", title: "Defences" },
  { id: "total", title: "Totals" },
  { id: "socket", title: "Sockets" },
  { id: "implicit", title: "Implicit" },
  { id: "prefix", title: "Prefixes" },
  { id: "suffix", title: "Suffixes" },
  { id: "unique", title: "Modifiers" },
  { id: "enchant", title: "Enchantments" },
  { id: "skill", title: "Granted skills" },
  { id: "rune", title: "Runes" },
];
const isQuality = (r: TradeRow) => r.target.id === "quality";
/** Why a row is marked Exceptional, always in sight. */
const exceptionalWhy = (r: TradeRow) =>
  [
    isQuality(r)
      ? t("Above {n}%, the usual maximum for this item.", { n: r.usual! })
      : t("This type of item usually has {n} at most.", { n: r.usual! }),
    ...(props.item.corrupted ? [t("It may come from the corruption.")] : []),
  ].join(" ");
const groups = computed(() =>
  GROUPS.map((g) => ({ ...g, rows: found.value.rows.filter((r) => r.group === g.id) }))
    .filter((g) => g.rows.length)
    .map((g) => (g.rows.some(isQuality) ? { ...g, title: "Quality and sockets" } : g)),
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
const isComputed = (r: TradeRow) => r.group === "weapon" || r.group === "defence" || r.group === "total" || r.group === "socket" || r.group === "map";
/** A waystone's own values keep their name in the game, as its modifiers do. */
const shownLabel = (r: TradeRow) => (r.group === "map" && r.target.id !== "map_tier" ? r.label : t(r.label));
const shownValue = (r: TradeRow) => (isQuality(r) || r.percent ? `${r.value}%` : Number.isInteger(r.value) ? r.value : r.value.toFixed(1));

const step = (r: TradeRow) => (r.group === "socket" || r.group === "map" ? 1 : Math.abs(r.value) < 10 ? 0.1 : 1);

function toggle(r: TradeRow) {
  const p = picks.value[r.key];
  picks.value[r.key] = { ...p, checked: !p.checked };
}
/** The lowest or highest value searched (empty: no bound). Typing one ticks the row. */
function setBound(r: TradeRow, bound: "min" | "max", raw: string) {
  const n = raw.trim() === "" ? undefined : Number(raw.replace(",", "."));
  byHand.add(r.key);
  picks.value[r.key] = { ...picks.value[r.key], [bound]: Number.isFinite(n) ? n : undefined, checked: true };
}

/** Ticks or unticks every row at once, values kept. */
function tickAll(on: boolean) {
  const next: Picks = {};
  for (const r of found.value.rows) next[r.key] = { ...picks.value[r.key], checked: on };
  picks.value = next;
}

// --- The simple view ---------------------------------------------------------------------------
/** The rows it shows: chosen for the item and when the view opens, then left in place whatever is ticked. */
const simpleKeys = shallowRef<ReadonlySet<string>>(new Set());
/** Modifiers unticked with the total that stands for them, ticked again with it. */
const setAside = new Map<string, string[]>();
watch([found, () => !!props.simple], () => {
  setAside.clear();
  simpleKeys.value = new Set(props.simple ? simpleRows(found.value.rows, picks.value).map((r) => r.key) : []);
}, { immediate: true });
const shownGroups = computed<{ id: string; title: string; rows: TradeRow[] }[]>(() => {
  if (!props.simple) return groups.value;
  const rows = found.value.rows.filter((r) => simpleKeys.value.has(r.key));
  return rows.length ? [{ id: "simple", title: "Searched with", rows }] : [];
});
/** A tick of the simple view: a total takes with it its modifiers that aren't shown, or it would still be asked for by them. */
function toggleSimple(r: TradeRow) {
  const on = !picks.value[r.key]?.checked;
  const kept = (key: string) => found.value.rows.some((x) => x.key !== r.key && simpleKeys.value.has(x.key) && picks.value[x.key]?.checked && x.parts?.includes(key));
  const parts = on ? (setAside.get(r.key) ?? []) : (r.parts ?? []).filter((key) => !simpleKeys.value.has(key) && picks.value[key]?.checked && !kept(key));
  if (on) setAside.delete(r.key);
  else setAside.set(r.key, parts);
  const next = { ...picks.value };
  for (const key of [r.key, ...parts]) next[key] = { ...next[key], checked: on };
  picks.value = next;
}
/** What a shown row is searched from, when it isn't the item's own value. */
function boundNote(r: TradeRow): string {
  const p = picks.value[r.key], own = boundsAt(r, 100);
  if (!p?.checked || r.flag || (p.min === own.min && p.max === own.max)) return "";
  if (p.min !== undefined && p.max !== undefined) return t("from {min} to {max}", { min: p.min, max: p.max });
  return p.min !== undefined ? t("from {min}", { min: p.min }) : p.max !== undefined ? t("up to {max}", { max: p.max }) : t("any value");
}
/** Every filter that counts in the price without being shown in the simple view, in a few words each. */
const unseen = computed<string[]>(() => {
  if (!props.simple) return [];
  const { item } = props, { unique, category, resolved } = found.value, list: string[] = [];
  const lines = found.value.rows.filter((r) => picks.value[r.key]?.checked && !simpleKeys.value.has(r.key) && !implied.value.has(r.key)).length;
  if (lines) list.push(lines === 1 ? t("1 more line") : t("{n} more lines", { n: lines }));
  if (!unique && category && resolved && sameBase.value && !item.unidentified) list.push(t("Only {base}", { base: item.baseLabel ?? found.value.base }));
  if ((!unique || item.unidentified) && !asUnique.value && !item.gem && rarity.value !== "any" && !(item.unidentified && rarity.value === (unique ? "unique" : itemRarity(item))))
    list.push(`${t("Rarity")}: ${t({ normal: "Normal", magic: "Magic", rare: "Rare", unique: "Unique" }[rarity.value])}`);
  for (const s of item.gem ? GEM_STATES : ITEM_STATES) if (states.value[s.id] !== "any") list.push(`${t(s.label)}: ${t(states.value[s.id] === "true" ? "Yes" : "No")}`);
  if (!item.gem && minimumItemLevel.value !== undefined) list.push(`${t("Item level minimum")} ${minimumItemLevel.value}`);
  if (item.unidentifiedTier && !asUnique.value && minimumTier.value !== undefined) list.push(`${t("Unidentified tier minimum")} ${minimumTier.value}`);
  if (!item.gem && maxRequiredLevel.value) list.push(`${t("Requires level")} ${levelLimit.value} ${t("or less")}`);
  if (priceCurrency.value) list.push(`${t("Payment currency")}: ${priceCurrency.value === "exalted_divine" ? t("Exalted or Divine") : currencyName(priceCurrency.value)}`);
  if (excludedCurrencies.value.length) list.push(`${t("Hide currencies")}: ${excludedCurrencies.value.map(currencyName).join(", ")}`);
  return list;
});
/** Its name, its tier or its base says what it is, however many are for sale (suggested-price.ts). */
const known = computed(() => found.value.unique || found.value.waystone || !!props.item.gem || !!props.item.unidentified || (props.item.rarity === "Normal" && baseSearched.value));

/** Ticked totals the search leaves to their modifier. */
const implied = computed(() => impliedTotals(found.value.rows, picks.value));
const checkedCount = computed(() => found.value.rows.filter((r) => picks.value[r.key]?.checked).length);
const saleLabel = computed(() => t(SALE_TYPES.find((s) => s.id === opts.value.saleType)?.label ?? ""));
const priceCurrency=ref("");
const excludedCurrencies=ref<string[]>([]);
/** The list of currencies to hide, unfolded. */
const excluding = ref(false);
function toggleExclusions() {
  excluding.value = !excluding.value;
  nextTick(() => emit("layout"));
}
const exclusionChoices=["chance","regal","alch","aug","transmute","vaal","chaos","exalted","divine"];

const currentQuery = () =>
  withPriceCurrency(tradeQuery(found.value, picks.value, { ...opts.value, sameBase: sameBase.value, rarity: rarity.value, states: states.value, minItemLevel: minimumItemLevel.value, minUnidentifiedTier: minimumTier.value, asUnique: asUnique.value, maxRequiredLevel: maxRequiredLevel.value ? levelLimit.value : undefined }, props.item),priceCurrency.value);

/** Nothing found: every filter the search was sent with, by the site's names. */
const limits = computed(() => (results.value && !results.value.total ? activeFilters(searchFromQuery(JSON.parse(results.value.query))) : []));
/** Nothing found among the corrupted, or the uncorrupted: what was left out, and how to see it. */
const stateLimit = computed(() => {
  const asked = limits.value.length && results.value ? searchFromQuery(JSON.parse(results.value.query)).filters.misc_filters?.corrupted?.option : undefined;
  return asked === "true"
    ? "“Corrupted” is on “Yes”: uncorrupted items were left out. Choose “With or without” in its list, then press Search prices."
    : asked === "false" ? "“Corrupted” is on “No”: corrupted items were left out. Choose “With or without” in its list, then press Search prices." : "";
});
/** The listing type of the search shown. */
const searchedType = computed<string>(() => (results.value ? JSON.parse(results.value.query).query.status.option : opts.value.saleType));
/** Those the choices above can loosen: the others come from the item itself (its name, a gem's level…). */
const loosenable = computed(() => {
  const asked = results.value ? searchFromQuery(JSON.parse(results.value.query)).filters.type_filters : undefined;
  const { unique, category, resolved } = found.value;
  const fixed = new Set(["type_filters.category"]);
  if (unique || !category || !resolved) fixed.add("name");
  if ((unique && !props.item.unidentified) || asked?.rarity?.option === "nonunique") fixed.add("type_filters.rarity");
  if (props.item.gem) for (const key of ["type_filters.quality", "misc_filters.gem_level", "misc_filters.gem_sockets"]) fixed.add(key);
  return limits.value.filter((a) => !fixed.has(a.key));
});
/** A Lineage Support Gem: poe.ninja follows its price at the game's Currency Exchange. */
const quoted = computed(() => (props.priceUnits ? quotedGem(props.item, props.league) : undefined));
/** A gem the trade site gave no price for: poe.ninja having none is said too. */
const noPrice = computed(() => !!props.item.gem && !!props.priceUnits && !loading.value && (!!priceError.value || results.value?.total === 0));
const local = (english: string) => tradeTexts()?.text(english) ?? english;

/** Prices, or why there are none. */
const priced = computed(() => !!results.value || !!priceError.value);
defineExpose({ search, priced });
let searchedAt: number | null = null;
const arrived = () => nextTick(() => (priced.value ? emit("prices", searchedAt) : emit("layout")));
/** An item whose base and kind are unknown, or no league yet: says so, and no search is sent. */
function refused(): boolean {
  if (found.value.searchable && props.league) return false;
  priceError.value = t(found.value.searchable ? LEAGUE_UNKNOWN : UNKNOWN_BASE);
  searchedAt = performance.now();
  arrived();
  return true;
}
/** Opens the search on the trade site, in the browser. */
async function search() {
  if (refused()) return;
  // In the order of the listings shown.
  const query = withSort(currentQuery(), listingSort.value);
  debugLog(`price check search in ${props.league}: ${JSON.stringify(query)}`);
  await openUrl(tradeUrl(query, props.league));
}

// Prices: the same search, sent from the app to the trade site, cheapest first, unless a line of an
// opened listing was clicked to sort them by it (see listing-sort.ts).
type SearchResults = { id: string; total: number; ids: string[]; fetched: number; listings: Listing[]; query: string; currency: string; exclusions:string[]; currencyHidden:number; unpriced:number; at:number; reused:boolean;
  /** The possible unique these prices are of (undefined: the item as copied). */
  unique?: PossibleUnique;
  /** Their order (null: by price, cheapest first). */
  sort: ListingSort };
const results = ref<SearchResults | null>(null);
const loading = ref(false);
const priceError = ref("");
/** The order the next search asks for: the one of the listings shown, by price for a new item. */
const listingSort = ref<ListingSort>(null);
/** The ticks changed since the prices were searched. */
const stale = computed(() => !!results.value && (results.value.query !== JSON.stringify(withSort(currentQuery(), results.value.sort)) || JSON.stringify(results.value.exclusions)!==JSON.stringify(excludedCurrencies.value)));
/** This item's last answers, by search and order: an order clicked again within 2 minutes sends nothing. */
const answers = recentAnswers<SearchResults>();
const answerKey = (query: string, exclusions: string[]) => `${props.league}\n${query}\n${exclusions.join()}`;

/** The currency choices changed since then: the line under them says what to press. */
const currencyStale = computed(() => !!results.value && (results.value.currency !== priceCurrency.value || results.value.exclusions.join() !== excludedCurrencies.value.join()));

async function fetchMore() {
  const r = results.value;
  if (!r) return;
  const next = r.ids.slice(r.fetched, r.fetched + 10);
  if (!next.length) return;
  loading.value = true;
  try {
    const raw = await invoke<any[]>("trade_fetch", { searchId: r.id, ids: next, instant: !!instantBuyoutFromSearch(r.query) });
    // Another item's search started meanwhile: this reply is no longer wanted.
    if (results.value !== r) return;
    r.fetched += next.length;
    const candidates=raw.filter(x=>x && !isOwnAccount(x.listing?.account?.name??"", opts.value.account));
    r.unpriced+=candidates.filter(x=>!hasListingPrice(x)).length;
    const filtered=filterListingCurrencies(candidates.filter(hasListingPrice),r.exclusions,x=>x.listing.price.currency);
    r.currencyHidden+=filtered.hidden;
    r.listings.push(
      // The immutable context of this result set, not message presence or live settings.
      ...filtered.kept.map((x) => toListing(x, instantBuyoutFromSearch(r.query))),
    );
  } catch (e) {
    if (results.value === r) priceError.value = errorText(e);
  } finally {
    if (results.value === r) loading.value = false;
    arrived();
  }
}

/** Counts the searches: a newer one (another item) makes the replies of older ones obsolete. */
const runSearch = latestSearch();
/** The listings shown come from a click on a line of an opened one (their first one opens). */
const fromClick = ref(false);
/** `fresh`: sent even if the same search was just answered (the Refresh button). */
async function searchPrices(fresh = false, sort: ListingSort = listingSort.value, clicked = false) {
  if (refused()) return;
  searchedAt = clicked ? null : performance.now();
  const query = withSort(currentQuery(), sort);
  const currency = priceCurrency.value;
  const exclusions=[...excludedCurrencies.value];
  const unique = asUnique.value;
  await runSearch(
    () => invoke<SearchAnswer>("trade_search", { league: props.league, query, fresh }),
    async (r) => {
    // The order asked for is the one shown only once the site answered it.
    listingSort.value = sort;
    fromClick.value = clicked;
    results.value = { id: r.id, total: r.total, ids: r.result ?? [], fetched: 0, listings: [], query: JSON.stringify(query),currency,exclusions,currencyHidden:0,unpriced:0, unique, sort, ...answeredAt(r) };
    // The reactive copy, the one results.value gives back: compared below.
    const res = results.value;
    // The listings chosen in the options: 10 a request.
    const wanted = opts.value.listings === 20 ? 20 : 10;
    // Own/excluded listings may take room; reuse the existing three-batch ceiling.
    await fetchBoundedBatches(()=>results.value===res && res.listings.length<wanted && res.fetched<res.ids.length && !priceError.value,fetchMore);
    if (results.value === res) {
      res.listings.splice(wanted);
      if (!priceError.value) answers.put(answerKey(res.query, res.exclusions), res);
    }
    },
    { loading: (value) => { loading.value = value; }, error: (error) => { priceError.value = error ? errorText(error) : ""; } },
  );
  arrived();
}
/** A line of an opened listing clicked: highest first, lowest first, then by price again. One search
 *  at a time; an order answered in the last 2 minutes is shown again without a request. */
function sortListings(key: string | null) {
  if (loading.value || !results.value) return;
  const shown = results.value;
  const sort = key === null ? null : nextSort(shown.sort, key);
  const kept = answers.get(answerKey(JSON.stringify(withSort(currentQuery(), sort)), excludedCurrencies.value));
  if (kept && kept.unique === asUnique.value) {
    priceError.value = "";
    listingSort.value = sort;
    fromClick.value = true;
    results.value = kept;
    searchedAt = null;
    arrived();
  } else searchPrices(false, sort, true);
}
/** The unidentified item's own prices, kept while a possible unique's are shown: going back sends nothing. */
let ownResults: SearchResults | null = null;
/** The prices of one of the possible uniques, or of the item as copied again. The others' never stay under its name. */
function showUnique(u?: PossibleUnique) {
  if (loading.value || u === asUnique.value) return;
  if (!asUnique.value) ownResults = results.value;
  asUnique.value = u;
  results.value = null;
  priceError.value = "";
  if (!u && ownResults) {
    results.value = ownResults;
    listingSort.value = ownResults.sort;
    fromClick.value = false;
    searchedAt = performance.now();
    arrived();
  } else {
    listingSort.value = null;
    searchPrices(false, null);
  }
}
// Each new item: its prices searched once, right away (two requests; none when the same search was
// answered less than two minutes ago, see trade_cache.rs).
onUnmounted(() => { runSearch.invalidate(); results.value = null; });
watch([found, () => props.league], () => {
  runSearch.invalidate();
  loading.value = false;
  results.value = null;
  asUnique.value = undefined;
  ownResults = null;
  // A new item: by price again, and nothing of the last one's answers reused.
  listingSort.value = null;
  answers.clear();
  searchPrices();
}, { immediate: true });

</script>

<template>
  <section class="trade">
    <header class="head item-head">
      <h2 :class="{ hint: baseTooltip }" :title="baseTooltip || undefined">{{ item.name ?? item.baseLabel ?? item.baseType }}</h2>
      <p class="meta">{{ t("Price check") }} · <template v-if="league">{{ league }} · </template>{{ saleLabel }}</p>
    </header>
    <PriceViewSwitch :simple="!!simple" @view="(v) => emit('view', v)" />
    <!-- Whatever the trade site answers: from the prices already loaded. -->
    <NinjaPrice v-if="quoted || (noPrice && !simple)" :name="quoted ?? ''" :simple="simple" :units="priceUnits" :league="league" @layout="emit('layout')" />
    <div v-if="item.unidentified" class="pane hidden-mods">
      <b>{{ item.unidentifiedTier ? t("Unidentified (Tier {tier})", { tier: item.unidentifiedTier }) : t("Unidentified") }}</b>
      <template v-if="!asUnique"><p v-for="note in unidentifiedNotes(item, baseSearched)" :key="note">{{ t(note) }}</p></template>
    </div>
    <p v-if="simple && uniques.length && !asUnique" class="unseen">{{ t("{n} uniques share this base: Full lists them.", { n: uniques.length }) }}</p>
    <section v-if="uniques.length && (!simple || asUnique)" class="pane uniques">
      <h3 v-if="!simple">{{ t("Uniques it can be") }} ({{ uniques.length }})</h3>
      <p v-if="!simple">{{ t("The uniques the trade site lists on this base ({date}). LazyPoe2 can't tell which one it is, nor how likely each one is, and the list may be incomplete.", { date: UNIQUES_READ_ON }) }}</p>
      <ul v-if="!simple">
        <li v-for="u in uniques" :key="u.name + u.disc" :class="{ shown: u === asUnique }">
          <span class="unique-name">{{ uniqueName(u) }}<small v-if="u.disc" :title="t('An old version, marked legacy by the trade site')"> ({{ t("legacy") }})</small></span>
          <button type="button" class="small" :class="{ active: u === asUnique }" :aria-pressed="u === asUnique" :disabled="loading" :title="t('Searches the trade site for identified copies of {name}. It counts towards the site\'s limit.', { name: uniqueName(u) })" @click="showUnique(u)">
            {{ u === asUnique ? t("Shown") : t("Price") }}
          </button>
        </li>
      </ul>
      <div v-if="asUnique" class="as-unique">
        <p>{{ t("Prices of identified copies of {name}: your item may be another unique.", { name: uniqueName(asUnique) }) }}</p>
        <button type="button" class="small" :disabled="loading" @click="showUnique()">{{ t("Back to the unidentified item") }}</button>
      </div>
    </section>
    <!-- The simple view: its answer first. -->
    <template v-if="simple">
      <LoginNote v-if="!isHeavy(priceError)" :busy="loading" @again="searchPrices(true)" />
      <TradeError v-if="priceError && !loading" :key="priceError" :error="priceError" @site="search" />
      <p v-if="priceError === 'heavy:visitor' && !loading" class="unseen">{{ t("Or keep one or two lines ticked below, then press Search prices.") }}</p>
      <PriceVerdict
        v-if="!quoted && (loading || (results && (!priceError || results.listings.length)))"
        :listings="results?.listings" :total="results?.total ?? 0" :league="league" :known="known" :searching="loading" :sorted="!!results?.sort" :stale="stale"
      >
        <template v-if="results && !results.total">
          <p v-if="item.unidentified">{{ results.unique ? t("No identified copy of this unique is listed with these filters. Remove a filter, or choose another listing type in Options → Price check.") : t(NO_UNIDENTIFIED) }}</p>
          <template v-else-if="!loosenable.length">
            <p>{{ searchedType === "any" ? t("No listing matches this item, and changing the filters would find no more.") : t("No {type} listing matches this item, and changing the filters would find no more.", { type: t(SALE_TYPES.find((s) => s.id === searchedType)?.label ?? "") }) }}</p>
            <p v-if="searchedType !== 'any'">{{ t("Another listing type may find sellers: Options → Price check.") }}</p>
          </template>
          <p v-else>{{ t("No listing passes all of these filters together. Untick one, then press Search prices.") }}</p>
        </template>
        <p v-else-if="results && !results.sort">{{ t("None of the listings read has a price that can be shown here.") }}</p>
      </PriceVerdict>
      <ListingSortNote v-if="results?.sort" :sort="results.sort" :busy="loading" @price="sortListings(null)" />
    </template>
    <template v-if="!simple">
    <GearScore v-if="ownScore" class="pane own-score" :score="ownScore" />

    <div class="tools">
    <p class="pane craft-row">
      <button type="button" class="craft-open" @click="emit('craft')"><AppIcon name="hammer" /> {{ t("Advanced Crafting") }}</button>
      <span>{{ t("Every crafting method, simulated on this item.") }}</span>
    </p>
    <p class="pane craft-row">
      <button type="button" class="craft-open trading-open" @click="emit('advanced', startFromPriceCheck(item, found, picks, currentQuery()))"><AppIcon name="search" /> {{ t("Advanced Trading") }}</button>
      <span>{{ t("Every filter of the trade site, from this search.") }}</span>
    </p>
    </div>
    <!-- Nothing to tick from hidden modifiers, nor on a gem. -->
    <div v-if="!item.unidentified && !item.gem" class="pane presets">
      <button :class="{ active: preset === 'similar' }" :title="t('The good tiers, values a bit lowered (Options → Price check)')" @click="apply('similar')">
        {{ t("Similar") }}
      </button>
      <button :class="{ active: preset === 'exact' }" :title="t('Every modifier, at its exact value')" @click="apply('exact')">{{ t("Exact") }}</button>
      <button :class="{ active: preset === 'base' }" :title="t('Nothing ticked: the base alone')" @click="apply('base')">{{ t("Base only") }}</button>
      <button class="all" @click="tickAll(true)">{{ t("Tick all") }}</button>
      <button @click="tickAll(false)">{{ t("Untick all") }}</button>
      <div v-if="percentShown" class="percent">
        <label for="trade-percent">{{ t("Minimum values") }}</label>
        <input
          id="trade-percent"
          type="range"
          :min="LOWEST_PERCENT"
          max="100"
          step="1"
          :value="percent"
          :style="{ '--fill': `${Math.max(0, percent - LOWEST_PERCENT) / (100 - LOWEST_PERCENT) * 100}%` }"
          :aria-valuetext="t('{percent}% of the item\'s', { percent })"
          aria-describedby="trade-percent-help"
          @input="setPercent(Number(($event.target as HTMLInputElement).value))"
        />
        <strong>{{ t("{percent}% of the item's", { percent }) }}</strong>
        <p id="trade-percent-help">{{ t("Changes every minimum at once, except values under 10, a waystone's tier, sockets, quality and those you set yourself. Press Search prices to apply.") }}</p>
      </div>
    </div>
    <div class="pane filters">
    <label v-if="!found.unique && found.category && found.resolved" class="check base">
      <input v-model="sameBase" type="checkbox" />
      {{ t("Only {base}", { base: item.baseLabel ?? found.base }) }}
    </label>
    <label v-if="(!found.unique || item.unidentified) && !asUnique && !item.gem" class="check base" :title="t('Only items of this rarity, as on the trade site')">
      {{ t("Rarity") }}
      <select v-model="rarity" class="rarity">
        <option value="any">{{ t("Any rarity (no filter)") }}</option>
        <option value="normal">{{ t("Normal") }}</option>
        <option value="magic">{{ t("Magic") }}</option>
        <option value="rare">{{ t("Rare") }}</option>
        <option v-if="item.unidentified && found.unique" value="unique">{{ t("Unique") }}</option>
      </select>
    </label>
    <div class="states" role="group" :aria-label="t('State of the items searched')" :title="t('Corrupted, Mirrored, Sanctified and Fractured items may sell at other prices: choose Yes or No to filter them. Each starts on “With or without”, except Corrupted for a unique (Options → Price check).')">
      <template v-for="s in item.gem ? GEM_STATES : ITEM_STATES" :key="s.id">
        <label class="check">
          {{ t(s.label) }}
          <select :value="states[s.id]" class="rarity" :aria-describedby="s.id === 'corrupted' && stateNote ? 'state-note' : undefined" @change="setState(s.id, ($event.target as HTMLSelectElement).value)">
            <option value="any">{{ t("With or without") }}</option>
            <option value="true">{{ t("Yes") }}</option>
            <option value="false">{{ t("No") }}</option>
          </select>
        </label>
        <p v-if="s.id === 'corrupted' && stateNote" id="state-note" class="state-note">{{ t(stateNote) }}</p>
      </template>
    </div>
    <label v-if="!item.gem" class="check base">
      <input v-model="useItemLevel" type="checkbox" />
      {{ t("Item level minimum") }}
      <input v-model="itemLevelInput" class="level" type="number" min="1" max="100" step="1" :aria-label="t('Item level minimum')" @click.stop />
    </label>
    <label v-if="item.unidentifiedTier && !asUnique" class="check base" :title="t('Unidentified items show a tier: only those of this tier or higher.')">
      <input v-model="useTier" type="checkbox" />
      {{ t("Unidentified tier minimum") }}
      <input v-model="tierInput" class="level" type="number" min="1" step="1" :aria-label="t('Unidentified tier minimum')" @click.stop />
    </label>
    <p v-if="!item.gem && preset === 'base' && !useItemLevel" class="base">{{ t("For crafting bases, enable Item level minimum to exclude lower-level items.") }}</p>
    <p v-if="useItemLevel && minimumItemLevel === undefined" class="base">{{ t("Enter a whole item level from 1 to 100; no item level filter is applied.") }}</p>
    <label v-if="item.requiredLevel && !item.gem" class="check base" :title="t('Only items your character can use at the same level: for levelling gear.')">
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

    </div>
    </template>

    <div v-for="g in shownGroups" :key="g.id" class="group" :data-role="roleOf(g.id)">
      <h3 class="tab-label">{{ t(g.title) }}</h3>
      <div
        v-for="r in g.rows"
        :key="r.key"
        class="row glass-row"
        :data-role="roleOf(r.group)"
        :class="{ on: picks[r.key]?.checked, lit: picks[r.key]?.checked, covered: r.partOf?.length && !picks[r.key]?.checked }"
        :title="rowTitle(r)"
      >
        <label class="line">
          <input type="checkbox" :checked="picks[r.key]?.checked" @change="simple ? toggleSimple(r) : toggle(r)" />
          <span class="text">
            <template v-if="isComputed(r)">{{ shownLabel(r) }}: <strong>{{ shownValue(r) }}</strong></template>
            <template v-else>{{ simple ? withoutRanges(r.label) : r.label }}</template>
            <span v-if="simple && boundNote(r)" class="note q20">{{ boundNote(r) }}</span>
            <span
              v-if="r.note === 'Q20'"
              class="note q20"
              :title="t('Searched at 20% quality, as the trade site counts it. The item has less quality: {now} now.', { now: Math.round((r.now ?? 0) * 10) / 10 })"
            >{{ t("at 20% quality") }}</span>
            <span v-if="r.usual !== undefined" class="note exceptional">{{ t("exceptional") }}</span>
            <span v-if="r.note === 'Q20' && r.now !== undefined" class="now">{{ t("now {value}", { value: Math.round(r.now * 10) / 10 }) }}</span>
          </span>
          <span v-for="tier in tiersOf(r)" :key="tier" class="tier" :class="tierClass(tier)">T{{ tier }}</span>
          <template v-if="!simple && !r.flag">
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
        <template v-if="!simple">
        <ValueSlider
          v-if="picks[r.key]?.checked && adjustable(r)"
          :of="adjustable(r)!"
          :min="picks[r.key]?.min"
          @change="(min) => setBound(r, 'min', String(min))"
        />
        <p v-if="r.usual !== undefined" class="counted">{{ exceptionalWhy(r) }}</p>
        <p v-if="r.target.id === 'map_revives' && r.value === 0" class="counted">{{ t("Not ticked at first: a minimum of 0 leaves nothing out. For waystones without revives only, type 0 in the second box.") }}</p>
        <p v-if="implied.has(r.key)" class="counted">{{ t("Already asked by its modifier, ticked below: sent only once.") }}</p>
        <p v-if="r.target.id === 'total_augment_sockets'" class="counted">{{ t("Includes sockets with Socket-Bound Augments") }}</p>
        <p v-if="r.partOf?.length && !picks[r.key]?.checked" class="counted">{{ countedIn(r) }}</p>
        </template>
      </div>
    </div>
    <p v-if="unseen.length" class="unseen">{{ t("Also searched with: {list}. Full shows them.", { list: unseen.join(" · ") }) }}</p>

    <p v-if="found.unknown.length" class="note-warn unknown">{{ t("Not on the trade site:") }} {{ found.unknown.join(" · ") }}</p>

    <!-- The simple view's cheapest listings, or their places while they come. -->
    <section v-if="simple && !results?.sort && (loading || results?.listings.length)" class="cheapest" data-role="plain">
      <h3 class="tab-label">{{ t("Cheapest listings") }}</h3>
      <div v-if="loading" class="ghosts" aria-hidden="true"><div v-for="n in 4" :key="n" class="glass-row"><i :style="{ width: `${[62, 48, 70, 55][n - 1]}%` }"></i></div></div>
      <TradeListings
        v-else brief :key="results!.query" :listings="results!.listings" :league="league" :query="currentQuery" :rules="rules" :item-class="item.itemClass" :item="item" :score-levels="scoreLevels"
        @layout="emit('layout')" @error="(text) => (priceError = text)"
      />
    </section>

    <!-- Always in sight: the currency asked for; the less used exclusions behind their button. -->
    <section v-if="!simple" class="pane payment">
      <div class="payment-row">
      <label class="check">
        {{ t("Payment currency") }}
        <select v-model="priceCurrency" class="rarity">
          <option value="">{{ t("Any currency") }}</option>
          <option v-for="id in SEARCH_PRICE_CURRENCIES" :key="id" :value="id">{{ id === "exalted_divine" ? t("Exalted or Divine") : currencyName(id) }}</option>
        </select>
      </label>
      <button type="button" :class="{ active: excludedCurrencies.length }" :aria-expanded="excluding" aria-controls="payment-exclusions" @click="toggleExclusions">
        <AppIcon :name="excluding ? 'chevron-down' : 'chevron-right'" /> {{ t("Hide currencies") }}<template v-if="excludedCurrencies.length"> ({{ excludedCurrencies.length }})</template>
      </button>
      </div>
      <p class="payment-help" :class="{ pending: currencyStale }">{{ t("Show only listings sold for the currency you choose. Press Search prices to apply a change.") }}</p>
      <div v-if="excluding" id="payment-exclusions" class="exclusions">
        <p class="payment-help choose">{{ t("Tick the currencies to hide from the prices shown here:") }}</p>
        <div class="choices">
          <label v-for="id in exclusionChoices" :key="id" class="check"><input v-model="excludedCurrencies" type="checkbox" :value="id" />{{ currencyName(id) }}</label>
        </div>
        <p class="payment-help">{{ t("Hidden currencies are left out of the first 30 listings at most, so fewer prices may show. The Trade site button only applies the payment currency.") }}</p>
      </div>
    </section>
    <footer class="actions">
      <button class="primary" :disabled="loading" @click="searchPrices()">
        {{ loading ? t("Searching…") : t("Search prices") }}<template v-if="!item.gem"> ({{ checkedCount }})</template>
      </button>
      <button :title="t('Search on the trade site (opens your browser)')" @click="search">{{ t("Trade site") }} <AppIcon name="external-link" /></button>
      <button v-if="!simple" @click="emit('back')">{{ t("Back to the mods") }}</button>
    </footer>

    <!-- Beside the filters when the game has the room for it (OverlayView), else under them. -->
    <Teleport :to="pricesTo" :disabled="!pricesTo">
    <section v-if="!simple && (priced || pricesTo)" v-show="!waiting" class="prices">
      <p v-if="!priced && loading" class="total" role="status">{{ t("Searching…") }}</p>
      <LoginNote v-if="!isHeavy(priceError)" :busy="loading" @again="searchPrices(true)" />
      <TradeError v-if="priceError" :key="priceError" :error="priceError" @site="search" />
      <template v-if="results">
        <p v-if="results.unique" class="prices-of">{{ t("{name}, identified copies", { name: uniqueName(results.unique) }) }}</p>
        <p v-else-if="uniques.length" class="prices-of">{{ t("Unidentified items of this base") }}</p>
        <p class="total">
          {{ t("{n} results", { n: results.total.toLocaleString() }) }}
          <span v-if="results.unpriced"> · {{ t("{n} fetched listings had no usable price and were omitted.", { n: results.unpriced }) }}</span>
          <span v-if="results.exclusions.length"> · {{ t("{shown} shown · {hidden} currency-excluded · {fetched} IDs fetched. Filtered market total unavailable; bounded results may be partial.", { shown: results.listings.length, hidden: results.currencyHidden, fetched: results.fetched }) }}</span>
          <span v-if="stale" class="stale">· {{ t("ticks changed: search again") }}</span>
        </p>
        <p v-if="item.unidentified && !results.total" class="none-listed">{{ results.unique ? t("No identified copy of this unique is listed with these filters. Remove a filter, or choose another listing type in Options → Price check.") : t(NO_UNIDENTIFIED) }}</p>
        <div v-if="limits.length" class="none-listed limits">
          <template v-if="!item.unidentified && !loosenable.length">
            <p>{{ searchedType === "any" ? t("No listing matches this item, and changing the filters would find no more.") : t("No {type} listing matches this item, and changing the filters would find no more.", { type: t(SALE_TYPES.find((s) => s.id === searchedType)?.label ?? "") }) }}</p>
            <p v-if="searchedType !== 'any'">{{ t("Another listing type may find sellers: Options → Price check.") }}</p>
            <p v-if="item.gem && (item.gem.level || item.quality)">{{ t("Advanced Trading can look for other levels, qualities and sockets of this gem.") }}</p>
            <p v-if="quoted">{{ t("This gem is traded at the game's Currency Exchange, which the trade site doesn't list. The poe.ninja price shown comes from there.") }}</p>
          </template>
          <p v-else-if="!item.unidentified">{{ t("No listing passes all of these filters together. Untick or lower one, then press Search prices.") }}</p>
          <p v-if="stateLimit" class="state-limit">{{ t(stateLimit) }}</p>
          <ul>
            <li v-for="a in limits" :key="a.key">{{ a.stat ? local(a.stat).split("\n")[0] : t(a.label) }} <b v-if="a.value">{{ a.names ? a.names.map(local).join(" ") : t(a.value) }}</b></li>
          </ul>
        </div>
        <SearchAge :at="results.at" :reused="results.reused" :busy="loading" :stale="stale" @refresh="searchPrices(true)" />
        <ListingSortNote v-if="results.sort" :sort="results.sort" :busy="loading" @price="sortListings(null)" />
        <TradeListings
          v-if="results.listings.length"
          :key="results.query"
          :open-first="fromClick"
          :listings="results.listings"
          :league="league"
          :query="currentQuery"
          :rules="rules"
          :item-class="item.itemClass"
          :item="item"
          :score-levels="scoreLevels"
          :sort="results.sort"
          :busy="loading"
          @layout="emit('layout')"
          @error="(text) => (priceError = text)"
          @sort="sortListings"
        />
      </template>
    </section>
    </Teleport>
  </section>
</template>

<style scoped>
.trade { display: flex; flex-direction: column; gap: 0.25em; }
.item-head { margin: 0; }
h2 { font-size: calc(var(--u) * 1.3); line-height: 1.12; }
h2.hint { width: fit-content; cursor: help; text-decoration: underline dotted 1px; text-underline-offset: 3px; }
p { margin: 0; }
.meta { margin-top: 0.15em; font-size: calc(var(--u) * 0.87); line-height: 1.2; }
.own-score { padding-block: 0.2em; }
.hidden-mods { padding: 0.35em 0.75em; color: var(--text2); font-size: calc(var(--u) * 0.9); line-height: 1.25; }
.hidden-mods b { color: var(--warn); }
.uniques { color: var(--text2); font-size: calc(var(--u) * 0.9); line-height: 1.25; }
.uniques h3 { margin: 0; color: var(--text); font-size: inherit; }
.uniques ul { display: grid; grid-template-columns: repeat(auto-fill, minmax(14em, 1fr)); gap: 0.2em 0.9em; max-height: 16em; margin: 0.35em 0 0; padding: 0; overflow-y: auto; list-style: none; }
.uniques li { display: flex; align-items: center; gap: 0.5em; min-width: 0; }
.unique-name { flex: 1; min-width: 0; overflow-wrap: anywhere; color: var(--text); }
.uniques li.shown .unique-name { font-weight: 700; }
.uniques button { flex: none; }
.as-unique { display: flex; align-items: center; gap: 0.6em; margin-top: 0.4em; }
.as-unique p { flex: 1; min-width: 0; color: var(--warn); }
.prices .prices-of { padding: 0.15em 0.9em 0; color: var(--text); font-weight: 700; }
.prices .none-listed { padding: 0 0.9em; color: var(--warn); }
.limits ul { display: flex; flex-wrap: wrap; gap: 0.2em 0.9em; margin: 0.25em 0 0; padding: 0; list-style: none; color: var(--text2); font-size: calc(var(--u) * 0.9); line-height: 1.25; }
.limits li { min-width: 0; overflow-wrap: anywhere; }
.limits b { color: var(--text); }
.tools { display: grid; grid-template-columns: 1fr 1fr; gap: 0.25em; }
.craft-row { padding: 0.35em 0.45em; color: var(--text2); font-size: calc(var(--u) * 0.84); line-height: 1.2; }
.craft-row > span { display: block; padding: 0.25em 0.35em 0; }
.craft-open { display: block; width: 100%; text-align: left; padding-block: 0.22em; }
.presets { display: flex; flex-wrap: wrap; gap: 0.25em; padding: 0.25em 0.45em; }
.presets button.all { margin-left: auto; }
.percent { flex: 1 0 100%; display: grid; grid-template-columns: auto minmax(0, 1fr) auto; align-items: center; gap: 0.3em 0.6em; padding: 0.15em 0.2em; font-size: calc(var(--u) * 0.9); line-height: 1.2; }
/* As wide at 50% as at 100%: the bar doesn't move under the pointer. */
.percent strong { min-width: 8.2em; text-align: right; font-variant-numeric: tabular-nums; }
.percent p { grid-column: 1 / -1; color: var(--text2); font-size: calc(var(--u) * 0.84); }
/* Two columns of filters: a tick or a list, and its box. Dense: a note across both leaves no hole beside the filter above it. */
.filters { display: grid; grid-auto-flow: row dense; grid-template-columns: minmax(0, 0.92fr) minmax(0, 1.08fr); gap: 0.18em 0.9em; align-items: center; padding: 0.35em 0.65em; }
.filters .states { display: contents; }
.filters p { grid-column: 1 / -1; color: var(--warn); font-size: calc(var(--u) * 0.87); }
.filters .state-note { color: var(--text2); font-size: calc(var(--u) * 0.84); line-height: 1.2; }
.check { min-width: 0; font-size: calc(var(--u) * 0.9); line-height: 1.2; }
.filters select { flex: 0 1 auto; min-width: 0; margin-left: auto; padding-block: 0.1em; font-size: calc(var(--u) * 0.87); }
.check .level { width: 3em; padding: 0.1em 0.3em; text-align: center; }
/* What the simple view leaves out, in one line. */
.unseen { padding: 0.15em 0.75em; color: var(--text2); font-size: calc(var(--u) * 0.87); line-height: 1.25; }
.cheapest { display: flex; flex-direction: column; }
.ghosts { display: grid; gap: 0.15em; }
.ghosts .glass-row { display: flex; align-items: center; height: calc(var(--u) * 1.95); padding-left: 0.6em; }
.ghosts i { height: 0.6em; border-radius: 0.3em; background: var(--line2); opacity: 0.45; }
.group { display: flex; flex-direction: column; gap: 0.15em; }
.group .tab-label + .row { margin-top: -0.15em; }
.row { padding: 0.12em 0.45em 0.12em 0.55em; }
.line { display: flex; align-items: center; gap: 0.4em; cursor: pointer; }
.text { flex: 1; min-width: 0; color: var(--text2); font-size: calc(var(--u) * 0.94); line-height: 1.18; }
.row.on .text { color: var(--current-mods-lit); font-weight: 600; }
.text strong { color: var(--text); }
/* Already counted in a total: hatched, and said under it. */
.row.covered { background: repeating-linear-gradient(135deg, transparent 0 8px, var(--stripe) 8px 10px), var(--role); }
.note { margin-left: 0.3em; }
.note.q20 { padding: 0.05em 0.45em; border-radius: 0.4em; background: var(--field); color: var(--accent); font-size: calc(var(--u) * 0.82); cursor: help; white-space: nowrap; }
.note.exceptional { padding: 0.05em 0.45em; border-radius: 0.4em; background: var(--field); color: var(--accent); font-size: calc(var(--u) * 0.82); font-weight: 700; white-space: nowrap; }
.now { margin-left: 0.3em; font-size: calc(var(--u) * 0.84); white-space: nowrap; }
.row .tier { height: 1.85em; min-width: 1.85em; }
.row .tier.t1 { height: 1.55em; min-width: 1.55em; }
.tier + .tier { margin-left: -0.15em; }
.min { flex: none; width: 4em; padding: 0.08em 0.4em; text-align: right; }
.counted { margin: -0.1em 0 0.1em 1.95em; font-size: calc(var(--u) * 0.82); line-height: 1.15; color: var(--text2); }
.payment { padding: 0.4em 0.75em; }
.payment-row { display: flex; flex-wrap: wrap; align-items: center; gap: 0.3em 0.6em; }
.payment-help { margin-top: 0.25em; color: var(--text2); font-size: calc(var(--u) * 0.84); line-height: 1.22; }
.payment-help.pending { color: var(--warn); font-weight: 600; }
.choices { display: grid; grid-template-columns: repeat(auto-fill, minmax(8.5em, 1fr)); gap: 0.2em 0.6em; margin: 0.3em 0; }
.unknown { font-size: calc(var(--u) * 0.84); }
/* Taller than the game (small screen, large text): Search prices stays in reach at the bottom edge. */
.actions { position: sticky; bottom: var(--above-donate, 0px); z-index: 2; display: flex; gap: 0.25em; border-radius: 5px; background: var(--cover, var(--lead)); box-shadow: 0 0.2em 0 0.25em var(--cover, var(--lead)); }
.actions button { padding-block: 0.5em; }
.actions .primary { flex: 1; font-size: calc(var(--u) * 1.03); padding-block: 0.4em; }
.prices { display: flex; flex-direction: column; gap: 0.2em; }
.prices .total { padding: 0.15em 0.9em 0; font-weight: 700; }
.prices .search-age { padding: 0 0.9em; }
.prices .stale { color: var(--warn); }
</style>
