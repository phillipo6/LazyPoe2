import { modData } from "../mod-data";
import { canBeRare, isDesecrated, maxAffixes, type ParsedItem } from "./parser";
import type { AffixKind, EssenceDef, ModFamily, ModTier, PossibleMods } from "./possible-mods";

/** Currency icons from the official CDN (as listed by the public trade API's static data). */
const CDN = "https://web.poecdn.com/gen/image/";
const ICONS = new Proxy({} as Record<string, string>, { get: (_, name: string) => modData.icons[name] });
/** Icon of an essence, omen or abyssal bone, by name (built from the trade API's static data). */
export const iconByName = (name: string, fallback = "Omen of Sinistral Exaltation") =>
  CDN + (ICONS[name] ?? ICONS[fallback] ?? "");

export type CurrencyId =
  | "transmute"
  | "aug"
  | "regal"
  | "alch"
  | "exalted"
  | "chaos"
  | "divine"
  | "annul"
  | "fracture"
  | "vaal"
  | "chance"
  | "essence"
  | "desecrate"
  | "reforge";
export type Grade = "normal" | "greater" | "perfect" | "gnawed" | "preserved" | "ancient" | "upgrading" | "bloodmark";

/** Currencies ticked by default until the user picks their own in the options: the basic orbs that only add, no Chaos Orb (same list as settings.rs). */
export const BASIC_CURRENCIES: CurrencyId[] = ["transmute", "aug", "regal", "alch", "exalted"];

export interface GradeDef {
  id: Grade;
  label: string;
  /** Only modifiers of this level or more. */
  minLevel?: number;
  /** Only on items of this level or less. */
  maxItemLevel?: number;
  /** Tooltip, when the levels above don't say it all. */
  tip?: string;
}

export interface CurrencyDef {
  id: CurrencyId;
  name: string;
  effect: string;
  icon: string;
  /** Versions of the currency (Normal/Greater/Perfect, Gnawed/Preserved/Ancient…). */
  grades?: GradeDef[];
  /** Version picked by default (the first one otherwise). */
  defaultGrade?: Grade;
}

/** Normal, Greater and Perfect versions, with the minimum modifier level of the last two. */
const tiered = (greater: number, perfect: number): GradeDef[] => [
  { id: "normal", label: "Normal" },
  { id: "greater", label: "Greater", minLevel: greater },
  { id: "perfect", label: "Perfect", minLevel: perfect },
];

