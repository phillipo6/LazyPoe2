<script setup lang="ts">
import GameTerms from "./GameTerms.vue";
import { tierClass } from "../glass";
import UtilityCrafts from "./UtilityCrafts.vue";
import ItemCompare from "./ItemCompare.vue";
import GearScore from "./GearScore.vue";
import { computed, onUnmounted, ref, watch } from "vue";
import { modData, readItem } from "../mod-data";
import { languagesOf, loadLanguages, NOT_LOADED, readiness } from "../item/local-data";
import { compareEffects, compareTotals } from "../item/compare-effects";
import { t } from "../i18n";
import { gameName, itemModText } from "../i18n-game";
import { extraLines } from "../item/extra-lines";
import { instilledOn } from "../item/instilling";
import type { ItemSection } from "../settings";
import { chanceText, chaosChances, familyChances, familyKey, formatChance, mergeChances, tierShares, type Chances } from "../item/chances";
import { affixSlots, canBeRare, changesLimits, isFractured, isSimpleCopy, type ParsedItem } from "../item/parser";
import { weaponDps } from "../item/weapon";
import { gearSlotsFor, inactiveSlot, slotTitle } from "../item/gear-slots";
import { basesTooltip, formatDps } from "../item/bases-tooltip";
import { tiersTooltip as sharedTiersTooltip } from "../item/tiers-tooltip";
import {
  corruptionFamilies,
  currentModTiers,
  desecratedMods,
  bloodforgedMods,
  findBaseName,
  isRelic,
  possibleMods,
  weightsDated,
  weightsEstimated,
  type ModFamily,
  type ModTier,
} from "../item/possible-mods";
import {
  applyCurrency,
  combineOutcomes,
  AVAILABLE_CURRENCIES,
  currencyById,
  defaultGrade,
  gradesFor,
  omenIdle,
  omensFor,
  reforgeIcon,
  toggledOmens,
  type CombinedFamily,
  type CurrencyContext,
  type GradeDef,
  BASIC_CURRENCIES,
  type CurrencyId,
  type CurrencyOutcome,
  type Grade,
} from "../item/currency";
import { clashingMods } from "../item/craft-catalogue";
import { priceLabel, prices, valueLabel } from "../prices";
import { defaultScope, gradeColourOf, goesByValue, implicitType, itemMarks, itemScore, markLabels, modTypes, ruleFor, shownScore, withRule, type ItemRules, type RuleMode, type RuleRanges } from "../item/item-rules";
import { implicitLines } from "../item/implicits";
import { modShares, type ValueShare } from "../item/mod-share";
import TierMarks from "./TierMarks.vue";
import ValueMarks from "./ValueMarks.vue";
import { debugLog, debugState } from "../debug";

const props = withDefaults(
  defineProps<{
    item: ParsedItem;
    columns?: number;
    currencyBar?: boolean;
    defaultCurrencies?: CurrencyId[];
    /** Several currencies ticked at once; off: clicking one unticks the others. */
    multiCurrency?: boolean;
    /** Parts left out (overlay settings). */
    hidden?: ItemSection[];
    /** Experimental: chance of each possible mod. */
    showChances?: boolean;
    /** Currency prices (poe.ninja) shown in these units; none = no prices. */
    priceUnits?: string[];
    /** Item check: the build profile's tier rules (undefined: the item check is off). */
    rules?: ItemRules;
    /** Gear score verdicts (undefined: the score isn't shown). */
    scoreLevels?: { min: number | null; max?: number | null; label: string; color?: string }[];
    /** Each modifier's share of the best roll possible on this base, beside its points. */
    showShares?: boolean;
    /** The user's own gear, saved by hand (slot → item text), to compare with. */
    myGear?: Record<string, string>;
    /** Weapon sets: only the set in use is compared with ("swap"), or both. */
    weaponSets?: "swap" | "both";
    activeSet?: 1 | 2;
    /** This item's copied text, to save it as the user's gear. */
    itemText?: string;
    /** "This is my gear" and "Compare" buttons shown. */
    compare?: boolean;
    /** Opened by the compare shortcut: the comparison is shown at once. */
    compareNow?: boolean;
  }>(),
  { columns: 1, currencyBar: false, defaultCurrencies: () => BASIC_CURRENCIES, hidden: () => [], showChances: false, showShares: false },
);
/** Emitted when the content height may change (another currency picked). */
const emit = defineEmits<{
  layout: [];
  /** Opens the options searched for this text (a hidden part's setting). */
  openOption: [search: string];
  rules: [rules: ItemRules];
  saveGear: [slot: string, text: string | null];
  /** The item's colours for the overlay's title bar or border: its most frequent tier mark, its verdict. */
  frame: [colours: { grade?: string; score?: string } | null];
}>();

// Gear score: the sum of the modifiers' points by the profile's rules, its potential with the free
// slots filled, and the verdict (undefined: no modifier with a known tier, as on a plain copy).
const score = computed(() => (props.scoreLevels ? shownScore(props.item, modData, props.rules, props.scoreLevels) : undefined));

// Before the watches below: an immediate one runs at once, and reads these through gearSlots (issue 32).
const data = modData;
/** Relics (Trial of the Sekhemas): no crafting, possible mods or gear comparison here. */
const relic = computed(() => isRelic(props.item, data));
const possible = computed(() => (relic.value ? undefined : possibleMods(props.item, data)));

// My gear: saved by hand from a copy in game (never read from the game: GGG's rules), one per
// slot (three rings: the Ritualist's third ring), and compared with the item shown.
// Weapons: two weapon sets (swapped in game), a main hand and an off hand each.
const gearSlots = computed(() => (!props.compare || relic.value || !possible.value || props.item.rarity === "Currency" ? [] : gearSlotsFor(props.item.itemClass)));
/** The slot choice of "This is my gear…", open when the item has several slots. */
const picking = ref(false);
watch(() => props.item, () => {
  picking.value = false;
  // Its number would be another line of the new item.
  editing.value = null;
});
function saveIn(slot: string) {
  picking.value = false;
  emit("saveGear", slot, props.itemText!);
}
/** The name of the item saved in a slot, to say what saving there replaces. */
const savedName = (slot: string) => {
  const text = props.myGear?.[slot];
  const item = text && readiness(text) === "ready" ? readItem(text) : null;
  return item ? item.name || item.baseType : "";
};
/** The same item text (line ends and spaces aside). */
const sameText = (a?: string, b?: string) => !!a && !!b && a.replace(/\s+/g, " ").trim() === b.replace(/\s+/g, " ").trim();
/** The slot this very item is saved in, if any: no Compare or Replace for it then. */
const savedHere = computed(() => gearSlots.value.find((s) => sameText(props.myGear?.[s], props.itemText)));
const comparing = ref<string | null>(null);
const mineText = computed(() => (comparing.value ? props.myGear?.[comparing.value] : undefined));
/** My gear can be in another language than the item: compared once its words are there. */
const mineState = computed(() => (mineText.value ? readiness(mineText.value) : "ready"));
const mine = computed(() => (mineText.value && mineState.value === "ready" ? readItem(mineText.value) : null));
watch(mineState, () => emit("layout"), { flush: "post" });
// Asked for again by the user after a failure.
watch(mineText, (text) => { if (text && mineState.value === "failed") loadLanguages(languagesOf(text)).catch(() => {}); });
/** Passives the item allocates, its own or anointed, outside the modifiers. */
const allocated = computed(() => [...(props.item.allocations ?? []), ...instilledOn(props.item).map((i) => props.item.enchants[i.index]!)]);
const effectRows = computed(() => mine.value ? compareEffects(props.item, mine.value, modData) : []);
const mineScore = computed(() => (mine.value && score.value && props.rules ? itemScore(mine.value, modData, props.rules) : undefined));
/** Weapon, defence and total values of both items, side by side (the price check's rows). */
const compareRows = computed(() => (mine.value ? compareTotals(props.item, mine.value, modData) : []));
/** The compare shortcut: the first saved slot's comparison, or the notice that none is saved. */
const noGearSaved = ref(false);
watch(
  () => [props.item, props.compareNow] as const,
  ([, now]) => {
    comparing.value = null;
    noGearSaved.value = false;
    if (!now || !gearSlots.value.length) return;
    const saved = gearSlots.value.find((s) => props.myGear?.[s] && s !== savedHere.value && !inactiveSlot(s, props.weaponSets, props.activeSet));
    if (saved) comparing.value = saved;
    else noGearSaved.value = true;
  },
  { immediate: true },
);
/** "Ring 1", or the item type as shown ("Gants"). */
const slotLabel = (slot: string) => {
  const title = slotTitle(slot);
  if (title.params || /^Ring \d$/.test(slot)) return t(title.key, title.params);
  return props.item.itemClassLabel ?? slot;
};
/** The notice shows until a piece of gear is saved for this item type, and in the comparison. */
const anySaved = computed(() => gearSlots.value.some((s) => props.myGear?.[s]));
function toggleCompare(slot: string) {
  comparing.value = comparing.value === slot ? null : slot;
  emit("layout");
}
const MANUAL =
  "Your gear is saved by hand: copy your own item in game, then click \"This is my gear\". LazyPoe2 never reads what your character wears: doing it automatically would break GGG's rules.";

