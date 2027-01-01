<script lang="ts">
import type { ParsedItem as Item } from "../item/parser";
import type { AdvancedSearch as Search, ExchangeSearch as Exchange, ItemHints, ItemSliders } from "../item/advanced-trade";
import type { Listing as Row } from "../item/trade-listing";
import type { Offer as ExchangeOffer } from "../item/market";

interface Session {
  tab: "items" | "exchange";
  search: Search;
  exchange: Exchange;
  /** The league chosen here; "": the one of the options. */
  league: string;
  hints: ItemHints;
  sliders: ItemSliders;
  /** The form as it opened: nothing is lost while it is still that. */
  initial: { search: string; exchange: string };
  /** The name of the saved trade opened in it. */
  saved: string;
  /** The price check's search it started from, to tell when that one changed since. */
  origin: string;
  results: { id: string; total: number; ids: string[]; fetched: number; own: number; listings: Row[]; query: string; league: string; at: number; reused: boolean } | null;
  offers: { total: number; list: ExchangeOffer[]; shown: number; query: string; league: string } | null;
}
/** The search of each item (found again when it is copied again), and the one without an item, kept while the overlay shows something else. */
const SESSIONS = new WeakMap<Item, Session>();
let blank: Session | undefined;
</script>

<script setup lang="ts">
// Advanced Trading: the official trade site's search form, with every filter it offers, and its
// bulk exchange. A search is sent only when the user presses Search (or Load more), never by
// itself; the trade site's own page opens with the same filters. The same search pressed again within
// two minutes shows the same result, with its age: Refresh sends it again.
import { computed, nextTick, onUnmounted, reactive, ref, watch } from "vue";
import { invoke } from "@tauri-apps/api/core";
import { openUrl } from "@tauri-apps/plugin-opener";
import AppIcon from "./AppIcon.vue";
/** The pane of a modifier's row, by its kind on the trade site. */
const KINDS: Record<string, string> = { Implicit: "implicit", Enchant: "implicit", Augment: "implicit", Rune: "implicit", Fractured: "defence", Desecrated: "suffix", Pseudo: "plain", Skill: "plain" };
import ValueSlider from "./ValueSlider.vue";
import { sliderOf } from "../item/value-slider";
import StatPicker from "./StatPicker.vue";
import ExchangePicker from "./ExchangePicker.vue";
import TradeListings from "./TradeListings.vue";
import ListingSortNote from "./ListingSortNote.vue";
import { nextSort, recentAnswers, sortOf } from "../item/listing-sort";
import ExchangeOffers from "./ExchangeOffers.vue";
import SavedList from "./SavedList.vue";
import { modData } from "../mod-data";
import { t } from "../i18n";
import { tradeTexts } from "../i18n-game";
import { debugLog } from "../debug";
import { LEAGUE_UNKNOWN } from "../league";
import { loadLeagues, prices } from "../prices";
import type { ParsedItem } from "../item/parser";
import type { ItemRules } from "../item/item-rules";
import { SALE_TYPES, unidentifiedNotes, type TradeOptions } from "../item/trade";
import { exchangeOffers, exchangeRates, marketName, payingWith, sortOffers } from "../item/market";
import { errorText, isHeavy } from "../item/listing";
import LoginNote from "./LoginNote.vue";
import SearchAge from "./SearchAge.vue";
import TradeError from "./TradeError.vue";
import { instantBuyoutFromSearch } from "../item/listing-sale-type";
import { answeredAt, isOwnAccount, toListing, type SearchAnswer } from "../item/trade-listing";
import { latestSearch } from "../item/latest-search";
import { workOf } from "../item/item-work";
import { aboutTrade, openTrade, packTrade, tradeLabel, type SavedEntry, type TradeForm } from "../item/saved-work";
import {
  activeFilters, buildExchangeQuery, buildQuery, checkSort, emptyExchange, emptySearch, exchangeName, exchangeSiteUrl, filterMatches, findNames,
  findStats, GROUP_TYPES, isWeighted, loggedQuery, needsLogin, newGroup, SECTIONS, setFilter, siteUrl, sortByListing, sortChoices, startFromItem, statGroupName, STATUSES, statText,
  type FilterValue, type ItemStart, type NameChoice, type StatGroup, type StatGroupType, type StatRow, type TradeFilterDef, type TradeFilterGroup,
} from "../item/advanced-trade";

const props = defineProps<{
  /** The item the search starts from; null: an empty search. */
  item: ParsedItem | null;
  /** The price check's search with its ticks, when opened from it. */
  start?: ItemStart | null;
  options?: Partial<TradeOptions>;
  /** The league of the options, or the current one; "" while unknown. */
  league: string;
  /** Where "Back" goes, in words. */
  back: string;
  rules?: ItemRules;
  scoreLevels?: { min: number | null; max?: number | null; label: string; color?: string; listing?: string }[];
}>();
const emit = defineEmits<{ layout: []; back: [] }>();
/** Marks a text shown through t(). */
const say = (text: string) => text;
const GONE_LEAGUE = say("The league saved with this trade, {league}, is no longer listed: choose another one before you search.");
const layout = () => nextTick(() => emit("layout"));
const copy = <T,>(value: T): T => JSON.parse(JSON.stringify(value));

// --- Searching ---------------------------------------------------------------------------------
const loading = ref(false);
const error = ref("");
const run = latestSearch();
const state = {
  loading: (value: boolean) => { loading.value = value; },
  error: (e: unknown) => { error.value = e ? errorText(e) : ""; },
};
/** Whatever is on its way is no longer wanted. */
function forget() {
  run.invalidate();
  loading.value = false;
  error.value = "";
}
onUnmounted(() => run.invalidate());

// --- The search edited -------------------------------------------------------------------------
const saleType = () => (SALE_TYPES.some((s) => s.id === props.options?.saleType) ? props.options!.saleType! : "securable");
/** The item's name on the exchange, for currency and the like. */
const market = computed(() => (props.item ? marketName(props.item, modData, prices.snapshot?.values) : undefined));
const itemStart = (): ItemStart =>
  props.item && !market.value ? (props.start ?? startFromItem(props.item, modData, props.options)) : { search: emptySearch(saleType()), hints: {}, sliders: {} };

