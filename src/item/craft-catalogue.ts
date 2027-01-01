// Advanced Crafting: every crafting method LazyPoe2 knows, by family, and whether each works on an
// item. The rules themselves stay in currency.ts, utility-crafting.ts and specialised-crafting.ts.

import catalogue from "../data/crafting-catalogue.json";
import runeforging from "../data/runeforging.json";
import {
  applyCurrency,
  boneFor,
  CURRENCIES,
  LEGACY_OMENS,
  omenIdle,
  OMENS_BY_CURRENCY,
  omensFor,
  REFORGE_MATERIALS,
  reforgeSlot,
  withOmen,
  type CurrencyContext,
  type CurrencyId,
  type CurrencyOutcome,
  type Grade,
} from "./currency";
import { INSTIL_PASSIVES, INSTILLING_EMOTIONS, isRavenTouched, passiveNames } from "./instilling";
import { isSimpleCopy, maxAffixes, type ParsedItem } from "./parser";
import {
  bloodforgedMods,
  canSpawn,
  corruptionFamilies,
  currentModTiers,
  desecratedMods,
  findBaseName,
  isRelic,
  possibleMods,
  type EssenceDef,
  type ModData,
  type PossibleMods,
} from "./possible-mods";
import { SPECIALISED_CURRENCIES } from "./specialised-crafting";
import { thaumaturgicFluxes, utilityData, utilityPreview, withUsualSockets, type UtilityAssumptions, type UtilityPreview } from "./utility-crafting";

export interface CatalogueEntry {
  name: string;
  /** Economy catalogue it is listed in; none: known from the game data only. */
  category?: string;
  description?: string;
  directions?: string;
}
export const CATALOGUE = catalogue as { version: string; source: string; snapshot: string; entries: CatalogueEntry[] };

/** Crafting families, in the order shown. */
export const CRAFT_FAMILIES = [
  { id: "orbs", name: "Basic orbs" },
  { id: "omens", name: "Omens" },
  { id: "essences", name: "Essences" },
  { id: "desecration", name: "Desecration (abyssal bones)" },
  { id: "reforging", name: "Reforging (Forgemarks, Bloodvials)" },
  { id: "instilling", name: "Instilling (amulets)" },
  { id: "emotions", name: "Liquid Emotions" },
  { id: "alloys", name: "Alloys" },
  { id: "flux", name: "Fluxes" },
  { id: "runeforging", name: "Verisium Runeforging" },
  { id: "quality", name: "Quality" },
  { id: "catalysts", name: "Catalysts" },
  { id: "sockets", name: "Sockets" },
  { id: "runes", name: "Runes" },
  { id: "soulcores", name: "Soul Cores" },
  { id: "idols", name: "Idols" },
  { id: "augments", name: "Other augments" },
  { id: "corruption", name: "Corruption" },
  { id: "gems", name: "Gems" },
  { id: "special", name: "Copy, preview and extraction" },
  /** Named by the exchange only, until the data says what they do: often empty. */
  { id: "new", name: "New: no rules known yet" },
  { id: "other", name: "Not used on an item: access, progress and encounters" },
  { id: "removed", name: "Removed from the game" },
] as const;
export type CraftFamilyId = (typeof CRAFT_FAMILIES)[number]["id"];

export type CraftEngine =
  | { by: "currency"; currency: CurrencyId; grade: Grade }
  | { by: "guaranteed"; currency: "essence" | "alloy" | "emotion"; essence: EssenceDef }
  /** Changes what other methods do. */
  | { by: "omen"; currencies: CurrencyId[] }
  | { by: "utility" }
  /** Three Liquid Emotions: a passive skill on an amulet. */
  | { by: "instilling" }
  /** The Verisium Anvil; `material`: only the recipes using it. */
  | { by: "runeforging"; material?: string }
  /** Described, not simulated. */
  | { by: "none"; why: string };

export interface CraftMethod {
  /** The material's English name, also its id. */
  name: string;
  family: CraftFamilyId;
  engine: CraftEngine;
  effect: string;
  directions?: string;
  category?: string;
}

/** Marks the engine texts shown through t(): i18n-sources.test.ts reads them. */
const say = (text: string) => text;