export const CURRENCIES: CurrencyDef[] = [
  {
    id: "transmute",
    name: "Orb of Transmutation",
    effect: "Upgrades a Normal item to a Magic item with 1 modifier",
    icon: CDN + "WzI1LDE0LHsiZiI6IjJESXRlbXMvQ3VycmVuY3kvQ3VycmVuY3lVcGdyYWRlVG9NYWdpYyIsInNjYWxlIjoxLCJyZWFsbSI6InBvZTIifV0/2f8e1ff9f8/CurrencyUpgradeToMagic.png",
    grades: tiered(44, 70),
  },
  {
    id: "aug",
    name: "Orb of Augmentation",
    effect: "Augments a Magic item with a new random modifier",
    icon: CDN + "WzI1LDE0LHsiZiI6IjJESXRlbXMvQ3VycmVuY3kvQ3VycmVuY3lBZGRNb2RUb01hZ2ljIiwic2NhbGUiOjEsInJlYWxtIjoicG9lMiJ9XQ/c8ad0ddc84/CurrencyAddModToMagic.png",
    grades: tiered(44, 70),
  },
  {
    id: "regal",
    name: "Regal Orb",
    effect: "Upgrades a Magic item to a Rare item, adding 1 modifier",
    icon: CDN + "WzI1LDE0LHsiZiI6IjJESXRlbXMvQ3VycmVuY3kvQ3VycmVuY3lVcGdyYWRlTWFnaWNUb1JhcmUiLCJzY2FsZSI6MSwicmVhbG0iOiJwb2UyIn1d/e8fb148e80/CurrencyUpgradeMagicToRare.png",
    grades: tiered(35, 50),
  },
  {
    id: "alch",
    name: "Orb of Alchemy",
    effect: "Upgrades a Normal item to a Rare item with 4 modifiers",
    icon: CDN + "WzI1LDE0LHsiZiI6IjJESXRlbXMvQ3VycmVuY3kvQ3VycmVuY3lVcGdyYWRlVG9SYXJlIiwic2NhbGUiOjEsInJlYWxtIjoicG9lMiJ9XQ/9b80b44821/CurrencyUpgradeToRare.png",
  },
  {
    id: "exalted",
    name: "Exalted Orb",
    effect: "Augments a Rare item with a new random modifier",
    icon: CDN + "WzI1LDE0LHsiZiI6IjJESXRlbXMvQ3VycmVuY3kvQ3VycmVuY3lBZGRNb2RUb1JhcmUiLCJzY2FsZSI6MSwicmVhbG0iOiJwb2UyIn1d/ad7c366789/CurrencyAddModToRare.png",
    grades: tiered(35, 50),
  },
  {
    id: "chaos",
    name: "Chaos Orb",
    effect: "Removes a random modifier and augments a Rare item with a new random modifier",
    icon: CDN + "WzI1LDE0LHsiZiI6IjJESXRlbXMvQ3VycmVuY3kvQ3VycmVuY3lSZXJvbGxSYXJlIiwic2NhbGUiOjEsInJlYWxtIjoicG9lMiJ9XQ/c0ca392a78/CurrencyRerollRare.png",
    grades: tiered(35, 50),
  },
  {
    id: "divine",
    name: "Divine Orb",
    effect: "Randomises the numeric values of modifiers on an item",
    icon: CDN + "WzI1LDE0LHsiZiI6IjJESXRlbXMvQ3VycmVuY3kvQ3VycmVuY3lNb2RWYWx1ZXMiLCJzY2FsZSI6MSwicmVhbG0iOiJwb2UyIn1d/2986e220b3/CurrencyModValues.png",
  },
  {
    id: "annul",
    name: "Orb of Annulment",
    effect: "Removes a random modifier from an item",
    icon: CDN + "WzI1LDE0LHsiZiI6IjJESXRlbXMvQ3VycmVuY3kvQW5udWxsT3JiIiwic2NhbGUiOjEsInJlYWxtIjoicG9lMiJ9XQ/2daba8ccca/AnnullOrb.png",
  },
  {
    id: "fracture",
    name: "Fracturing Orb",
    effect: "Fractures a random modifier on a Rare item with at least 4 modifiers, locking it in place",
    icon: CDN + "WzI1LDE0LHsiZiI6IjJESXRlbXMvQ3VycmVuY3kvRnJhY3R1cmluZ09yYiIsInNjYWxlIjoxLCJyZWFsbSI6InBvZTIifV0/8b85ed1dc2/FracturingOrb.png",
  },
  {
    id: "vaal",
    name: "Vaal Orb",
    effect: "Modifies an item unpredictably and Corrupts it",
    icon: CDN + "WzI1LDE0LHsiZiI6IjJESXRlbXMvQ3VycmVuY3kvQ3VycmVuY3lWYWFsIiwic2NhbGUiOjEsInJlYWxtIjoicG9lMiJ9XQ/72bc84396c/CurrencyVaal.png",
  },
  {
    id: "chance",
    name: "Orb of Chance",
    effect: "Unpredictably either upgrades a Normal item to Unique rarity or destroys it",
    icon: CDN + "WzI1LDE0LHsiZiI6IjJESXRlbXMvQ3VycmVuY3kvQ3VycmVuY3lVcGdyYWRlVG9VbmlxdWUiLCJzY2FsZSI6MSwicmVhbG0iOiJwb2UyIn1d/93c6cc8d5b/CurrencyUpgradeToUnique.png",
  },
  {
    id: "essence",
    name: "Essences",
    effect: "Magic to Rare with a guaranteed modifier, or Perfect/Corrupted: replace a modifier on a Rare",
    icon: iconByName("Essence of Flames"),
  },
  {
    id: "desecrate",
    name: "Abyssal bones (Desecration)",
    effect: "Adds an Unrevealed Desecrated modifier to a Rare item, revealed at the Well of Souls",
    icon: iconByName("Preserved Jawbone"),
    grades: [
      { id: "gnawed", label: "Gnawed", maxItemLevel: 64 },
      { id: "preserved", label: "Preserved" },
      { id: "ancient", label: "Ancient", minLevel: 40 },
    ],
    defaultGrade: "preserved",
  },
  {
    id: "reforge",
    name: "Reforging (Forgemarks, Bloodvials)",
    effect: "Marks modifiers of your choice: the Reforging Bench turns the marks into new Fractured modifiers",
    icon: iconByName("Crimson Iron"),
    grades: [
      { id: "normal", label: "Forgemark" },
      { id: "greater", label: "Greater", minLevel: 35 },
      { id: "perfect", label: "Perfect", minLevel: 50 },
      { id: "upgrading", label: "Upgrading", maxItemLevel: 35, tip: "Upgrades the marked modifier by one tier instead of replacing it" },
      { id: "bloodmark", label: "Bloodmark", tip: "Replaces a suffix with an exclusive Bloodforged modifier (one per item)" },
    ],
  },
];

// --- Reforging (Conquerors of Wraeclast) ------------------------------------------------------
// From the items' own texts: each material marks a modifier of your choice on one kind of item.
// Forgemarks become random Fractured modifiers of the item's usual pool (Greater: level 35+,
// Perfect: level 50+), Upgrading Forgemarks raise the marked modifier's tier by one (items of
// level 35 or less), Bloodmarks replace a suffix with an exclusive Bloodforged modifier (one per
// item). An item with a Fractured modifier can't be marked.

type ReforgeSlot = "weapon" | "armour" | "belt" | "amulet" | "ring" | "jewel";
const ARMOUR_CLASSES = ["Body Armour", "Helmet", "Gloves", "Boots", "TowerShield", "Targe", "CrestShield", "Buckler", "Focus"];
const NOT_WEAPONS = ["Amulet", "Ring", "Belt", "Jewel", "Map", "LifeFlask", "ManaFlask", "UtilityFlask", "TowerAugmentation", ...ARMOUR_CLASSES];