function openSession(): Session {
  const known = props.item ? SESSIONS.get(workOf(props.item)) : blank;
  const origin = props.start ? JSON.stringify(props.start.search) : "";
  if (known && (!origin || origin === known.origin)) return known;
  const start = itemStart();
  const wanted = market.value && modData.exchange?.[market.value];
  const exchange = emptyExchange(saleType());
  if (wanted) Object.assign(exchange, { want: [wanted], have: exchange.have.filter((x) => x !== wanted) });
  // A copy: the price check keeps its own.
  const session: Session = reactive({
    tab: wanted ? "exchange" : "items", search: copy(start.search), exchange, league: "", hints: start.hints, sliders: start.sliders, origin, initial: { search: JSON.stringify(start.search), exchange: JSON.stringify(exchange) }, saved: "", results: null, offers: null,
  });
  if (props.item) SESSIONS.set(workOf(props.item), session);
  else blank = session;
  return session;
}
const session = ref<Session>(openSession());
const search = computed(() => session.value.search);
const exchange = computed(() => session.value.exchange);

/** The site's names and modifiers as shown, in the languages that have them. */
const shown = computed(tradeTexts);
const local = (english: string) => shown.value?.text(english) ?? english;
const active = computed(() => activeFilters(search.value));
/** What the prices are of, while the search from an unidentified item asks for unidentified ones. */
const hiddenNotes = computed(() => {
  const asked = search.value.filters.misc_filters?.identified?.option === "false" && !search.value.off.includes("misc_filters");
  return props.item?.unidentified && asked ? unidentifiedNotes(props.item, !!search.value.type) : [];
});
const countIn = (section: string) => Object.keys(search.value.filters[section] ?? {}).length;
/** What is unfolded: the first section, and those the item fills. */
const startOpen = () => ["type_filters", ...SECTIONS.map((s) => s.id).filter((id) => id !== "type_filters" && countIn(id))];
const opened = ref<string[]>(startOpen());
const toggleSection = (id: string) => (opened.value = opened.value.includes(id) ? opened.value.filter((x) => x !== id) : [...opened.value, id]);

watch([() => props.item, () => props.start], () => {
  forget();
  finder.value = "";
  session.value = openSession();
  opened.value = startOpen();
});

/** Starts again: from nothing, or from the item as the price check opens on it. */
function reset(fromItem: boolean) {
  forget();
  session.value.search = copy(fromItem ? itemStart().search : emptySearch(saleType()));
  session.value.initial.search = JSON.stringify(session.value.search);
  session.value.results = null;
  session.value.saved = "";
  opened.value = startOpen();
}
function resetExchange() {
  forget();
  session.value.exchange = emptyExchange(saleType());
  session.value.initial.exchange = JSON.stringify(session.value.exchange);
  session.value.offers = null;
  session.value.saved = "";
}

// --- Saved trades --------------------------------------------------------------------------------
const form = (): TradeForm => ({ tab: session.value.tab, search: search.value, exchange: exchange.value, league: session.value.league });
const about = computed(() => aboutTrade(form()));
const suggested = computed(() => tradeLabel(form()) || t(session.value.tab === "exchange" ? "Bulk exchange" : "Item search"));
function work(): string {
  const [now, bulk] = [JSON.stringify(search.value), JSON.stringify(exchange.value)];
  const { initial } = session.value;
  return now === initial.search && bulk === initial.exchange ? "" : now + bulk + session.value.league;
}
/** Fills the form, and searches nothing. */
async function openSaved(entry: SavedEntry) {
  const read = openTrade(entry.data, entry.version, saleType());
  if (!read) return null;
  forget();
  finder.value = "";
  Object.assign(session.value, read.form, { results: null, offers: null, saved: entry.name });
  opened.value = startOpen();
  return [
    ...read.problems,
    ...(read.form.league && prices.leagues.length && !prices.leagues.some((l) => l.name === read.form.league) ? [{ text: GONE_LEAGUE, vars: { league: read.form.league } }] : []),
  ];
}

// --- League ------------------------------------------------------------------------------------
if (!prices.leagues.length) loadLeagues().catch(() => {});
const league = computed(() => session.value.league || props.league);
function noLeague(): boolean {
  if (league.value) return false;
  error.value = t(LEAGUE_UNKNOWN);
  layout();
  return true;
}

// --- Finding a filter or a modifier ------------------------------------------------------------
const finder = ref("");
const sections = computed(() =>
  SECTIONS.map((s) => {
    const finding = !!finder.value.trim();
    return { ...s, filters: finding ? s.filters.filter((f) => filterMatches(s, f, finder.value, t)) : s.filters, unfolded: finding || opened.value.includes(s.id) };
  }).filter((s) => s.filters.length),
);
const foundStats = computed(() => findStats(finder.value, "", 8, shown.value));

// --- Filters -----------------------------------------------------------------------------------
const valueOf = (section: string, id: string): FilterValue => search.value.filters[section]?.[id] ?? {};
const typed = (event: Event) => (event.target as HTMLInputElement).value;
function numberOf(event: Event): number | undefined {
  const raw = typed(event).trim();
  const n = Number(raw.replace(",", "."));
  return raw && Number.isFinite(n) ? n : undefined;
}
const change = (section: string, id: string, value: FilterValue) => setFilter(search.value, section, id, value);
const hintOf = (section: string, id: string) => session.value.hints[`${section}.${id}`];
/** The slider of a filter whose lowest value is asked, when the item says its own. */
function filterSlider(section: string, f: TradeFilterDef) {
  const { min } = valueOf(section, f.id);
  return f.minMax && min !== undefined ? sliderOf(session.value.sliders[`${section}.${f.id}`], min) : undefined;
}
/** The slider of a ticked modifier the item has; none in a weighted group, which asks no value of it. */
const rowSlider = (g: StatGroup, r: StatRow) => (r.disabled || g.disabled || isWeighted(g.type) ? undefined : sliderOf(session.value.sliders[r.id], r.min));
const isYesNo = (f: TradeFilterDef) => !!f.option?.options.some((o) => o.text === "Yes");
function toggleOff(section: TradeFilterGroup) {
  const off = search.value.off;
  search.value.off = off.includes(section.id) ? off.filter((x) => x !== section.id) : [...off, section.id];
}