// Item check: each modifier coloured by the profile's rule on its family; its tier, a button
// that opens the rule's editor under it.
// The implicits come after the modifiers in these lists, one entry per line shown (`implicitAt`).
const implicits = computed(() => implicitLines(props.item, data));
const implicitAt = (row: number) => props.item.mods.length + row;
const types = computed(() => (props.rules ? [...modTypes(props.item, data), ...implicits.value.map((l) => (l.stat === undefined ? undefined : implicitType(l.stat)))] : []));
const modGrades = computed(() => (props.rules ? itemMarks(props.item, data, props.rules) : []));
const gradeCount = (g: string) => modGrades.value.filter((x) => x === g).length;
/** An implicit has a value, not a tier. */
const lowLabel = computed(() => {
  const n = gradeCount("low");
  if (modGrades.value.slice(props.item.mods.length).includes("low")) return t("{n} too low", { n });
  return t(n === 1 ? "1 low tier" : "{n} low tiers", { n });
});
const hasGrades = computed(() => modGrades.value.some(Boolean));
/** The most frequent tier mark's colour (a tie goes to the worse mark). */
const gradeColour = computed(() => gradeColourOf(modGrades.value));
/** The modifier or implicit whose rule is being edited (its index in `types`), and where the rule goes ("" = every item). */
const editing = ref<number | null>(null);
const editScope = ref("");
function toggleEdit(index: number) {
  if (editing.value === index) {
    editing.value = null;
  } else {
    editing.value = index;
    const rules = props.rules!;
    const type = types.value[index]!;
    // Exceptions: the item type's own rule if it has one, else the global one.
    editScope.value =
      rules.mode === "exceptions"
        ? rules.rules.some((r) => r.type === type && r.itemClass === props.item.itemClass)
          ? props.item.itemClass
          : ""
        : defaultScope(rules.mode, props.item.itemClass);
  }
  emit("layout");
}
const editedRule = computed(() => {
  if (editing.value === null || !props.rules) return undefined;
  const type = types.value[editing.value]!;
  return props.rules.rules.find((r) => r.type === type && r.itemClass === editScope.value);
});
function setRule(ranges: RuleRanges) {
  if (editing.value === null || !props.rules) return;
  const next = withRule(props.rules, types.value[editing.value]!, editScope.value, ranges);
  emit("rules", { ...next, mode: modeFor(props.rules.mode, editScope.value) });
}
/** A rule for one item type in global mode, or for every item in "by item type" mode: both kinds are needed. */
const modeFor = (mode: RuleMode, scope: string): RuleMode =>
  (mode === "global" && scope) || (mode === "perType" && !scope) ? "exceptions" : mode;
const scopeTitle = computed(() =>
  props.rules && modeFor(props.rules.mode, editScope.value) !== props.rules.mode
    ? t("Setting a mark here switches the item check to \"Global, with exceptions by item type\" (Options → Item check).")
    : t("Where this rule applies: every item, or only this item type."),
);
const ruleTitle = (index: number) => {
  const rule = props.rules && types.value[index] ? ruleFor(props.rules, types.value[index]!, props.item.itemClass) : undefined;
  const parts = rule ? markLabels(rule) : [];
  return parts.length
    ? t("Your rule: {rule}. Click to change it.", { rule: parts.join(" · ") })
    : index < props.item.mods.length
      ? t("Click to mark which tiers of this modifier are wanted, fair or too low for your build.")
      : t("Click to mark which values of this implicit are wanted, fair or too low for your build, and to give it gear score points.");
};
/** An implicit's marks go by its value when this item shows what it can roll, or when its rule already does. */
const byValue = (row: number) => !!implicits.value[row]?.range || goesByValue(editedRule.value?.values);

/** How close each modifier is to the best roll possible on this base (option, off by default). */
const shares = computed(() => (props.showShares ? modShares(props.item, data) : []));
function valueText(v: ValueShare): string {
  const params = { value: v.value, best: v.best };
  const text = v.lowerBetter ? t("{value}, the best possible being {best} (lower is better)", params) : t("{value} of {best} possible", params);
  return v.reachable === undefined || v.reachable === v.best ? text : `${text} (${t("item level {level}: {reachable} at best", { level: props.item.itemLevel!, reachable: v.reachable })})`;
}
function shareTitle(index: number): string {
  const { lines } = shares.value[index]!;
  const count = lines.reduce((n, l) => n + l.values.length, 0);
  return [
    t("How close it is to the best roll possible on this base, all tiers together:"),
    ...lines.flatMap((l) => [...(count > 1 ? [l.text] : []), ...l.values.map((v) => (count > 1 ? `  ${valueText(v)}` : valueText(v)))]),
    ...(count > 1 ? [t("Average of the {n} values.", { n: count })] : []),
  ].join("\n");
}

/** poe.ninja name of a picked currency at its grade ("Greater Chaos Orb", a bone's own name). */
function priceName(p: { currency: { name: string }; grade: Grade; outcome: CurrencyOutcome }): string {
  if (p.outcome.bone) return p.outcome.bone.name;
  if (p.outcome.materials) return p.outcome.materials[0].name;
  if (p.grade === "greater") return `Greater ${p.currency.name}`;
  if (p.grade === "perfect") return `Perfect ${p.currency.name}`;
  return p.currency.name;
}
const priceOf = (name: string) => (props.priceUnits?.length ? priceLabel(name, props.priceUnits) : "");
/** The ticked omens that take effect with this currency on this item: the ones it uses up. */
const activeOmens = (p: { currency: { id: CurrencyId } }) => omensFor(p.currency.id, itemClass.value).filter((o) => omens.value.includes(o.name) && !omenIdle(p.currency.id, o.name, props.item));
/** Cost of one use: the currency and its ticked omens ("" when a price is unknown). */
function totalCost(p: { currency: { id: CurrencyId; name: string }; grade: Grade; outcome: CurrencyOutcome }, material?: string): string {
  const values = prices.snapshot?.values;
  if (!values || !props.priceUnits?.length) return "";
  // A modifier only left to reveal takes no bone.
  const parts = [...(p.outcome.hidden ? [] : [material ?? priceName(p)]), ...activeOmens(p).map((o) => o.name)].map((n) => values[n]);
  return parts.every((v) => v !== undefined && Number.isFinite(v) && v > 0) ? valueLabel(parts.reduce((a, b) => a! + b!, 0)!, props.priceUnits) : "";
}

const slots = computed(() => affixSlots(props.item));
/** Possible mods in the item's own language (French game, French lines), whatever the interface. */
const modText = (english: string) => itemModText(english, props.item.language);

const corruptions = computed(() => (possible.value ? corruptionFamilies(possible.value.baseName, data) : []));
const desecrated = computed(() => desecratedMods(props.item, data));
const bloodforged = computed(() => bloodforgedMods(props.item, data));
const itemClass = computed(() => (possible.value ? data.bases[possible.value.baseName]?.itemClass : undefined));
/** Active omens (they change what the next currency of their kind does). */
const omens = ref<string[]>([]);
/** Every tier of the family of each of the item's modifiers (same order as item.mods). */
const modTiers = computed(() => currentModTiers(props.item, data));
/** Everything applyCurrency needs besides the item; without omens for the bar's "can't be used" check. */
const baseContext = computed<CurrencyContext>(() => ({
  corruptions: corruptions.value,
  desecrated: desecrated.value,
  bloodforged: bloodforged.value,
  essences: data.essences,
  itemClass: itemClass.value,
  fresh: props.item.rarity === "Magic" ? (possibleMods({ ...props.item, mods: [] }, data) ?? undefined) : undefined,
  modLevels: modTiers.value.map((tiers, i) => tiers?.find((t) => t.name === props.item.mods[i].name)?.level),
  clashing: clashingMods(props.item, data),
}));
/** Number of ticked currencies that can add an affix (one icon column each). */
/** Picked currencies that add a modifier, in the bar's order. */
const adding = computed(() => picked.value.filter((p) => !p.outcome.error && (p.outcome.prefixes || p.outcome.suffixes)));
const adders = computed(() => adding.value.length);
/** Abyssal bones are the only picked currency that adds: every listed mod is a desecrated one (purple). */
const onlyBones = computed(() => adders.value === 1 && adding.value[0].currency.id === "desecrate");
/** Vaal Orb enchantments, when it is ticked and usable. */
const enchants = computed(() => picked.value.find((p) => p.outcome.enchants && !p.outcome.error)?.outcome.enchants ?? []);
/** Essences usable on the item, when ticked. */
const essences = computed(() => picked.value.flatMap((p) => !p.outcome.error ? p.outcome.essences ?? [] : []));
function guaranteedCost(e: { name: string; category?: "essence" | "alloy" | "emotion" }): string {
  const craft = picked.value.find(p => p.currency.id === (e.category ?? "essence"));
  return craft && activeOmens(craft).length ? totalCost(craft, e.name) : priceOf(e.name);
}