function reforgeSlot(itemClass: string | undefined): ReforgeSlot | undefined {
  if (!itemClass) return undefined;
  if (ARMOUR_CLASSES.includes(itemClass)) return "armour";
  if (itemClass === "Belt") return "belt";
  if (itemClass === "Amulet") return "amulet";
  if (itemClass === "Ring") return "ring";
  if (itemClass === "Jewel") return "jewel";
  if (NOT_WEAPONS.includes(itemClass)) return undefined;
  return "weapon"; // weapons and quivers
}

// The upgrading materials were renamed by patch 1.0.0c (Crimson Copper, Leather and Silver before).
const IRON = { normal: ["Crimson Iron"], greater: ["Sanguine Iron"], perfect: ["Sovereign Iron"], upgrading: ["Sanguar Resin"] };
const HIDE = { normal: ["Scarlet Hide"], greater: ["Incurable Hide"], perfect: ["Undying Hide"], upgrading: ["Sanguar Thread"] };
const GOLD = { normal: ["Vermilion Gold"], greater: ["Auric Gold"], perfect: ["Eternal Gold"], upgrading: ["Sanguar Oil"] };
/** Materials for each kind of item, by grade. */
const REFORGE_MATERIALS: Record<ReforgeSlot, Partial<Record<Grade, string[]>>> = {
  weapon: { ...IRON, bloodmark: ["Bloodvial of Komaki"] },
  armour: { ...HIDE, bloodmark: ["Bloodvial of Eldra"] },
  belt: { ...HIDE, bloodmark: ["Bloodvial of Sevira"] },
  amulet: { ...GOLD, bloodmark: ["Bloodvial of Rithva", "Bloodvial of Sevira"] },
  ring: { ...GOLD, bloodmark: ["Bloodvial of Rithva"] },
  jewel: { normal: ["Raw Bloodstone"] },
};

/** Icon of the item's first reforging material (the bar shows it for the Reforging entry). */
export function reforgeIcon(itemClass: string | undefined): string | undefined {
  const slot = reforgeSlot(itemClass);
  const name = slot ? REFORGE_MATERIALS[slot].normal?.[0] : undefined;
  return name ? iconByName(name, "Crimson Iron") : undefined;
}

/** The grades of a currency that exist for this item (Reforging: only this item's materials). */
export function gradesFor(currency: CurrencyDef, itemClass: string | undefined): GradeDef[] | undefined {
  if (currency.id !== "reforge") return currency.grades;
  const slot = reforgeSlot(itemClass);
  return currency.grades?.filter((g) => slot && REFORGE_MATERIALS[slot][g.id]);
}

// --- Omens: change what the next currency of a kind does --------------------------------------

/** Omens that change a crafting currency, by currency (names without "Omen of "). */
const OMENS_BY_CURRENCY: Partial<Record<CurrencyId, string[]>> = {
  exalted: ["Sinistral Exaltation", "Dextral Exaltation", "Greater Exaltation", "Homogenising Exaltation", "Catalysing Exaltation"],
  regal: ["Sinistral Coronation", "Dextral Coronation", "Homogenising Coronation"],
  alch: ["Sinistral Alchemy", "Dextral Alchemy"],
  chaos: ["Sinistral Erasure", "Dextral Erasure", "Whittling"],
  annul: ["Sinistral Annulment", "Dextral Annulment", "Greater Annulment", "Light"],
  essence: ["Sinistral Crystallisation", "Dextral Crystallisation"],
  desecrate: ["Sinistral Necromancy", "Dextral Necromancy", "the Sovereign", "the Liege", "the Blackblooded", "Abyssal Echoes", "Putrefaction"],
  divine: ["Sanctification", "the Blessed"],
  vaal: ["Corruption"],
  chance: ["Chance", "the Ancients"],
};

export interface OmenDef {
  name: string;
  /** What it does, from the game's item description. */
  effect: string;
  icon: string;
}

/** Omens that apply to a currency. */
export function omensFor(id: CurrencyId, itemClass?: string): OmenDef[] {
  const omens = modData.omens;
  return (OMENS_BY_CURRENCY[id] ?? [])
    .map((short) => `Omen of ${short}`)
    .filter((name) => omens[name] && omenFits(id, name, itemClass))
    .map((name) => ({
      name,
      effect: omens[name].replace(/^While this item is active in your inventory,? ?/, ""),
      icon: iconByName(name),
    }));
}

/** False when a known rule keeps the omen from working on this item (it is then not offered). */
function omenFits(id: CurrencyId, name: string, itemClass: string | undefined): boolean {
  if (id !== "desecrate" || !itemClass || !LORD_OMENS[name]) return true;
  const kind = boneFor(itemClass)?.kind;
  return kind === "Jawbone" || kind === "Collarbone"; // the lords' omens: weapons and jewellery only
}

