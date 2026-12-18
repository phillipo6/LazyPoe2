// User settings, stored by the Rust backend (settings.rs) in the app config folder.

import { invoke } from "@tauri-apps/api/core";
import type { CurrencyId } from "./item/currency";
import type { ItemRules } from "./item/item-rules";
import type { AlwaysTick, RarityFilter, StartTicks, TotalsMode, UniqueTicks } from "./item/trade";

export interface Binding {
  /** W3C key code ("KeyV", "F5", "AltLeft"…) or "MouseLeft/Right/Middle/Back/Forward". */
  code: string;
  /** Windows virtual-key code (mouse buttons included). */
  vk: number;
  modifiers: Modifier[];
  label: string;
}

export type Modifier = "Ctrl" | "Alt" | "Shift";

/** Parts of the item view that can be hidden in the overlay (all shown by default). */
export type ItemSection = "dps" | "possible" | "enchants" | "essences" | "source";
export const ITEM_SECTIONS: { id: ItemSection; name: string }[] = [
  { id: "dps", name: "Weapon DPS" },
  { id: "possible", name: "Possible mods (Can roll…)" },
  { id: "enchants", name: "Vaal Orb enchantments" },
  { id: "essences", name: "Essences" },
  { id: "source", name: "Note on the values shown" },
];

export const DEFAULT_TEXT_COLORS = { currentMods: "#8888ff", possibleMods: "#c9c2ad", canRoll: "#7bc67b", destructive: "#e05a4f", priceBars: "#4f8f7b" };

/** Puts the text colours in CSS variables, used by the item view. */
export function applyTextColors(colors: Settings["textColors"] | undefined) {
  const c = { ...DEFAULT_TEXT_COLORS, ...colors };
  document.documentElement.style.setProperty("--current-mods", c.currentMods);
  document.documentElement.style.setProperty("--possible-mods", c.possibleMods);
  document.documentElement.style.setProperty("--can-roll", c.canRoll);
  document.documentElement.style.setProperty("--destructive", c.destructive);
  document.documentElement.style.setProperty("--price-bars", c.priceBars);
}

/** Modifiers a currency would remove: struck through (default) or only coloured. */
export function applyStrikeRemoved(strike: boolean | undefined) {
  document.documentElement.style.setProperty("--removed-line", strike === false ? "none" : "line-through");
}

/** One build's marks: modifier texts with "#" for numbers ("monsters deal #% of damage as extra fire"). */
export interface MapProfile {
  name: string;
  /** The map can't be run with this build ("bricked"). Missing in settings saved before it existed. */
  brick?: string[];
  danger: string[];
  wanted: string[];
  /** Item check: tiers wanted by modifier family. Missing in settings saved before it existed. */
  items?: ItemRules;
}
export interface MapCheck {
  enabled: boolean;
  /** Index of the profile used. */
  active: number;
  profiles: MapProfile[];
}

/** Where the overlay shows a colour: its title bar, its border, or nowhere. */
export type FrameSpot = "none" | "title" | "border";

/** A gear score verdict: scores from `min` to `max` (null: no limit). */
export interface ScoreLevel {
  min: number | null;
  max?: number | null;
  label: string;
  /** "#rrggbb"; empty: red, orange or green by its place. */
  color?: string;
  /** Its price check listings (empty: the best verdict highlighted, the worst dimmed). */
  listing?: ListingLook | "";
}

export type ListingLook = "highlight" | "normal" | "dim";