export const RUNEFORGING = "Verisium Runeforging";
export const INSTILLING = say("Instilling");
const NOT_ITEM = say("This isn't used on an item: shown for completeness, with nothing to simulate.");
const NO_RULES = say("LazyPoe2 has no verified rule for this method: only the game's own text is shown.");
/** GGG deleted this omen in 0.5.0 (docs/crafting-audit-2026-12-19.md); the others: LEGACY_OMENS. */
const REMOVED = new Set([...LEGACY_OMENS, "Omen of Recombination"]);
const REMOVED_WHY = say("No longer obtainable: GGG removed it. An old copy may still exist, but it isn't offered as a current method.");

const GRADE_PREFIX: Partial<Record<Grade, string>> = { greater: "Greater ", perfect: "Perfect " };
const BONE_GRADES: Record<string, Grade> = { Gnawed: "gnawed", Preserved: "preserved", Ancient: "ancient" };
/** Engines of every name the crafting rules know. */
function knownEngines(data: ModData): Map<string, [CraftFamilyId, CraftEngine]> {
  const known = new Map<string, [CraftFamilyId, CraftEngine]>();
  for (const c of CURRENCIES) {
    if (["essence", "alloy", "emotion", "desecrate", "reforge"].includes(c.id)) continue;
    const family: CraftFamilyId = c.id === "vaal" ? "corruption" : ["whetstone", "scrap", "etcher", "bauble"].includes(c.id) ? "quality" : "orbs";
    for (const grade of c.grades?.map((g) => g.id) ?? (["normal"] as Grade[]))
      known.set(`${GRADE_PREFIX[grade] ?? ""}${c.name}`, [family, { by: "currency", currency: c.id, grade }]);
  }
  for (const essence of data.essences) {
    const currency = essence.category ?? "essence";
    known.set(essence.name, [currency === "alloy" ? "alloys" : currency === "emotion" ? "emotions" : "essences", { by: "guaranteed", currency, essence }]);
  }
  for (const [prefix, grade] of Object.entries(BONE_GRADES))
    for (const kind of ["Jawbone", "Rib", "Collarbone", "Cranium", "Vertebrae"])
      known.set(`${prefix} ${kind}`, ["desecration", { by: "currency", currency: "desecrate", grade }]);
  known.set("Altered Collarbone", ["desecration", { by: "none", why: say("Its \"otherworldly modifiers\" and their chances aren't in LazyPoe2's data: its result can't be simulated.") }]);
  for (const grades of Object.values(REFORGE_MATERIALS))
    for (const [grade, names] of Object.entries(grades) as [Grade, string[]][])
      for (const name of names) known.set(name, ["reforging", { by: "currency", currency: "reforge", grade }]);
  for (const name of Object.keys(data.omens)) {
    const currencies = (Object.keys(OMENS_BY_CURRENCY) as CurrencyId[]).filter((id) => OMENS_BY_CURRENCY[id]!.some((short) => name === `Omen of ${short}`));
    if (REMOVED.has(name)) known.set(name, ["removed", { by: "none", why: REMOVED_WHY }]);
    else if (currencies.length) known.set(name, ["omens", { by: "omen", currencies }]);
    else if (/^Omen of Chaotic /.test(name))
      known.set(name, ["omens", { by: "none", why: say("It works on Waystones only and isn't simulated. Players report that patch 1.0 removed it; LazyPoe2 couldn't confirm it from an official source.") }]);
    else known.set(name, ["other", { by: "none", why: NOT_ITEM }]);
  }
  for (const c of utilityData.catalysts) known.set(c.name, ["catalysts", { by: "utility" }]);
  for (const { name } of utilityData.augments)
    known.set(name, [/\bRune\b/.test(name) ? "runes" : /^Soul Core/.test(name) ? "soulcores" : /\bIdol\b/.test(name) ? "idols" : "augments", { by: "utility" }]);
  for (const name of SPECIALISED_CURRENCIES)
    known.set(name, [
      / Flux$/.test(name) ? "flux" : name === "Crystallised Corruption" ? "gems" : ["Mirror of Kalandra", "Hinekora's Lock", "Orb of Extraction"].includes(name) ? "special" : "corruption",
      { by: "utility" },
    ]);
  known.set("Perfect Flux", ["flux", { by: "utility" }]);
  for (const name of [...thaumaturgicFluxes, "Gemcutter's Prism", "Lesser Jeweller's Orb", "Greater Jeweller's Orb", "Perfect Jeweller's Orb"]) known.set(name, ["gems", { by: "utility" }]);
  for (const kind of ["Armourer's", "Blacksmith's", "Arcanist's", "Catalysing"]) known.set(`Vaal ${kind} Infuser`, ["quality", { by: "utility" }]);
  known.set("Artificer's Orb", ["sockets", { by: "utility" }]);
  known.set("Ancient Infuser", ["corruption", { by: "utility" }]);
  known.set(RUNEFORGING, ["runeforging", { by: "runeforging" }]);
  known.set(INSTILLING, ["instilling", { by: "instilling" }]);
  for (const material of new Set(runeforging.recipes.flatMap((r) => r.materials.map((m) => m.name)))) known.set(material, ["runeforging", { by: "runeforging", material }]);
  return known;
}

