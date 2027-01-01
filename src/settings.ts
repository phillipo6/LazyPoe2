// User settings, stored by the Rust backend (settings.rs) in the app config folder.

import type { LanguageSetting } from "./i18n";
import type { Theme } from "./theme";
import { invoke } from "@tauri-apps/api/core";
import { LIT_PANE, readable } from "./readable-color";
import type { CurrencyId } from "./item/currency";
import type { ItemRules } from "./item/item-rules";
import type { AlwaysTick, RarityFilter, StartTicks, TotalsMode, UniqueCorrupted, UniqueTicks, WaystoneTicks } from "./item/trade";

export interface Binding {
  /**
   * W3C key code ("KeyV", "F5", "AltLeft"…) or "MouseLeft/Right/Middle/Back/Forward". For letters,
   * digits and punctuation: the key typed (its place on a QWERTY keyboard), not the place pressed.
   */
  code: string;
  /** Windows virtual-key code (mouse buttons included). */
  vk: number;
  modifiers: Modifier[];
  label: string;
}

/** A chat command of the user's own (Options → Chat commands): `text` is checked again when it is sent. */
export interface ChatCommand {
  id: number;
  text: string;
  enabled: boolean;
  key: Binding;
  altKey: Binding;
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

/** The values saved for someone who never chose a colour: each window then uses its theme's own (theme.css). */
export const DEFAULT_TEXT_COLORS = { currentMods: "#8888ff", possibleMods: "#c9c2ad", canRoll: "#7bc67b", destructive: "#e05a4f", priceBars: "#4f8f7b" };
export type TextColor = keyof typeof DEFAULT_TEXT_COLORS;
const COLOR_VARIABLES: Record<TextColor, string> = { currentMods: "--current-mods", possibleMods: "--possible-mods", canRoll: "--can-roll", destructive: "--destructive", priceBars: "--price-bars" };
/** Saved for someone who never chose the colour of the best price label. */
export const DEFAULT_BEST_COLOR = "#2fd6a6";

/** The colour the user chose; undefined when it is still the one they started with. */
export function chosenColor(key: TextColor, value: string | undefined): string | undefined {
  return value && value.toLowerCase() !== DEFAULT_TEXT_COLORS[key] ? value : undefined;
}
/** The colour a text really has: the user's, or the theme's. For the options' swatches. */
export function shownColor(key: TextColor, value: string | undefined): string {
  return chosenColor(key, value) ?? themeColor(COLOR_VARIABLES[key]);
}
/** A colour of the theme in use, by its variable of theme.css. */
export const themeColor = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
/** As chosenColor, for the best price label. */
export const chosenBestColor = (value: string | undefined) => (value && value.toLowerCase() !== DEFAULT_BEST_COLOR ? value : undefined);

/** Puts the user's text colours in the CSS variables of theme.css; what they never chose stays the theme's. */
export function applyTextColors(colors: Settings["textColors"] | undefined) {
  const { style } = document.documentElement;
  const put = (name: string, value: string | undefined) => (value ? style.setProperty(name, value) : style.removeProperty(name));
  for (const key of Object.keys(COLOR_VARIABLES) as TextColor[]) {
    const own = chosenColor(key, colors?.[key]);
    // A bar isn't read: it keeps the exact colour.
    put(COLOR_VARIABLES[key], own && key !== "priceBars" ? readable(own) : own);
    if (key === "currentMods") put("--current-mods-lit", own && readable(own, LIT_PANE));
  }
}

/** Modifiers a currency would remove: struck through (default) or only coloured. */
export function applyStrikeRemoved(strike: boolean | undefined) {
  document.documentElement.style.setProperty("--removed-line", strike === false ? "none" : "line-through");
}

/** One build's marks: modifier texts with "#" for numbers ("monsters deal #% of damage as extra fire"). */
export interface MapProfile {
  /** Its own number, whatever its name and place (given by settings.rs, or newProfileId). */
  id?: number;
  name: string;
  /** The map can't be run with this build ("bricked"). Missing in settings saved before it existed. */
  brick?: string[];
  danger: string[];
  wanted: string[];
  /** Item check: tiers wanted by modifier family. Missing in settings saved before it existed. */
  items?: ItemRules;
  /** Marks of what a waystone shows at its top, by stat; one missing has the limits it had at first. */
  stats?: Partial<Record<import("./item/waystone-stats").WaystoneStat, StatMarks>>;
}
export interface MapCheck {
  enabled: boolean;
  /** Index of the profile used. */
  active: number;
  profiles: MapProfile[];
  /** Missing in settings saved before it existed. */
  stats?: WaystoneStats;
}
/** What a waystone shows at its top, marked by its value: the limits are in each profile, this is for all of them. */
export interface WaystoneStats {
  enabled: boolean;
  colors?: StatColors;
}
/** The colours chosen for these marks ("#rrggbb"); one missing: that of the tier marks (waystone-stats.ts). */
export type StatColors = Partial<Record<import("./item/waystone-stats").StatMark, string>>;
/** From a value to another; an end missing: no limit. */
export interface StatRange {
  from?: number | null;
  to?: number | null;
}
/** The marks of one stat. Good and best: from this value, 0 for never, missing for the limit it has at first. */
export interface StatMarks {
  good?: number | null;
  best?: number | null;
  danger?: StatRange | null;
  brick?: StatRange | null;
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
  theme: Theme;
  themeMigrated: boolean;
  /** The former default look was moved to Stained Glass, once (settings.rs). */
  glassMigrated: boolean;
  /** Stained Glass, the former default, was moved to Stained slate, once (settings.rs). */
  slateMigrated: boolean;
  /** The former default rarity filter ("none") was moved to "normal-magic", once (settings.rs). */
  rarityMigrated: boolean;
  notepad: string[];
  noteDetails: import("./note-details").NoteDetails[];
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
    /** Copies the hovered item and opens Advanced Crafting on it; code "" = not set. */
    advancedCrafting: Binding;
    /** Copies the hovered item, if any, and opens Advanced Trading; code "" = not set. */
    advancedTrading: Binding;
    keepOpen: Binding;
    closeOverlay: Binding;
    /** Opens the LazyPoe2 window from anywhere; code "" = not set. */
    showWindow: Binding;
    notepad: Binding;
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
  language: LanguageSetting;
  /** Experimental: chance of each possible mod (poe2db weights). */
  showChances: boolean;
  /** Map check: waystone and tablet modifiers marked dangerous or wanted, by profile (build). */
  mapCheck: MapCheck;
  /** Expedition tiers and descriptions the user changed, added or deleted, by entry (expedition.ts). */
  expedition: import("./item/expedition").ExpeditionEdits;
  /** Item check: modifiers coloured by the build profile's tier rules. */
  itemCheck: {
    enabled: boolean;
    /** The item's gear score and verdict above its modifiers (when a rule has points). */
    showScore: boolean;
    /** Each modifier's share of the best roll possible on its base, beside its points; off by default. */
    showShares?: boolean;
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
    relicsLeftOut?: boolean;
    weaponSets?: "swap" | "both";
    /** The weapon set in use, in "swap" mode. */
    activeSet?: 1 | 2;
  };
  /** The user's own gear, saved by hand from a copy in game (slot → item text), to compare with. */
  myGear: Record<string, string>;
  /** Experimental: the screen read shortcut (OCR); off, its key is left to the game. */
  screenRead: boolean;
  /** The most expensive line's price label stands out, in this colour ("#rrggbb"). */
  screenReadBest: boolean;
  screenReadBestColor: string;
  /** The background of the column of prices ("#rrggbb"); empty: the theme's. */
  screenReadColumnColor: string;
  /** Tier marks coloured on the game's own tooltip while Alt is held; on by default. */
  tooltipMarks: { enabled: boolean; delayMs: number } & import("./item/tooltip-marks").TooltipColors;
  /** The game's languages whose "couldn't be tested" notice about these colours was shown and closed. */
  tooltipNotices: string[];
  /** Text colours of the item view ("#rrggbb"). */
  textColors: { currentMods: string; possibleMods: string; canRoll: string; destructive: string; priceBars: string };
  /** Currencies ticked in the overlay's currency bar when an item is shown (if usable on it). */
  defaultCurrencies: CurrencyId[];
  /** Several currencies ticked at once in the bar; off (default): clicking one unticks the others. */
  currencyMulti: boolean;
  /** Currency prices from poe.ninja: league ("" = current softcore league) and units shown. */
  prices: { enabled: boolean; league: string; units: ("exalted" | "chaos" | "divine")[] };
  /** "Search on the trade site": same base or any item of its kind, lowest value searched (% of the item's), which listings. */
  /** Travel to a seller's hideout: the version of its warning accepted, 0 = off. Changed by travel_turn_on and travel_turn_off only. */
  travelAccepted: number;
  /** The trade-site login saved for the searches, travel on or off. Changed by travel_sign_in, travel_sign_out and travel_turn_off only. */
  tradeLogin: number;
  trade: { sameBase: boolean; minPercent: number; saleType: SaleType; tickTierMin: number; tickTier: number; bestTiers: number; listings: number; totals: TotalsMode; uniqueTicks: UniqueTicks; uniqueCorrupted: UniqueCorrupted; waystoneTicks: WaystoneTicks; alwaysTick: AlwaysTick[]; startTicks: StartTicks; account: string; rarityFilter: RarityFilter; view: PriceView };
  /** Chat commands (F5 = /hideout): one press sends one command, once. Off until the user turns them on. */
  chatCommands: boolean;
  /** Wealth's "Send /played" button: a chat command too, with its own switch. */
  playedCommand: boolean;
  /** The user's own chat commands; none by default. */
  customCommands: ChatCommand[];
  /** Order of the option sections (ids); missing ones go last. */
  optionsOrder: string[];
  /** Option sections the user collapsed. */
  optionsCollapsed: string[];
  optionsHidden?: string[];
  /** Looks for a new version on GitHub once a day. */
  checkUpdates: boolean;
  /** Quit LazyPoe2 once Path of Exile 2, seen running this session, has stayed closed for 10 s. */
  quitWithGame: boolean;
  /** Last update check, in seconds since 1970. */
  lastUpdateCheck: number;
  /** Donor name and code (hides the donate button). */
  supporter: { name: string; code: string } | null;
  /** The version whose "What's new" was seen ("" in settings from before it existed). */
  lastSeenVersion: string;
  /** The first setup (first-setup.ts) is over; it already opened the window by itself; these settings come from a first start. */
  setupDone: boolean;
  setupOpened: boolean;
  newPlayer: boolean;
}

/** The price check's view: every filter and option, or the price at a glance. */
export type PriceView = "full" | "simple";

/** The trade site's listing types ("status"): Instant Buyout, Instant Buyout and In Person, In Person… */
export type SaleType = "securable" | "available" | "onlineleague" | "online" | "any";

export type ShortcutId = keyof Settings["shortcuts"];

export const NO_BINDING: Binding = { code: "", vk: 0, modifiers: [], label: "Not set" };

/** "Reset shortcuts": the defaults of settings.rs. The type asks for every shortcut, a new one included. */
export const DEFAULT_SHORTCUTS: Settings["shortcuts"] = {
  modCheck: { code: "KeyV", vk: 0x56, modifiers: ["Alt"], label: "Alt + V" },
  modCheckSticky: NO_BINDING,
  screenRead: { code: "KeyB", vk: 0x42, modifiers: ["Alt"], label: "Alt + B" },
  tradeSearch: { code: "KeyF", vk: 0x46, modifiers: ["Alt"], label: "Alt + F" },
  tradeSite: { code: "KeyT", vk: 0x54, modifiers: ["Alt"], label: "Alt + T" },
  compare: NO_BINDING,
  advancedCrafting: NO_BINDING,
  advancedTrading: NO_BINDING,
  keepOpen: { code: "AltLeft", vk: 0x12, modifiers: [], label: "Alt" },
  closeOverlay: { code: "Escape", vk: 0x1b, modifiers: [], label: "Escape" },
  showWindow: NO_BINDING,
  notepad: NO_BINDING,
  hideout: { code: "F5", vk: 0x74, modifiers: [], label: "F5" },
};

/** Marks given and taken away. */
export interface MarkEdit { add?: string[]; remove?: string[] }
/** What changed in one build profile. */
export interface ProfileEdit {
  id: number;
  name?: string;
  brick?: MarkEdit;
  danger?: MarkEdit;
  wanted?: MarkEdit;
  mode?: ItemRules["mode"];
  /** The waystone stats whose marks changed, whole; null: back to the limits it had at first. */
  stats?: Record<string, StatMarks | null>;
  /** Rules added or changed, whole; removed: modifier and item type. */
  rules?: ItemRules["rules"];
  removeRules?: [type: string, itemClass: string][];
}
/** What changed in the build profiles, merged with them as they are now (settings.rs): two windows edit them. */
export interface ProfileEdits {
  edit?: ProfileEdit[];
  add?: MapProfile[];
  remove?: number[];
  order?: number[];
  active?: number;
}

export const getSettings = () => invoke<Settings>("get_settings");

/** Only what changes: objects by field, lists whole, null to remove a key (or empty a setting). */
export type Changes<T> = T extends readonly unknown[] ? T : T extends object ? { [K in keyof T]?: Changes<T[K]> | null } : T;

/** Saves these settings over the ones as they are now (never a whole copy, which may be old); returns them all. */
export const saveSettings = (changes: Changes<Settings> | { noteEdits: import("./note-edits").NoteEdits } | { mapCheck: Changes<MapCheck> & { profileEdits?: ProfileEdits } }) => invoke<Settings>("save_settings", { changes });

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

/** The settings with these changes, as the app saves them (merge_json in settings.rs): to show them at once. */
export function applyChanges<T>(target: T, changes: Changes<NoInfer<T>>): T {
  const out: Record<string, unknown> = isObject(target) ? { ...target } : {};
  for (const [key, value] of Object.entries(changes as object)) {
    if (value === null) delete out[key];
    else if (value !== undefined) out[key] = isObject(value) ? applyChanges(out[key], value as Changes<unknown>) : value;
  }
  return out as T;
}

/** The changes that turn `before` into `after`. */
/** Lists whole: those two windows edit go through editMapCheck (profiles.ts) and noteEdit (note-edits.ts). */
export function changesBetween<T extends object>(before: T, after: T): Changes<T> {
  const [a, b] = [before as Record<string, unknown>, after as Record<string, unknown>];
  const out: Record<string, unknown> = {};
  for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) {
    const [x, y] = [a[key], b[key]];
    if (JSON.stringify(x) === JSON.stringify(y)) continue;
    out[key] = y === undefined ? null : isObject(x) && isObject(y) ? changesBetween(x, y) : y;
  }
  return out as Changes<T>;
}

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