// --- Item name ---------------------------------------------------------------------------------
const NAMES_SHOWN = 12;
const nameLimit = ref(NAMES_SHOWN);
const nameListed = ref(false);
const names = computed(() => (nameListed.value ? findNames(search.value.term, nameLimit.value, shown.value) : { found: [], total: 0 }));
function typeName(text: string) {
  search.value.term = text;
  nameLimit.value = NAMES_SHOWN;
  nameListed.value = !!text.trim();
}
function pickName(n: NameChoice) {
  Object.assign(search.value, { name: n.name, type: n.type, disc: n.disc, term: "" });
  nameListed.value = false;
}

// --- Modifier groups ---------------------------------------------------------------------------
const OPEN_AFFIXES = [
  { label: "Open prefix", id: "pseudo.pseudo_number_of_empty_prefix_mods" },
  { label: "Open suffix", id: "pseudo.pseudo_number_of_empty_suffix_mods" },
  { label: "Open modifier", id: "pseudo.pseudo_number_of_empty_affix_mods" },
];
const helpOf = (type: StatGroupType) => GROUP_TYPES.find((g) => g.id === type)?.help ?? "";
const addStat = (group: StatGroup, id: string, min?: number) =>
  group.rows.push({ id, ...(isWeighted(group.type) ? { weight: 1 } : min !== undefined ? { min } : {}) });
/** From the search field or a shortcut: into the first group whose modifiers are all required. */
function addToFirst(id: string, min?: number) {
  const first = () => search.value.stats.find((g) => g.type === "and" && !g.disabled);
  if (!first()) search.value.stats.push(newGroup());
  addStat(first()!, id, min);
}
function setGroupType(group: StatGroup, type: StatGroupType) {
  group.type = type;
  if (type === "count") group.min ??= 1;
  if (isWeighted(type)) for (const r of group.rows) r.weight ??= 1;
  checkSort(search.value);
}
function removeGroup(index: number) {
  search.value.stats.splice(index, 1);
  // Its number may be the one the order names.
  if (search.value.sort.key.startsWith("statgroup.")) search.value.sort = { key: "price", dir: "asc" };
  checkSort(search.value);
}
function removeRow(group: StatGroup, index: number) {
  group.rows.splice(index, 1);
  checkSort(search.value);
}
const sorts = computed(() => sortChoices(search.value));
/** The cheapest first; by anything else, the highest or the latest first. */
const setSort = (key: string) => sortByListing(search.value, key === "price" ? null : { key, dir: "desc" });
const sortDirection = computed(() => (search.value.sort.dir === "asc" ? t("Lowest first: click for the highest first") : t("Highest first: click for the lowest first")));

// --- Listings ----------------------------------------------------------------------------------
const PAGE = 10;
const query = () => buildQuery(search.value);
const stale = computed(() => !!session.value.results && (session.value.results.query !== JSON.stringify(query()) || session.value.results.league !== league.value));

/** The next listings of the search, 10 at most: one request, on the user's click. */
async function fetchNext(own: Session) {
  const r = own.results!;
  const ids = r.ids.slice(r.fetched, r.fetched + PAGE);
  if (!ids.length) return;
  const answer = (await invoke<any[]>("trade_fetch", { searchId: r.id, ids, instant: !!instantBuyoutFromSearch(r.query) })).filter(Boolean);
  if (own.results !== r) return;
  r.fetched += ids.length;
  // The user's own listings are left out, unless a seller was asked for.
  const byAccount = !!JSON.parse(r.query).query.filters?.trade_filters?.filters.account;
  const kept = answer.filter((x) => byAccount || !isOwnAccount(x.listing?.account?.name ?? "", props.options?.account));
  r.own += answer.length - kept.length;
  r.listings.push(...kept.map((x) => toListing(x, instantBuyoutFromSearch(r.query))));
}
/** The listings shown come from a click on a line of an opened one (their first one opens). */
const fromClick = ref(false);
/** `fresh`: sent even if the same search was just answered (the Refresh button). */
async function searchItems(fresh = false, clicked = false) {
  if (noLeague()) return;
  // Always refused without a login: not sent.
  if (needsLogin(search.value)) {
    error.value = t("The trade site only answers weighted sums when you are logged in: press Trade site to run this search there, or untick the weighted group.");
    return layout();
  }
  const own = session.value;
  const sent = query();
  const where = league.value;
  debugLog(`advanced trading search in ${where}: ${loggedQuery(sent)}`);
  await run(
    () => invoke<SearchAnswer>("trade_search", { league: where, query: sent, fresh }),
    async (r) => {
      fromClick.value = clicked;
      own.results = { id: r.id, total: r.total, ids: r.result ?? [], fetched: 0, own: 0, listings: [], query: JSON.stringify(sent), league: where, ...answeredAt(r) };
      const res = own.results;
      await fetchNext(own);
      // The number of listings chosen in the options.
      if (props.options?.listings === 20 && own.results === res) await fetchNext(own);
      if (own.results === res) answers.put(`${where}\n${res.query}`, res);
    },
    state,
  );
  showResults();
}
/** The order of the listings shown (null: by price). */
const shownSort = computed(() => (session.value.results ? sortOf(session.value.results.query) : null));
/** This item's last answers, by league and search: an order clicked again within 2 minutes sends nothing. */
const answers = recentAnswers<NonNullable<Session["results"]>>();
watch(() => props.item, () => answers.clear());
/** A line of an opened listing clicked: highest first, lowest first, then by price again; the order
 *  menu follows. One search at a time; an order answered in the last 2 minutes is shown again. */