// Currencies ticked in the side bar: the "Can roll" lists then show what they can add,
// whether the bar is open or not.
const selected = ref<CurrencyId[]>([]);

const grades = ref<Partial<Record<CurrencyId, Grade>>>({});
/** The grade picked for a currency, if it exists for this item (Reforging materials depend on it). */
const gradeOf = (id: CurrencyId): Grade => {
  const currency = currencyById(id);
  const grade = grades.value[id];
  return grade && (gradesFor(currency, itemClass.value) ?? []).some((g) => g.id === grade) ? grade : defaultGrade(currency);
};
/** Ticked currencies, in the bar's order, with what each can add (the bar may be closed). */
const picked = computed(() =>
  possible.value
    ? AVAILABLE_CURRENCIES.filter((c) => selected.value.includes(c.id)).map((c) => ({
        currency: c,
        grade: gradeOf(c.id),
        outcome: applyCurrency(props.item, possible.value!, c.id, gradeOf(c.id), { ...baseContext.value, omens: omens.value }),
      }))
    : [],
);
const combined = computed(() =>
  picked.value.length ? combineOutcomes(picked.value.map((p) => ({ id: p.currency.id, outcome: p.outcome }))) : null,
);
const RELIC_NOTE = "Crafting isn't shown for relics.";
/** Why each currency can't be used on this item (greyed out in the bar). */
const currencyErrors = computed(() =>
  Object.fromEntries(
    AVAILABLE_CURRENCIES.map((c) => [
      c.id,
      possible.value ? applyCurrency(props.item, possible.value, c.id, defaultGrade(c), baseContext.value).error : relic.value ? RELIC_NOTE : "Unknown base type.",
    ]),
  ),
);
/** The user ticked or unticked a currency in the bar since this item was shown. */
const touched = ref(false);
// Each new item starts with the default currencies (options) that are usable on it ticked.
// The list is watched by content: every settings save (a resize too) sends a fresh array.
watch(
  [() => props.item, () => props.defaultCurrencies.join(), () => props.multiCurrency],
  () => {
    const usable = AVAILABLE_CURRENCIES.filter((c) => props.defaultCurrencies.includes(c.id) && !currencyErrors.value[c.id]).map((c) => c.id);
    // One at a time: one of them only (the options keep one; the Exalted Orb first if several are left).
    selected.value = props.multiCurrency ? usable : usable.includes("exalted") ? ["exalted"] : usable.slice(0, 1);
    omens.value = [];
    touched.value = false;
  },
  { immediate: true },
);
/**
 * Currencies are ticked (the options' defaults, or by hand) but none can be used on this item:
 * no "can roll" lists then, only a line saying so.
 */
const noneApplies = computed(
  () =>
    !picked.value.some((p) => !p.outcome.error) &&
    (selected.value.length > 0 || (!touched.value && props.defaultCurrencies.length > 0)),
);
/**
 * The possible mods: shown unless hidden in the options, and always once the user clicked a
 * currency in the bar (they're then what that currency can add). The default currencies, ticked
 * on their own, don't count.
 */
const showPossibleMods = computed(() => !props.hidden.includes("possible") || (touched.value && selected.value.length > 0));
function toggle(id: CurrencyId) {
  touched.value = true;
  if (selected.value.includes(id)) selected.value = selected.value.filter((c) => c !== id);
  else selected.value = props.multiCurrency ? [...selected.value, id] : [id];
}
function toggleOmen(name: string) {
  omens.value = toggledOmens(omens.value, name);
}
const gradeTitle = (g: GradeDef) =>
  g.tip
    ? t(g.tip) + (g.maxItemLevel ? `\n${t("Only on items of level {level} or less", { level: g.maxItemLevel })}` : "")
    : g.minLevel
    ? t("Only modifiers of level {level} or more", { level: g.minLevel })
    : g.maxItemLevel
      ? t("Only on items of level {level} or less", { level: g.maxItemLevel })
      : "";
/** Grade shown after a currency's name, when it isn't the default one. */
function gradeSuffix(id: CurrencyId): string {
  const currency = currencyById(id);
  const grade = gradeOf(id);
  if (grade === defaultGrade(currency)) return "";
  return ` (${t(currency.grades?.find((g) => g.id === grade)?.label ?? grade)})`;
}
const iconOf = (id: CurrencyId) => (id === "reforge" && reforgeIcon(itemClass.value)) || currencyById(id).icon;
/** Side bar: basic crafting orbs in the first column, the other currencies in the second. */
const barColumns = [
  AVAILABLE_CURRENCIES.filter((c) => BASIC_CURRENCIES.includes(c.id)),
  AVAILABLE_CURRENCIES.filter((c) => !BASIC_CURRENCIES.includes(c.id)),
];
const tierSpan = (tiers: ModTier[]) => {
  const best = tiers[0].tier;
  const worst = tiers[tiers.length - 1].tier;
  return best === worst ? `T${best}` : `T${best}–T${worst}`;
};
/** Tiers each picked currency that adds on this side can roll for the family, or why it can't add it. */
function byTitle(f: CombinedFamily, side: "prefixes" | "suffixes"): string {
  const lines = picked.value
    .filter((p) => !p.outcome.error && p.outcome[side] !== null)
    .map((p) => {
      const name = t(gameName(p.currency.name)) + gradeSuffix(p.currency.id);
      const tiers = f.tiersBy?.[p.currency.id];
      if (tiers?.length) return `  ${name}: ${tierSpan(tiers)}`;
      const why =
        p.outcome.minLevel > 0
          ? t("can't add (no tier of level {level}+)", { level: p.outcome.minLevel })
          : t("can't add (not in its pool)");
      return `  ${name}: ${why}`;
    });
  return [t("Can be added by:"), ...lines].join("\n");
}
/** "Greater Essence of the Body" -> "Greater Body" (French: the full name). */
const essenceLabel = (name: string) => (gameName(name) !== name ? gameName(name) : name.replace(/Essence of (the )?/, ""));
watch([selected, grades, omens, () => props.currencyBar], () => emit("layout"), { flush: "post", deep: true });

/** Modifiers the picked currencies may remove: index in item.mods -> each currency and its chance to remove it. */
const removable = computed(() => {
  const by = new Map<number, { name: string; chance?: number }[]>();
  for (const p of picked.value) {
    if (p.outcome.error) continue;
    for (const i of p.outcome.removable ?? [])
      by.set(i, [...(by.get(i) ?? []), { name: t(gameName(p.currency.name)), chance: p.outcome.removeChance }]);
  }
  return by;
});
/** Modifiers a picked Fracturing Orb may fracture: index in item.mods -> its chance. */
const fracturable = computed(() => {
  const by = new Map<number, number>();
  for (const p of picked.value) {
    if (p.outcome.error || p.outcome.fractureChance === undefined) continue;
    for (const i of p.outcome.fracturable ?? []) by.set(i, p.outcome.fractureChance);
  }
  return by;
});
/** Some picked currency removes or fractures at random: a chance column next to the current modifiers. */
const removeChances = computed(
  () => fracturable.value.size > 0 || [...removable.value.values()].some((list) => list.some((r) => r.chance !== undefined)),
);
/** "20 %", or "20 % / 25 %" when several picked currencies remove it at different odds. */
function removeChanceLabel(list: { chance?: number }[] | undefined): string {
  const chances = [...new Set((list ?? []).flatMap((r) => (r.chance === undefined ? [] : [r.chance])))];
  return chances.map(formatChance).join(" / ");
}
const withTiers = (kind: "prefix" | "suffix") =>
  props.item.mods
    .map((mod, i) => ({ mod, index: i, tiers: modTiers.value[i], removedBy: removable.value.get(i), fracture: fracturable.value.get(i) }))
    .filter(({ mod }) => mod.kind === kind);

/** A unique's implicit and unique modifiers (shown in place of the empty prefixes and suffixes). */
const uniqueMods = computed(() =>
  props.item.rarity === "Unique" ? props.item.mods.filter((m) => m.kind === "implicit" || m.kind === "unique") : [],
);
/** Implicits, enchantments, socketed effects and granted skills: outside the slots, the tiers and the score. */
const extras = computed(() => extraLines(props.item, itemClass.value, data));
const groups = computed(() => [
  {
    label: "Prefixes",
    key: "prefixes" as const,
    mods: withTiers("prefix"),
    slot: slots.value.prefixes,
    possible: (combined.value ? combined.value.prefixes : possible.value?.prefixes ?? []) as CombinedFamily[] | null,
  },
  {
    label: "Suffixes",
    key: "suffixes" as const,
    mods: withTiers("suffix"),
    slot: slots.value.suffixes,
    possible: (combined.value ? combined.value.suffixes : possible.value?.suffixes ?? []) as CombinedFamily[] | null,
  },
]);

/** Whether to list what can roll in a group. */
function showPossible(group: (typeof groups.value)[number]): boolean {
  if (!group.possible?.length || noneApplies.value) return false;
  if (combined.value) return true;
  // A full side can still change: a Regal Orb turns a Magic item Rare, a Chaos Orb replaces a mod.
  return !props.item.corrupted && !props.item.sanctified && !props.item.mirrored && props.item.rarity !== "Unique";
}

