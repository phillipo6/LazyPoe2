<script setup lang="ts">
import AppIcon from "./AppIcon.vue";
// Help page of the main window ("?" in the title bar): each feature, its shortcut (as set in the
// options) and how to use it, in a few steps.
import type { IconName } from "../icons";
import { computed } from "vue";
import { t } from "../i18n";
import { openUrl } from "@tauri-apps/plugin-opener";
import { DISCORD_URL } from "../links";
import type { Binding, Settings } from "../settings";

const props = defineProps<{ settings: Settings | null }>();
const emit = defineEmits<{ openOptions: [] }>();

interface Section {
  icon: IconName;
  title: string;
  /** The feature's shortcut, if it has one. */
  key?: Binding;
  steps: string[];
  /** With a button to the Discord server, where the steps ask for a report. */
  discord?: boolean;
}

/** "Alt + V", or a placeholder when the shortcut isn't set. */
const keyLabel = (b?: Binding) => (b?.code ? b.label : t("(no key set)"));

const sections = computed<Section[]>(() => {
  const s = props.settings;
  const k = s?.shortcuts;
  const mod = keyLabel(k?.modCheck);
  const list: (Section | false)[] = [
    { icon: "palette", title: "Theme", steps: [t("Choose Stained slate (default: coloured glass on dark stone), Stained glass, Slate and gold (sober: dark stone, thin gold lines), Amethyst and gold, or Minimal in Options > Language and window. The theme is saved for all windows; screen note styles and the colours you chose are preserved.")] },
    {
      icon: "settings",
      title: "First setup",
      steps: [
        "For a new player, four short steps: language, shortcuts, price check, then how to try it. Next and Back move between them.",
        "If you already used LazyPoe2, one screen shows your settings as they are: Keep these settings closes it without changing anything, Change opens one of them, Go step by step goes through them all.",
        "Each choice is saved as you make it. Skip setup, or the window's cross, ends it: it doesn't open by itself again. Open the setup, at the top of the options, brings it back.",
        "It never opens over the game: if the game runs, it waits until you close it or open LazyPoe2 yourself. When you go back to the game half way, it waits where you were. What's new comes after it.",
      ].map((step) => t(step)),
    },
    { icon: "globe", title: "Language", steps: [t("Choose English, French, Spanish, Russian, Korean or Traditional Chinese in Options > Language and window. An item copied from a game in one of these languages is read whatever the interface language. Spanish, Russian, Korean and Traditional Chinese are in beta: translated by AI, in languages the developer doesn't speak. Mistakes are likely and some names can stay in English: please report them on GitHub or Discord, with the buttons under the language.")] },
    { icon: "notebook-pen", title: "Notepad", key: k?.notepad, steps: ["Give each note a title to recognize it in Notepad (untitled notes show as Note 1, Note 2…); tick Show title on screen note to add it as a header on the screen note. Choose plain text, bullets or tasks with a priority per line. Show screen note keeps it visible; while the main menu is focused, drag it to move it, or drag its edges or bottom-right corner to resize it (each note keeps its own size). Otherwise the whole note is locked and clicks pass through. Edit tasks and style in Notepad, or double-click an unlocked screen note to open it there; Hide screen note, the × on an unlocked screen note, or Delete removes it from the screen; only Delete, once confirmed, erases it from Notepad.","Open Notepad from the main window or assign its shortcut in Options → Shortcuts; no key is assigned by default.","Choose title, format and screen style under New text, then choose Save text. Background opacity is always available; new notes start at 0 (transparent background, visible text). Cancel discards unsaved changes. Edit text updates an entry; Delete asks for confirmation, then removes it. Saved entries persist locally on this device.","Copy puts the exact saved text on the clipboard. You can prepare regex rules with poe.re; Notepad never runs regex automatically or sends text to the game."].map(step => t(step)) },
    {
      icon: "coins", title: "Wealth",
      steps: [
        "Refresh reads the fixed stash tab open in the game and recognises it by itself: Currency, Expedition, Breach, Abyss, Fragments, Essences, Delirium, Ritual, runes and other socketable items. Each click reads one tab, or one of its pages: the others keep their last reading, and the total adds them all.",
        "Send /played sends the existing command once and waits up to 5 seconds for Client.txt. Wealth returns with success or an error while the game remains in front; Refresh stays a separate click.",
        "Closing, minimizing or leaving Wealth cancels the automatic return. Switching to another application prevents focus being taken: reopen Wealth manually to see the result. A late answer never reopens it or sends another command.",
        "The game window can be 1080 to 2880 px high, 4K and ultrawide included. An amount that can't be read for certain, often over bright item art, is shown as unreadable and left out of the total. An empty slot counts as 0; one that isn't recognised for certain is shown as unreadable too.",
        "The history keeps the last 600 readings of each league, on this PC only. Past that, the oldest reading of that league is removed; other leagues keep theirs.",
      ].map((step) => t(step)),
    },
    {
      icon: "search",
      title: "Mod check",
      key: k?.modCheck,
      steps: [
        "In game, hover an item and press {key}: the overlay shows its prefixes and suffixes with their tiers, its implicits, enchantments, runes and granted skills, and every modifier that can still roll.",
        "Click a currency in the bar on the right (Exalted, Chaos, essences, Abyssal bones…) to see what it can add or remove. Some have versions (Greater, Perfect) and omens.",
        "Your tier rules colour the modifiers: click a modifier to mark its tiers ★ good, ⚠ fair or ⛔ low, for every item or only this item type.",
        "Implicits too: click one to mark it. It has no tier, so its marks go by its value (13 and up ★ good, for example), or are one colour whatever the value. It has no gear score points until you type some; they are added to the score and to the potential, but an implicit never fills a slot nor counts in the average.",
        "Gear score potential: an unfinished item also shows the score it would have if its free slots were filled with modifiers as good, on average, as the ones it has. Its verdict and colour then follow the potential. It is an estimate, not a promise of what crafting will give. It needs at least 3 modifiers with points, and an item that can still be modified. The comparison, your saved gear and the price check's listings keep the score alone.",
        "Options → Item check can show a percentage beside each modifier, off by default: its value divided by the best one possible on this base, all tiers together. When the item level is too low for the best tier, the best stays the same and the hover text gives what this level allows. With several values, it is their average. The gear score doesn't use it.",
      ].map((step) => t(step, { key: mod })),
    },
    {
      icon: "hammer",
      title: "Reforging (Forgemarks, Bloodvials)",
      steps: [
        "In the mod check, click the Reforging icon in the currency bar: only the materials your item can use show.",
        "Pick Forgemark, Greater, Perfect, Upgrading or Bloodmark: the modifiers you can mark are struck through, and the lists show what reforging can turn them into.",
      ].map((step) => t(step)),
    },
    {
      icon: "hammer",
      title: "Advanced Crafting",
      key: k?.advancedCrafting,
      steps: [
        "Open it with the hammer button on an item, with the Advanced Crafting button of its price check, or with its own shortcut: it has none until you choose one in Options → Shortcuts.",
        "At first, only the methods that work on the item as it is now are listed. Untick “Only what works on this item” to see the others, each with the reason.",
        "Open a family or search a method. ✓ works on the item as it is now, ? depends on something the copy doesn't say, ✗ doesn't work and says why.",
        "Pick a method, its omens, then the result: the simulated item changes and the next methods follow it. Undo last step, Reset to the copied item, and the total cost are beside it.",
        "Two opposite omens can't be active together: the last one clicked stays. An omen that would do nothing on the item is greyed out, says why and isn't counted in the cost.",
        "When a method removes or changes a modifier, click that modifier on the item to mark it, then pick the result that takes its place. Click it again to unmark it.",
        "An amulet: open Instilling, search a passive skill by name or effect, or place three Liquid Emotions in order to see what they give. Its emotions and their total price are shown, then Add this step puts it on the simulated amulet, in the place of the one already there.",
        "Some results are yours to enter, and say so: which socketed augment is replaced, what a Vaal Orb did that LazyPoe2's data doesn't have, the tier a resistance Flux gave.",
        "After a quality change, Armour, Evasion Rating, Energy Shield and physical damage are recalculated, as long as no modifier changed before it.",
        "What the steps added or changed on the simulated item is lit, with a tag: Added, Upgraded, Rerolled… The modifiers of the copied item keep their colour.",
        "Method 1 (experimental): choose the modifiers you want, BIG MOD 1 and 2 first, then Guide me. A list greys out what can't go with the rest of your goal, and says why. It reads the item as it is, says the next step of the chart, why, and what to do if it fails. Open this step prepares its currency and omens; add the result you got, or copy the item again. The goal stays while the item is open, but isn't part of a saved craft.",
        "Guided recipes (experimental): one for rings, one for helmets with Energy Shield only, one for body armours with Armour only or Evasion only. Tick the modifiers you accept and their worst tier, then Guide me: LazyPoe2 reads the item, even one already begun, and says the next step, why, its omens and what to do if it fails. Prices and gambles stay your choice, and what isn't confirmed says so. Marking at the Reforging Bench is for good, and comes only once.",
        "Saved crafts, at the top: Save keeps the item, every step and what you marked, under a name. Open one to go on with it, without copying the item again; its cost follows the current prices. With no item under the cursor, the shortcut opens this list.",
        "It is a simulation: nothing is done in the game. Where the rules, the chances or the results aren't known, it says so and stops instead of guessing.",
      ].map((step) => t(step)),
    },
    {
      icon: "search",
      title: "Advanced Trading",
      key: k?.advancedTrading,
      steps: [
        "Open it with the Advanced Trading button of a price check, or with its own shortcut: it has none until you choose one in Options → Shortcuts. With no item under the cursor, the shortcut opens an empty search.",
        "Fill the sections as on the trade site, or type in Find a filter or a modifier. The item's own value is beside a filter: click it to search at least that. Active filters are listed at the top: click one to remove it.",
        "Modifiers go in groups: And, Not, If, Count or a weighted sum. Untick a modifier, a group or a section to keep it without applying it.",
        "Press Search: 10 listings come, then 10 more on each click, up to the 100 the trade site gives. Bulk exchange searches currency and other items sold in quantity.",
        "From an item, a ticked modifier has the price check's slider: it sets the lowest value, over the tier's range. For a filter on the left, click the item's value beside its name first. Moving a slider searches nothing; min and max still take any value.",
        "Saved trades, at the top: Save keeps the whole form under a name. Open one to fill the form again; nothing is searched until you press Search. The league is the one of your options, unless you had chosen another one in the form.",
        "Trade site opens the same search in your browser. Live search and weighted sums only work there, with your login.",
      ].map((step) => t(step)),
    },
    {
      icon: "coins",
      title: "Price check",
      key: k?.tradeSearch,
      steps: [
        "Hover an item and press {key}: its modifiers show as rows, the best ones already ticked.",
        "Untick a row, move a slider or type a value, then search: the cheapest offers show in the overlay.",
        "Simple and Full, under the item's name, change the view at any moment: the search, its prices and your ticks stay, and nothing is sent to the trade site. Your last choice is kept; Options → Price check has it too. A new player starts in Simple; if you used LazyPoe2 before, yours stays Full until you change it.",
        "Simple shows a suggested price: the middle one of the 10 cheapest listings, each seller counted once, currencies compared at poe.ninja's rates. These are asking prices, not sales: the item may sell for less, or not at all.",
        "There is no suggested price with fewer than 5 sellers, prices too far apart, or currencies whose rate isn't known. The listings stay under it: compare them with yours.",
        "Very broad search, beside the price of a rare or magic item, means that more than 200 listings match, not that their prices are far apart. The cheapest ones may have little in common with your item, which may be worth more: tick more lines for a more accurate price.",
        "In Simple, a line says which filters count in the search without being shown there. Currency shows poe.ninja's price first, and asks for the trade site's sellers only when you press Show the sellers.",
        "The results open at the right of the filters, and each side scrolls on its own. At the edge of the screen, with no other display after it, the window moves left just enough to show them, and goes back once they are closed. When the game is too narrow for both, in a pinned window, or with one column chosen in Options → Overlay, they stay under the filters and the view goes down to them.",
        "Drag Minimum values, under Similar and Exact, to lower or raise every minimum at once, from 50 to 100% of the item's values. Values under 10 and those you set yourself stay. It is for this item only: the next one starts from Options → Price check.",
        "The same search asked again shortly after shows the same result, with its age, and sends nothing: Refresh asks the trade site again. When the site asks to wait, the seconds left are shown.",
        "Open a listing's item with the eye, then “Compare with my item”: what you gain, lose or change by taking it instead of the item you copied. Nothing more is sent to the trade site.",
        "In a comparison, with a listing or with your saved gear, a changed line is green when its value is better and red when it is worse. This follows the game's own tiers: less of a penalty is green too. It keeps its usual colour when LazyPoe2 can't be sure, as with the modifiers of waystones and those of tablets that make the map more dangerous.",
        "On a listing opened with the eye, click a modifier, or its damage, critical hit chance, attacks per second, evasion or energy shield line: the listings are searched again, highest value first. Click again for the lowest first, a third time for the price order; an arrow marks the line sorted. While they aren't sorted by price, a note says the first listings aren't the cheapest. A line without a value (“No Physical Damage”) can't be clicked. Physical DPS, evasion and energy shield are sorted at 20% quality, as the trade site counts them. An order clicked again within 2 minutes sends nothing. Advanced Trading does the same, and its Sort by list follows.",
        "Corrupted, Mirrored, Sanctified, Fractured: choose Yes or No in the lists to keep only these items, or leave them out. They start on “With or without”, except Corrupted for a unique, unidentified or not: a corrupted one is searched among corrupted copies, any other among uncorrupted ones, and a note says so. Your choice stays until you price another item. To start uniques on “With or without” too: Options → Price check.",
        "A waystone is searched by its tier, exactly, and by what it shows: item rarity, pack size, monster rarity, monster effectiveness, waystone drop chance and revives (unless it has none). Its modifiers are in the list, unticked. To start with the tier only, or with the modifiers as on other items: Options → Price check. An unidentified waystone shows none of this: it is searched by its base, which gives its tier.",
        "Normal (white) and magic (blue) items are searched among items of the same rarity; rare ones whatever the rarity. Change it in the Rarity list, or in Options → Price check.",
        "An unidentified item is searched by what is known of it: its base, its rarity and Identified: No. Its modifiers stay hidden, so the prices are those of other unidentified items. A magic one is also searched from its item level. For the others you can tick it, and the tier when one shows.",
        "An unidentified unique: the uniques the trade site lists on its base are shown. Press Price next to one to search identified copies of it; nothing is searched before you press. LazyPoe2 can't tell which one your item is, and the list may be incomplete. “Back to the unidentified item” shows its own prices again.",
        "Enchantments and instilled passive skills have their own rows, unticked at first: tick one to search for it.",
        "The item's sockets have their own rows too. The copy doesn't say if one holds a Socket-Bound augment: the total counts those, Augmentable Sockets doesn't. Both start unticked, except Augmentable Sockets on an exceptional base.",
        "A normal or magic item you can still craft is searched from its own item level, which decides the modifiers it can get. If it is exceptional (quality above the usual 20%, or more sockets than its type usually has), that quality or number of sockets is ticked too. Untick or change any of them.",
        "Rare, unique, corrupted, mirrored and sanctified items: what is exceptional is marked, not ticked.",
        "When nothing is listed, the filters the search used are shown: untick or lower one, then press Search prices. LazyPoe2 doesn't send another search by itself.",
        "Lineage Support Gems: their poe.ninja price shows at the top, with its league, whatever the trade site finds. They are traded at the game's Currency Exchange, which the trade site doesn't list. A gem without any price says so.",
        "Currency, runes, essences, fragments…: their poe.ninja price with the last 7 days, and the exchange's sellers.",
        "Which currency to sell or buy it with: the real rates of poe.ninja in Divine, Exalted and Chaos Orbs, and next to each the nearest whole number, since only whole currency can be traded (\"11× for 1 c\": 11 of the item for one Chaos Orb). Green and red go by the rounded prices, for one and for the stack you copied. To sell, green pays you the most and red the least; to buy, green costs you the least. No colour when the rounded prices are the same or when too little is traded. A price that rounding changes by more than 5% is shown but not compared (one Orb of Alchemy at 1.5 ex, rounded to 2): look at the stack, or copy a larger one.",
        "When a poe.ninja category doesn't answer, the others still show. Options → Prices names the missing ones, asked for again later: an item without a price isn't worth zero.",
      ].map((step) => t(step, { key: keyLabel(k?.tradeSearch) })),
    },
    {
      icon: "globe",
      title: "Trade site",
      key: k?.tradeSite,
      steps: [t("Hover an item and press {key}: the same search opens on the official trade site, in your browser.", { key: keyLabel(k?.tradeSite) })],
    },
    {
      icon: "search",
      title: "Trade-site login",
      steps: [
        "Optional: save your trade-site login in Options → Price check, and your price checks and searches go with your account. Travel to a seller's hideout is a separate choice, off by default.",
        "Since 30 December 2026, the trade site refuses most searches sent without an account: it only accepts very light ones, about two modifiers and no DPS. A login is recommended. The price check tells you when a search is refused for that, or when your saved login has expired.",
        "When the site recognises the account, it allows more searches, not faster ones: up to 60 in 5 minutes instead of 30, but still 15 a minute (measured on 27 December 2026). This isn't guaranteed: GGG can change these limits, and you may still have to wait.",
        "At your own risk: GGG hasn't documented this use of the login for other apps. It gives access to your account: never share it. Sign out deletes it from this PC, and searches go without an account.",
        "One answer without your account never stops your login: LazyPoe2 waits for several signs. When the site really no longer knows it, searches go without your account, the login stays saved, and LazyPoe2 tries it again by itself with one of your later searches, a few times, further and further apart. “Search again with my saved login” tries it at once.",
        "GGG says that logging out of its website and back in changes your POESESSID and makes the previous one invalid. It doesn't say how long one lasts.",
        "One player's account from 2021, not a rule of GGG: a login made with Steam ended with the browser, one made by email with “Remember me” lasted about a month.",
      ].map((step) => t(step)),
    },
    {
      icon: "house",
      title: "Travel to a seller's hideout",
      steps: [
        "Off by default, and at your own risk: read the warning and More information about this in Options → Price check. Save your trade-site login there, then tick the box and turn travel on.",
        "A house button then shows next to the Instant Buyout offers and the exchange's sellers. One click sends one travel request; none is sent without your click.",
        "When the trade site refuses or asks to wait, LazyPoe2 says so and doesn't try again by itself.",
        "Turn off, in the same place, removes the buttons and keeps your login for your searches. Sign out deletes the login and turns travel off.",
      ].map((step) => t(step)),
    },
    {
      icon: "map",
      title: "Map check",
      key: k?.modCheck,
      steps: [
        "Hover a waystone or a tablet and press {key}: it opens on its map check.",
        "Click a modifier to mark it ⛔ brick (your build can't run it), ⚠ dangerous or ★ wanted: the banner then tells you at a glance if the map is safe.",
        "Click a waystone's stat above them (revives, item rarity, drop chance…) to turn on its colours and set its limits: good from, best from, and a range for dangerous or brick, such as brick at 0 revives. The same limits are in Options → Map check, by profile, with the colours. With Alt held, the game's own tooltip takes these colours too, when both the name and the value are read for certain.",
        "Hover one of these stats to see the lowest and the highest it can be on a waystone of that tier with 6 modifiers, and with as many as yours. It is added up from the game's modifiers; revives and monster level have none, so theirs isn't shown.",
      ].map((step) => t(step, { key: mod })),
    },
    {
      icon: "search",
      title: "Stash search",
      steps: [
        "Open it from Stash search in the main window, or copy a waystone with {key} and choose its Stash search tab.",
        "The text refuses your brick and dangerous lines and, if you marked some, asks for at least one of your good ones. Untick a group to leave it out.",
        "Press Copy the text, click the search box of your stash in the game, then press Ctrl + V. LazyPoe2 never types or clicks in the game.",
        "The game takes 250 characters at most. Brick lines go first, then dangerous, then good: each rule that doesn't fit is named above the text.",
        "For waystones only, with the game in English for now. An unidentified waystone can light up: its modifiers can't be read yet. The developer tried it in the game, in English, and it seems to work: check a few waystones before you trust it, and tell us what you see.",
      ].map((step) => t(step, { key: mod })),
    },
    {
      icon: "user",
      title: "Build profiles and backup",
      steps: [
        "Options → Build profiles: one profile per character, each with its own map marks and tier rules.",
        "Options → Backup: export your settings, or only your profiles to share them with a friend. Your account name and supporter code are left out unless you choose otherwise.",
        "Your saved crafts and trades are exported with the settings. Imported, they are added to the ones already there.",
      ].map((step) => t(step)),
    },
    !!s?.screenRead && {
      icon: "eye",
      title: "Screen read (experimental)",
      key: k?.screenRead,
      steps: [
        "Runeshape tome: open it and press {key}: each reward's price shows in a column beside the window. The prices go as soon as you press a key, click or scroll, and after 10 seconds at most. Press {key} again to read the page again.",
        "A gem poe.ninja has no price for shows See the price: click it to search the trade site once for that gem, at the level written on its line, or at every level when there is none. The price is the middle one of the five cheapest sellers: what they ask, not what it sells for. With such a button, the labels stay up to 20 seconds, longer while it searches. Your other clicks still go to the game.",
        "Currency tab: open it and press {key}: the price of each stack shows in its cell, the tab's total above, for the tab's own slots (not the free ones at the bottom). “?” is an amount that can't be read for certain, “–” a currency without a price: neither is in the total.",
        "Well of Souls: hover the item so that its name shows, then press {key}: each option's tier shows. If the item isn't recognised, hover it and press {mod}, then press {key} again.",
        "Heart of the Well, at the Well of Souls: a window shows where each value falls in its range, as its modifiers have no tiers. Its button opens the whole list, prefixes and suffixes; pin the window to keep it while you play. Press {key} again to update the options.",
        "It reads the screen with Windows OCR, only when you press the key: a line may now and then be missed or misread.",
        "The game can be in English, French or Spanish. A line that could be two modifiers, or a name that isn't certain, gets no tier or price.",
      ].map((step) => t(step, { key: keyLabel(k?.screenRead), mod })),
    },
    {
      icon: "eye",
      title: "Ritual rewards",
      key: s?.screenRead ? k?.screenRead : undefined,
      steps: [
        "Turn it on in Options → Experimental → Ritual rewards. Nothing is downloaded before you press Download, under a warning to read first. Then open the Ritual's Favours window and press {key}.",
        "Each reward recognised has its price at its bottom, the best one stands out. “?” means that it isn't sure, and a number that there is something to check: hover that reward in the game and press {mod}. The prices hide while the mouse is on a reward.",
        "This is a grey area. It downloads more than a thousand pictures (about 15 MB, 5 MB kept on this PC) that belong to GGG, which has not approved it. GGG's Terms of Use forbid automated access and copying without its written approval, and a use that breaks its rules can lead to sanctions on accounts. You decide.",
        "These pictures don't come with LazyPoe2: we don't redistribute them ourselves, and the installer stays small. That doesn't make the download approved. Redownload gets the list and every picture again when the game adds items; turning the option off can delete them.",
        "Work in progress: it may not work for you or may not name every item. It needs the game in English, and was only tried in the game on one screen. Your feedback is welcome on Discord.",
      ].map((step) => t(step, { key: keyLabel(k?.screenRead), mod })),
    },
    {
      icon: "map",
      title: "Expedition",
      key: s?.screenRead ? k?.screenRead : undefined,
      steps: [
        "Open Uncharted Waters on the Atlas and press {key}: each island rumour shows with its tier, its zone and its description, and the best one stands out. Each press reads the screen once and sends nothing to the game. It needs the screen read, in Options → Experimental.",
        "Options → Expedition lists the rumours, the runes of the Remnants and the Sagas. Choose a tier in the coloured list, press Edit for the name and the texts, delete an entry or add your own. Reset puts one entry back, “Reset the whole section” all of them.",
        "“Rumour not recognised” means that the line could be two rumours, or none: LazyPoe2 doesn't guess. A rumour you add or rename is recognised by its name: write it as the game does.",
        "Seen on one real screenshot, in English. French and Spanish rumours were only tried on made-up pictures. Russian, Korean and Chinese ones aren't read.",
      ].map((step) => t(step, { key: keyLabel(k?.screenRead) })),
    },
    {
      icon: "eye",
      title: "Colours on the game's tooltip",
      discord: true,
      steps: [
        "Hold Alt over an item: each modifier marked in Options → Item check takes its mark's colour on the game's tooltip. For rare and magic items, in a game in English, French, Spanish, Russian, Korean or Traditional Chinese. A line that isn't recognised for certain keeps the game's colour. Each press of Alt reads the screen once: for another item, release Alt and press it again. LazyPoe2 sends no key and never touches the clipboard.",
        "The game's language is the one of the last item you copied with LazyPoe2: after each start, copy one first, with the price check for example. Russian, Korean and Traditional Chinese also need Windows' text recognition for that language: without it, nothing is coloured, and Options → Item check says how to add it.",
        "Only English was tested in the game. In the other languages, colours may be missing or wrong: tell us on Discord whether it works or not, with a screenshot of the item's tooltip if you can.",
        "Waystones and tablets too: each line you marked in the map check takes its mark's colour, brick as low tiers, dangerous as fair, wanted as good. Nothing is coloured on them when the map check is turned off, and their tier labels keep the game's colour.",
        "Not for unique or normal items. Jewels, flasks, charms and relics were never tried on a real screen. If nothing is coloured, click in the game first: it must be the active window.",
        "When a rare or magic item is seen without its tiers, a small sign beside its name says to release Alt and press it again. An unidentified item has none.",
        "Print Screen leaves the colours on: keep Alt held to take a picture of them.",
        "On by default. Turn it off, or change its colours, its tiers and its delay, in Options → Item check.",
      ].map((step) => t(step)),
    },
    !!s?.chatCommands && {
      icon: "house",
      title: "Go to hideout",
      key: k?.hideout,
      steps: [t("Press {key}: /hideout is typed in the game chat.", { key: keyLabel(k?.hideout) })],
    },
    {
      icon: "settings",
      title: "Your own chat commands and messages",
      steps: [
        "Options → Chat commands → Add a command or message: type it as in the game, then choose its main key, and an alternate one if you like (mouse buttons work too). A command starts with /; anything else is a message.",
        "A message goes to the channel open in the game's chat, and everyone there may read it. To choose the channel, start it with % for your party, & for your guild, # for global chat, $ for trade chat, or @ and a character's name for a whisper.",
        "One press sends one command or message, once, and only while the game is in front: several on one key, or one repeated while the key is held, aren't possible.",
        "Without a key, or with a text that can't be sent, it does nothing, and a line under it says why. On and Off keep its text and its keys.",
        "They are exported with your settings, as you typed them. Imported, they arrive turned off: read each one before turning it on.",
      ].map((step) => t(step)),
    },
    {
      icon: "panels-top-left",
      title: "The overlay",
      steps: [
        "It closes when you click next to it, move the mouse away (hold {keep} to keep it), press {close} or leave the game.",
        "The pin keeps it open: then move it and resize it from its edges.",
        "The × at the top right closes it, pinned or not. Other pinned overlays stay open.",
        "Every shortcut can be changed in Options → Shortcuts, with a key or a mouse button.",
        "To have LazyPoe2 quit with the game, tick Quit LazyPoe2 when Path of Exile 2 closes in Options (off by default; it waits 10 seconds after the game closes).",
      ].map((step) => t(step, { keep: keyLabel(k?.keepOpen), close: keyLabel(k?.closeOverlay) })),
    },
  ];
  return list.filter((x): x is Section => !!x);
});
</script>