const CATALOGUE_AUGMENTS: Partial<Record<string, CraftFamilyId>> = { Runes: "runes", SoulCores: "soulcores", Idols: "idols" };
/** Essences and augment Idols by their names ("Idol of Estazunti" is a map fragment): a patch can add
 *  them to the exchange before the game data says what they do. */
const NEW_CRAFTS: [RegExp, CraftFamilyId][] = [[/^Essence of | Essence$/, "essences"], [/ Idol$/, "idols"]];
/** Family of a name no crafting rule knows. */
function unknownMethod({ name, category }: CatalogueEntry): [CraftFamilyId, CraftEngine] {
  const recent = NEW_CRAFTS.find(([named]) => named.test(name));
  if (recent) return [recent[1], { by: "none", why: NO_RULES }];
  if (/ Shard$/.test(name) && category !== "LineageSupportGems") return ["orbs", { by: "none", why: say("A shard isn't used on an item: a full stack turns into its orb.") }];
  if (category === "UncutGems") return ["gems", { by: "none", why: say("Used on its own to create or level a gem in the game: it doesn't change the item shown here.") }];
  if (category === "LineageSupportGems") return ["gems", { by: "none", why: say("A support gem, socketed into a skill gem in the game: it doesn't change the item shown here.") }];
  if (name === "Starlit Ore") return ["runeforging", { by: "none", why: NO_RULES }];
  if (name === "Bloodstone of Sevira") return ["reforging", { by: "none", why: NO_RULES }];
  // Only the exchange names it: nothing says yet whether it is used on an item.
  if (!CATALOGUE.entries.some((e) => e.name === name)) return ["new", { by: "none", why: NO_RULES }];
  return ["other", { by: "none", why: NOT_ITEM }];
}

let cached: { generatedAt: string; methods: CraftMethod[] } | undefined;
/** Every crafting method: the catalogues, plus what the rules know outside them. */
export function craftMethods(data: ModData): CraftMethod[] {
  if (cached?.generatedAt === data.generatedAt) return cached.methods;
  const known = knownEngines(data);
  const entries = new Map(CATALOGUE.entries.map((e) => [e.name, e]));
  // Newer mod data (downloaded) or the exchange may name items this version's catalogue doesn't.
  for (const name of [...known.keys(), ...Object.keys(data.exchange ?? {})])
    if (!entries.has(name) && !/^Waystone \(Tier \d+\)$/.test(name)) entries.set(name, { name });
  // Bones that don't exist (a Gnawed Cranium): only the ones the game data names.
  for (const [name, [family]] of known) if (family === "desecration" && !CATALOGUE.entries.some((e) => e.name === name) && !data.exchange?.[name]) entries.delete(name);
  const effects = new Map<string, string>([...utilityData.catalysts.map((c) => [c.name, c.effect] as const)]);
  const methods = [...entries.values()].map((entry): CraftMethod => {
    const found = known.get(entry.name) ?? (CATALOGUE_AUGMENTS[entry.category ?? ""] ? ([CATALOGUE_AUGMENTS[entry.category!]!, { by: "none", why: NO_RULES }] as [CraftFamilyId, CraftEngine]) : unknownMethod(entry));
    return {
      name: entry.name,
      family: found[0],
      engine: found[1],
      effect: entry.description ?? effects.get(entry.name) ?? data.omens[entry.name] ?? (entry.name === RUNEFORGING ? say("Transforms the equipment base at the Verisium Anvil.") : entry.name === INSTILLING ? say("Three Liquid Emotions, placed in order, instil an amulet with a passive skill.") : ""),
      directions: entry.directions ?? (entry.name === INSTILLING ? say("Done at the Withered Willow in the game. A passive skill you have already allocated yourself doesn't count a second time.") : undefined),
      category: entry.category,
    };
  });
  const familyOrder = CRAFT_FAMILIES.map((f) => f.id as string);
  const rank = (m: CraftMethod) => (m.name === RUNEFORGING ? 0 : m.engine.by === "none" ? 2 : 1);
  const orbOrder = (m: CraftMethod) => (m.engine.by === "currency" ? CURRENCIES.findIndex((c) => c.id === (m.engine as { currency: CurrencyId }).currency) : 99);
  methods.sort((a, b) => familyOrder.indexOf(a.family) - familyOrder.indexOf(b.family) || rank(a) - rank(b) || orbOrder(a) - orbOrder(b) || order(a.name) - order(b.name) || a.name.localeCompare(b.name, "en", { numeric: true }));
  cached = { generatedAt: data.generatedAt, methods };
  return methods;
}
/** Plain version first, then Greater, then Perfect. */
const order = (name: string) => (/^(Lesser|Gnawed|Diluted) /.test(name) ? 0 : /^Greater |^Preserved /.test(name) ? 2 : /^Perfect |^Ancient /.test(name) ? 3 : 1);