/**
 * Chance of each listed family when one modifier is added (experimental), with one adding
 * currency picked (or none). Not for desecration, whose weights are unknown.
 */
const listedFamilies = () => groups.value.filter((g) => showPossible(g)).flatMap((g) => g.possible ?? []);
const SIDE = { prefixes: "prefix", suffixes: "suffix" } as const;
/** Both sides of the item for chaosChances, with the families of `pool`. */
function chaosSides(pool: { prefixes: ModFamily[] | null; suffixes: ModFamily[] | null }) {
  const erasure = omens.value.includes("Omen of Sinistral Erasure")
    ? "prefix"
    : omens.value.includes("Omen of Dextral Erasure")
      ? "suffix"
      : undefined;
  const side = (key: "prefixes" | "suffixes") => {
    const kind = SIDE[key];
    const slot = slots.value[key];
    const removable = props.item.mods.filter((m) => m.kind === kind && !m.qualifier?.includes("Fractured")).length;
    return { families: pool[key] ?? [], used: slot.used, max: slot.max, removable: erasure && erasure !== kind ? 0 : removable };
  };
  return { prefix: side("prefixes"), suffix: side("suffixes") };
}
/** No currency picked on a Rare item, with a full side: free sides as an Exalted Orb, full ones as a Chaos Orb. */
const splitChances = computed(
  () =>
    !adding.value.length &&
    props.item.rarity === "Rare" &&
    groups.value.some((g) => showPossible(g) && g.slot.used >= g.slot.max) &&
    groups.value.some((g) => showPossible(g) && g.slot.used < g.slot.max),
);
/** Removing a "+1 Prefix Modifier allowed" changes the free slots: a Chaos Orb's chances aren't worked out then. */
const chaosOdds = (pool: { prefixes: ModFamily[] | null; suffixes: ModFamily[] | null }, only?: ("prefix" | "suffix")[]) =>
  props.item.mods.some((m) => changesLimits(m) && (m.kind === "prefix" || m.kind === "suffix") && !isFractured(m)) ? null : chaosChances(chaosSides(pool), only);
const chances = computed(() => {
  if (!props.showChances || adders.value > 1 || adding.value.some((p) => p.currency.id === "desecrate")) return null;
  const listed = groups.value.filter((g) => showPossible(g));
  const one = adding.value[0];
  if (one?.currency.id === "chaos") return chaosOdds(one.outcome);
  if (!one && props.item.rarity === "Rare" && possible.value) {
    const free = listed.filter((g) => g.slot.used < g.slot.max).flatMap((g) => g.possible ?? []);
    const full = listed.filter((g) => g.slot.used >= g.slot.max).map((g) => SIDE[g.key]);
    return mergeChances(
      free.length ? familyChances(free) : null,
      full.length ? chaosOdds(possible.value, full) : null,
    );
  }
  return familyChances(listed.flatMap((g) => g.possible ?? []));
});
/** With several adding currencies picked: the chances of each one, over what it alone can add. */
const chancesBy = computed(() => {
  if (!props.showChances || adders.value < 2) return null;
  const families = listedFamilies() as CombinedFamily[];
  return adding.value.map(({ currency: { id }, outcome }) => {
    if (id === "desecrate") return { id, chances: null };
    if (id === "chaos") return { id, chances: chaosOdds(outcome) };
    const own = families.filter((f) => f.tiersBy?.[id]?.length).map((f) => ({ ...f, tiers: f.tiersBy[id]! }));
    return { id, chances: familyChances(own) };
  });
});
/** What the overlay shows, for the problem recording: written once things settle after a change. */
function describeShown(): string {
  const item = props.item;
  const out = [
    `item: ${item.rarity} ${item.name ? item.name + ", " : ""}${item.baseType} (class ${item.itemClass}, item level ${item.itemLevel ?? "?"}, base found: ${possible.value?.baseName ?? findBaseName(props.item, data) ?? "NO"})` +
      `${item.corrupted ? ", corrupted" : ""}${item.sanctified ? ", sanctified" : ""}${item.mirrored ? ", mirrored" : ""}`,
    `ticked: ${selected.value.map((id) => `${id}(${gradeOf(id)})`).join(", ") || "none"}; omens: ${omens.value.join(", ") || "none"}`,
  ];
  const errors = Object.entries(currencyErrors.value).filter(([, e]) => e);
  if (errors.length) out.push(`can't be used: ${errors.map(([id, e]) => `${id} (${e})`).join("; ")}`);
  for (const p of picked.value) {
    if (p.outcome.error) out.push(`${p.currency.id}: ${p.outcome.error}`);
  }
  for (const g of extras.value) out.push(`${g.title}: ${g.lines.map((l) => l.text + (l.augment ? ` [${l.augment}]` : "")).join(" / ")}`);
  if (noneApplies.value) out.push("shown: 'None of your ticked currencies can be used on this item.'");
  for (const g of groups.value) {
    out.push(`${g.label} ${g.slot.used}/${g.slot.max}:`);
    for (const { mod, tiers } of g.mods) {
      const current = tiers?.find((t) => t.name === mod.name);
      out.push(`  has: ${mod.lines.join(" / ")} [${mod.qualifier ? mod.qualifier + " " : ""}${mod.name ?? "?"}, T${mod.tier ?? "?"}${current ? `, level ${current.level}` : ""}]`);
    }
    if (!showPossible(g)) {
      out.push("  possible mods: not listed");
      continue;
    }
    for (const f of g.possible ?? []) {
      const from = chances.value ?? undefined;
      const chance = chances.value ? chanceLabel(f, from) : chancesBy.value ? chancesBy.value.map((c) => `${c.id} ${c.chances ? chanceLabel(f, c.chances) : "-"}`).join(", ") : "";
      const tiers = f.tiers.map((t) => `T${t.tier}(lvl ${t.level}, w ${t.weight ?? "?"})`).join(" ");
      out.push(`  can roll: ${f.tiers[0]?.text ?? f.type}${f.by ? ` [by ${f.by.join(", ")}]` : ""}${chance ? ` chance ${chance}` : ""} — ${tiers}`);
    }
  }
  if (essences.value.length) out.push(`essences listed: ${essences.value.length}`);
  return out.join("\n");
}
let describeTimer: number | undefined;
watch(
  [() => props.item, selected, grades, omens, () => debugState.recording],
  () => {
    if (!debugState.recording) return;
    window.clearTimeout(describeTimer);
    describeTimer = window.setTimeout(() => debugLog(() => `shown:\n${describeShown()}`), 300);
  },
  { deep: true, immediate: true },
);

const chanceOf = (family: CombinedFamily, from: Chances | null | undefined = chances.value) => from?.families.get(familyKey(family));
const chanceLabel = (family: CombinedFamily, from?: Chances | null) =>
  chanceText(chanceOf(family, from), !!possible.value && weightsDated(possible.value.baseName, data));
const chanceTitle = computed(() => {
  if (!chances.value && !chancesBy.value) return "";
  const lines = [
    chancesBy.value
      ? t("Chance when each picked currency adds one modifier (experimental, from poe2db's weights).")
      : t("Chance when one modifier is added (experimental, from poe2db's weights)."),
  ];
  if (splitChances.value)
    lines.push(t("Side with room: chance with an Exalted Orb. Full side: chance with a Chaos Orb (it removes a mod first)."));
  if (possible.value && weightsEstimated(possible.value.baseName, data))
    lines.push(t("poe2db has no weights for this item class: estimated from the same mods on other items."));
  if (possible.value && weightsDated(possible.value.baseName, data))
    lines.push(t("Approximate: some of these weights are from before the last game patch. Where GGG's notes give the change, it is applied."));
  const incomplete = chances.value ? chances.value.incomplete : chancesBy.value!.some((c) => c.chances?.incomplete);
  if (incomplete) lines.push(t("Some modifiers have no known weight (?): the other chances are a little too high."));
  return lines.join("\n");
});
/** Tier shares within the family, for the tooltip. */
function sharesTitle(family: CombinedFamily): string {
  if (!chances.value) return "";
  const shares = tierShares(family);
  if (!shares.size) return "";
  const parts = family.tiers.map((tier) => `T${tier.tier} ${shares.has(tier.tier) ? formatChance(shares.get(tier.tier)!) : "?"}`);
  return `\n\n${t("Tier odds within this mod:")} ${parts.join(" · ")}`;
}

/** Title of the "can roll" list when no currency is picked. */
function possibleTitle(group: (typeof groups.value)[number]): string {
  if (group.slot.used < group.slot.max) return t("Can roll");
  if (props.item.rarity === "Normal") return t("Can roll after an upgrade (Transmutation or Alchemy Orb)");
  if (!canBeRare(props.item)) return t("Can roll after removing a mod (Orb of Annulment)");
  if (props.item.rarity === "Magic") return t("Can roll after an upgrade (Regal Orb)");
  return t("Can roll by replacing a mod (Chaos Orb)");
}