async function sortListings(key: string | null) {
  if (loading.value || !session.value.results) return;
  const own = session.value, shown = own.results, before = { ...search.value.sort };
  sortByListing(search.value, key === null ? null : nextSort(shownSort.value, key));
  const kept = answers.get(`${league.value}\n${JSON.stringify(query())}`);
  if (kept) {
    error.value = "";
    fromClick.value = true;
    own.results = kept;
    return layout();
  }
  await searchItems(false, true);
  // Refused or not sent: the menu says the order of the listings still shown.
  if (own.results === shown && session.value === own) own.search.sort = before;
}
async function loadMore() {
  const own = session.value;
  await run(() => fetchNext(own), async () => {}, state);
  layout();
}
const openSite = () => { if (!noLeague()) openUrl(siteUrl(search.value, league.value)); };

/** In a narrow window the results are under the filters: brought in sight after a search. */
const shownResults = ref<HTMLElement | null>(null);
async function showResults() {
  await layout();
  if (!error.value) shownResults.value?.scrollIntoView?.({ block: "nearest" });
}

// --- Bulk exchange -----------------------------------------------------------------------------
const OFFERS_SHOWN = 20;
const staleOffers = computed(() => !!session.value.offers && (session.value.offers.query !== JSON.stringify(buildExchangeQuery(exchange.value)) || session.value.offers.league !== league.value));
/** Several items wanted: each one's offers together, cheapest first; sorted again when prices arrive after them. */
const sortedOffers = computed(() => {
  const o = session.value.offers;
  if (!o) return [];
  const rates = exchangeRates(prices.snapshot, o.league, modData);
  return [...new Set(o.list.map((x) => x.item))].flatMap((id) => sortOffers(o.list.filter((x) => x.item === id), rates));
});
/** The one item wanted, also chosen to pay with: left out of the search. */
const leftOut = computed(() => exchange.value.have.length !== payingWith(exchange.value.have, exchange.value.want).length);
/** Nothing else to pay with: an empty list would ask for any currency. */
function selfPaid(): boolean {
  if (!leftOut.value || exchange.value.have.length > 1) return false;
  error.value = t("An item can't pay for itself: choose another currency under What I have, or none for any currency.");
  return true;
}
async function searchExchange() {
  if (noLeague()) return;
  if (!exchange.value.want.length) {
    error.value = t("Choose at least one item under What I want.");
    return layout();
  }
  if (selfPaid()) return layout();
  const own = session.value;
  const sent = buildExchangeQuery(exchange.value);
  const where = league.value;
  await run(
    () => invoke<{ total?: number; result?: Record<string, unknown> }>("trade_exchange", { league: where, query: sent }),
    async (answer) => {
      const list = exchangeOffers(answer).filter((o) => !!sent.query.account || !isOwnAccount(o.account, props.options?.account));
      own.offers = {
        total: answer.total ?? 0, list, shown: OFFERS_SHOWN,
        query: JSON.stringify(sent), league: where,
      };
    },
    state,
  );
  showResults();
}
const openExchangeSite = () => { if (!noLeague() && !selfPaid()) openUrl(exchangeSiteUrl(exchange.value, league.value)); };

// The window follows the content when something folds, appears or goes away, not on each value typed.
watch(
  () => [
    session.value.tab, opened.value.length, sections.value.length, foundStats.value.found.length, active.value.length, search.value.off.length, names.value.found.length,
    search.value.stats.map((g) => `${g.type}${g.rows.length}/${g.rows.filter((r) => rowSlider(g, r)).length}`).join(), SECTIONS.flatMap((s) => s.filters.filter((f) => filterSlider(s.id, f))).length, session.value.results?.listings.length, session.value.offers?.shown, session.value.offers?.list.length,
  ].join("|"),
  layout,
);
</script>

