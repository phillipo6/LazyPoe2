import type { FrenchData } from "./french";
// Works out which modifiers can still roll in an item's free affix slots,
// using the crafting rules: base tags, item level and mod groups.

import type { ParsedItem } from "./parser";

export type AffixKind = "prefix" | "suffix";

export interface ModDef {
  id: string;
  name: string;
  /** "corrupted": enchantment a Vaal Orb can add. */
  kind: AffixKind | "corrupted";
  /** Mod domain ("item", "area" for waystones, "misc" for jewels…); must match the base's. */
  domain: string;
  /** Mod family; tiers of the same family share it. */
  type: string;
  /** An item can't have two mods sharing a group. */
  groups: string[];
  level: number;
  text: string;
  /** Ordered [tag, weight]; the first tag the base has decides (weight > 0 = can roll). */
  spawn: [string, number][];
  /** Desecrated mods: the Abyssal lord it belongs to (Ulaman, Amanamu, Kurgal), if any. */
  lord?: string;
}

export interface EssenceTarget {
  /** Item classes it applies to. */
  classes: string[];
  text: string;
  /** null for special mods (passive skill, Mark of the Abyssal Lord…). */
  kind: AffixKind | null;
  type: string | null;
}

export interface EssenceDef {
  name: string;
  /** lesser/normal/greater: Magic to Rare. perfect/corrupted: replace a mod on a Rare. */
  tier: "lesser" | "normal" | "greater" | "perfect" | "corrupted";
  effect: string;
  targets: EssenceTarget[];
}

export interface BaseProps {
  armour?: number;
  evasion?: number;
  energyShield?: number;
  /** Physical damage [min, max]. */
  physical?: [number, number];
  attacksPerSecond?: number;
  /** Critical hit chance, in %. */
  critChance?: number;
}

export interface BaseDef {
  itemClass: string;
  domain: string;
  tags: string[];
  /** Level from which the base drops. */
  level: number;
  props: BaseProps;
}

export interface ModData {
  source: string;
  version: string;
  generatedAt: string;
  bases: Record<string, BaseDef>;
  mods: ModDef[];
  corruptions: ModDef[];
  /** Mods an abyssal bone (desecration) can add. */
  desecrated: ModDef[];
  /** Bloodforged mods: what a Bloodmark (Bloodvial) becomes when the item is reforged. */
  bloodforged?: ModDef[];
  essences: EssenceDef[];
  /** Omen name -> effect. */
  omens: Record<string, string>;
  /** Item name -> icon path on the official CDN (after /gen/image/). */
  icons: Record<string, string>;
  /** French texts (French game client and interface). */
  fr?: FrenchData;
  /** Real spawn weights, from poe2db (RePoE only has 0/1). */
  weights?: ModWeights;
  /** Stat key -> official trade API stat ids, for "Search on the trade site" (see trade.ts). */
  trade?: Record<string, TradeStatIds>;
  /** The trade site's exchange: item name -> exchange id (currency, essences, fragments…). */
  exchange?: Record<string, string>;
  /** The equipment bases the trade site knows (some before RePoE does). */
  tradeBases?: string[];
}

/** Trade stat ids of one stat text, without their "explicit.stat_" / "implicit.stat_" prefix. */
export interface TradeStatIds {
  /** The other explicit ids of the same text (searched together with "e"). */
  ex?: string[];
  /** Explicit, and its "(Local)" version (the item's own damage or defence). */
  e?: string;
  el?: string;
  /** Implicit, and its local version. */
  i?: string;
  il?: string;
  /** "Grants Skill: Level # X": the trade site's skill filter, whole ("skill.withering_presence"). */
  s?: string;
}

export interface ModWeights {
  source: string;
  fetchedAt: string;
  /** Mod id -> its most common weight. */
  mods: Record<string, number>;
  /** poe2db page -> weights that differ there (null: unknown). */
  pages: Record<string, Record<string, number | null>>;
  /** Base name -> its poe2db page. */
  bases: Record<string, string>;
  /** Pages with no weights of their own: their mods use their usual weight from other items. */
  estimated?: string[];
}

/** The base's chances are estimated from other item classes (poe2db has none for it). */
export function weightsEstimated(baseName: string, data: ModData): boolean {
  const page = data.weights?.bases[baseName];
  return !!page && !!data.weights?.estimated?.includes(page);
}

export interface ModTier {
  tier: number;
  name: string;
  level: number;
  text: string;
  /** Spawn weight on this base; undefined when unknown. */
  weight?: number;
}