/** Desecration omens that guarantee a mod of an Abyssal lord. */
const LORD_OMENS: Record<string, string> = {
  "Omen of the Sovereign": "Ulaman",
  "Omen of the Liege": "Amanamu",
  "Omen of the Blackblooded": "Kurgal",
};

/**
 * Currencies left out of the app. Orb of Chance: the app can't say which uniques it can give
 * (drop-restricted ones can't be chanced, and no data source says which those are).
 */
export const DISABLED_CURRENCIES: CurrencyId[] = ["chance"];
/** The currencies shown in the overlay's bar and the settings. */
export const AVAILABLE_CURRENCIES = CURRENCIES.filter((c) => !DISABLED_CURRENCIES.includes(c.id));

export const currencyById = (id: CurrencyId) => CURRENCIES.find((c) => c.id === id)!;

export interface CurrencyOutcome {
  /** Why the currency can't be used on this item. */
  error?: string;
  /** Families the currency can add; null when it can't add a mod of that kind. */
  prefixes: ModFamily[] | null;
  suffixes: ModFamily[] | null;
  /** Minimum modifier level applied (0 for the normal version). */
  minLevel: number;
  note?: string;
  /** What happens to the item, for currencies that don't add an affix. */
  info?: string;
  /** Vaal Orb: corruption enchantments it can add. */
  enchants?: ModFamily[];
  /** Essences usable on this item, with the modifier each guarantees. */
  essences?: EssenceOption[];
  /** Abyssal bone to use on this item (desecration). */
  bone?: { name: string; icon: string };
  /** Reforging: the material(s) to use on this item. */
  materials?: { name: string; icon: string }[];
  /** It removes or replaces existing modifiers to add its own (Chaos Orb…): shown in red. */
  destructive?: boolean;
  /** Indexes (in item.mods) of the modifiers it may remove, struck through in red. */
  removable?: number[];
  /** What it removes, and whether at random: shown in red. */
  removal?: string;
  /** When it removes at random: the chance (0 to 1) of each removable modifier to go. */
  removeChance?: number;
  /** Fracturing Orb: indexes (in item.mods) of the modifiers it may fracture, and the chance of each. */
  fracturable?: number[];
  fractureChance?: number;
}

export interface EssenceOption {
  name: string;
  icon: string;
  tier: EssenceDef["tier"];
  text: string;
  kind: AffixKind | null;
}

/** What else applyCurrency needs for some currencies. */
export interface CurrencyContext {
  /** Vaal Orb: the base's corruption enchantments. */
  corruptions?: ModFamily[];
  /** Active omens (full names). */
  omens?: string[];
  /** Orb of Alchemy on a Magic item: what can roll once its current mods are gone. */
  fresh?: PossibleMods;
  /** Desecration: desecrated mods that can roll on the item. */
  desecrated?: PossibleMods;
  /** Reforging: Bloodforged mods a Bloodmark can become on the item. */
  bloodforged?: PossibleMods;
  /** Essences: every essence, and the item's class. */
  essences?: EssenceDef[];
  itemClass?: string;
  /** Level of each of the item's modifiers (same order as item.mods), when known: Omen of Whittling. */
  modLevels?: (number | undefined)[];
}

const MAGIC_ESSENCE_TIERS: EssenceDef["tier"][] = ["lesser", "normal", "greater"];

/** Abyssal bone for an item class: Jawbone (weapons, quivers), Rib (armour), Collarbone (jewellery)… */
function boneFor(itemClass: string | undefined): { kind: string; grades: Grade[] } | undefined {
  if (!itemClass) return undefined;
  const all: Grade[] = ["gnawed", "preserved", "ancient"];
  if (["Amulet", "Ring", "Belt"].includes(itemClass)) return { kind: "Collarbone", grades: all };
  if (["Body Armour", "Helmet", "Gloves", "Boots", "TowerShield", "Targe", "CrestShield", "Buckler", "Focus"].includes(itemClass))
    return { kind: "Rib", grades: all };
  if (itemClass === "Jewel") return { kind: "Cranium", grades: ["preserved"] };
  if (itemClass === "Map") return { kind: "Vertebrae", grades: ["preserved"] };
  if (["LifeFlask", "ManaFlask", "UtilityFlask", "TowerAugmentation"].includes(itemClass)) return undefined;
  return { kind: "Jawbone", grades: all };
}

export const defaultGrade = (currency: CurrencyDef): Grade =>
  currency.defaultGrade ?? currency.grades?.[0].id ?? "normal";
const gradeDef = (currency: CurrencyDef, grade: Grade) => currency.grades?.find((g) => g.id === grade);

export function minModLevel(currency: CurrencyDef, grade: Grade): number {
  return gradeDef(currency, grade)?.minLevel ?? 0;
}

/** Keeps the tiers a currency of this grade can roll; drops families left without any. */
function filterByLevel(families: ModFamily[], minLevel: number): ModFamily[] {
  if (minLevel === 0) return families;
  return families
    .map((f) => ({ ...f, tiers: f.tiers.filter((t) => t.level >= minLevel) }))
    .filter((f) => f.tiers.length > 0);
}

