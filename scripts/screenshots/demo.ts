// Renders a LazyPoe2 view for a screenshot, with a fake Tauri backend.
// URL: /scripts/screenshots/index.html?view=overlay|main&item=<fixture>&lang=en|fr|es|ru&pick=exalted,chaos&options=1
// &setup=new|known: the first setup, as a new player or one who already used LazyPoe2 sees it. Nothing is saved.
// Captured by scripts/screenshots.ps1.

import { t } from "../../src/i18n";
import { createApp, nextTick } from "vue";
import { mockIPC, mockWindows } from "@tauri-apps/api/mocks";
import { emit } from "@tauri-apps/api/event";
import App from "../../src/App.vue";
import LabelsView from "../../src/views/LabelsView.vue";
import { applyWithNotes } from "../../src/note-edits";
import { WINDOW_ANSWERS } from "./window-answers";
import currencyLayout from "../../src/wealth/currency-layout.json";

const params = new URLSearchParams(location.search);
/** &search=…: the map check rules shown in the Stash search, opened by itself. */
const SEARCHES: Record<string, { brick?: string[]; danger?: string[]; wanted?: string[]; stats?: object }> = {
  normal: { brick: ["monsters deal #% of damage as extra fire"], danger: ["players are periodically cursed with temporal chains", "players have #% less recovery rate of life and energy shield"], stats: { itemRarity: { good: 40 } } },
  several: { brick: ["monsters deal #% of damage as extra fire", "monster damage penetrates #% elemental resistances"], danger: ["#% maximum player resistances"], wanted: ["abyss pits in area always have rewards"], stats: { itemRarity: { good: 40 }, packSize: { good: 15 }, revives: { brick: { to: 0 } }, dropChance: { danger: { from: 80, to: 95 } } } },
  long: {
    brick: ["monsters deal #% of damage as extra fire", "monsters deal #% of damage as extra chaos", "#% maximum player resistances", "players have #% less recovery rate of life and energy shield", "monster damage penetrates #% elemental resistances", "monsters have #% increased critical hit chance", "players are periodically cursed with temporal chains", "monsters have #% increased attack, cast and movement speed"],
    danger: ["monsters have #% chance to poison on hit", "monsters have #% chance to inflict bleeding on hit", "#% less effect of curses on monsters", "players have #% less cooldown recovery rate", "monsters have #% increased stun buildup", "players gain #% reduced flask charges", "area has patches of shocked ground", "#% more monster life", "monsters are evasive", "monsters have #% increased accuracy rating", "monsters break armour equal to #% of physical damage dealt"],
    stats: { itemRarity: { good: 40 } },
  },
  clash: { danger: ["monsters are evasive"], stats: { itemRarity: { good: 40, danger: { from: 30 } } } },
  none: {},
};
const view = params.get("view") ?? "overlay";
const fixtures = import.meta.glob("../../src/item/fixtures/**/*.txt", { query: "?raw", import: "default", eager: true });
const EMOTIONS = ["Diluted Liquid Greed", "Diluted Liquid Guilt", "Diluted Liquid Ire", "Liquid Despair", "Liquid Disgust", "Liquid Envy", "Liquid Paranoia", "Concentrated Liquid Fear", "Concentrated Liquid Isolation", "Concentrated Liquid Suffering"];
/** Sample prices in divines for the guided recipes. */
const RECIPE_PRICES: Record<string, number> = { "Xoph's Catalyst": 0.004, "Greater Exalted Orb": 0.055, "Omen of Sinistral Exaltation": 0.18, "Omen of Catalysing Exaltation": 0.03 };
/** With &stash=: a price for most of the Currency tab, the Perfect Jeweller's Orb without one. */
const stashNames = new URLSearchParams(location.search).has("stash") ? Object.values(currencyLayout.slots).filter((name) => !/^(Divine|Exalted|Chaos|Greater Chaos|Regal|Perfect Jeweller's) Orb$|Annulment|Alchemy/.test(name)) : [];
let stashPixels: ArrayBuffer | undefined;
/** Items no fixture shows: written for the demo, not copied from the game. */
const MADE: Record<string, string> = {
  // The guided recipes: a ring already begun, whose Essence modifier has the game's own name.
  "made-ring": `Item Class: Rings
Rarity: Rare
Dusk Loop
Prismatic Ring
--------
Item Level: 81
--------
{ Prefix Modifier "Flaring" (Tier: 1) — Damage, Physical, Attack }
Adds 14(12-19) to 25(22-32) Physical Damage to Attacks
{ Prefix Modifier "Virile" (Tier: 1) — Life }
+128(120-139) to maximum Life
{ Suffix Modifier "of Tzteosh" (Tier: 1) — Elemental, Fire, Resistance }
+43(41-45)% to Fire Resistance
{ Crafted Suffix Modifier "of the Essence" (Tier: 1) }
17(15-18)% increased Rarity of Items found`,
  "made-full-body": `Item Class: Body Armours
Rarity: Rare
Dusk Shell
Warlord Cuirass
--------
Item Level: 82
--------
{ Prefix Modifier "Impenetrable" (Tier: 1) }
105(101-110)% increased Armour
{ Desecrated Prefix Modifier "Impervious" (Tier: 1) }
+290(278-310) to Armour
{ Prefix Modifier "Jagged" (Tier: 1) — Damage, Physical }
120(101-151) to 180(152-220) Physical Thorns damage
{ Suffix Modifier "of Thermokryptance" (Tier: 1) }
+47(44-50)% of Armour also applies to Elemental Damage
{ Crafted Suffix Modifier "of the Essence" (Tier: 1) }
+33(31-35)% to Fire Resistance
{ Suffix Modifier "of the Titan" (Tier: 1) — Attribute }
+32(31-33) to Strength`,
  "made-lineage-gem": `Item Class: Support Gems
Rarity: Gem
Xibaqua's Rending
--------
Support, Lineage, Trigger, AoE, Fire
Category: Xibaqua's Rending
Cost Multiplier: 115%
--------
Requires: Level 65
Support Requirements: +5 Int
--------
Supports Skills you use yourself that leap into the air, causing them to Trigger Fiery Reclamation when landing.`,
  "made-jewel": `Item Class: Jewels
Rarity: Rare
Dusk Shard
Emerald
--------
Item Level: 80
--------
{ Prefix Modifier "Fletcher's" (Tier: 1) — Damage, Attack }
12(6-16)% increased Damage with Bows
{ Suffix Modifier "of Haste" (Tier: 1) — Attack, Speed }
3(2-4)% increased Attack Speed`,
  "made-unidentified-unique": `Item Class: Jewels
Rarity: Unique
Diamond
--------
Item Level: 82
--------
Unidentified`,
  "made-unidentified-rare": `Item Class: Gloves
Rarity: Rare
Engraved Bracers
--------
Evasion Rating: 139
--------
Requires: Level 76, 76 Dex
--------
Item Level: 79
--------
Unidentified (Tier 2)`,
  "made-alchemy": `Item Class: Stackable Currency
Rarity: Currency
Orb of Alchemy
--------
Stack Size: 14/20
--------
Upgrades a Normal item to a Rare item with 4 modifiers
--------
Right click this item then left click a normal item to apply it.
`,
  "made-divine": `Item Class: Stackable Currency
Rarity: Currency
Divine Orb
--------
Stack Size: 1/10
--------
Randomises the numeric values of modifiers on an item
`,
  "made-divines": `Item Class: Stackable Currency
Rarity: Currency
Divine Orb
--------
Stack Size: 11/10
--------
Randomises the numeric values of modifiers on an item
`,
  "made-oro": `Item Class: Two Hand Swords
Rarity: Unique
Oro's Sacrifice
Twilight Longsword
--------
Quality: +20% (augmented)
Fire Damage: 256-406 (augmented)
Critical Hit Chance: 5.00%
Attacks per Second: 1.42 (augmented)
--------
Requires: Level 70, 85 Str, 85 Dex
--------
Item Level: 80
--------
{ Unique Modifier — Damage, Elemental, Fire, Attack }
Adds 256(234-268) to 406(332-410) Fire Damage
{ Unique Modifier — Attack, Speed }
18(14-22)% increased Attack Speed
{ Unique Modifier — Damage, Elemental, Fire }
Gain 12% of Damage as Extra Fire Damage
{ Unique Modifier }
Gain 1 Frenzy Charge every 1 second
--------
Corrupted`,
  "made-dagger": `Item Class: Daggers
Rarity: Rare
Viper Stinger
Charged Dirk
--------
Quality: +10% (augmented)
--------
Item Level: 60
--------
{ Prefix Modifier "Serrated" (Tier: 7) — Damage, Physical, Attack }
53(50-64)% increased Physical Damage
{ Prefix Modifier "Champion's" (Tier: 4) — Damage, Physical, Attack }
53(45-54)% increased Physical Damage
+120(98-123) to Accuracy Rating
{ Suffix Modifier "of Shining" (Tier: 3) — Attack }
+10(10-20) to Accuracy Rating
5% increased Light Radius`,
  "made-dagger-full": `Item Class: Daggers
Rarity: Rare
Viper Stinger
Charged Dirk
--------
Item Level: 60
--------
{ Prefix Modifier "Serrated" (Tier: 7) — Damage, Physical, Attack }
53(50-64)% increased Physical Damage
{ Prefix Modifier "Champion's" (Tier: 4) — Damage, Physical, Attack }
53(45-54)% increased Physical Damage
+120(98-123) to Accuracy Rating
{ Suffix Modifier "of Shining" (Tier: 3) — Attack }
+10(10-20) to Accuracy Rating
5% increased Light Radius
{ Suffix Modifier "of Ease" (Tier: 5) — Attack, Speed }
9(8-10)% increased Attack Speed
{ Suffix Modifier "of Menace" (Tier: 6) — Attack, Critical }
12(10-14)% increased Critical Hit Chance`,
  "made-amulet": `Item Class: Amulets
Rarity: Rare
Dusk Charm
Gold Amulet
--------
Item Level: 80
--------
{ Implicit Modifier }
14(12-20)% increased Rarity of Items found
--------
{ Prefix Modifier "Virile" (Tier: 3) — Life }
+92(85-99) to maximum Life
{ Suffix Modifier "of the Furnace" (Tier: 6) — Elemental, Fire, Resistance }
+17(16-20)% to Fire Resistance`,
  "made-amulet-instilled": `Item Class: Amulets
Rarity: Rare
Dusk Charm
Gold Amulet
--------
Item Level: 80
--------
Allocates Succour (enchant)
--------
{ Prefix Modifier "Virile" (Tier: 3) — Life }
+92(85-99) to maximum Life`,
  "made-gem": `Item Class: Skill Gems
Rarity: Gem
Repulsion
--------
Level: 13
Quality: +5%
--------
Sockets: G G G`,
};
const asks = params.get("asks")?.split(",");
const wanted = params.get("item") ?? "rare-crossbow";
const plainText = MADE[wanted] ?? (fixtures[`../../src/item/fixtures/${wanted}.txt`] as string);
/** &corrupted=1: the same item, Corrupted. */
const fixtureText = params.get("corrupted") ? `${plainText.trimEnd()}\n--------\nCorrupted` : plainText;
// &fractured=1: the first prefix is fractured.
const itemText = params.get("fractured") ? fixtureText.replace("{ Prefix Modifier", "{ Fractured Prefix Modifier") : fixtureText;

const settings = {
  notepad: [],
  noteDetails: [],
  shortcuts: {
    // ?modkey=F5: the mod check on a plain key, to show the warning in the options (&modctrl=1: with Ctrl).
    modCheck: params.get("modkey")
      ? params.get("modctrl")
        ? { code: params.get("modkey")!, vk: 0x56, modifiers: ["Ctrl"], label: `Ctrl + ${params.get("modkey")!.replace("Key", "")}` }
        : { code: params.get("modkey")!, vk: 0x74, modifiers: [], label: params.get("modkey")! }
      : { code: "KeyV", vk: 0x56, modifiers: ["Alt"], label: "Alt + V" },
    modCheckSticky: { code: "", vk: 0, modifiers: [], label: "Not set" },
    screenRead: { code: "KeyB", vk: 0x42, modifiers: ["Alt"], label: "Alt + B" },
    tradeSearch: { code: "KeyF", vk: 0x46, modifiers: ["Alt"], label: "Alt + F" },
    tradeSite: { code: "KeyT", vk: 0x54, modifiers: ["Alt"], label: "Alt + T" },
    compare: { code: "", vk: 0, modifiers: [], label: "Not set" },
    hideout: { code: "F5", vk: 0x74, modifiers: [], label: "F5" },
    keepOpen: params.get("setup") ? { code: "AltLeft", vk: 0x12, modifiers: [], label: "Alt" } : { code: "ShiftLeft", vk: 0x10, modifiers: [], label: "Shift" },
    closeOverlay: { code: "Escape", vk: 0x1b, modifiers: [], label: "Escape" },
    notepad: { code: "", vk: 0, modifiers: [], label: "Not set" },
    advancedCrafting: { code: "", vk: 0, modifiers: [], label: "Not set" },
    advancedTrading: { code: "", vk: 0, modifiers: [], label: "Not set" },
    showWindow: { code: "", vk: 0, modifiers: [], label: "Not set" },
  },
  hotCorner: { enabled: true, corner: "topRight", delayMs: 2000, inGame: true },
  overlay: { scale: Number(params.get("scale") ?? 1), position: null, opacity: Number(params.get("opacity") ?? 0.96), hiddenSections: (params.get("hide") ?? "").split(",").filter(Boolean), twoColumns: params.get("columns") !== "1", currencyBar: params.get("currencies") !== "0", pinnedStays: true, strikeRemoved: params.get("strike") !== "0" },
  theme: params.get("theme") ?? "stained-slate",
  themeMigrated: true,
  glassMigrated: true,
  slateMigrated: true,
  rarityMigrated: true,
  language: params.get("lang") ?? "en",
  showChances: true,
  // &marks=1: a few waystone mods marked, and a second profile.
  itemCheck: {
    enabled: true,
    showScore: params.get("score") !== "0",
    // &shares=1: how close each modifier is to its best roll.
    showShares: params.get("shares") === "1",
    compare: true,
    levels: ((params.get("levels") ?? "0,300,420").split(",").map(Number) as number[]).map((min, i, all) => ({
      min: i ? min : null,
      max: all[i + 1] ?? null,
      label: ["Bad gear", "Good gear", "Awesome gear"][i] ?? "",
      color: ["#ff8a8a", "#f0a65a", "#8fd6a8"][i] ?? "",
      listing: (params.get("looks")?.split(",")[i] ?? "") as "",
    })),
    tradeVerdicts: true,
    gradeFrame: (params.get("gradeFrame") ?? "none") as "none",
    scoreFrame: (params.get("scoreFrame") ?? "none") as "none",
    scoreSkip: params.get("scoreSkip")?.split(",") ?? ["Unique", "Charms", "Life Flasks", "Mana Flasks", "Coins", "Tablets", "Relics"],
    weaponSets: (params.get("sets") ?? "swap") as "swap",
    activeSet: Number(params.get("set") ?? 1) as 1,
    tradeSkip: params.get("tradeSkip")?.split(",") ?? ["Unique", "Charms", "Life Flasks", "Mana Flasks", "Coins", "Tablets", "Relics"],
  },
  myGear: params.get("gear")
    ? {
        Gloves: fixtures["../../src/item/fixtures/rare-gloves.txt"] as string,
        "Body Armours": fixtures["../../src/item/fixtures/unique-body.txt"] as string,
        "Weapon 1": fixtures["../../src/item/fixtures/rare-crossbow.txt"] as string,
        "Weapon 2": fixtures["../../src/item/fixtures/magic-sword.txt"] as string,
      }
    : {},
  // &rules=1: item rules on the gloves' fire resistance (low) and life hybrid (good).
  // &marks=1&stats=1: a waystone's stats marked by their value too.
  mapCheck: params.get("search")
    ? { enabled: true, active: 0, profiles: [{ name: "Ranger", brick: [], danger: [], wanted: [], ...SEARCHES[params.get("search")!], stats: { ...Object.fromEntries(["itemRarity", "packSize", "monsterRarity", "effectiveness", "dropChance"].map((key) => [key, { good: 0, best: 0 }])), ...Object.fromEntries(Object.entries(SEARCHES[params.get("search")!]?.stats ?? {}).map(([key, marks]) => [key, { good: 0, best: 0, ...marks }])) } }], stats: { enabled: true } }
    : params.get("rules")
    ? {
        enabled: true,
        active: 0,
        profiles: [
          {
            name: "Ranger",
            brick: [],
            danger: [],
            wanted: [],
            items: {
              mode: "exceptions",
              rules: [
                { type: "#% to fire resistance", itemClass: "", good: [1, 2], low: [5, 8], score: 10 },
                // &rules=implicit: an implicit too, marked by its value.
                ...(params.get("rules") === "implicit" ? [{ type: "implicit: # to spirit", itemClass: "", values: { good: { from: 13, points: 40 }, fair: { from: 11, to: 12 }, low: { to: 10, points: -10 } } }] : []),
                { type: "#% increased evasion and energy shield / # to maximum life", itemClass: "", good: [1, 2], fair: [3, 4], score: 15 },
              ],
            },
          },
        ],
      }
    : params.get("marks")
    ? { enabled: true, active: 0, profiles: [{ name: "Ranger", brick: ["monsters deal #% of damage as extra fire"], danger: ["players are periodically cursed with elemental weakness"], wanted: ["#% increased monster damage"], ...(params.get("stats") && { stats: { revives: { brick: { to: 0 } }, itemRarity: { good: 10, best: 40 }, packSize: { good: 15, best: 21 }, dropChance: { good: 70, best: 100 }, monsterRarity: { danger: { from: 60 } } } }) }, { name: "Witch", danger: [], wanted: [] }], stats: { enabled: !!params.get("stats") } }
    : { enabled: true, active: 0, profiles: [{ name: "Default", danger: [], wanted: [] }] },
  // &expedition=1: a tier and a text changed, an entry deleted, one added.
  expedition: (params.get("expedition")
    ? { "rumour:stardrinker": { tier: "S", text: "My favourite: always worth the trip." }, "rumour:endless-cliffs": { removed: true }, "own-1": { kind: "rumour", name: "A rumour of my own...", detail: "Some island", tier: "C", text: "What I think of it." } }
    : {}) as Record<string, object>,
  screenRead: true,
  screenReadBest: true,
  screenReadBestColor: params.get("best") ?? "#2fd6a6",
  screenReadColumnColor: params.get("column") ?? "",
  tooltipMarks: { enabled: true, delayMs: 50, tierLabels: true, tiers: [1, 2], tierColor: "#ffc53d", good: "#8fd6a8", fair: "#f0a65a", low: "#ff7a6b" },
  tooltipNotices: [],
  // &colors=dark: a user's own colours, hard to read on the panes (they are lightened where they are drawn).
  textColors: params.get("colors") ? { currentMods: "#5a2bd0", possibleMods: "#6b7a2a", canRoll: "#0f6b2f", destructive: "#8a1010", priceBars: "#ff2fd0" } : { currentMods: "#8888ff", possibleMods: "#c9c2ad", canRoll: "#7bc67b", destructive: "#e05a4f", priceBars: "#4f8f7b" },
  defaultCurrencies: (params.get("pick") ?? "").split(",").filter(Boolean),
  currencyMulti: params.get("multi") === "1",
  prices: { enabled: true, league: "", units: (params.get("units") ?? "exalted").split(",") },
  trade: { sameBase: false, minPercent: 100, saleType: "securable", tickTierMin: 1, tickTier: 2, bestTiers: 2, listings: 10, totals: "both", uniqueTicks: "rolled", uniqueCorrupted: params.get("uniqueCorrupted") === "any" ? "any" : "item", waystoneTicks: "stats", alwaysTick: [], startTicks: "settings", account: "", rarityFilter: "normal-magic", view: params.get("simple") || params.get("setup") === "new" ? "simple" : "full" },
  chatCommands: params.get("chat") === "1",
  travelAccepted: 0,
  tradeLogin: 0,
  playedCommand: params.get("played") === "1",
  // &own=1: chat commands of the user's own, ready, off and incomplete (&own=20: the most there can be).
  customCommands: Array.from({ length: params.get("own") === "1" ? 4 : Number(params.get("own") ?? 0) }, (_, i) => {
    const none = { code: "", vk: 0, modifiers: [], label: "Not set" };
    const key = (n: number) => ({ code: `F${n}`, vk: 0x6f + n, modifiers: [], label: `F${n}` });
    return [
      { id: 1, text: "/kills", enabled: true, key: key(6), altKey: { code: "MouseBack", vk: 5, modifiers: ["Ctrl"], label: "Ctrl + Mouse back" } },
      { id: 2, text: "/exit", enabled: false, key: key(7), altKey: none },
      { id: 3, text: "thanks", enabled: true, key: key(8), altKey: none },
      { id: 4, text: "/passives", enabled: true, key: { code: "KeyK", vk: 0x4b, modifiers: [], label: "K" }, altKey: key(5) },
    ][i] ?? { id: i + 1, text: "", enabled: true, key: none, altKey: none };
  }),
  altShortcuts: Object.fromEntries(
    ["modCheck", "modCheckSticky", "screenRead", "tradeSearch", "tradeSite", "compare", "hideout", "keepOpen", "closeOverlay", "showWindow", "notepad", "advancedCrafting", "advancedTrading"].map((k) => [
      k,
      k === "modCheck" && params.get("alt") ? { code: "Mouse4", vk: 0x05, modifiers: [], label: "Mouse Back" } : { code: "", vk: 0, modifiers: [], label: "None" },
    ]),
  ),
  optionsOrder: [],
  optionsCollapsed: [],
  optionsHidden: [],
  checkUpdates: true,
  quitWithGame: false,
  lastUpdateCheck: Math.floor(Date.now() / 1000),
  supporter: null,
  lastSeenVersion: params.get("seen") ?? (params.get("setup") === "new" ? (params.get("version") ?? "0.1.0") : "0.3.6"),
  setupDone: !params.get("setup"),
  setupOpened: false,
  newPlayer: params.get("setup") === "new",
};

// The overlay view loads with ?view=overlay, like the real overlay window.
if (view === "overlay" && !location.search.includes("view=overlay")) history.replaceState(null, "", `?view=overlay&${location.search.slice(1)}`);
mockWindows(view === "overlay" ? "overlay" : "main");
interface Saved { id: string; kind: string; name: string; [key: string]: unknown }
/** The saved crafts and trades, kept while the page is open. */
let saved: Saved[] = [];
let autostart = params.get("setup") !== "new";
let travel = { on: ["on", "login"].includes(params.get("travel") ?? ""), login: ["login", "saved"].includes(params.get("travel") ?? ""), state: params.get("login") ?? "unknown", doubt: params.has("doubt") };
mockIPC(
  (cmd, args) => {
    switch (cmd) {
      case "get_settings":
        return settings;
      case "save_settings":
        // Kept, so the next read sees it (as the app does).
        Object.assign(settings, applyWithNotes(settings, (args as { changes: object }).changes));
        void emit("settings-changed", structuredClone(settings));
        return structuredClone(settings);
      case "saved_list":
        return { entries: saved.filter((e) => e.kind === (args as { kind: string }).kind).map(({ data: _data, ...e }) => e), unreadable: 0, source: "saved" };
      case "saved_get":
        return structuredClone(saved.find((e) => e.id === (args as { id: string }).id));
      case "saved_put": {
        const { entry } = args as { entry: Saved };
        saved = [...saved.filter((e) => e.id !== entry.id), JSON.parse(JSON.stringify(entry))];
        return;
      }
      case "saved_rename":
        saved = saved.map((e) => (e.id === (args as { id: string }).id ? { ...e, name: (args as { name: string }).name } : e));
        return;
      case "saved_delete":
        saved = saved.filter((e) => e.id !== (args as { id: string }).id);
        return;
      case "price_leagues":
        return [
          { name: "Conquerors of Wraeclast", displayName: "Conquerors of Wraeclast", hardcore: false, indexed: true },
          { name: "HC Conquerors of Wraeclast", displayName: "HC Conquerors of Wraeclast", hardcore: true, indexed: false },
          { name: "Standard", displayName: "Standard", hardcore: false, indexed: false },
          { name: "Hardcore", displayName: "Hardcore", hardcore: true, indexed: false },
          { name: "Early Access", displayName: "Early Access", hardcore: false, indexed: false },
        ];
      case "price_overview":
        // &missing=Runes,Idols: these poe.ninja categories don't answer.
        if (params.get("missing")?.split(",").includes((args as { category: string }).category)) throw new Error("no answer");
        // Prices in divines (sample values).
        return {
          items: [
            { id: "divine", name: "Divine Orb", detailsId: "divine-orb" }, { id: "exalted", name: "Exalted Orb" }, { id: "chaos", name: "Chaos Orb" },
            { id: "greater-chaos", name: "Greater Chaos Orb" }, { id: "annul", name: "Orb of Annulment" },
            // poe.ninja, 28 December 2026.
            ...((args as { category: string }).category === "LineageSupportGems" ? [{ id: "xibaquas-rending", name: "Xibaqua's Rending", detailsId: "xibaquas-rending" }] : []),
            { id: "regal", name: "Regal Orb" }, { id: "alch", name: "Orb of Alchemy", detailsId: "orb-of-alchemy" },
            // The Potent ones without a price, on purpose.
            ...[...EMOTIONS, ...Object.keys(RECIPE_PRICES)].map((name) => ({ id: name, name })),
            ...stashNames.map((name) => ({ id: name, name })),
          ],
          lines: [
            { id: "divine", primaryValue: 1, volumePrimaryValue: 4.8, sparkline: { totalChange: 12.4, data: [0, 1.5, 3, 2.2, 6, 9.1, 12.4] } },
            { id: "exalted", primaryValue: 0.00667 }, { id: "chaos", primaryValue: 0.0383 },
            { id: "greater-chaos", primaryValue: 0.21 }, { id: "annul", primaryValue: 0.12 },
            ...((args as { category: string }).category === "LineageSupportGems" ? [{ id: "xibaquas-rending", primaryValue: 0.09575, volumePrimaryValue: 3.43, sparkline: { totalChange: -46.33, data: [-17.15, -9.77, 28.41, -20.99, -40.14, -31.93, -46.33] } }] : []),
            { id: "regal", primaryValue: 0.0021 }, { id: "alch", primaryValue: 0.0018 },
            ...EMOTIONS.map((id, i) => ({ id, primaryValue: 0.002 * (i + 1) ** 2 })),
            ...Object.entries(RECIPE_PRICES).map(([id, primaryValue]) => ({ id, primaryValue })),
            ...stashNames.map((id, i) => ({ id, primaryValue: 0.0002 * (i + 1) ** 2 })),
          ],
        };
      // poe.ninja's answer of 27 December 2026. &pairs=same|few|none: the same once rounded, hardly traded, no answer.
      case "price_details": {
        const kind = params.get("pairs");
        if (kind === "none") throw new Error("no answer");
        const volume = kind === "few" ? 0.004 : 1;
        return {
          core: { primary: "divine", rates: kind === "same" ? { exalted: 500, chaos: 25 } : { exalted: 376.8, chaos: 25.13 } },
          pairs: (args as { id: string }).id === "divine-orb" ? [
            { id: "exalted", rate: 376.8, volumePrimaryValue: 13796 * volume },
            { id: "chaos", rate: 25.1, volumePrimaryValue: 9210 * volume },
          ] : [
            { id: "divine", rate: kind === "same" ? 0.004 : 0.004003, volumePrimaryValue: 442.8 * volume },
            { id: "exalted", rate: kind === "same" ? 2 : 1.5, volumePrimaryValue: kind === "thin" ? 4 : 142.3 * volume },
            { id: "chaos", rate: kind === "same" ? 0.1 : 0.08829, volumePrimaryValue: 428.2 * volume },
          ],
        };
      }
      // &travel=on|login: turned on, without or with a (made up) login; saved: the login alone. &login=recognised|ignored|refused, &doubt.
      case "travel_status":
      case "travel_login_again":
        return travel;
      case "travel_turn_on":
        travel = { ...travel, on: true };
        return travel;
      case "travel_turn_off":
        travel = { ...travel, on: false };
        return travel;
      case "travel_sign_in":
      case "travel_sign_out":
        travel = { on: cmd === "travel_sign_in" && travel.on, login: cmd === "travel_sign_in", state: "unknown", doubt: false };
        return travel;
      case "trade_travel":
        // &refuse=…: the error of the app.
        if (params.get("refuse")) throw params.get("refuse");
        return;
      case "trade_exchange":
        return {
          total: 562,
          result: Object.fromEntries(
            ["Oswald", "MistyRain", "Kiwi_Bow", "Tarn", "Farrow"].map((name, i) => [
              `x${i}`,
              {
                id: `x${i}`,
                listing: {
                  hideout_token: travel.login ? "demo" : undefined,
                  indexed: new Date(Date.now() - (i + 1) * 33 * 60000).toISOString(),
                  account: { name: `${name}#1234`, lastCharacterName: name },
                  offers: [{ exchange: { currency: "exalted", amount: [148, 149, 150, 152, 155][i] }, item: { currency: "divine", amount: 1, stock: [3, 12, 40, 7, 25][i] } }],
                },
              },
            ]),
          ),
        };
      case "trade_search":
        // &refused=visitor, login or account: too heavy a search.
        if (params.get("refused")) throw `heavy:${params.get("refused")}`;
        // &wait=…: the trade site asks to wait. &age=…: the same search, reused (Refresh sends it).
        if (params.get("wait")) throw `wait:${params.get("wait")}`;
        // &none=1: nothing listed.
        if (params.get("none")) return { id: "demo", total: 0, result: [] };
        if (params.get("age") && !(args as { fresh: boolean }).fresh) return { id: "demo", total: 1234, result: Array.from({ length: 30 }, (_, i) => `l${i}`), age: Number(params.get("age")) };
        // &asks=4,5,40:exalted: these listings alone, a seller each (&total=: how many the site found).
        if (asks) return { id: "demo", total: Number(params.get("total") ?? asks.length), result: asks.map((_, i) => `l${i}`) };
        if (params.get("slow")) return new Promise(() => {});
        return { id: "demo", total: 1234, result: Array.from({ length: 30 }, (_, i) => `l${i}`) };
      case "trade_fetch":
        return (args as { ids: string[] }).ids.map((id, i) => ({
          id,
          listing: {
            price: asks ? { amount: Number(asks[i]!.split(":")[0]), currency: asks[i]!.split(":")[1] ?? "divine" } : { amount: [1, 1, 2, 3, 3, 5, 8, 10, 15, 20][i] ?? 25, currency: i < 7 ? "exalted" : "divine" },
            account: { name: `${["Oswald", "MistyRain", "Kiwi_Bow", "Tarn", "Farrow", "Isolde", "Bram", "Nettle", "Corvin", "Wren"][i % (asks ? 10 : 4)]}#1234` },
            hideout_token: travel.login ? "demo" : undefined,
            whisper: i % 3 ? undefined : "@Oswald Hi, I would like to buy…",
            indexed: new Date(Date.now() - (i + 1) * 47 * 60000).toISOString(),
          },
          item: {
            ilvl: 80,
            name: ["Eagle Core", "Storm Bolt", "Dread Thirst"][i % 3],
            typeLine: "Siege Crossbow",
            baseType: "Siege Crossbow",
            rarity: "Rare",
            properties: [
              { name: "[Crossbow]", values: [] },
              { name: "[Quality]", values: [["+20%", 1]] },
              { name: "[Physical] Damage", values: [["48-191", 1]] },
              { name: "[Critical|Critical Hit] Chance", values: [["5.00%", 0]] },
              { name: "Attacks per Second", values: [["1.65", 0]] },
            ],
            extended: { pdps: 210 - 4 * i, edps: 0 },
            implicitMods: ["Grenade Skills have +1 Cooldown Use"],
            explicitMods: [
              { description: `Adds ${18 + (9 - i)} to ${31 + 2 * (9 - i)} [Physical] Damage`, hash: "stat.explicit.stat_1940865751", mods: [{ tier: "P3" }] },
              { description: "Leeches 5.49% of [Physical] Damage as Mana", hash: "stat.explicit.stat_669069897", mods: [{ tier: "S4" }] },
              { description: "Gain 35 Mana per enemy killed", hash: "stat.explicit.stat_1368271171", mods: [{ tier: "S2" }] },
              { description: "+30% to [Fire] Resistance", hash: "stat.explicit.stat_3372524247", mods: [{ tier: `S${(i % 6) + 1}` }] },
            ],
          },
        }));
      // A screen note (view=note): unlocked unless locked=1; moves and resizes are only recorded.
      case "read_note":
        return {
          text: params.get("note") ?? "poison nodes",
          details: { mode: "text", lines: [], title: "", showTitle: false, appearance: { pinned: true, font: "sans-serif", size: 20, color: "#e8e2d0", background: 0.8, x: 100, y: 200, width: 320, height: 180 } },
          unlocked: params.get("locked") !== "1",
          language: settings.language,
        };
      case "move_note":
      case "resize_note":
      case "edit_note":
        ((window as unknown as { noteCalls?: unknown[] }).noteCalls ??= []).push({ cmd, ...(args as object) });
        return null;
      case "screen_read_stash":
        return stashPixels;
      case "show_labels":
        return emit("labels", args);
      // src/ritual. &ritual=<json>: what the option says of itself.
      case "ritual_status":
      case "ritual_download":
      case "ritual_cancel":
      case "ritual_turn":
        return { on: false, set: null, job: null, unfinished: null, folder: "C:\\Users\\…\\ritual-beta", ...JSON.parse(params.get("ritual") ?? "{}") };
      case "ritual_quotes": {
        const quote = (base: string, value: number, wide = false) => ({ base, value, listings: 60, corrupted: false, wide });
        return { league: (args as { league: string }).league, at: Date.now(), quotes: { "Ashen Stride": [quote("One", 1), quote("Two", 6)], "Dusk Plate": [quote("One", 0.02)], "Hollow Bow": [quote("One", 2, true)] } };
      }
      case "show_ritual":
        return emit("ritual", { session: 1, left: 0, top: 0, layer: (args as { layer: unknown }).layer });
      // Its options are read once here; the column goes where the window usually ends.
      case "well_options": {
        const { left, top, right, bottom, height } = (args as { options: Record<"left" | "top" | "right" | "bottom" | "height", number> }).options;
        return { reads: [], area: [left, top, right, bottom], side: right + Math.round(height / 2) };
      }
      case "overlay_room":
        return { width: Number(params.get("maxw") ?? 4000), height: Number(params.get("maxh") ?? 4000) };
      case "take_pending_crash":
        return params.get("crash") ? "called `Option::unwrap()` on a `None` value (src\\overlay.rs:120:42)" : null;
      case "tooltip_readable":
        // &game=ko: the game's language, known from an item copied. &unreadable=1: Windows can't read it.
        return { language: params.get("game"), readable: !params.get("unreadable") };
      case "supporter_status":
        // &supporter=1: a donor, without the donate bar.
        return params.get("supporter") === "1";
      case "plugin:app|version":
        return params.get("version") ?? "0.1.0";
      case "open_by_itself":
        return true;
      case "plugin:autostart|is_enabled":
        return autostart;
      case "plugin:autostart|enable":
      case "plugin:autostart|disable":
        autostart = cmd.endsWith("|enable");
        return null;
      default:
        return WINDOW_ANSWERS[cmd] ?? null;
    }
  },
  { shouldMockEvents: true },
);

// &unread=n: that many more currencies the last read couldn't read.
// &wealth=1: sample Wealth data (never over existing data), and its panel opened. &played=1: with its button.
if (params.get("wealth") && !["lazypoe2-wealth-v2", "lazypoe2-wealth-v3"].some((key) => localStorage.getItem(key))) {
  const league = "Conquerors of Wraeclast", day = 86_400_000, start = Date.now() - 3 * day;
  // The other fixed tabs, one of each kind: read once a day from the second day.
  const others: { id: string; name: string; kind: string; held: Record<string, [count: number, price: number]> }[] = [
    { id: "t3", name: "Essences", kind: "essence", held: { "Perfect Essence of the Body": [3, 0.42], "Greater Essence of Haste": [14, 0.031], "Essence of Horror": [2, 0.65], "Lesser Essence of Ice": [87, 0.0006], "Perfect Essence of Flames": [0, 0.11] } },
    { id: "t4", name: "Runes", kind: "runes", held: { "Greater Rune of Leadership": [4, 0.27], "Greater Iron Rune": [22, 0.012], "Greater Storm Rune": [9, 0.008], "Farrul's Rune of Grace": [0, 1.4] } },
    { id: "t5", name: "Breach: Catalysts", kind: "breach", held: { "Breach Splinter": [212, 0.0041], "Flesh Catalyst": [36, 0.0052], "Neural Catalyst": [18, 0.0074] } },
    { id: "t6", name: "Ritual", kind: "ritual", held: { "Omen of Whittling": [2, 1.9], "Omen of Sinistral Erasure": [1, 1.1], "Omen of Refreshment": [11, 0.004] } },
  ];
  const values = { ...Object.fromEntries(others.flatMap((tab) => Object.entries(tab.held).map(([name, [, price]]) => [name, price]))), "Orb of Transmutation": 0.0018, "Chaos Orb": 0.0383, "Exalted Orb": 0.00667, "Divine Orb": 1, "Regal Orb": 0.0021 };
  const exact = (value: number) => ({ kind: "exact", value });
  const points = [0, 1, 2, 3].map((i) => ({
    id: `p${i}`, league, at: start + i * day, tabId: "t1",
    readings: {
      t1: { at: start + i * day, counts: {
        "Orb of Transmutation": exact(204), "Chaos Orb": exact(40 + i * 9), "Exalted Orb": { kind: "approximate", lower: 1200, upperExclusive: 1300 },
        "Divine Orb": exact(12 + i * 5), "Regal Orb": { kind: "unknown" }, "Orb of Alchemy": exact(31),
        ...Object.fromEntries(["Perfect Exalted Orb", "Greater Orb of Transmutation", "Perfect Orb of Augmentation", "Greater Jeweller's Orb"].slice(0, Number(params.get("unread") ?? 0)).map((n) => [n, { kind: "unknown" }])),
      } },
      ...Object.fromEntries((i ? others : []).map((tab, k) => [tab.id, { at: start + i * day - (4 - k) * 60_000, counts: Object.fromEntries(Object.entries(tab.held).map(([name, [n]]) => [name, exact(i === 3 ? n : Math.floor(n * (0.4 + i * 0.2)))])) }])),
    },
    quote: { fetchedAt: start + i * day, units: { exalted: 0.00667, divine: 1 }, values },
    played: i ? { at: start + i * day - 5000, seconds: 40_000 + i * 5400 } : null,
  }));
  const tabs = [...["Main tab", "Guild tab"].map((name, i) => ({ id: `t${i + 1}`, name, league })), ...others.map(({ id, name, kind }) => ({ id, name, kind, league }))];
  localStorage.setItem("lazypoe2-wealth-v2", JSON.stringify({ version: 2, tabs, points }));
}

document.documentElement.classList.add("screenshot", view);
createApp(App).mount("#app");

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
(async () => {
  await wait(400);
  if (params.get("options")) {
    (document.querySelector(".gear") as HTMLElement | null)?.click();
  } else {
    // &item=none: the shortcut pressed with no item under the cursor.
    if (wanted === "none") await emit("item-copy", { status: "failed", error: "No item", trade: params.get("trade") ?? undefined });
    else await emit("item-copy", { status: "copied", text: itemText, trade: (params.get("trade") as "panel" | null) ?? undefined });
    await wait(200);
    if (view === "overlay") (document.querySelector(".currency-toggle") as HTMLElement | null)?.click();
  }
  // &notice=alone|item: the colours with Alt just used in this language of the game (&game=ko), without an overlay or over the item's.
  if (params.get("notice")) {
    if (params.get("notice") === "alone") await emit("overlay-hidden", "overlay");
    await emit("tooltip-notice", { window: "overlay", language: params.get("game"), readable: !params.get("unreadable") });
  }
  // &stash=<image of your own, in private/>: a screen read of the game's Currency tab, over that image
  // (its left part, the whole height of the game window).
  if (params.get("stash")) {
    const picture = new Image();
    picture.src = params.get("stash")!;
    await picture.decode();
    const { naturalWidth, naturalHeight } = picture;
    const width = Math.min(naturalWidth, Math.floor(naturalHeight * 0.65)), height = Math.floor(naturalHeight * 0.75);
    const canvas = Object.assign(document.createElement("canvas"), { width, height }).getContext("2d")!;
    canvas.drawImage(picture, 0, 0);
    const { data } = canvas.getImageData(0, 0, width, height);
    for (let i = 0; i < data.length; i += 4) [data[i], data[i + 2]] = [data[i + 2]!, data[i]!];
    stashPixels = data.buffer;
    document.body.replaceChildren(Object.assign(picture, { style: `position:absolute;left:0;top:0;width:${naturalWidth / devicePixelRatio}px` }));
    createApp(LabelsView).mount(document.body.appendChild(document.createElement("div")));
    await wait(200);
    await emit("screen-stash", { session: 1, window: "overlay", stash: { width, height, x: 0, y: 0, game: { width: Math.round((naturalHeight * 16) / 9), height: naturalHeight } } });
    await emit("screen-read", { lines: [], error: null, window: "overlay", session: 1 });
  }
  // &screen=well|options|none: a screen read at the Well of Souls (Cavalry Boots), its labels over
  // the page: with the item's tooltip, with the options only (item=none: not recognised), with
  // nothing readable (the panel). &screen=runeshape: the Runeshape window's gems, at the places of a real
  // 1440 px high screen (&gamescale=1.5: of a higher one); a click on a label stands for the mouse hook's.
  const screen = params.get("screen");
  if (screen) {
    createApp(LabelsView).mount(document.body.appendChild(document.createElement("div")));
    await wait(200);
    const at = (text: string, x: number, y: number, width: number) => ({ text, x, y, width, height: 28 });
    const tooltip = [at("CAVALRY BOOTS", 1270, 20, 296), at("BOOTS", 1370, 93, 98), at("EVASION RATING: 233", 1246, 138, 345), at("TAKE THIS ITEM TO THE WELL OF SOULS TO REVEAL THE DESECRATED MODIFIER", 797, 570, 1240)];
    const options = [at("42% INCREASED EVASION RATING", 380, 1003, 532), at("+153 TO EVASION RATING", 444, 1165, 405), at("41% INCREASED EVASION RATING", 380, 1303, 532), at("+98 TO STUN THRESHOLD", 444, 1348, 404)];
    const scale = Number(params.get("gamescale") ?? 1);
    const reward = (text: string, y: number, width: number) => ({ text, x: (671 - width) * scale, y: (y - 13) * scale, width: width * scale, height: 27 * scale });
    const rewards = [reward("Skill Level 20: Skyfall", 163, 233), reward("Skill Level 20: Triskelion Cascade", 271, 368), reward("Skill Level 20: Runic Reprieve", 379, 326), reward("Skill Level 20: Leylines", 487, 248), reward("Skill Level Z0: Animus Exchange", 595, 357), reward("Support: Healing Runes", 653, 266), reward("Skill: Skyfall", 716, 136), reward("Skill: Triskelion Cascade", 779, 271)];
    if (screen === "runeshape") document.addEventListener("click", (e) => {
      const tags = [...document.querySelectorAll(".tag")];
      const at = tags.indexOf((e.target as HTMLElement).closest(".tag")!);
      if (at >= 0) void emit("label-press", String(at));
    });
    // &screen=ritual: made-up rewards, at the places of a real 1440 px high screen. &state=missing.
    if (screen === "ritual") {
      const cell = 70 * scale;
      const reward = (c: number, r: number, w: number, h: number, kind: string | null, name: string | null) => ({ x: Math.round(409 * scale + c * cell), y: Math.round(356 * scale + r * cell), width: w * cell, height: h * cell, kind, name });
      const all = [reward(0, 0, 2, 2, "unique", "Dusk Plate"), reward(2, 0, 2, 3, "unique", "Ashen Stride"), reward(0, 2, 2, 3, "unique", "Hollow Bow"), reward(0, 5, 1, 1, "omen", "Omen of Sinistral Exaltation"), reward(1, 5, 1, 1, "omen", "Omen of Catalysing Exaltation"), reward(0, 6, 1, 1, null, null), reward(0, 7, 2, 2, "unique", "Unknown Shield"), reward(0, 9, 1, 1, "stack", "Greater Exalted Orb")];
      const state = params.get("state") ?? "ready";
      await wait(300);
      await emit("screen-read", { lines: [], error: null, window: "overlay", session: 1, ritual: { state, right: Math.round(1250 * scale), top: Math.round(356 * scale), bottom: Math.round(1057 * scale), cell, rewards: state === "ready" ? all : [] } });
      return;
    }
    const lines = screen === "runeshape" ? rewards : screen === "none" ? [at("Inventory", 20, 20, 90)] : [...(screen === "well" ? tooltip : []), ...options];
    await emit("screen-read", { lines, error: null, window: "overlay", session: 1 });
  }
  await nextTick();
  await wait(300);
  // &edit=<text>: opens the item check editor of the modifier line holding that text.
  const edit = params.get("edit");
  if (edit) [...document.querySelectorAll<HTMLElement>("li.rule-click")].find((li) => li.innerText.includes(edit))?.click();
  // &scroll=<selector>: brings that part of the page to the top (for screenshots of the options).
  const scroll = params.get("scroll");
  if (scroll) document.querySelector(scroll)?.closest(".option")?.scrollIntoView();
  // &search=<text>: types it in the first search box of that part.
  const search = params.get("search");
  if (scroll && search) {
    const box = document.querySelector<HTMLInputElement>(`${scroll} input[type=search]`);
    if (box) {
      box.value = search;
      box.dispatchEvent(new Event("input"));
    }
  }
  // &search=: the Stash search, from its button in the main window or its tab in the overlay.
  if (params.get("search")) ([...document.querySelectorAll(".wealth-access, .tabs button")].find((b) => b.textContent?.includes(t("Stash search"))) as HTMLElement | undefined)?.click();
  if (params.get("wealth")) (document.querySelector(".wealth-access") as HTMLElement | null)?.click();
  await wait(100);
  // &click=<selector>|<selector>: clicks them one after the other.
  for (const selector of (params.get("click") ?? "").split("|").filter(Boolean)) {
    (document.querySelector(selector) as HTMLElement | null)?.click();
    await wait(150);
  }
  // &switch=es: picks that language in the options' menu, as a user does.
  const menu = document.querySelector<HTMLSelectElement>("select.language");
  if (params.get("switch") && menu) {
    menu.value = params.get("switch")!;
    menu.dispatchEvent(new Event("change"));
  }
  await wait(300);
  // &overflow=1: lists the texts cut or wider than their box, over the page.
  if (params.get("overflow")) {
    const wide = [...document.querySelectorAll<HTMLElement>("#app *")].filter((el) => el.clientWidth && el.scrollWidth > el.clientWidth + 1 && getComputedStyle(el).overflowX !== "visible");
    const out = [...document.querySelectorAll<HTMLElement>("#app button, #app label, #app h1, #app h2, #app p, #app th, #app select")].filter((el) => el.getBoundingClientRect().right > innerWidth + 1);
    const report = document.createElement("pre");
    report.id = "overflow";
    report.hidden = true;
    report.textContent = [...wide, ...out].map((el) => `${el.tagName.toLowerCase()}.${el.className} ${el.scrollWidth}/${el.clientWidth} ${(el.textContent ?? "").trim().slice(0, 60)}`).join("\n");
    document.body.append(report);
  }
  document.title = "ready";
})();