export interface ModFamily {
  type: string;
  kind: ModDef["kind"];
  /** Tiers available at the item's level, best first. */
  tiers: ModTier[];
  /** Every tier of the family on this base, best first. */
  allTiers: ModTier[];
  /** Desecrated-only mod (Abyssal lords' and "Lightless" ones). */
  abyssal?: boolean;
  lord?: string;
}

export interface PossibleMods {
  baseName: string;
  prefixes: ModFamily[];
  suffixes: ModFamily[];
}

export function canSpawn(mod: ModDef, base: BaseDef): boolean {
  // Desecrated mods roll on equipment, jewels and waystones alike: only tags decide.
  // Bloodforged mods ("conquerors" domain) too.
  if (mod.domain !== base.domain && mod.domain !== "desecrated" && mod.domain !== "conquerors") return false;
  for (const [tag, weight] of mod.spawn) if (base.tags.includes(tag)) return weight > 0;
  return false;
}

const poolCache = new Map<string, ModDef[]>();
/** After newer mod data is loaded. */
export function clearModCaches() {
  poolCache.clear();
  desecratedCache.clear();
  bloodforgedCache.clear();
}
/** Mods that can roll on a base (cached: filtering ~2000 mods on every render adds up). */
function modPool(baseName: string, data: ModData): ModDef[] {
  let pool = poolCache.get(baseName);
  if (!pool) {
    const base = data.bases[baseName];
    pool = base ? data.mods.filter((m) => canSpawn(m, base)) : [];
    poolCache.set(baseName, pool);
  }
  return pool;
}

/** Finds the base; magic item names wrap the base name with affix names. */
export function findBaseName(item: ParsedItem, data: ModData): string | undefined {
  if (data.bases[item.baseType]) return item.baseType;
  let best: string | undefined;
  for (const name of Object.keys(data.bases)) {
    if (item.baseType.includes(name) && (!best || name.length > best.length)) best = name;
  }
  return best;
}

type WeightOf = (mod: ModDef) => number | undefined;
const noWeight: WeightOf = () => undefined;

/** Spawn weight of a mod on a base, when poe2db knows it. */
export function weightOf(baseName: string, data: ModData): WeightOf {
  const w = data.weights;
  const page = w?.bases[baseName];
  if (!w || !page) return noWeight;
  const overrides = w.pages[page] ?? {};
  return (mod) => {
    const value = mod.id in overrides ? overrides[mod.id] : w.mods[mod.id];
    return value ?? undefined;
  };
}

function familyTiers(sortedByLevelDesc: ModDef[], weight: WeightOf = noWeight): ModTier[] {
  return sortedByLevelDesc.map((d, i) => ({ tier: i + 1, name: d.name, level: d.level, text: d.text, weight: weight(d) }));
}

/** Every tier of the family of each of the item's affixes (same order as item.mods). */
export function currentModTiers(item: ParsedItem, data: ModData): (ModTier[] | undefined)[] {
  const baseName = findBaseName(item, data);
  const pool = baseName ? modPool(baseName, data) : [];
  return item.mods.map((mod) => {
    const def = pool.find((d) => d.kind === mod.kind && d.name === mod.name);
    if (!def) return undefined;
    const family = pool.filter((d) => d.kind === def.kind && d.type === def.type).sort((a, b) => b.level - a.level);
    return familyTiers(family, weightOf(baseName!, data));
  });
}

/** Bases of the same kind (item class and defence type), highest level first. */
export function baseTiers(baseName: string, data: ModData): { name: string; base: BaseDef }[] {
  const base = data.bases[baseName];
  if (!base) return [];
  const defence = (tags: string[]) => tags.find((t) => /_(armour|shield)$/.test(t) && t.includes("_"));
  const variant = (name: string) => /^(Runeforged|Runemastered) /.test(name);
  return Object.entries(data.bases)
    .filter(([, b]) => b.itemClass === base.itemClass && defence(b.tags) === defence(base.tags))
    .filter(([name]) => variant(name) === variant(baseName))
    // Skip special bases without stats (e.g. unique-only ones) when this base has some.
    .filter(([, b]) => Object.keys(b.props).length > 0 || Object.keys(base.props).length === 0)
    .map(([name, b]) => ({ name, base: b }))
    .sort((a, b) => b.base.level - a.base.level);
}

export function possibleMods(item: ParsedItem, data: ModData): PossibleMods | undefined {
  const baseName = findBaseName(item, data);
  if (!baseName) return undefined;
  return familiesFrom(item, baseName, modPool(baseName, data), takenGroups(item, modPool(baseName, data)), data);
}