/**
 * The list's title in red: the mods listed come at the cost of existing ones
 * (Chaos Orb, Orb of Annulment, Alchemy on a Magic item, essence or bone on a full Rare…).
 */
function destructiveTitle(group: (typeof groups.value)[number]): boolean {
  if (combined.value)
    return picked.value.some((p) => !p.outcome.error && p.outcome[group.key] !== null && p.outcome.destructive);
  if (group.slot.used < group.slot.max || props.item.rarity === "Normal") return false;
  return !canBeRare(props.item) || props.item.rarity === "Rare";
}

/** Base type name (for magic items, the name without its affixes). */
const baseName = computed(() => possible.value?.baseName ?? findBaseName(props.item, data) ?? props.item.baseType);
/** Base name in the interface language. */
const baseLabel = (english: string) => gameName(english);

const DEFENCES: Record<string, string> = {
  str: "Armour",
  dex: "Evasion",
  int: "Energy Shield",
};

/** Defence type of armour bases, e.g. "Evasion / Energy Shield", from tags like "dex_int_armour". */
const defenceType = computed(() => {
  const tags = data.bases[baseName.value]?.tags ?? [];
  const tag = tags.find((t) => /^(str|dex|int)(_(str|dex|int))*_(armour|shield)$/.test(t));
  if (!tag) return undefined;
  return tag.split("_").slice(0, -1).map((a) => t(DEFENCES[a]!)).join(" / ");
});

/** Hover text listing every tier of a mod family. */
const tiersTooltip = (tiers: ModTier[] | undefined, currentTier?: number) => sharedTiersTooltip(props.item, tiers, currentTier);

/** Hover text listing the bases of the same kind, by level. */
const baseTooltip = computed(() => basesTooltip(props.item, data));

const tierRange = (family: ModFamily) => tierSpan(family.tiers);

const dps = computed(() => weaponDps(props.item));
const dpsTitle = computed(() =>
  t("Damage per second of the weapon alone, from the damage and attack speed shown in game (quality and the weapon's own mods included)."),
);

// The item's colours for the overlay's title bar or border (after everything they read).
watch(
  () => ({ grade: gradeColour.value, score: score.value?.verdict?.color }),
  (colours) => emit("frame", colours),
  { immediate: true, deep: true },
);
onUnmounted(() => emit("frame", null));

// The name's height: a coloured title bar keeps the currency bar under it (OverlayView's CSS).
const head = ref<HTMLElement>();
const headHeight = ref(0);
const headObserver = new ResizeObserver(([e]) => (headHeight.value = Math.round(e.target.getBoundingClientRect().height)));
watch(head, (el, old) => {
  if (old) headObserver.unobserve(old);
  if (el) headObserver.observe(el);
});
onUnmounted(() => headObserver.disconnect());
</script>