export interface Settings {
  shortcuts: {
    modCheck: Binding;
    modCheckSticky: Binding;
    /** Copies the hovered item and opens its search on the trade site. */
    tradeSearch: Binding;
    /** Copies the hovered item and opens its search straight on the trade site. */
    tradeSite: Binding;
    /** Chat command /hideout (only while chatCommands is on). */
    hideout: Binding;
    /** Reads the modifiers on screen (OCR): the Well of Souls' options… */
    screenRead: Binding;
    /** Copies the hovered item and compares it with the saved gear; code "" = not set. */
    compare: Binding;
    keepOpen: Binding;
    closeOverlay: Binding;
    /** Opens the LazyPoe2 window from anywhere; code "" = not set. */
    showWindow: Binding;
  };
  /** A second key for each shortcut ("Alternate"); code "" = none (the default). */
  altShortcuts: Settings["shortcuts"];
  /** Opening the window by keeping the mouse in a screen corner. */
  hotCorner: {
    enabled: boolean;
    corner: "topLeft" | "topRight";
    delayMs: number;
    /** Also while the game is in front. */
    inGame: boolean;
  };
  overlay: {
    /** Overlay size relative to the default, set by resizing a pinned overlay. */
    scale: number;
    /** Last position chosen by the user, relative to the game window (physical pixels). */
    position: { x: number; y: number } | null;
    /** Background opacity, 0.3 to 1. */
    opacity: number;
    /** Parts of the item view the overlay hides. */
    hiddenSections: ItemSection[];
    /** Too tall for the game window: prefixes and suffixes side by side (true) or one column that scrolls. */
    twoColumns: boolean;
    /** The currency bar (the coin button at the top): shown until the user hides it. */
    currencyBar: boolean;
    /** A check while the overlay is pinned opens another overlay (true, default) or replaces the pinned one's item. */
    pinnedStays: boolean;
    /** The modifiers a currency would remove are struck through (as well as coloured). */
    strikeRemoved: boolean;
  };
  /** Interface language. */
  language: "auto" | "en" | "fr";
  /** Experimental: chance of each possible mod (poe2db weights). */
  showChances: boolean;
  /** Map check: waystone and tablet modifiers marked dangerous or wanted, by profile (build). */
  mapCheck: MapCheck;
  /** Item check: modifiers coloured by the build profile's tier rules. */
  itemCheck: {
    enabled: boolean;
    /** The item's gear score and verdict above its modifiers (when a rule has points). */
    showScore: boolean;
    /** "This is my gear" and "Compare" buttons on equipment. */
    compare: boolean;
    /** Verdicts, worst first: a score from `min` to `max` (null: no limit) gets this label. */
    levels: ScoreLevel[];
    /** Price check listings coloured by their verdict (the worst one dimmed). */
    tradeVerdicts: boolean;
    /** The overlay's title bar or border in the colour of the item's most frequent tier mark. */
    gradeFrame: FrameSpot;
    /** Same, in the colour of the gear score's verdict. */
    scoreFrame: FrameSpot;
    /** Item types without a gear score (item classes as shown, "Unique" for every unique). */
    scoreSkip?: string[];
    /** Item types whose price check listings are neither scored nor coloured. */
    tradeSkip?: string[];
    /** Weapon sets in my gear: only the set in use counts ("swap", the default), or both. */
    /** Tablets added once to the lists of types left out (kept as read; set by the app). */
    tabletsLeftOut?: boolean;
    weaponSets?: "swap" | "both";
    /** The weapon set in use, in "swap" mode. */
    activeSet?: 1 | 2;
  };
  /** The user's own gear, saved by hand from a copy in game (slot → item text), to compare with. */
  myGear: Record<string, string>;
  /** Experimental: the screen read shortcut (OCR); off, its key is left to the game. */
  screenRead: boolean;
  /** Experimental: the screen read again by itself when the page under the price labels changes. */
  screenReadFollow: boolean;
  /** Seconds between two reads of that list while its labels are shown. */
  screenReadInterval: number;
  /** The most expensive line's price label stands out, in this colour ("#rrggbb"). */
  screenReadBest: boolean;
  screenReadBestColor: string;
  /** Text colours of the item view ("#rrggbb"). */
  textColors: { currentMods: string; possibleMods: string; canRoll: string; destructive: string; priceBars: string };
  /** Currencies ticked in the overlay's currency bar when an item is shown (if usable on it). */
  defaultCurrencies: CurrencyId[];
  /** Several currencies ticked at once in the bar; off (default): clicking one unticks the others. */
  currencyMulti: boolean;
  /** Currency prices from poe.ninja: league ("" = current softcore league) and units shown. */
  prices: { enabled: boolean; league: string; units: ("exalted" | "chaos" | "divine")[] };
  /** "Search on the trade site": same base or any item of its kind, lowest value searched (% of the item's), which listings. */
  trade: { sameBase: boolean; minPercent: number; saleType: SaleType; tickTierMin: number; tickTier: number; bestTiers: number; listings: number; totals: TotalsMode; uniqueTicks: UniqueTicks; alwaysTick: AlwaysTick[]; startTicks: StartTicks; account: string; rarityFilter: RarityFilter };
  /** Chat commands (F5 = /hideout): against GGG's one-action-per-key-press rule, off until the user turns them on. */
  chatCommands: boolean;
  /** Order of the option sections (ids); missing ones go last. */
  optionsOrder: string[];
  /** Option sections the user collapsed. */
  optionsCollapsed: string[];
  /** Looks for a new version on GitHub once a day. */
  checkUpdates: boolean;
  /** Last update check, in seconds since 1970. */
  lastUpdateCheck: number;
  /** Donor name and code (hides the donate button). */
  supporter: { name: string; code: string } | null;
  /** The version whose "What's new" was seen ("" in settings from before it existed). */
  lastSeenVersion: string;
}