const desecratedCache = new Map<string, ModDef[]>();
/**
 * Mods an abyssal bone can add to this item: the regular ones plus the desecrated-only ones
 * (Abyssal lords', "Lightless"), with the same rules (free groups, item level).
 */
export function desecratedMods(item: ParsedItem, data: ModData): PossibleMods | undefined {
  const baseName = findBaseName(item, data);
  const base = baseName ? data.bases[baseName] : undefined;
  if (!baseName || !base) return undefined;
  let pool = desecratedCache.get(baseName);
  if (!pool) {
    pool = [...modPool(baseName, data), ...data.desecrated.filter((m) => canSpawn(m, base))];
    desecratedCache.set(baseName, pool);
  }
  return familiesFrom(item, baseName, pool, takenGroups(item, modPool(baseName, data)), data);
}

const bloodforgedCache = new Map<string, ModDef[]>();
/** Bloodforged mods a Bloodmark can turn into on this item (reforging). */
export function bloodforgedMods(item: ParsedItem, data: ModData): PossibleMods | undefined {
  const baseName = findBaseName(item, data);
  const base = baseName ? data.bases[baseName] : undefined;
  if (!baseName || !base) return undefined;
  let pool = bloodforgedCache.get(baseName);
  if (!pool) {
    pool = (data.bloodforged ?? []).filter((m) => canSpawn(m, base));
    bloodforgedCache.set(baseName, pool);
  }
  return familiesFrom(item, baseName, pool, takenGroups(item, modPool(baseName, data)), data);
}

/** Groups already taken by the item's existing affixes. */
function takenGroups(item: ParsedItem, pool: ModDef[]): Set<string> {
  const taken = new Set<string>();
  for (const mod of item.mods) {
    if (mod.kind !== "prefix" && mod.kind !== "suffix") continue;
    for (const def of pool) {
      if (def.kind === mod.kind && def.name === mod.name) def.groups.forEach((g) => taken.add(g));
    }
  }
  return taken;
}

function familiesFrom(
  item: ParsedItem,
  baseName: string,
  pool: ModDef[],
  takenGroups: Set<string>,
  data: ModData,
): PossibleMods {
  const itemLevel = item.itemLevel ?? 100;
  const families = new Map<string, ModDef[]>();
  for (const def of pool) {
    const key = `${def.kind}:${def.type}`;
    families.set(key, [...(families.get(key) ?? []), def]);
  }

  const result: PossibleMods = { baseName, prefixes: [], suffixes: [] };
  const weight = weightOf(baseName, data);
  for (const defs of families.values()) {
    const sorted = [...defs].sort((a, b) => b.level - a.level);
    if (sorted.some((d) => d.groups.some((g) => takenGroups.has(g)))) continue;
    const allTiers = familyTiers(sorted, weight);
    // Desecration-only modifiers ignore the item level: the Well of Souls offered Kurgal's
    // level 65 Cost Efficiency on an ilvl 61 dagger (December 2026).
    const tiers = sorted[0].domain === "desecrated" ? allTiers : allTiers.filter((t) => t.level <= itemLevel);
    if (tiers.length === 0) continue;
    const family: ModFamily = { type: sorted[0].type, kind: sorted[0].kind, tiers, allTiers };
    if (sorted[0].domain === "desecrated") family.abyssal = true;
    if (sorted[0].lord) family.lord = sorted[0].lord;
    (family.kind === "prefix" ? result.prefixes : result.suffixes).push(family);
  }

  const byText = (a: ModFamily, b: ModFamily) => a.tiers[0].text.localeCompare(b.tiers[0].text);
  result.prefixes.sort(byText);
  result.suffixes.sort(byText);
  return result;
}

/** Corruption enchantments a Vaal Orb can add to this base, sorted by text. */
export function corruptionFamilies(baseName: string, data: ModData): ModFamily[] {
  const base = data.bases[baseName];
  if (!base) return [];
  const families = new Map<string, ModDef[]>();
  for (const def of data.corruptions.filter((m) => canSpawn(m, base))) {
    families.set(def.type, [...(families.get(def.type) ?? []), def]);
  }
  return [...families.values()]
    .map((defs) => {
      const tiers = familyTiers([...defs].sort((a, b) => b.level - a.level));
      return { type: defs[0].type, kind: defs[0].kind, tiers, allTiers: tiers };
    })
    .sort((a, b) => a.tiers[0].text.localeCompare(b.tiers[0].text));
}