/** Punctuation keys, by Windows virtual-key code (letters and digits follow from theirs). Same as `typed_code` in settings.rs. */
const PUNCTUATION: Record<number, string> = {
  0xba: "Semicolon", 0xbb: "Equal", 0xbc: "Comma", 0xbd: "Minus", 0xbe: "Period", 0xbf: "Slash", 0xc0: "Backquote",
  0xdb: "BracketLeft", 0xdc: "Backslash", 0xdd: "BracketRight", 0xde: "Quote", 0xdf: "Oem8", 0xe2: "IntlBackslash",
};
const LAYOUT_KEY = /^(Key[A-Z]|Digit\d|Intl(Backslash|Ro|Yen))$/;

/**
 * The code of the key typed. e.code is a place on the keyboard: the A of an AZERTY one is "KeyQ".
 * Only the keys a layout moves; the others (F5, numpad, arrows…) keep their own code.
 */
function typedCode(e: KeyboardEvent): string {
  if (!LAYOUT_KEY.test(e.code) && !Object.values(PUNCTUATION).includes(e.code)) return e.code;
  const vk = e.keyCode;
  if (vk >= 0x41 && vk <= 0x5a) return `Key${String.fromCharCode(vk)}`;
  if (vk >= 0x30 && vk <= 0x39) return `Digit${String.fromCharCode(vk)}`;
  return PUNCTUATION[vk] ?? e.code;
}