// --- An item, and what each method does to it ---------------------------------------------------

export interface CraftContext {
  item: ParsedItem;
  data: ModData;
  baseName?: string;
  itemClass?: string;
  possible?: PossibleMods;
  currency: CurrencyContext;
  assumptions: UtilityAssumptions;
  /** Why nothing at all can be crafted on this item. */
  blocked?: string;
  /** The copy hides what affix methods need: their results can't be simulated. */
  unsure?: string;
}

/** The possible modifiers of an item, without the families its simulated modifiers already take. */
export function craftContext(item: ParsedItem, data: ModData, omens: string[] = [], assumptions: UtilityAssumptions = {}): CraftContext {
  const relic = isRelic(item, data);
  const baseName = findBaseName(item, data);
  const possible = relic ? undefined : withoutSimulated(possibleMods(item, data), item, data);
  const itemClass = baseName && !relic ? data.bases[baseName]?.itemClass : undefined;
  // Soul Cores take Core Destabilisers, and the anvil changes ores: the other materials take nothing.
  const material = item.rarity === "Currency" && !/^Soul Core of /.test(item.baseType) && !runeforging.recipes.some((r) => r.oreInput && r.input === item.baseType);
  return {
    item, data, baseName, itemClass, possible,
    assumptions: withUsualSockets(assumptions, item, itemClass ? data.bases[baseName!] : undefined),
    blocked: relic ? say("Crafting isn't shown for relics.") : material ? say("This is a material, not an item to craft. Copy a piece of gear, a jewel, a flask, a Waystone, a tablet or a skill gem.") : undefined,
    unsure: item.unidentified && item.rarity !== "Normal"
      ? say("This item is unidentified: identify it and copy it again to simulate its modifiers.")
      : isSimpleCopy(item) && !item.gem && ["Magic", "Rare"].includes(item.rarity)
        ? say("This copy doesn't say which modifiers are prefixes or suffixes, so their crafts can't be simulated.")
        : undefined,
    currency: {
      omens,
      itemClass,
      essences: data.essences,
      corruptions: possible ? corruptionFamilies(possible.baseName, data) : [],
      desecrated: withoutSimulated(desecratedMods(item, data), item, data),
      bloodforged: withoutSimulated(bloodforgedMods(item, data), item, data),
      fresh: item.rarity === "Magic" && !relic ? possibleMods({ ...item, mods: [] }, data) : undefined,
      modLevels: currentModTiers(item, data).map((tiers, i) => tiers?.find((t) => t.name === item.mods[i].name)?.level),
      clashing: clashingMods(item, data),
    },
  };
}

/** A modifier of the simulated item: its family, when the game data names it, and what a step did
 *  to it (a text for t()); none on the copied item's own modifiers. */