<template>
  <div class="layout" :style="{ '--head-h': `${headHeight}px` }">
    <!-- Name and base: kept at the top while the overlay scrolls. -->
    <header ref="head" class="item-head">
      <h2 v-if="item.name">{{ item.name }}</h2>
      <h2 class="base" :class="{ hint: baseTooltip }" :title="baseTooltip">
        {{ item.baseLabel ?? (item.rarity === "Magic" ? item.baseType : baseLabel(baseName)) }}
      </h2>
    </header>
  <section class="item">
    <div class="pane facts">
    <p class="meta">
      <span v-if="item.rarity === 'Magic' && baseName !== item.baseType">{{ t("Base: {base} · ", { base: baseLabel(baseName) }) }}</span>
      <span v-else-if="item.baseLabel && item.rarity === 'Magic'">{{ t("Base: {base} · ", { base: baseLabel(baseName) }) }}</span>
      {{ item.itemClassLabel ?? item.itemClass }}<span v-if="defenceType"> ({{ defenceType }})</span> · {{ t(item.rarity) }}
      <span v-if="item.itemLevel"> · ilvl {{ item.itemLevel }}</span>
      <span v-if="item.corrupted" class="warn"> · {{ t("Corrupted") }}</span>
      <span v-if="item.unidentified" class="warn">
        · {{ item.unidentifiedTier ? t("Unidentified (Tier {tier})", { tier: item.unidentifiedTier }) : t("Unidentified") }}</span
      >
    </p>
    <div v-if="allocated.length" class="current">
      <p v-for="allocation in allocated" :key="allocation" class="mod-lines">{{ allocation }}</p>
    </div>
    <p v-if="hasGrades" class="grades">
      <span v-if="gradeCount('good')" class="g-good">★ {{ t(gradeCount("good") === 1 ? "1 good modifier" : "{n} good modifiers", { n: gradeCount("good") }) }}</span>
      <span v-if="gradeCount('fair')" class="g-fair">⚠ {{ t(gradeCount("fair") === 1 ? "1 fair" : "{n} fair", { n: gradeCount("fair") }) }}</span>
      <span v-if="gradeCount('low')" class="g-low">⛔ {{ lowLabel }}</span>
    </p>
    <GearScore v-if="score" class="gear-score" :score="score" />
    <div v-if="gearSlots.length && itemText" class="my-gear">
      <span v-if="savedHere" class="saved-here">✓ {{ t("Saved as my gear ({slot})", { slot: slotLabel(savedHere) }) }}</span>
      <template v-for="slot in gearSlots" :key="slot">
        <button
          v-if="slot !== savedHere && myGear?.[slot] && !inactiveSlot(slot, weaponSets, activeSet)"
          :class="{ on: comparing === slot }"
          :title="t('Compare this item with the one you saved as yours.')"
          @click="toggleCompare(slot)"
        >
          ⇄ {{ t("Compare with my gear ({slot})", { slot: slotLabel(slot) }) }}
        </button>
      </template>
      <template v-if="!savedHere">
        <!-- One slot: saved at once. Several (rings, weapon sets): the slot is chosen first. -->
        <button
          v-if="gearSlots.length === 1"
          :title="t('Save this item as the one you wear in this slot, to compare others with it.') + '\n' + t(MANUAL)"
          @click="saveIn(gearSlots[0])"
        >
          {{ t(myGear?.[gearSlots[0]] ? "Replace my gear ({slot})" : "This is my gear ({slot})", { slot: slotLabel(gearSlots[0]) }) }}
        </button>
        <button v-else :class="{ on: picking }" :title="t('Save this item as the one you wear in a slot, to compare others with it.') + '\n' + t(MANUAL)" @click="picking = !picking">
          {{ t("This is my gear…") }}
        </button>
      </template>
      <div v-if="picking && !savedHere" class="slot-pick">
        <span class="label">{{ t("Where do you wear it?") }}</span>
        <button v-for="slot in gearSlots" :key="slot" @click="saveIn(slot)">
          {{ slotLabel(slot) }}<span v-if="myGear?.[slot]" class="replaces"> · {{ t("replaces {name}", { name: savedName(slot) }) }}</span>
        </button>
      </div>
      <span v-if="noGearSaved" class="no-gear">{{ t("No gear saved for this slot yet: copy your own item in game, then click \"This is my gear\".") }}</span>
      <span v-if="!anySaved && !noGearSaved" class="manual">{{ t(MANUAL) }}</span>
    </div>
    </div>
    <p v-if="mineState === 'failed'" class="note-bad" role="alert">{{ t(NOT_LOADED) }}</p>
    <ItemCompare
      v-if="comparing && mine" class="pane" :here="t('This item')" :mine="t('Mine: {name}', { name: mine.name || mine.baseType })"
      :scores="score && mineScore ? { here: score.total, mine: mineScore.total } : undefined" :rows="compareRows" :effects="effectRows"
    >
      <p v-if="effectRows.length" class="manual">{{ t("Changes show This item − Mine. Green is better, red is worse, and any other colour means LazyPoe2 can't tell. This is about one line at a time, not the whole item. No character DPS or recovery is inferred.") }}</p>
      <p v-if="!compareRows.length && !effectRows.length && !mineScore" class="effect">{{ t("Nothing to compare on these two items.") }}</p>
      <p class="manual">{{ t(MANUAL) }}</p>
    </ItemCompare>
    <p v-if="dps && !hidden.includes('dps')" class="pane dps" :title="dpsTitle">
      <span class="dps-total">{{ t("DPS") }} {{ formatDps(dps.total) }}</span>
      <span v-if="dps.physical"> · {{ t("Physical") }} <b class="phys">{{ formatDps(dps.physical) }}</b></span>
      <span v-if="dps.elemental"> · {{ t("Elemental") }} <b class="ele">{{ formatDps(dps.elemental) }}</b></span>
      <span v-if="dps.chaos"> · {{ t("Chaos") }} <b class="chaos">{{ formatDps(dps.chaos) }}</b></span>
      <span v-if="dps.physicalAtQ20 && dps.physicalAtQ20 - dps.physical >= 0.5" class="q20">
        · {{ t("Physical at 20% quality: {dps}", { dps: formatDps(dps.physicalAtQ20) }) }}</span
      >
    </p>
    <p v-if="item.unidentified && item.rarity !== 'Normal'" class="warn note-warn">
      {{ t("Unidentified: its modifiers stay hidden until you identify it, so the free slots below aren't real.") }}
    </p>
    <p v-else-if="isSimpleCopy(item)" class="warn note-warn">{{ t("Simple copy: affix types and tiers are missing.") }}</p>
    <p v-else-if="relic" class="pane info">{{ t("Crafting isn't shown for relics.") }}</p>
    <p v-else-if="!possible" class="warn note-warn">{{ t("Unknown base type: possible mods unavailable.") }}</p>
    <p v-else-if="noneApplies && showPossibleMods" class="note-warn none-applies">
      {{ t("None of your ticked currencies can be used on this item.") }}
    </p>

    <!-- Bar closed: just the ticked currencies the lists follow (open the bar to change them). -->
    <p v-if="!currencyBar && picked.length" class="pane picked-line">
      {{ t("Ticked currencies:") }}
      <img v-for="p in picked" :key="p.currency.id" :src="iconOf(p.currency.id)" :alt="t(gameName(p.currency.name))" :title="t(gameName(p.currency.name))" />
    </p>
    <div v-for="p in currencyBar ? picked : []" :key="p.currency.id" class="pane currency-info">
      <div class="currency-head">
        <img v-for="m in p.outcome.materials ?? []" :key="m.name" :src="m.icon" alt="" :title="gameName(m.name)" />
        <img v-if="!p.outcome.materials" :src="iconOf(p.currency.id)" alt="" />
        <span class="currency-name"
          ><strong>{{ p.outcome.materials ? p.outcome.materials.map((m) => gameName(m.name)).join(" / ") : t(gameName(p.currency.name)) }}</strong
          ><span v-if="priceOf(priceName(p))" class="price" :title="t('Price on poe.ninja ({league})', { league: prices.snapshot?.league ?? '' })">
            {{ priceOf(priceName(p)) }}</span
          ><br /><span class="effect">{{ t(p.currency.effect) }}</span></span
        >
        <span v-if="gradesFor(p.currency, itemClass)?.length" class="grades">
          <button
            v-for="g in gradesFor(p.currency, itemClass)"
            :key="g.id"
            :class="{ active: p.grade === g.id }"
            :title="gradeTitle(g)"
            @click="grades[p.currency.id] = g.id"
          >
            {{ t(g.label) }}<span v-if="g.minLevel" class="lvl">{{ g.minLevel }}+</span
            ><span v-else-if="g.maxItemLevel" class="lvl">≤{{ g.maxItemLevel }}</span>
          </button>
        </span>
      </div>
      <div v-if="omensFor(p.currency.id, itemClass).length" class="omens">
        <span class="effect">{{ t("Omens:") }}</span>
        <button
          v-for="o in omensFor(p.currency.id, itemClass)"
          :key="o.name"
          class="omen"
          :class="{ active: omens.includes(o.name) && !omenIdle(p.currency.id, o.name, item) }"
          :aria-disabled="!!omenIdle(p.currency.id, o.name, item)"
          :title="[gameName(o.name), o.effect, t(omenIdle(p.currency.id, o.name, item) ?? '')].filter(Boolean).join('\n')"
          @click="omenIdle(p.currency.id, o.name, item) || toggleOmen(o.name)"
        >
          <img :src="o.icon" :alt="o.name" />
        </button>
        <span v-if="activeOmens(p).length" class="effect active-omens"
          ><template v-for="(o, i) in activeOmens(p)" :key="o.name"
            >{{ i ? ", " : "" }}{{ gameName(o.name).replace("Omen of ", "") }}<span v-if="priceOf(o.name)" class="price">
              {{ priceOf(o.name) }}</span
            ></template
          ></span
        >
        <span v-if="activeOmens(p).length && props.priceUnits?.length && !p.outcome.essences" class="total-cost">{{ totalCost(p) ? t("Total: {price}", { price: totalCost(p) }) : t("Total unavailable: one or more prices are missing.") }}</span>
      </div>
      <p v-if="!p.outcome.error && p.outcome.bone" class="info bone">
        <img :src="p.outcome.bone.icon" alt="" /> {{ t("Use: {bone}", { bone: gameName(p.outcome.bone.name) }) }}
      </p>
      <p v-if="p.outcome.error" class="warn">{{ t(p.outcome.error) }}</p>
      <p v-if="!p.outcome.error && p.outcome.removal" class="removal">{{ t(p.outcome.removal) }}</p>
      <p v-if="!p.outcome.error && p.outcome.note" class="effect">{{ t(p.outcome.note) }}</p>
      <p v-if="!p.outcome.error && p.outcome.info" class="info">{{ t(p.outcome.info) }}</p>
    </div>

    <UtilityCrafts v-if="props.currencyBar && !relic" :item="item" :item-class="itemClass" :base-name="possible?.baseName" :units="props.priceUnits" />

    <div v-for="g in extras" :key="g.kind" class="group extra-mods" data-role="implicit">
      <h3 class="tab-label">{{ t(g.title) }}</h3>
      <ul class="current">
        <template v-for="(line, i) in g.lines" :key="i">
        <!-- An implicit: marked as a prefix or a suffix is, by its value. -->
        <li
          v-if="g.kind === 'implicit' && types[implicitAt(i)]"
          tabindex="0"
          class="glass-row rule-click"
          :class="[{ open: editing === implicitAt(i) }, modGrades[implicitAt(i)] ? `g-${modGrades[implicitAt(i)]}` : '']"
          :title="ruleTitle(implicitAt(i))"
          @click="toggleEdit(implicitAt(i))"
        >
          <span class="mod-lines"><span><GameTerms :text="line.text" /></span></span>
          <span v-if="score?.implicits?.[i] != null" class="pts" :title="t('Gear score points of this implicit')">{{ t("{n} pts", { n: score.implicits[i]! }) }}</span>
        </li>
        <li v-else class="glass-row">
          <span class="mod-lines"><span><GameTerms :text="line.text" /></span></span>
          <span v-if="line.augment" class="augment">{{ gameName(line.augment) }}</span>
        </li>
        <li v-if="g.kind === 'implicit' && rules && editing === implicitAt(i)" class="rule-edit">
          <select v-model="editScope" :title="scopeTitle">
            <option value="">{{ t("Every item") }}</option>
            <option :value="item.itemClass">{{ t("Only {type}", { type: item.itemClassLabel ?? item.itemClass }) }}</option>
          </select>
          <ValueMarks :ranges="editedRule" :by-value="byValue(i)" :roll="implicits[i]?.range" :higher-better="implicits[i]?.higherBetter" @change="setRule" />
        </li>
        </template>
      </ul>
    </div>

    <!-- A unique has no prefixes or suffixes to craft: its own modifiers instead. -->
    <div v-if="uniqueMods.length" class="group unique-mods" data-role="defence">
      <h3 class="tab-label">{{ t("Unique modifiers") }}</h3>
      <ul class="current">
        <li v-for="(mod, i) in uniqueMods" :key="i" class="glass-row" :data-role="mod.kind === 'implicit' ? 'implicit' : 'defence'" :class="{ implicit: mod.kind === 'implicit' }">
          <span class="mod-lines"><span v-for="line in mod.lines" :key="line"><GameTerms :text="line" /></span></span>
        </li>
      </ul>
    </div>
    <div v-else class="groups" :style="{ gridTemplateColumns: `repeat(${columns}, 1fr)` }">
    <div v-for="group in groups" :key="group.label" class="group" :data-role="SIDE[group.key]">
      <h3 class="tab-label">
        {{ t(group.label) }} {{ group.slot.used }}/{{ group.slot.max }}
        <span v-if="group.slot.used < group.slot.max" class="free">{{ t("{n} free", { n: group.slot.max - group.slot.used }) }}</span>
        <span v-else class="muted">{{ t("full") }}</span>
      </h3>
      <ul class="current">
        <template v-for="({ mod, index, tiers, removedBy, fracture }, i) in group.mods" :key="i">
        <li
          tabindex="0"
          class="glass-row"
          :class="[
            { hint: tiers, removable: removedBy, fractured: isFractured(mod), 'rule-click': rules && types[index], open: editing === index },
            modGrades[index] ? `g-${modGrades[index]}` : '',
          ]"
          :title="
            tiersTooltip(tiers, mod.tier) +
            (isFractured(mod) ? `\n\n${t('Fractured: no currency can remove or change this modifier.')}` : '') +
            (removedBy
              ? `\n\n${t('Can be removed by: {currencies}', {
                  currencies: removedBy.map((r) => (r.chance === undefined ? r.name : `${r.name} (${formatChance(r.chance)})`)).join(', '),
                })}`
              : '') +
            (fracture !== undefined ? `\n\n${t('Chance to be fractured: {chance}', { chance: formatChance(fracture) })}` : '') +
            (rules && types[index] ? `\n\n${ruleTitle(index)}` : '')
          "
          @click="rules && types[index] && toggleEdit(index)"
        >
          <span class="tier" :class="tierClass(mod.tier)">T{{ mod.tier }}<span v-if="tiers" class="of">/{{ tiers.length }}</span></span>
          <span v-if="removeChances" class="chance"
            ><span class="remove-chance">{{ removeChanceLabel(removedBy) }}</span
            ><span v-if="fracture !== undefined" class="fracture-chance"
              >{{ removedBy?.some((r) => r.chance !== undefined) ? " / " : "" }}{{ formatChance(fracture) }}</span
            ></span
          >
          <span class="mod-lines"
            ><span v-for="(line, j) in mod.lines" :key="line"
              ><GameTerms :text="line" /><span v-if="j === 0 && isFractured(mod)" class="fractured-badge">◈ {{ t("Fractured") }}</span></span
            ></span
          >
          <span v-if="shares[index]" class="share" :title="shareTitle(index)">{{ shares[index]!.percent }}%</span>
          <span v-if="score?.parts[index] != null" class="pts" :title="t('Gear score points of this tier')">{{ t("{n} pts", { n: score.parts[index]! }) }}</span>
        </li>
        <li v-if="rules && editing === index" class="rule-edit">
          <select v-model="editScope" :title="scopeTitle">
            <option value="">{{ t("Every item") }}</option>
            <option :value="item.itemClass">{{ t("Only {type}", { type: item.itemClassLabel ?? item.itemClass }) }}</option>
          </select>
          <TierMarks :ranges="editedRule" :tiers="tiers?.length ?? mod.tier ?? 1" @change="setRule" />
        </li>
        </template>
      </ul>
      <template v-if="showPossibleMods && showPossible(group)">
        <p class="possible-title" :class="{ destructive: destructiveTitle(group) }">
          <template v-if="combined">{{ t("Picked currencies can add") }}</template>
          <template v-else>{{ possibleTitle(group) }}</template>
          ({{ group.possible!.length }}):
        </p>
        <ul class="possible">
          <li
            tabindex="0"
            v-for="family in group.possible!"
            :key="family.type"
            :title="
              tiersTooltip(family.allTiers) +
              (family.abyssal
                ? `\n\n${family.lord ? t('Abyssal modifier ({lord}): only from desecration', { lord: family.lord }) : t('Abyssal modifier: only from desecration')}`
                : '') +
              (family.by ? `\n\n${byTitle(family, group.key)}` : '') +
              sharesTitle(family) +
              (chanceTitle ? `\n\n${chanceTitle}` : '')
            "
          >
            <span class="range">{{ tierRange(family) }}</span>
            <span v-if="chances" class="chance" :class="{ unknown: chanceOf(family)?.chance === undefined }">{{
              chanceLabel(family)
            }}</span>
            <span v-if="chancesBy" class="by-chances">
              <span v-for="c in chancesBy" :key="c.id" class="by-chance">
                <template v-if="family.tiersBy?.[c.id]?.length">
                  <img :src="iconOf(c.id)" alt="" />
                  <span v-if="c.chances" class="chance" :class="{ unknown: chanceOf(family, c.chances)?.chance === undefined }">{{
                    chanceLabel(family, c.chances)
                  }}</span>
                </template>
              </span>
            </span>
            <span v-else-if="adders > 1" class="by" :style="{ width: `${adders * 1.25}em` }"><img v-for="id in family.by" :key="id" :src="iconOf(id)" alt="" /></span>
            <span class="mod-lines" :class="{ abyssal: family.abyssal || onlyBones }"
              ><span v-for="(line, i) in modText(family.tiers[0].text).split('\n')" :key="line"
                ><template v-if="family.abyssal && i === 0">◆ </template>{{ line }}</span
              ></span
            >
          </li>
        </ul>
      </template>
    </div>
    </div>
    <template v-if="enchants.length && !hidden.includes('enchants')">
      <h3 class="tab-label" data-role="plain">{{ t("Vaal Orb: corruption enchantments") }}</h3>
      <p class="possible-title corrupt">{{ t("One of these can be added ({n}):", { n: enchants.length }) }}</p>
      <ul class="possible">
        <li v-for="family in enchants" :key="family.type">
          <span class="mod-lines corrupt"><span v-for="line in modText(family.tiers[0].text).split('\n')" :key="line">{{ line }}</span></span>
        </li>
      </ul>
    </template>
    <template v-if="essences.length && !hidden.includes('essences')">
      <h3 class="tab-label" data-role="plain">{{ t("Guaranteed modifiers ({n})", { n: essences.length }) }}</h3>
      <ul class="possible guaranteed">
        <li v-for="e in essences" :key="e.name + e.text" :title="gameName(e.name)">
          <img class="essence-icon" :src="e.icon" alt="" />
          <span class="essence-name">{{ essenceLabel(e.name) }}</span>
          <span v-if="props.priceUnits?.length && guaranteedCost(e)" class="price">{{ t("Total: {price}", { price: guaranteedCost(e) }) }}</span>
          <span v-else-if="props.priceUnits?.length" class="price unknown" :title="t('Total unavailable: one or more prices are missing.')">{{ t("price unknown") }}</span>
          <span class="range">{{ t(e.kind ?? "special") }}</span>
          <span class="mod-lines">{{ modText(e.text) }}</span>
        </li>
      </ul>
    </template>
    <p v-if="possible && !showPossibleMods" class="source">
      <button class="link" :title="t('Open the setting')" @click="emit('openOption', t('Possible mods (Can roll…)'))">
        {{ t("The possible mods are hidden in the overlay (⚙ Options → Overlay).") }}
      </button>
    </p>
    <p v-if="possible && !hidden.includes('source')" class="source">
      {{ t("Values shown: best tier this item level ({level}) can roll. Hover a line to see every tier.", { level: item.itemLevel ?? "?" }) }}
      {{ t("Data: {source} {version}.", { source: data.source, version: data.version }) }}
    </p>
  </section>
  <aside v-if="currencyBar" class="currency-bar">
    <div v-for="(column, i) in barColumns" :key="i" class="bar-column">
    <button
      v-for="c in column"
      :key="c.id"
      class="currency"
      :class="{ active: selected.includes(c.id), unusable: currencyErrors[c.id] }"
      :title="`${t(gameName(c.name))}\n${t(c.effect)}${currencyErrors[c.id] ? `\n\n${t(currencyErrors[c.id]!)}` : ''}`"
      @click="toggle(c.id)"
    >
      <img :src="iconOf(c.id)" :alt="t(gameName(c.name))" />
    </button>
    </div>
  </aside>
  </div>