/** What each place on the keyboard types (navigator.keyboard.getLayoutMap). */
export type KeyboardLayout = { get(code: string): string | undefined };

function keyLabel(e: KeyboardEvent, code: string, layout?: KeyboardLayout): string {
  if (code.startsWith("Key")) return code.slice(3);
  if (code.startsWith("Digit")) return code.slice(5);
  if (code.startsWith("Numpad")) return `Num ${code.slice(6)}`;
  if (code.startsWith("Control")) return "Ctrl";
  if (code.startsWith("Alt")) return "Alt";
  if (code.startsWith("Shift")) return "Shift";
  if (code === "Space") return "Space";
  // "ß" in capitals would be "SS".
  if (e.key.length === 1) return e.key === "ß" ? e.key : e.key.toUpperCase();
  // An accent key (^ on AZERTY) types nothing by itself: named from the layout.
  return (e.key === "Dead" && layout?.get(e.code)?.toUpperCase()) || code;
}

const withModifiers = (mods: Modifier[], label: string) => [...mods, label].join(" + ");

/** Binding from a key press. A lone modifier is only allowed when `allowModifierOnly`. */
export function bindingFromKey(e: KeyboardEvent, allowModifierOnly: boolean, layout?: KeyboardLayout): Binding | null {
  if (isModifierCode(e.code)) {
    if (!allowModifierOnly) return null;
    return { code: e.code, vk: e.keyCode, modifiers: [], label: keyLabel(e, e.code) };
  }
  const modifiers = allowModifierOnly ? [] : heldModifiers(e);
  const code = typedCode(e);
  return { code, vk: e.keyCode, modifiers, label: withModifiers(modifiers, keyLabel(e, code, layout)) };
}

/** Binding from a mouse button. Plain left/right clicks are refused (they would block the game). */
export function bindingFromMouse(e: MouseEvent, allowModifierOnly: boolean): Binding | null {
  const button = MOUSE_BUTTONS[e.button];
  if (!button) return null;
  const modifiers = allowModifierOnly ? [] : heldModifiers(e);
  if (!allowModifierOnly && (e.button === 0 || e.button === 2) && modifiers.length === 0) return null;
  return { code: button.code, vk: button.vk, modifiers, label: withModifiers(modifiers, button.label) };
}