export type SimulatedMod = ParsedItem["mods"][number] & { family?: string; change?: string };
const groupCache = new WeakMap<ModData, Map<string, Set<string>>>();
/** Modifier groups of a family ("two modifiers can't share a group"). */
function familyGroups(type: string, data: ModData): Set<string> {
  let cache = groupCache.get(data);
  if (!cache) groupCache.set(data, (cache = new Map()));
  let groups = cache.get(type);
  if (!groups) {
    groups = new Set([type]);
    for (const list of [data.mods, data.desecrated, data.bloodforged ?? []]) for (const m of list) if (m.type === type) m.groups.forEach((g) => groups!.add(g));
    cache.set(type, groups);
  }
  return groups;
}
/** Two families that can't be on one item together. */
export function familiesClash(a: string, b: string, data: ModData): boolean {
  const groups = familyGroups(a, data);
  return [...familyGroups(b, data)].some((g) => groups.has(g));
}
/** The family of each prefix and suffix, when the game data names it. */
export function modFamilies(item: ParsedItem, data: ModData): (string | undefined)[] {
  const base = data.bases[findBaseName(item, data) ?? ""];
  const pool = base ? [...data.mods, ...data.desecrated, ...(data.bloodforged ?? [])].filter((d) => canSpawn(d, base)) : [];
  return (item.mods as SimulatedMod[]).map((m) => (m.kind !== "prefix" && m.kind !== "suffix" ? undefined : (m.family ?? pool.find((d) => d.kind === m.kind && d.name === m.name)?.type)));
}
/** The item's modifiers (indexes) that can't stay beside a modifier of a family: read when first asked. */
export function clashingMods(item: ParsedItem, data: ModData): (type: string) => number[] {
  let families: (string | undefined)[] | undefined;
  return (type) => (families ??= modFamilies(item, data)).flatMap((f, i) => (f && familiesClash(f, type, data) ? [i] : []));
}
function withoutSimulated<T extends PossibleMods | undefined>(possible: T, item: ParsedItem, data: ModData): T {
  const taken = (item.mods as SimulatedMod[]).flatMap((m) => m.family ?? []);
  if (!possible || !taken.length) return possible;
  const free = (f: { type: string }) => !taken.some((type) => familiesClash(type, f.type, data));
  return { ...possible, prefixes: possible.prefixes.filter(free), suffixes: possible.suffixes.filter(free) };
}

export interface MethodStatus {
  /** maybe: depends on something this copy doesn't say. info: nothing to apply. */
  state: "yes" | "maybe" | "no" | "info";
  reason?: string;
  outcome?: CurrencyOutcome;
  preview?: UtilityPreview;
}

const SLOT_NAMES: Record<string, string> = {
  weapon: say("Weapons and quivers"), armour: say("Armour pieces"), belt: say("Belts"), amulet: say("Amulets"), ring: say("Rings"), jewel: say("Jewels"),
};

/** Three guides agree (docs/crafting-remaining-mechanics.md); only about amulets, so other Raven-Touched items stay "maybe". */
const CORRUPTED_AMULET = say("A Corrupted amulet can't be instilled, according to three player guides. LazyPoe2 found no official text stating it.");
/** One recent guide says so (same document); as above, other Raven-Touched items stay "maybe". */
const COPIED_AMULET = say("A Mirrored or Sanctified amulet can't be instilled, according to a recent player guide. LazyPoe2 found no official text stating it.");
/** Why an amulet can't be instilled in its state, if so. */
const amuletRefusal = ({ item, itemClass }: CraftContext): string | undefined =>
  itemClass !== "Amulet" ? undefined : item.corrupted ? CORRUPTED_AMULET : item.mirrored || item.sanctified ? COPIED_AMULET : undefined;
/** Whether three emotions can instil the item. The game's text names amulets, and Raven-Touched items. */
function instillingStatus(ctx: CraftContext): MethodStatus {
  const { item, itemClass } = ctx;
  if (item.gem) return { state: "no", reason: say("This is for equipment, not for gems.") };
  if (itemClass !== "Amulet" && !isRavenTouched(item)) return { state: "no", reason: say("Only amulets can be instilled, and Raven-Touched items: this copy doesn't say it is one.") };
  const refusal = amuletRefusal(ctx);
  if (refusal) return { state: "no", reason: refusal };
  if (item.corrupted || item.mirrored || item.sanctified || item.unidentified)
    return { state: "maybe", reason: say("Not established: LazyPoe2 found no official text saying whether a Corrupted, Mirrored, Sanctified or unidentified item can still be instilled. The simulation lets you try it: check in the game before spending anything.") };
  return { state: "yes" };
}