<template>
  <section class="help-page">
    <h1>{{ t("Help") }}</h1>
    <article class="pane" v-for="sec in sections" :key="sec.title">
      <h2>
        <AppIcon class="icon" :name="sec.icon" /> {{ t(sec.title) }}
        <kbd v-if="sec.key?.code">{{ sec.key.label }}</kbd>
      </h2>
      <ol>
        <li v-for="(step, i) in sec.steps" :key="i">{{ step }}</li>
      </ol>
      <button v-if="sec.discord" class="discord" type="button" @click="openUrl(DISCORD_URL)">{{ t("Report on Discord") }} <AppIcon name="external-link" /></button>
    </article>
    <p class="more">
      <button class="link" @click="emit('openOptions')">{{ t("Open the options") }}</button>
    </p>
  </section>
</template>

<style scoped>
.help-page { color: var(--text2); }
h1 { margin: 0 0 0.5em; }
article.pane { margin-bottom: 0.25em; padding: 0.7em 1em; background: var(--pane-solid); }
h2 { display: flex; flex-wrap: wrap; align-items: center; gap: 0.45em; margin: 0 0 0.35em; }
.icon { width: 1.4em; text-align: center; color: var(--accent); }
ol { margin: 0; padding-left: 2.6em; }
li { margin: 0.2em 0; line-height: 1.4; }
.discord { margin: 0.4em 0 0 2.6em; }
.more { margin-top: 0.8em; }
</style>