/** What a currency can add to this item. */
export function applyCurrency(
  item: ParsedItem,
  possible: PossibleMods,
  id: CurrencyId,
  grade: Grade,
  ctx: CurrencyContext = {},
): CurrencyOutcome {
  const currency = currencyById(id);
  const omen = (short: string) => ctx.omens?.includes(`Omen of ${short}`) ?? false;
  const omenNotes: string[] = [];
  const minLevel = minModLevel(currency, grade);
  const fail = (error: string): CurrencyOutcome => ({ error, prefixes: null, suffixes: null, minLevel });
  if (item.corrupted) return fail("Corrupted items can't be modified.");
  if (item.sanctified) return fail("Sanctified items can't be modified.");
  if (item.mirrored) return fail("Mirrored items can't be modified.");

  const used = (kind: "prefix" | "suffix") => item.mods.filter((m) => m.kind === kind).length;
  const affixes = item.mods.filter((m) => m.kind === "prefix" || m.kind === "suffix");
  const fractured = affixes.filter((m) => m.qualifier?.includes("Fractured"));
  const chance = (n: number) => `${Math.round(1000 / n) / 10}%`;
  /** Affixes (indexes in item.mods) that can be removed: fractured ones never are. */
  const removableAffixes = (keep: (m: ParsedItem["mods"][number]) => boolean = () => true) =>
    item.mods.flatMap((m, i) =>
      (m.kind === "prefix" || m.kind === "suffix") && !m.qualifier?.includes("Fractured") && keep(m) ? [i] : [],
    );
  const sideWords = (side?: "prefix" | "suffix") => (side ? `${side} modifiers` : "modifiers");
  /** One (or two) of these modifiers removed at random. */
  const randomRemoval = (mods: number[], what: string, two = false) => ({
    removable: mods,
    removeChance: Math.min(1, (two ? 2 : 1) / mods.length),
    removal: two
      ? `Removes two of your ${mods.length} ${what} at random.`
      : `Removes one of your ${mods.length} ${what} at random (${chance(mods.length)} each).`,
  });
  /**
   * Omen of Whittling: the lowest level modifier is the one removed. Modifiers of unknown level
   * stay candidates; a tie is broken at random.
   */
  const whittled = (mods: number[]) => {
    const levels = mods.map((i) => ctx.modLevels?.[i]);
    const known = levels.filter((l): l is number => l !== undefined);
    if (!known.length) return { removable: mods, removal: "Removes the lowest level modifier (Omen of Whittling): levels unknown here." };
    const lowest = Math.min(...known);
    const picked = mods.filter((_, k) => levels[k] === undefined || levels[k] === lowest);
    return {
      removable: picked,
      removeChance: 1 / picked.length,
      removal:
        picked.length === 1
          ? `Removes your lowest level modifier (level ${lowest}, Omen of Whittling).`
          : `Removes your lowest level modifier (Omen of Whittling): one of these ${picked.length} at random (${chance(picked.length)} each).`,
    };
  };
  const only = (info: string, extra: Partial<CurrencyOutcome> = {}): CurrencyOutcome => ({
    prefixes: null,
    suffixes: null,
    minLevel,
    info,
    ...extra,
  });
  const rareMax = maxAffixes({ ...item, rarity: "Rare" });
  const NOT_RARE = "Flasks, charms and tablets can't be made Rare.";
  /** Pool the new modifiers come from. */
  let pool = possible;
  let canPrefix: boolean;
  let canSuffix: boolean;
  let note: string | undefined;
  let destructive = false;
  let removal: Pick<CurrencyOutcome, "removable" | "removal" | "removeChance"> = {};

  switch (id) {
    case "divine":
      if (item.rarity === "Normal" || item.mods.length === 0) return fail("No modifier to reroll.");
      if (omen("the Blessed")) return only("Rerolls only the values of the implicit modifiers.");
      if (omen("Sanctification") && item.rarity === "Rare")
        return only("Sanctifies the item: its modifier values are rerolled and then can't be changed again.");
      return only("Rerolls the value of every modifier within its tier range (the range in brackets). Tiers don't change.");
    case "annul": {
      if (item.rarity !== "Magic" && item.rarity !== "Rare") return fail("Needs a Magic or Rare item.");
      const none = { prefixes: null, suffixes: null, minLevel };
      if (omen("Light")) {
        const desecrated = removableAffixes(isDesecrated);
        if (desecrated.length === 0) return fail("No Desecrated modifier to remove.");
        return { ...none, ...randomRemoval(desecrated, "Desecrated modifiers") };
      }
      const side = omen("Sinistral Annulment") ? "prefix" : omen("Dextral Annulment") ? "suffix" : undefined;
      const mods = removableAffixes((m) => !side || m.kind === side);
      if (mods.length === 0) return fail(side ? `No ${side} modifier to remove.` : "No modifier to remove.");
      return { ...none, ...randomRemoval(mods, sideWords(side), omen("Greater Annulment")) };
    }
    case "fracture":
      if (item.rarity !== "Rare") return fail("Needs a Rare item.");
      if (fractured.length > 0) return fail("Already fractured.");
      {
        // Desecrated modifiers can't be fractured.
        const mods = removableAffixes((m) => !isDesecrated(m));
        const fracturable = mods.length;
        if (fracturable < 4)
          return fail(`Needs at least 4 modifiers that can be fractured (this item has ${fracturable}; Desecrated ones don't count).`);
        return only(`Fractures one of your ${fracturable} modifiers at random (${chance(fracturable)} each).`, {
          fracturable: mods,
          fractureChance: 1 / fracturable,
        });
      }
    case "vaal":
      return only(
        omen("Corruption")
          ? "Corrupts the item and always changes it (Omen of Corruption), then it can't be modified again."
          : "Corrupts the item: unpredictable, it may change it for better or worse, then it can't be modified again.",
        { enchants: ctx.corruptions ?? [] },
      );
    case "chance":
      if (item.rarity !== "Normal") return fail("Needs a Normal item.");
      if (omen("the Ancients")) return only("Turns the item into a random Unique of the same item class.");
      return only(
        omen("Chance") ? "Turns the item into a Unique of this base; the item is not destroyed." : "Turns the item into a Unique of this base, or destroys it.",
      );
    case "essence": {
      if (item.rarity !== "Magic" && item.rarity !== "Rare") return fail("Needs a Magic or Rare item.");
      // Lesser to Greater essences turn the Magic item Rare.
      if (!canBeRare(item)) return fail(NOT_RARE);
      const magic = item.rarity === "Magic";
      const essences: EssenceOption[] = [];
      for (const e of ctx.essences ?? []) {
        if (MAGIC_ESSENCE_TIERS.includes(e.tier) !== magic) continue;
        for (const t of e.targets) {
          if (ctx.itemClass && t.classes.includes(ctx.itemClass))
            essences.push({ name: e.name, icon: iconByName(e.name), tier: e.tier, text: t.text, kind: t.kind });
        }
      }
      if (essences.length === 0) return fail(`No ${magic ? "" : "Perfect or Corrupted "}essence applies to this item.`);
      if (magic) return only("Turns the item Rare and adds the guaranteed modifier.", { essences });
      const side = omen("Sinistral Crystallisation") ? "prefix" : omen("Dextral Crystallisation") ? "suffix" : undefined;
      const mods = removableAffixes((m) => !side || m.kind === side);
      if (mods.length === 0) return fail(side ? `No ${side} modifier to remove.` : "No modifier to remove.");
      return only("Then adds the guaranteed modifier.", { essences, destructive: true, ...randomRemoval(mods, sideWords(side)) });
    }
    case "desecrate": {
      if (item.rarity !== "Rare") return fail("Needs a Rare item.");
      const bone = boneFor(ctx.itemClass);
      const pool = ctx.desecrated;
      // Not revealed yet: what the Well of Souls can offer for it, in its own slot.
      const hidden = item.mods.find((m) => isDesecrated(m) && m.lines.some((l) => /Unrevealed|non révél|^Desecrated (Prefix|Suffix)$/i.test(l)));
      if (hidden && pool) {
        const prefix = hidden.kind ? hidden.kind === "prefix" : hidden.lines.some((l) => /prefix|préfixe/i.test(l));
        return {
          prefixes: prefix ? pool.prefixes : null,
          suffixes: prefix ? null : pool.suffixes,
          minLevel: 0,
          note: prefix
            ? "Your Unrevealed Desecrated prefix becomes one of these at the Well of Souls: you pick one of the options offered."
            : "Your Unrevealed Desecrated suffix becomes one of these at the Well of Souls: you pick one of the options offered.",
        };
      }
      if (item.mods.some(isDesecrated)) return fail("Items with a Desecrated modifier can't be desecrated again.");
      if (!bone || !pool || pool.prefixes.length + pool.suffixes.length === 0) return fail("This item can't be desecrated.");
      if (!bone.grades.includes(grade)) return fail(`Only the Preserved ${bone.kind} exists for this item.`);
      const maxLevel = gradeDef(currency, grade)?.maxItemLevel;
      if (maxLevel && (item.itemLevel ?? 0) > maxLevel) return fail(`Only on items of level ${maxLevel} or less.`);
      const lord = Object.entries(LORD_OMENS).find(([name]) => ctx.omens?.includes(name))?.[1];
      if (lord && bone.kind !== "Jawbone" && bone.kind !== "Collarbone")
        return fail(`The ${lord} omen only works on weapons and jewellery.`);
      const prefixOnly = omen("Sinistral Necromancy");
      const suffixOnly = omen("Dextral Necromancy");
      const full = affixes.length >= rareMax * 2;
      const keep = (list: ModFamily[]) => filterByLevel(list, minLevel).filter((f) => !lord || f.lord === lord);
      const prefixes = !suffixOnly && (used("prefix") < rareMax || full) ? keep(pool.prefixes) : null;
      const suffixes = !prefixOnly && (used("suffix") < rareMax || full) ? keep(pool.suffixes) : null;
      if (!prefixes?.length && !suffixes?.length) return fail("No desecrated modifier fits these options.");
      const name = `${gradeDef(currency, grade)?.label ?? ""} ${bone.kind}`.trim();
      const notes = [
        "Revealed at the Well of Souls: you pick one of the options offered (regular or Abyssal modifiers, marked ◆).",
        omen("Abyssal Echoes") ? "Omen of Abyssal Echoes: you can reroll the options once." : "",
        lord ? `Guaranteed ${lord} modifier (weapons and jewellery).` : "",
      ].filter(Boolean);
      const removal = omen("Putrefaction")
        ? {
            removable: removableAffixes(),
            removal: "Omen of Putrefaction: replaces every modifier with up to 6 Unrevealed ones and corrupts the item.",
          }
        : full
          ? (() => {
              const mods = removableAffixes();
              return {
                removable: mods,
                removeChance: 1 / mods.length,
                removal: `The item is full: removes one of your ${mods.length} modifiers at random first (${chance(mods.length)} each).`,
              };
            })()
          : {};
      return {
        prefixes,
        suffixes,
        minLevel,
        note: notes.join(" "),
        bone: { name, icon: iconByName(name) },
        destructive: full || omen("Putrefaction"),
        ...removal,
      };
    }
    case "reforge": {
      const slot = reforgeSlot(ctx.itemClass);
      const names = slot ? REFORGE_MATERIALS[slot][grade] : undefined;
      if (!slot) return fail("Reforging materials can't be used on this item.");
      if (!names) return fail("No such material for this item.");
      const materials = names.map((name) => ({ name, icon: iconByName(name, "Crimson Iron") }));
      const failWith = (error: string): CurrencyOutcome => ({ ...fail(error), materials });
      if (item.rarity !== "Magic" && item.rarity !== "Rare") return failWith("Needs a Magic or Rare item.");
      if (fractured.length > 0) return failWith("Items with a Fractured modifier can't be marked.");
      const maxLevel = gradeDef(currency, grade)?.maxItemLevel;
      if (maxLevel && (item.itemLevel ?? 0) > maxLevel) return failWith(`Only on items of level ${maxLevel} or less.`);
      const reforgeNote = "Reforge the item at the Reforging Bench to reveal the marks.";

      if (grade === "upgrading") {
        if (removableAffixes().length === 0) return failWith("No modifier to mark.");
        return only("Mark a modifier of your choice: reforging upgrades it by one tier instead of replacing it.", {
          materials,
          note: reforgeNote,
        });
      }
      if (grade === "bloodmark") {
        const marked = removableAffixes((m) => m.kind === "suffix");
        if (marked.length === 0) return failWith("No suffix to mark.");
        const suffixes = ctx.bloodforged?.suffixes ?? [];
        if (suffixes.length === 0)
          return failWith(
            (item.itemLevel ?? 0) < 65 ? "Bloodforged modifiers need an item of level 65 or more." : "No Bloodforged modifier can roll on this item.",
          );
        const notes = ["Only one Bloodmark per item. Reforging turns it into one of these Bloodforged modifiers, Fractured.", reforgeNote];
        if (slot === "amulet")
          notes.push("Both Bloodvials work on amulets: whether each has its own list isn't confirmed, so this is every Bloodforged modifier for amulets.");
        return {
          prefixes: null,
          suffixes,
          minLevel,
          materials,
          destructive: true,
          removable: marked,
          removal: "Replaces a suffix of your choice with a Bloodmark.",
          note: notes.join(" "),
        };
      }
      const marked = removableAffixes();
      if (marked.length === 0) return failWith("No modifier to mark.");
      const markedKind = (kind: "prefix" | "suffix") => marked.some((i) => item.mods[i].kind === kind);
      const prefixes = markedKind("prefix") ? filterByLevel(possible.prefixes, minLevel) : null;
      const suffixes = markedKind("suffix") ? filterByLevel(possible.suffixes, minLevel) : null;
      if (minLevel > 0 && !prefixes?.length && !suffixes?.length) return failWith(`No modifier of level ${minLevel}+ can roll on this item.`);
      return {
        prefixes,
        suffixes,
        minLevel,
        materials,
        destructive: true,
        removable: marked,
        removal: "Replaces the modifiers you choose with Forgemarks: as many as you like.",
        note: `Reforging turns each Forgemark into a random Fractured modifier of the same kind (a prefix stays a prefix), from these. The marked modifier's family can come back too. ${reforgeNote}`,
      };
    }
    case "alch":
      if (item.rarity !== "Normal" && item.rarity !== "Magic") return fail("Needs a Normal or Magic item.");
      if (!canBeRare(item)) return fail(NOT_RARE);
      canPrefix = canSuffix = true;
      if (item.rarity === "Magic") {
        removal = {
          removable: removableAffixes(),
          removal: "Removes all your modifiers: the item gets 4 new random ones.",
        };
        destructive = true;
        pool = ctx.fresh ?? possible;
      }
      if (omen("Sinistral Alchemy")) omenNotes.push("Omen: the item gets the maximum number of prefixes.");
      if (omen("Dextral Alchemy")) omenNotes.push("Omen: the item gets the maximum number of suffixes.");
      break;
    case "transmute":
      if (item.rarity !== "Normal") return fail("Needs a Normal item.");
      canPrefix = canSuffix = true;
      break;
    case "aug":
      if (item.rarity !== "Magic") return fail("Needs a Magic item.");
      canPrefix = used("prefix") < 1;
      canSuffix = used("suffix") < 1;
      if (!canPrefix && !canSuffix) return fail("No free affix: a Magic item has 1 prefix and 1 suffix at most.");
      break;
    case "regal":
      if (item.rarity !== "Magic") return fail("Needs a Magic item.");
      if (!canBeRare(item)) return fail(NOT_RARE);
      canPrefix = used("prefix") < rareMax && !omen("Dextral Coronation");
      canSuffix = used("suffix") < rareMax && !omen("Sinistral Coronation");
      if (omen("Homogenising Coronation")) omenNotes.push("Omen: adds a modifier of the same type as an existing one.");
      break;
    case "exalted":
      if (item.rarity !== "Rare") return fail("Needs a Rare item.");
      canPrefix = used("prefix") < rareMax && !omen("Dextral Exaltation");
      canSuffix = used("suffix") < rareMax && !omen("Sinistral Exaltation");
      if (!canPrefix && !canSuffix) {
        if (used("prefix") < rareMax || used("suffix") < rareMax) return fail("No free affix on the side the omens allow.");
        return fail(`No free affix: ${rareMax} prefixes and ${rareMax} suffixes at most.`);
      }
      if (omen("Greater Exaltation")) {
        const free = (canPrefix ? rareMax - used("prefix") : 0) + (canSuffix ? rareMax - used("suffix") : 0);
        omenNotes.push(
          free < 2 ? "Omen: adds two modifiers, but only one affix is free here: the second one may not fit." : "Omen: adds two modifiers.",
        );
      }
      if (omen("Homogenising Exaltation")) omenNotes.push("Omen: adds a modifier of the same type as an existing one.");
      if (omen("Catalysing Exaltation")) omenNotes.push("Omen: catalyst quality is consumed to favour its modifier type.");
      break;
    case "chaos": {
      if (item.rarity !== "Rare") return fail("Needs a Rare item.");
      const side = omen("Sinistral Erasure") ? "prefix" : omen("Dextral Erasure") ? "suffix" : undefined;
      if (side && used(side) === 0) return fail(`No ${side} to remove.`);
      // A side that is full gets a new mod only when one of its mods is the one removed.
      canPrefix = used("prefix") < rareMax || (used("prefix") > 0 && side !== "suffix");
      canSuffix = used("suffix") < rareMax || (used("suffix") > 0 && side !== "prefix");
      destructive = true;
      const mods = removableAffixes((m) => !side || m.kind === side);
      removal = omen("Whittling") ? whittled(mods) : randomRemoval(mods, sideWords(side));
      note = "The removed modifier's family can come back too.";
      break;
    }
  }
  if (omenNotes.length) note = [note, ...omenNotes].filter(Boolean).join(" ");

  const prefixes = canPrefix ? filterByLevel(pool.prefixes, minLevel) : null;
  const suffixes = canSuffix ? filterByLevel(pool.suffixes, minLevel) : null;
  if (minLevel > 0 && !prefixes?.length && !suffixes?.length) {
    return { ...fail(`No modifier of level ${minLevel}+ can roll on this item.`), minLevel };
  }
  return { prefixes, suffixes, minLevel, note, destructive, ...removal };
}