/** Whether a method works on the item, why not, and what the engine says it does. */
export function methodStatus(method: CraftMethod, ctx: CraftContext): MethodStatus {
  const { item, possible } = ctx;
  const no = (reason: string, more: Partial<MethodStatus> = {}): MethodStatus => ({ state: "no", reason, ...more });
  const { engine } = method;
  if (engine.by === "none") return { state: "info", reason: engine.why };
  if (ctx.blocked) return no(ctx.blocked);
  if (item.gem && !item.corrupted && engine.by === "currency" && engine.currency === "vaal")
    return { state: "info", reason: say("A Vaal Orb can corrupt a gem too, but its results on gems aren't in LazyPoe2's data: it can't be simulated.") };
  if (item.gem && ["catalysts", "runeforging"].includes(method.family)) return no(say("This is for equipment, not for gems."));
  if (engine.by === "instilling") return instillingStatus(ctx);
  if (engine.by === "utility" || engine.by === "runeforging") {
    const preview = utilityPreview(item, ctx.itemClass, engine.by === "runeforging" ? RUNEFORGING : method.name, ctx.assumptions, ctx.baseName ?? item.baseType);
    if (engine.by === "runeforging" && engine.material && preview.eligible !== false && !preview.materials?.some((m) => m.name === engine.material))
      return no(preview.materials ? say("The verified recipe for this base doesn't use this material.") : say("No verified recipe for this item uses this material."));
    const state = preview.eligible === true ? "yes" : preview.eligible === false ? "no" : "maybe";
    return { state, reason: state === "no" ? preview.limit : undefined, preview };
  }
  if (!possible) return no(item.gem ? say("A gem has no prefixes or suffixes: only the gem methods apply.") : say("Unknown base type."));
  if (engine.by === "omen") {
    const usable = engine.currencies.filter((id) => omensFor(id, ctx.itemClass).some((o) => o.name === method.name));
    if (!usable.length) return no(say("This omen has no effect on this item type."));
    const idle = usable.map((id) => omenIdle(id, method.name, item));
    if (idle.every(Boolean)) return no(idle[0]!);
    const omens = withOmen(ctx.currency.omens ?? [], method.name);
    const works = omenTargets(method, ctx.data).some((m) => methodStatus(m, { ...ctx, currency: { ...ctx.currency, omens } }).state === "yes");
    return works ? { state: "yes" } : no(say("None of the methods this omen changes can be used on the item as it is now."));
  }
  if (engine.by === "guaranteed") {
    const outcome = applyCurrency(item, possible, engine.currency, "normal", { ...ctx.currency, essences: [engine.essence] });
    if (!outcome.error) return outcome.essences ? { state: "yes", outcome } : { state: "maybe", outcome };
    const fits = engine.essence.targets.some((t) => t.classes.includes(ctx.itemClass ?? "") && (!t.bases || t.bases.includes(possible.baseName)));
    const refusal = !fits && INSTILLING_EMOTIONS.includes(method.name) ? amuletRefusal(ctx) : undefined;
    if (refusal) return no(refusal, { outcome });
    if (!fits) return no(instillingStatus(ctx).state !== "no" && INSTILLING_EMOTIONS.includes(method.name) ? say("Alone, it only changes jewels. On this item, three emotions instil a passive skill: see Instilling.") : say("It has no modifier for this item type."), { outcome });
    if (!item.corrupted && !item.sanctified && !item.mirrored) {
      const needsMagic = ["lesser", "normal", "greater"].includes(engine.essence.tier);
      if (needsMagic && item.rarity !== "Magic") return no("Needs a Magic item.", { outcome });
      if (!needsMagic && item.rarity !== "Rare") return no("Needs a Rare item.", { outcome });
    }
    return no(outcome.error, { outcome });
  }
  if (engine.currency === "desecrate" && boneFor(ctx.itemClass)?.kind !== method.name.split(" ").pop()) return no(say("This bone is for another item type."));
  if (engine.currency === "reforge") {
    const slot = reforgeSlot(ctx.itemClass);
    if (!slot || !REFORGE_MATERIALS[slot][engine.grade]?.includes(method.name)) return no(say("This material is for another item type."));
  }
  const outcome = applyCurrency(item, possible, engine.currency, engine.grade, ctx.currency);
  return outcome.error ? no(outcome.error, { outcome }) : { state: "yes", outcome };
}