<template>
  <section class="trading">
    <header class="item-head">
      <h2>{{ t("Advanced Trading") }}</h2>
      <p class="meta">{{ session.saved ? t("Saved trade: {name} (league: {league}). Press Search to run it.", { name: session.saved, league: league || t("not known yet") }) : item ? t("Started from {item}", { item: item.name ?? item.baseLabel ?? item.baseType }) : t("No item copied: an empty search") }}</p>
    </header>
    <p class="pane intro">{{ t("Every filter of the official trade site. Nothing is searched until you press Search; nothing is bought or sent for you.") }}</p>

    <SavedList kind="trade" :suggested="suggested" :about="about" :pack="() => packTrade(form())" :work="work" :open="openSaved" @layout="layout" />

    <nav class="pane tabs">
      <button type="button" class="tab-items" :class="{ active: session.tab === 'items' }" :aria-pressed="session.tab === 'items'" @click="session.tab = 'items'">{{ t("Item search") }}</button>
      <button type="button" class="tab-exchange" :class="{ active: session.tab === 'exchange' }" :aria-pressed="session.tab === 'exchange'" @click="session.tab = 'exchange'">{{ t("Bulk exchange") }}</button>
      <label class="league">
        {{ t("League") }}
        <select :value="session.league" @change="session.league = typed($event)">
          <option value="">{{ props.league ? t("{league} (from the options)", { league: props.league }) : t("From the options") }}</option>
          <option v-for="l in prices.leagues" :key="l.name" :value="l.name">{{ l.displayName }}</option>
          <option v-if="session.league && !prices.leagues.some((l) => l.name === session.league)" :value="session.league">{{ session.league }}</option>
        </select>
      </label>
    </nav>

    <template v-if="session.tab === 'items'">
      <footer class="actions">
        <button type="button" class="primary" :disabled="loading" @click="searchItems()">{{ loading ? t("Searching…") : t("Search") }}</button>
        <button type="button" class="site" :title="t('Opens the same search on the official trade site, in your browser')" @click="openSite">{{ t("Trade site") }} <AppIcon name="external-link" /></button>
        <button v-if="item && !market" type="button" class="from-item" :title="t('Forget the changes and start again from the item')" @click="reset(true)">{{ t("Restart from the item") }}</button>
        <button type="button" class="clear" :title="t('Remove every filter')" @click="reset(false)">{{ t("Clear all") }}</button>
        <button type="button" class="back" @click="emit('back')">{{ back }}</button>
      </footer>
      <TradeError v-if="error" :key="error" :error="error" @site="openSite" />

      <p v-if="hiddenNotes.length" class="pane intro hidden-mods">{{ hiddenNotes.map((note) => t(note)).join(" ") }}</p>
      <div class="pane active-list">
        <strong>{{ active.length ? t("Active filters ({n})", { n: active.length }) : t("No filter yet: every item on sale matches.") }}</strong>
        <button v-for="a in active" :key="a.key" type="button" class="chip" :class="{ off: a.off }" :title="t(a.off ? 'Switched off, not applied. Click to remove it' : 'Click to remove this filter')" @click="a.clear(search)">
          {{ a.stat ? local(a.stat).split("\n")[0] : t(a.label) }}<b v-if="a.value">{{ a.names ? a.names.map(local).join(" ") : t(a.value) }}</b> <span aria-hidden="true">✕</span>
        </button>
      </div>

      <div class="columns">
        <div class="filters">
          <div class="field name">
            <label for="trade-name">{{ t("Name, base or text") }}</label>
            <div v-if="search.name || search.type" class="chosen-name">
              <span>{{ [search.name, search.type].filter(Boolean).map(local).join(" · ") }}<template v-if="search.disc"> ({{ search.disc }})</template></span>
              <button type="button" class="unname" :title="t('Search any item instead')" :aria-label="t('Search any item instead')" @click="search.name = search.type = search.disc = ''">✕</button>
            </div>
            <input v-else id="trade-name" type="search" :value="search.term" :placeholder="t('Unique, base type, gem…')" @input="typeName(typed($event))" />
            <template v-if="names.total">
              <ul class="names">
                <li v-for="n in names.found" :key="n.name + n.type + n.disc">
                  <button type="button" class="name-choice" @click="pickName(n)"><b v-if="n.name">{{ local(n.name) }}</b> {{ local(n.type) }}<template v-if="n.disc"> ({{ n.disc }})</template><span class="kind">{{ t(n.group) }}</span></button>
                </li>
                <li v-if="names.total > names.found.length"><button type="button" class="more" @click="nameLimit += 60">{{ t("Show more ({shown} of {total})", { shown: names.found.length, total: names.total }) }}</button></li>
              </ul>
              <p class="hint">{{ t("Pick one, or keep the text: the trade site then searches it in the listings.") }}</p>
            </template>
          </div>
          <div class="two">
            <label>{{ t("Listing type") }}
              <select class="status" :value="search.status" @change="search.status = typed($event)"><option v-for="s in STATUSES" :key="s.id" :value="s.id">{{ t(s.text) }}</option></select>
            </label>
            <label>{{ t("Sort by") }}
              <span class="sort">
                <select class="order" :value="search.sort.key" @change="setSort(typed($event))">
                  <option v-for="s in sorts" :key="s.key" :value="s.key">{{ s.stat ? t(s.name, { stat: local(s.stat) }) : s.group ? t(s.name, { n: s.group }) : t(s.name) }}</option>
                </select>
                <button type="button" class="dir" :title="sortDirection" :aria-label="sortDirection" @click="search.sort.dir = search.sort.dir === 'asc' ? 'desc' : 'asc'"><AppIcon :name="search.sort.dir === 'asc' ? 'chevron-up' : 'chevron-down'" /></button>
              </span>
            </label>
          </div>

          <input class="finder" type="search" :value="finder" :placeholder="t('Find a filter or a modifier')" :aria-label="t('Find a filter or a modifier')" @input="finder = typed($event)" />
          <ul v-if="foundStats.total" class="found-stats">
            <li v-for="s in foundStats.found" :key="s.id + s.text"><button type="button" class="found-stat" :title="t('Add this modifier')" @click="addToFirst(s.id)">+ <span class="kind">{{ t(s.group) }}</span> {{ local(s.text) }}</button></li>
            <li v-if="foundStats.total > foundStats.found.length" class="hint">{{ t("{n} modifiers in all: type more words, or add one from a group, under Modifiers.", { n: foundStats.total }) }}</li>
          </ul>
          <p v-if="finder.trim() && !sections.length && !foundStats.total" class="hint">{{ t("No filter or modifier has these words.") }}</p>

          <section v-for="s in sections" :key="s.id" class="section" :class="{ switched: search.off.includes(s.id) }">
            <div class="section-head">
              <button type="button" class="fold" :aria-expanded="s.unfolded" @click="toggleSection(s.id)"><AppIcon :name="s.unfolded ? 'chevron-down' : 'chevron-right'" /> {{ t(s.title ?? s.id) }}<span v-if="countIn(s.id)" class="count">{{ countIn(s.id) }}</span></button>
              <label v-if="countIn(s.id)" class="applied" :title="t('Untick to keep these filters without applying them')"><input type="checkbox" :checked="!search.off.includes(s.id)" @change="toggleOff(s)" />{{ t("Applied") }}</label>
            </div>
            <div v-if="s.unfolded" class="grid">
              <div v-for="f in s.filters" :key="f.id" class="filter" :class="{ set: search.filters[s.id]?.[f.id], sliding: filterSlider(s.id, f), wide: f.input || (f.option && !isYesNo(f)) }" :data-filter="`${s.id}.${f.id}`">
                <span class="label" :title="f.tip ? t(f.tip) : undefined">{{ t(f.text ?? f.id) }}<button v-if="hintOf(s.id, f.id) !== undefined" type="button" class="item-value" :title="t('The item\'s value: click to search at least this')" @click="change(s.id, f.id, { min: hintOf(s.id, f.id) })">{{ hintOf(s.id, f.id) }}</button></span>
                <span class="inputs">
                  <select v-if="f.option" :value="valueOf(s.id, f.id).option ?? ''" :aria-label="t(f.text ?? f.id)" @change="change(s.id, f.id, { option: typed($event) })">
                    <option v-for="o in f.option.options" :key="o.id ?? ''" :value="o.id ?? ''">{{ t(o.text) }}</option>
                  </select>
                  <template v-if="f.minMax">
                    <input type="number" step="any" class="min" :value="valueOf(s.id, f.id).min" :placeholder="t('min')" :aria-label="`${t(f.text ?? f.id)}: ${t('min')}`" @change="change(s.id, f.id, { min: numberOf($event) })" />
                    <input type="number" step="any" class="max" :value="valueOf(s.id, f.id).max" :placeholder="t('max')" :aria-label="`${t(f.text ?? f.id)}: ${t('max')}`" @change="change(s.id, f.id, { max: numberOf($event) })" />
                  </template>
                  <input v-if="f.input" type="text" class="text" :value="valueOf(s.id, f.id).input" :placeholder="t(f.input.placeholder ?? '')" :aria-label="t(f.text ?? f.id)" @change="change(s.id, f.id, { input: typed($event).trim() })" />
                </span>
                <ValueSlider v-if="filterSlider(s.id, f)" :of="filterSlider(s.id, f)!" :min="valueOf(s.id, f.id).min" @change="(min) => change(s.id, f.id, { min })" />
              </div>
            </div>
          </section>
        </div>

        <div class="right">
          <h3>{{ t("Modifiers") }}</h3>
          <div class="open-affixes">
            <button v-for="a in OPEN_AFFIXES" :key="a.id" type="button" class="affix" :title="t('Adds it to the first And group, at least 1')" @click="addToFirst(a.id, 1)">+ {{ t(a.label) }}</button>
          </div>
          <section v-for="(g, gi) in search.stats" :key="gi" class="group" :class="{ switched: g.disabled }">
            <div class="group-head">
              <input type="checkbox" :checked="!g.disabled" :title="t('Untick to keep the group without applying it')" :aria-label="t('Untick to keep the group without applying it')" @change="g.disabled = !g.disabled" />
              <select class="group-type" :value="g.type" :aria-label="t('Kind of group')" @change="setGroupType(g, typed($event) as StatGroupType)"><option v-for="k in GROUP_TYPES" :key="k.id" :value="k.id">{{ t(k.name) }}</option></select>
              <template v-if="g.type === 'count' || isWeighted(g.type)">
                <input type="number" step="any" class="min" :value="g.min" :placeholder="t('min')" :aria-label="t('min')" @change="g.min = numberOf($event)" />
                <input type="number" step="any" class="max" :value="g.max" :placeholder="t('max')" :aria-label="t('max')" @change="g.max = numberOf($event)" />
              </template>
              <button type="button" class="remove" :title="t('Remove this group')" :aria-label="t('Remove this group')" @click="removeGroup(gi)">✕</button>
            </div>
            <p class="hint">{{ t(helpOf(g.type)) }}<template v-if="isWeighted(g.type)"> {{ t("The trade site only answers weighted sums when you are logged in: set it here, then press Trade site.") }}</template></p>
            <div v-for="(r, ri) in g.rows" :key="ri" class="stat-row" :data-role="KINDS[statGroupName(r.id)] ?? 'prefix'" :class="{ on: !r.disabled, sliding: rowSlider(g, r) }">
              <label class="stat-label"><input type="checkbox" :checked="!r.disabled" @change="r.disabled = !r.disabled" /><span class="kind">{{ t(statGroupName(r.id)) }}</span><span class="stat-text">{{ local(statText(r.id)) }}</span></label>
              <span class="inputs">
                <input v-if="isWeighted(g.type)" type="number" step="any" class="weight" :value="r.weight ?? 1" :title="t('Weight')" :aria-label="t('Weight')" @change="r.weight = numberOf($event) ?? 1" />
                <template v-else>
                  <input type="number" step="any" class="min" :value="r.min" :placeholder="t('min')" :aria-label="t('min')" @change="r.min = numberOf($event)" />
                  <input type="number" step="any" class="max" :value="r.max" :placeholder="t('max')" :aria-label="t('max')" @change="r.max = numberOf($event)" />
                </template>
                <button type="button" class="remove" :title="t('Remove this modifier')" :aria-label="t('Remove this modifier')" @click="removeRow(g, ri)">✕</button>
              </span>
              <ValueSlider v-if="rowSlider(g, r)" :of="rowSlider(g, r)!" :min="r.min" @change="(min) => (r.min = min)" />
            </div>
            <StatPicker @add="(id) => addStat(g, id)" @layout="layout" />
          </section>
          <div class="add-group">
            <span>{{ t("Add a group:") }}</span>
            <button v-for="k in GROUP_TYPES" :key="k.id" type="button" class="new-group" :title="t(k.help)" @click="search.stats.push(newGroup(k.id))">+ {{ t(k.name) }}</button>
          </div>
          <p class="hint site-only">{{ t("Only on the trade site, with your login: live search and weighted sums. Press Trade site to open this search there.") }}</p>

          <section v-if="session.results" ref="shownResults" class="results">
            <h3>{{ t("Listings") }}</h3>
            <p class="total">
              {{ t("{n} results", { n: session.results.total.toLocaleString() }) }}
              <span v-if="session.results.own"> · {{ t("{n} of your own left out", { n: session.results.own }) }}</span>
              <span v-if="stale" class="stale"> · {{ t("the search changed: press Search again") }}</span>
            </p>
            <LoginNote v-if="!isHeavy(error)" :busy="loading" @again="searchItems(true)" />
            <SearchAge :at="session.results.at" :reused="session.results.reused" :busy="loading" :stale="stale" @refresh="searchItems(true)" />
            <ListingSortNote v-if="shownSort" :sort="shownSort" :busy="loading" @price="sortListings(null)" />
            <TradeListings
              v-if="session.results.listings.length" :key="session.results.query" :open-first="fromClick" :listings="session.results.listings" :league="session.results.league" :query="query"
              :rules="item ? rules : undefined" :item-class="item?.itemClass" :item="item" :score-levels="scoreLevels" :sort="shownSort" :busy="loading"
              @layout="layout" @error="(text) => (error = text)" @sort="sortListings"
            />
            <p v-if="!session.results.total" class="hint">{{ t("Nothing on sale matches: remove a filter, or lower a value.") }}</p>
            <div v-if="session.results.fetched < session.results.ids.length" class="more-row">
              <button type="button" class="load-more" :disabled="loading" @click="loadMore">{{ loading ? t("Loading…") : t("Load 10 more") }}</button>
              <span class="hint">{{ t("{shown} of the first {ids} loaded.", { shown: session.results.fetched, ids: session.results.ids.length }) }}</span>
            </div>
            <p v-else-if="session.results.total > session.results.ids.length" class="hint">{{ t("The trade site gives the first {n} listings of a search: narrow it to see others.", { n: session.results.ids.length }) }}</p>
          </section>
        </div>
      </div>
    </template>

    <template v-else>
      <footer class="actions">
        <button type="button" class="primary" :disabled="loading" @click="searchExchange">{{ loading ? t("Searching…") : t("Search") }}</button>
        <button type="button" class="site" :title="t('Opens the same search on the official trade site, in your browser')" @click="openExchangeSite">{{ t("Trade site") }} <AppIcon name="external-link" /></button>
        <button type="button" class="clear" :title="t('Remove every filter')" @click="resetExchange">{{ t("Clear all") }}</button>
        <button type="button" class="back" @click="emit('back')">{{ back }}</button>
      </footer>
      <TradeError v-if="error" :key="error" :error="error" @site="openExchangeSite" />
      <div class="columns">
        <div class="filters">
          <ExchangePicker class="want" :title="t('What I want')" :chosen="exchange.want" @change="(ids) => (exchange.want = ids)" @layout="layout" />
          <ExchangePicker class="have" :title="t('What I have')" :chosen="exchange.have" @change="(ids) => (exchange.have = ids)" @layout="layout" />
          <p v-if="!exchange.have.length" class="hint">{{ t("With nothing here, sellers asking for any currency are shown.") }}</p>
          <p v-else-if="leftOut" class="hint">{{ t("{name} is what you want: it is left out of what you pay with.", { name: local(exchangeName(exchange.want[0]!)) }) }}</p>
        </div>
        <div class="right">
          <h3>{{ t("Exchange options") }}</h3>
          <div class="grid">
            <label class="filter wide"><span class="label">{{ t("Listing type") }}</span><select class="status" :value="exchange.status" @change="exchange.status = typed($event)"><option v-for="s in STATUSES" :key="s.id" :value="s.id">{{ t(s.text) }}</option></select></label>
            <label class="filter wide"><span class="label">{{ t("Seller Account") }}</span><input type="text" class="text account" :value="exchange.account" :placeholder="t('Enter account name...')" @change="exchange.account = typed($event).trim()" /></label>
            <label class="filter"><span class="label">{{ t("Minimum stock") }}</span><input type="number" min="0" class="minimum" :value="exchange.minimum" :placeholder="t('min')" @change="exchange.minimum = numberOf($event)" /></label>
            <label class="check"><input type="checkbox" class="fulfillable" :checked="exchange.fulfillable" @change="exchange.fulfillable = !exchange.fulfillable" />{{ t("Only offers the seller has the stock for") }}</label>
            <label class="check"><input type="checkbox" class="collapse" :checked="exchange.collapse" @change="exchange.collapse = !exchange.collapse" />{{ t("Collapse Listings by Account") }}</label>
          </div>
          <section v-if="session.offers" ref="shownResults" class="results">
            <h3>{{ t("Offers") }}</h3>
            <p class="total">{{ t("{n} sellers on the exchange", { n: session.offers.total.toLocaleString() }) }}<span v-if="staleOffers" class="stale"> · {{ t("the search changed: press Search again") }}</span></p>
            <ExchangeOffers v-if="session.offers.list.length" :offers="sortedOffers.slice(0, session.offers.shown)" :item-name="(id) => local(exchangeName(id))" @layout="layout" @error="(text) => (error = text)" />
            <p v-else class="hint">{{ t("No seller matches: ask for less stock, or accept other currencies.") }}</p>
            <button v-if="session.offers.shown < session.offers.list.length" type="button" class="load-more" @click="session.offers.shown += OFFERS_SHOWN">{{ t("Show more ({shown} of {total})", { shown: session.offers.shown, total: session.offers.list.length }) }}</button>
          </section>
        </div>
      </div>
    </template>
  </section>