</template>

<style scoped>
/* The name over both columns; under it the item, and the currencies beside it. */
.layout { display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: start; }
.item-head { grid-column: 1 / -1; padding: 0.4em 0.95em; border-radius: 12px 12px 5px 5px; margin-bottom: 0.25em; }
.item { min-width: 0; display: flex; flex-direction: column; gap: 0.25em; }
p { margin: 0; }
ul { list-style: none; padding: 0; margin: 0; }
h2 { font-size: calc(var(--u) * 1.3); line-height: 1.12; }
h2.base { font-size: calc(var(--u) * 1.05); font-weight: 600; }
h2.base:first-child { font-size: calc(var(--u) * 1.3); font-weight: 800; }
.hint { cursor: help; }
h2.hint { width: fit-content; text-decoration: underline dotted 1px; text-underline-offset: 3px; }
/* The kind of item, its marks and its score share a line when they fit. */
.facts { display: flex; flex-wrap: wrap; gap: 0.15em 1.1em; }
.facts > :is(.current, .my-gear) { flex-basis: 100%; }
.meta { color: var(--text2); }
.warn { color: var(--bad); font-weight: 600; }
.info { color: var(--text2); font-size: 0.93em; }

.currency-bar { display: flex; gap: 0.2em; margin-left: 0.25em; padding: 0.2em; background: var(--pane); border-radius: 5px; }
.bar-column { display: flex; flex-direction: column; gap: 0.2em; width: 2.5em; }
.currency { width: 2.5em; height: 2.5em; padding: 0.15em; font-size: var(--u); background: var(--field); border-radius: 0.5em; }
.currency img, .omen img { width: 100%; height: 100%; object-fit: contain; display: block; }
.currency.unusable img { filter: grayscale(1); opacity: 0.45; }
/* Chosen: a white rim and a corner tick, the icon's own colours untouched. */
.currency.active, .omen.active { position: relative; background: var(--btn); box-shadow: inset 0 0 0 2px var(--sel); }
.currency.active::after, .omen.active::after {
  content: "✓"; position: absolute; right: -1px; bottom: -1px; width: 1.15em; border-radius: 0.4em 0 0.4em 0; background: var(--sel); color: var(--sel-ink); font-size: 0.66em; font-weight: 800; line-height: 1.25;
}
.currency-info { display: flex; flex-direction: column; gap: 0.25em; }
.currency-head { display: flex; flex-wrap: wrap; align-items: center; gap: 0.3em 0.6em; }
.currency-head > img { width: 2.2em; height: 2.2em; }
.effect { color: var(--muted); font-size: calc(var(--u) * 0.87); }
.currency-name strong { white-space: nowrap; margin-right: 0.5em; }
.price { display: inline-block; color: var(--accent); font-weight: 600; font-size: 0.93em; white-space: nowrap; }
/* The name and effect keep a readable width; the grade buttons go under them when short of room. */
.currency-name { flex: 1 1 14em; min-width: 0; }
.grades { display: flex; flex-wrap: wrap; gap: 0.3em; flex: 0 1 auto; }
.grades button { font-size: calc(var(--u) * 0.87); padding: 0.15em 0.6em; }
p.grades { gap: 0.1em 0.8em; font-weight: 700; font-size: 0.93em; }
.lvl { margin-left: 0.3em; font-weight: 400; }
.omens { display: flex; align-items: center; flex-wrap: wrap; gap: 0.25em; }
.omen { width: 1.9em; height: 1.9em; padding: 0.1em; font-size: var(--u); background: var(--field); border-radius: 0.45em; }
.omen[aria-disabled="true"] { cursor: not-allowed; }
.omen[aria-disabled="true"] img { filter: grayscale(1); opacity: 0.45; }
.active-omens { color: var(--text); }
.total-cost { margin-left: auto; color: var(--accent); font-weight: 700; }
.bone img { width: 1.4em; height: 1.4em; vertical-align: middle; }
.removal, .remove-chance { color: var(--destructive); }
.removal { font-size: 0.93em; }
.picked-line { display: flex; align-items: center; gap: 0.3em; color: var(--text2); font-size: calc(var(--u) * 0.9); }
.picked-line img { width: 1.6em; height: 1.6em; }