/** The trade site's listing types ("status"): Instant Buyout, Instant Buyout and In Person, In Person… */
export type SaleType = "securable" | "available" | "onlineleague" | "online" | "any";

export type ShortcutId = keyof Settings["shortcuts"];

export const NO_BINDING: Binding = { code: "", vk: 0, modifiers: [], label: "Not set" };

export const getSettings = () => invoke<Settings>("get_settings");
export const saveSettings = (settings: Settings) => invoke("save_settings", { settings });

const MOUSE_BUTTONS: Record<number, { code: string; vk: number; label: string }> = {
  0: { code: "MouseLeft", vk: 0x01, label: "Left click" },
  1: { code: "MouseMiddle", vk: 0x04, label: "Middle click" },
  2: { code: "MouseRight", vk: 0x02, label: "Right click" },
  3: { code: "MouseBack", vk: 0x05, label: "Mouse back" },
  4: { code: "MouseForward", vk: 0x06, label: "Mouse forward" },
};

const MODIFIER_CODES = ["ControlLeft", "ControlRight", "AltLeft", "AltRight", "ShiftLeft", "ShiftRight"];

export function isModifierCode(code: string): boolean {
  return MODIFIER_CODES.includes(code);
}

function heldModifiers(e: KeyboardEvent | MouseEvent): Modifier[] {
  const mods: Modifier[] = [];
  if (e.ctrlKey) mods.push("Ctrl");
  if (e.altKey) mods.push("Alt");
  if (e.shiftKey) mods.push("Shift");
  return mods;
}

function keyLabel(e: KeyboardEvent): string {
  const code = e.code;
  if (code.startsWith("Key")) return code.slice(3);
  if (code.startsWith("Digit")) return code.slice(5);
  if (code.startsWith("Numpad")) return `Num ${code.slice(6)}`;
  if (code.startsWith("Control")) return "Ctrl";
  if (code.startsWith("Alt")) return "Alt";
  if (code.startsWith("Shift")) return "Shift";
  if (code === "Space") return "Space";
  return e.key.length === 1 ? e.key.toUpperCase() : code;
}

const withModifiers = (mods: Modifier[], label: string) => [...mods, label].join(" + ");

/** Binding from a key press. A lone modifier is only allowed when `allowModifierOnly`. */
export function bindingFromKey(e: KeyboardEvent, allowModifierOnly: boolean): Binding | null {
  if (isModifierCode(e.code)) {
    if (!allowModifierOnly) return null;
    return { code: e.code, vk: e.keyCode, modifiers: [], label: keyLabel(e) };
  }
  const modifiers = allowModifierOnly ? [] : heldModifiers(e);
  return { code: e.code, vk: e.keyCode, modifiers, label: withModifiers(modifiers, keyLabel(e)) };
}

/** Binding from a mouse button. Plain left/right clicks are refused (they would block the game). */
export function bindingFromMouse(e: MouseEvent, allowModifierOnly: boolean): Binding | null {
  const button = MOUSE_BUTTONS[e.button];
  if (!button) return null;
  const modifiers = allowModifierOnly ? [] : heldModifiers(e);
  if (!allowModifierOnly && (e.button === 0 || e.button === 2) && modifiers.length === 0) return null;
  return { code: button.code, vk: button.vk, modifiers, label: withModifiers(modifiers, button.label) };
}