</template>

<style scoped>
.trading { container-type: inline-size; display: flex; flex-direction: column; gap: 0.25em; color: var(--text2); }
.item-head { margin: 0; }
h2 { font-size: calc(var(--u) * 1.3); }
h3 { margin: 0.6em 0 0.25em; }
.right > h3:first-child { margin-top: 0; }
p { margin: 0; font-size: calc(var(--u) * 0.93); line-height: 1.3; }
ul { list-style: none; margin: 0; padding: 0; }
.meta { margin-top: 0.1em; color: var(--text); font-size: calc(var(--u) * 0.87); }
.hint { color: var(--muted); font-size: calc(var(--u) * 0.87); }
p.hint { margin: 0.25em 0; }
.stale { color: var(--warn); font-weight: 600; }
input:not([type="checkbox"]), select { padding: 0.12em 0.45em; font-size: calc(var(--u) * 0.9); }
select { padding-right: 1.6em; }
button { padding: 0.22em 0.65em; font-size: calc(var(--u) * 0.9); }
.tabs { display: flex; flex-wrap: wrap; align-items: center; gap: 0.3em; padding-block: 0.3em; }
.league { margin-left: auto; display: flex; align-items: center; gap: 0.45em; font-size: calc(var(--u) * 0.93); min-width: 0; }
.league select { min-width: 0; max-width: 17em; }
.actions { display: flex; flex-wrap: wrap; gap: 0.25em; }
.actions button { padding: 0.5em 0.9em; }
.actions .primary { flex: 1 1 8em; font-size: calc(var(--u) * 1.03); padding-block: 0.4em; }
.active-list { display: flex; flex-wrap: wrap; align-items: center; gap: 0.25em; }
.active-list strong { margin-right: 0.3em; color: var(--text); font-size: calc(var(--u) * 0.93); }
.chip { max-width: 100%; overflow-wrap: anywhere; text-align: left; font-weight: 400; font-size: calc(var(--u) * 0.86); }
.chip b { margin-left: 0.35em; color: var(--accent); }
.chip.off { background: transparent; color: var(--muted); outline: 1px dashed var(--line2); outline-offset: -1px; text-decoration: line-through; }
.columns { display: flex; flex-direction: column; gap: 0.25em; }
.filters, .right { min-width: 0; box-sizing: border-box; padding: 0.55em 0.7em; background: var(--page); border-radius: 5px; }
/* Wide enough: the filters stay beside the modifiers and the listings. */
@container (min-width: 46em) {
  .columns { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); align-items: stretch; }
}
.field:not(:first-child) { margin-top: 0.4em; }
.field label, .two label { font-size: calc(var(--u) * 0.87); }
.field input { width: 100%; }
.two { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 0.5em; margin-top: 0.4em; }
.two select { width: 100%; min-width: 0; }
.sort { display: flex; gap: 0.2em; }
.chosen-name { display: flex; align-items: center; justify-content: space-between; gap: 0.4em; color: var(--accent); font-weight: 700; }
.names, .found-stats { background: var(--field); border: 1px solid var(--line2); border-radius: 0.5em; max-height: 15em; overflow-y: auto; margin-top: 0.2em; padding: 0.2em; }
.found-stats .hint { padding: 0.15em 0.5em; }
.name-choice, .found-stat, .names .more { width: 100%; text-align: left; font-weight: 400; background: transparent; border-radius: 0.35em; }
.found-stat { white-space: pre-line; overflow-wrap: anywhere; }
.kind { color: var(--accent); font-size: calc(var(--u) * 0.82); }
.name-choice .kind { float: right; }
.finder { width: 100%; margin: 0.45em 0 0.1em; }
.section { margin-top: 0.2em; background: var(--pane); border-radius: 5px; }
.section-head { display: flex; align-items: center; gap: 0.4em; }
.fold { flex: 1; font-size: calc(var(--u) * 0.97); padding: 0.4em 0.7em; }
.fold:focus-visible { outline-offset: -2px; }
.count { margin-left: 0.5em; padding: 0 0.5em; border-radius: 1em; background: var(--accent); color: var(--main-ink); font-size: calc(var(--u) * 0.82); font-weight: 800; }
.applied { display: flex; align-items: center; gap: 0.35em; padding-right: 0.7em; font-size: calc(var(--u) * 0.87); cursor: pointer; }
.switched .grid, .switched .stat-row { filter: grayscale(1); }
.switched :is(.label, .stat-text) { text-decoration: line-through; }
.grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(13.5em, 1fr)); gap: 0.2em 0.8em; padding: 0.1em 0.7em 0.5em; align-items: center; }
.right > .grid { padding: 0; }
.filter { display: flex; align-items: center; justify-content: space-between; gap: 0.35em; min-width: 0; }
.filter.wide { grid-column: 1 / -1; }
.label { font-size: calc(var(--u) * 0.87); min-width: 0; overflow-wrap: anywhere; }
.filter.set .label { color: var(--accent); font-weight: 700; }
.item-value { margin-left: 0.35em; padding: 0 0.4em; font-size: calc(var(--u) * 0.82); }
.inputs { display: flex; gap: 0.2em; flex: none; max-width: 100%; }
.filter.wide > .inputs, label.wide > select, label.wide > .text { flex: 0 1 65%; min-width: 0; }
.wide .inputs select, .wide .inputs .text { flex: 1; min-width: 0; }
.min, .max, .weight, .minimum { width: 4.1em; text-align: right; }
.check { font-size: calc(var(--u) * 0.87); grid-column: 1 / -1; }
.open-affixes, .add-group { display: flex; flex-wrap: wrap; align-items: center; gap: 0.25em; margin: 0.3em 0; }
.add-group span { font-size: calc(var(--u) * 0.87); }
.group { background: var(--pane); border-radius: 5px; padding: 0.35em 0.5em; margin-top: 0.25em; }
.group-head { display: flex; align-items: center; gap: 0.35em; }
.group-head .remove { margin-left: auto; }
.stat-row { display: flex; align-items: center; justify-content: space-between; gap: 0.4em; margin-top: 0.15em; padding: 0.16em 0.45em; border-radius: 5px; background: var(--role); }
.stat-row.on { background: var(--lit); box-shadow: inset 0 0 0 1.5px var(--sel); }
.stat-label { display: flex; align-items: baseline; gap: 0.45em; min-width: 0; font-size: calc(var(--u) * 0.93); line-height: 1.2; cursor: pointer; }
.stat-label input { align-self: center; }
.stat-text { color: var(--current-mods-lit); white-space: pre-line; overflow-wrap: anywhere; min-width: 0; }
.stat-row .kind { color: var(--text); }
.stat-row:not(.on) .stat-text { color: var(--text2); }
/* The slider under its line, over the whole width. */
.sliding { flex-wrap: wrap; row-gap: 0; }
.sliding > :first-child { flex: 1 1 0; }
.sliding > .slider { flex: 0 0 calc(100% - 1.75em); }
.filter.sliding > .slider { flex-basis: 100%; margin-left: 0; }
.remove, .unname { padding: 0.15em 0.45em; }
.results { border-top: 1px solid var(--line); margin-top: 0.6em; }
.results .total { margin-bottom: 0.3em; }
.more-row { display: flex; flex-wrap: wrap; align-items: center; gap: 0.5em; margin-top: 0.3em; }
</style>