.my-gear { display: flex; flex-wrap: wrap; align-items: center; gap: 0.3em; }
.my-gear button { font-size: calc(var(--u) * 0.87); padding: 0.15em 0.6em; }
.my-gear .no-gear { flex-basis: 100%; color: var(--warn); font-size: 0.87em; }
.my-gear .manual { flex-basis: 100%; color: var(--muted); font-size: calc(var(--u) * 0.8); line-height: 1.25; }
.my-gear .saved-here { color: var(--good); font-weight: 600; }
.my-gear .slot-pick { flex-basis: 100%; display: flex; flex-wrap: wrap; gap: 0.3em; align-items: center; }
.my-gear .slot-pick .label { color: var(--text2); font-size: 0.93em; }
.my-gear .slot-pick .replaces { font-weight: 400; }

.dps { color: var(--text2); }
.dps-total { color: var(--text); font-weight: 800; }
.dps .phys { color: var(--text); }
.dps .ele { color: var(--accent); }
.dps .chaos { color: var(--chaos); }
.dps .q20 { color: var(--muted); }

.groups { display: grid; gap: 0.25em; align-items: start; }
.group, .groups > .group { min-width: 0; }
.free { color: var(--good); }
.free, .muted { font-size: 0.93em; font-weight: 600; margin-left: 0.3em; }
.muted { color: inherit; }
.tab-label { display: block; }
.current li { display: flex; align-items: center; gap: 0.5em; margin-top: 0.15em; padding: 0.08em 0.7em 0.08em 0.4em; line-height: 1.2; }
.mod-lines { display: flex; flex-direction: column; }
.current .mod-lines { color: var(--current-mods); }
.unique-mods .mod-lines, .extra-mods .mod-lines { padding: 0.15em 0.3em; }
/* The rune a line comes from; under the line when both don't fit. */
.extra-mods .current li { flex-wrap: wrap; gap: 0 0.8em; }
.augment { margin-left: auto; padding: 0 0.3em; color: var(--text2); font-size: calc(var(--u) * 0.87); font-weight: 600; }
.of { font-weight: 400; font-size: 0.86em; }
.current .tier { min-width: 3.3em; height: 1.75em; }
.current .tier.t1 { min-width: 3em; height: 1.45em; }
/* A modifier's gear score points: at the far right, apart from its stats. */
.pts { margin-left: auto; padding-left: 0.8em; flex: none; color: var(--text2); font-size: calc(var(--u) * 0.82); font-weight: 600; white-space: nowrap; }
.pts::before { content: "◆ "; color: var(--muted); }
/* Beside them, quieter: how close the modifier is to its best roll. */
.share { margin-left: auto; padding-left: 0.8em; flex: none; color: var(--muted); font-size: calc(var(--u) * 0.82); font-variant-numeric: tabular-nums; white-space: nowrap; cursor: help; }
.share + .pts { margin-left: 0; }
/* Item check: the profile's rule on the modifier (before removable/fractured, which win). Its mark
   is drawn too, so it never relies on the colour alone. */
.g-good, .current li.g-good .mod-lines { color: var(--good); }
.g-fair, .current li.g-fair .mod-lines { color: var(--warn); }
.g-low, .current li.g-low .mod-lines { color: var(--bad); }
.current li:is(.g-good, .g-fair, .g-low) { box-shadow: inset 3px 0 0 currentColor; }
.current li.g-good { color: var(--good); }
.current li.g-fair { color: var(--warn); }
.current li.g-low { color: var(--bad); }
.current li:is(.g-good, .g-fair, .g-low) .mod-lines > span:first-child::before { font-size: 0.86em; }
.current li.g-good .mod-lines > span:first-child::before { content: "★ "; }
.current li.g-fair .mod-lines > span:first-child::before { content: "⚠ "; }
.current li.g-low .mod-lines > span:first-child::before { content: "⛔ "; }
.current li.rule-click { cursor: pointer; }
.current li.rule-click:hover, .current li.rule-click.open { background: var(--lit); }
/* On a lit pane the mark keeps its sign and its bar; its text turns white to stay readable. */
.current li.rule-click:is(:hover, .open) .mod-lines > * { color: var(--current-mods-lit); }
.current li:focus-visible, .possible li:focus-visible { outline-offset: -2px; }
.current li.rule-edit { flex-wrap: wrap; padding: 0.35em 0.6em; background: var(--pane); border-radius: 5px; font-size: calc(var(--u) * 0.9); }
.current li.removable .mod-lines { color: var(--destructive); text-decoration: var(--removed-line, line-through); }
/* Fractured: the game's gold, and a badge saying so. */
.current li.fractured .mod-lines { color: var(--fractured); }
.fractured-badge { margin-left: 0.4em; padding: 0 0.35em; font-size: 0.8em; font-weight: 700; color: var(--main-ink); border-radius: 0.4em; background: var(--fractured); white-space: nowrap; vertical-align: middle; }

/* What can be added: calmer than what the item has, plain lines on one pane. */
.possible-title { margin: 0.35em 0 0.1em 0.7em; color: var(--can-roll); font-size: calc(var(--u) * 0.87); font-weight: 600; }
.possible-title:is(.destructive, .corrupt) { color: var(--destructive); }
.possible { padding: 0.2em 0.6em; background: var(--pane); border-radius: 5px; }
/* fit-content: the hover area (tooltip) stops at the end of the text. */
.possible li { display: flex; width: fit-content; max-width: 100%; gap: 0.5em; padding: 0.04em 0; line-height: 1.24; border-radius: 3px; }
.possible .mod-lines { color: var(--possible-mods); }
.possible .mod-lines.abyssal { color: var(--abyssal); }
.possible .mod-lines.corrupt { color: var(--destructive); }
.range { flex: none; color: var(--muted); font-size: 0.87em; min-width: 3.5em; padding-top: 0.08em; }
.chance { color: var(--accent); font-size: 0.87em; min-width: 3.4em; padding-top: 0.08em; text-align: right; flex: none; }
.current .chance { padding-top: 0; }
.chance.unknown { color: var(--muted); }
/* Chance of a Fracturing Orb to lock this modifier. */
.fracture-chance { color: var(--fractured); }
.by { display: flex; gap: 0.1em; flex: none; padding-top: 0.05em; }
.by img { width: 1.15em; height: 1.15em; }
/* One fixed slot per picked currency (icon + chance), so the columns line up. */
.by-chances { display: flex; gap: 0.7em; flex: none; }
.by-chance { display: flex; align-items: flex-start; width: 4.7em; }
.by-chance img { width: 1.15em; height: 1.15em; flex: none; padding-top: 0.05em; }
.by-chance .chance { min-width: 0; flex: 1; }
.essence-icon { width: 1.2em; height: 1.2em; flex: none; }
.essence-name { color: var(--muted); font-size: 0.87em; min-width: 8.5em; padding-top: 0.08em; }
/* Name, price, side, then the modifier: under them when too little room is left beside them. */
.guaranteed li { flex-wrap: wrap; column-gap: 0.5em; row-gap: 0; }
.guaranteed li + li { margin-top: 0.2em; }
.guaranteed .mod-lines { flex: 1 1 13em; min-width: 0; }
.guaranteed .price.unknown { color: var(--muted); font-weight: 400; }
.source { color: var(--muted); font-size: calc(var(--u) * 0.8); line-height: 1.25; padding: 0.1em 0.9em 0.2em; }
.source button.link { font-size: 1em; font-weight: 400; color: inherit; text-decoration-style: dotted; }
</style>