/** A family some of the picked currencies can add, with the tiers any of them can roll. */
export interface CombinedFamily extends ModFamily {
  by: CurrencyId[];
  /** Tiers each of those currencies can roll. */
  tiersBy: Partial<Record<CurrencyId, ModTier[]>>;
}

export interface CombinedOutcome {
  /** null when none of the currencies can add a mod of that kind. */
  prefixes: CombinedFamily[] | null;
  suffixes: CombinedFamily[] | null;
}

/** Union of what several currencies can add; each family lists which ones can add it. */
export function combineOutcomes(entries: { id: CurrencyId; outcome: CurrencyOutcome }[]): CombinedOutcome {
  const merge = (kind: "prefixes" | "suffixes"): CombinedFamily[] | null => {
    const lists = entries.filter((e) => !e.outcome.error && e.outcome[kind] !== null);
    if (lists.length === 0) return null;
    const byType = new Map<string, CombinedFamily>();
    for (const { id, outcome } of lists) {
      for (const family of outcome[kind]!) {
        const found = byType.get(family.type);
        if (!found) {
          byType.set(family.type, { ...family, by: [id], tiersBy: { [id]: family.tiers } });
          continue;
        }
        found.by.push(id);
        found.tiersBy[id] = family.tiers;
        const tiers = new Map([...found.tiers, ...family.tiers].map((t) => [t.tier, t]));
        found.tiers = [...tiers.values()].sort((a, b) => a.tier - b.tier);
      }
    }
    return [...byType.values()].sort((a, b) => a.tiers[0].text.localeCompare(b.tiers[0].text));
  };
  return { prefixes: merge("prefixes"), suffixes: merge("suffixes") };
}