/** The methods an omen changes. */
export function omenTargets(omen: CraftMethod, data: ModData): CraftMethod[] {
  if (omen.engine.by !== "omen") return [];
  const { currencies } = omen.engine;
  return craftMethods(data).filter(
    (m) =>
      (m.engine.by === "currency" && currencies.includes(m.engine.currency)) ||
      // Crystallisation: Alloys, Perfect and Corrupted Essences only.
      (m.engine.by === "guaranteed" && currencies.includes(m.engine.currency) && !["lesser", "normal", "greater"].includes(m.engine.essence.tier)),
  );
}

/** Omens that change a method on this item. */
export function methodOmens(method: CraftMethod, itemClass?: string) {
  const { engine } = method;
  if (engine.by === "currency") return omensFor(engine.currency, itemClass);
  if (engine.by === "guaranteed" && !["lesser", "normal", "greater"].includes(engine.essence.tier)) return omensFor(engine.currency, itemClass);
  return [];
}

/** The side of a guaranteed modifier; "unknown" when the game data doesn't say it. */
export type ModSide = "prefix" | "suffix" | "unknown";
/** Free slots of the item on a side, when a guaranteed modifier lands: a Magic item becomes Rare
 *  first. Undefined when the item doesn't say it. */
export function freeSlots(ctx: CraftContext, side: ModSide): number | undefined {
  const { item } = ctx;
  if (side === "unknown" || ctx.blocked || ctx.unsure || !["Magic", "Rare"].includes(item.rarity)) return undefined;
  return Math.max(0, maxAffixes({ ...item, rarity: "Rare" }, side) - item.mods.filter((m) => m.kind === side).length);
}

/** What a method works on, when the data names it: read without an item too. */
export function methodTargets(method: CraftMethod): { classes: string[]; bases?: string[]; text: string; side?: ModSide }[] {
  if (method.engine.by === "guaranteed") return method.engine.essence.targets.map(({ classes, bases, text, kind }) => ({ classes, bases, text, side: kind ?? "unknown" }));
  if (method.engine.by === "currency" && method.engine.currency === "reforge") {
    const { grade } = method.engine;
    return Object.entries(REFORGE_MATERIALS).filter(([, m]) => m[grade]?.includes(method.name)).map(([slot]) => ({ classes: [], text: SLOT_NAMES[slot] }));
  }
  if (method.engine.by === "utility") {
    const augment = utilityData.augments.find((a) => a.name === method.name);
    return augment?.effects.map((e) => ({ classes: [], text: e.bonded ? `Bonded — ${e.text}` : e.text })) ?? [];
  }
  return [];
}

/** Verified Anvil recipes: all of them, or the ones using a material. */
export const anvilRecipes = (material?: string) => runeforging.recipes.filter((r) => !material || r.materials.some((m) => m.name === material));

/** What a method is found by, apart from its translated name: the same for every search. */
const searchTexts = new WeakMap<CraftMethod, { of: number; text: string }>();
function searchText(m: CraftMethod): string {
  let kept = searchTexts.get(m);
  if (kept?.of !== passiveNames) {
    const family = CRAFT_FAMILIES.find((f) => f.id === m.family)!.name;
    const passives = m.engine.by === "instilling" ? INSTIL_PASSIVES.flatMap((p) => Object.values(p.names)) : [];
    const text = [m.name, family, m.effect, ...methodTargets(m).map((t) => t.text), ...passives].join("\n").toLowerCase();
    searchTexts.set(m, (kept = { of: passiveNames, text }));
  }
  return kept.text;
}
/** Every word matched, in the name, family, effect and guaranteed modifiers. */
export function searchMethods(methods: CraftMethod[], query: string, translate: (name: string) => string = (n) => n): CraftMethod[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return methods;
  return methods.filter((m) => {
    const text = `${searchText(m)}\n${translate(m.name).toLowerCase()}`;
    return words.every((w) => text.includes(w));
  });
}

