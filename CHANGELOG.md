# Changelog

## 0.3.25

- Profile imports only add profiles, never a trade-site login (thanks @mschoenbein).
- Trade-site login: written through a temporary file; a failed removal is reported.
- Log file rotated during long sessions; release script stops on the first failed step; Windows checks on pull requests.

## 0.3.24

- Well of Souls: the tier of each option shown beside it on screen (screen read), without checking the item first.
- Unrevealed Desecrated modifier: the Well of Souls pool for its slot, with Abyssal bones picked.
- Omens: price of each ticked omen and the total cost; the Abyssal lords' omens hidden where they can't work.
- Screen read: the most expensive line's price label stands out (colour in Experimental options).
- Price check: Rarity menu, no rarity filter by default (option: the item's own rarity); stats with several trade ids searched under all of them.
- Tablets in the item types left out, left out by default.
- A shortcut key held after a check no longer reaches the game (D moved the character).
- Options: sticky search bar, off-screen sections not rendered.
- Mod data: RePoE 1.0.0.5.2 (patch 1.0.0c).

## 0.3.23

- Reforging: the upgrading materials renamed by patch 1.0.0c (Sanguar Resin, Thread and Oil, formerly Crimson Copper, Leather and Silver), with their icons and exchange ids.

## 0.3.22

- Item types left out: the game's singular type name matches too (Coin for Coins), so coins left out of the price check are no longer scored or dimmed.

## 0.3.21

- My gear: two weapon sets (main hand and off hand each); one "This is my gear…" button choosing the slot (weapons, rings); weapons saved under their type moved at load.
- My saved gear (options): only the weapon set in use counts (swap button) or both sets; compare only with the set in use.
- Mod data: Prospero's Coins (bases and modifiers).
- Item types left out: Coins (Prospero's Coin), left out of both by default.
- Overlay: the "possible mods are hidden" line opens the options searched for that setting.
- Main window: an item copied in game no longer closes the options; unpinned when closed.

## 0.3.20

- My saved gear (options): each item's gear score in its verdict's colour, the total and the average; uniques counted as not scored.
- Item types left out (Options → Item check): per type, of the gear score and of the price check's scores and colours; uniques, charms, life and mana flasks left out of both by default.
- Gear score options: an endgame warning (while levelling nearly everything shows as bad gear).
- My gear: two slots for one-handed weapons (dual wielding); the saved item itself shows "Saved as my gear" without Compare or Replace.
- Tooltips: when one fits neither under nor above the hovered line, columns and smaller text on the roomier side instead of covering the line.

## 0.3.19

- Gear score: every tier worth points (100 for T1, 10 less per tier; per modifier or per tier in Options → Item check, 0 to ignore), summed with a verdict (Bad / Good / Awesome gear: name, colour, score range, listing look each); on by default.
- Price check: each listing scored and coloured by its verdict (highlighted, normal or dimmed); per-line points in the opened listing; the item's own score and verdict; every tier listed on hover.
- Overlay title bar or border in the verdict's colour or the most frequent tier mark's (Options → Item check).
- Compare with my gear: "This is my gear" saves the copied item by slot (three rings), by hand only (GGG's rules); a Compare view side by side; the list in the options, each removable; an optional Compare shortcut (not set).
- Uniques list their own modifiers; Default points and Clear all, with a confirmation; verdicts on the old scale reset at load.

## 0.3.18

- About: the author's in-game name (CIDGENO#0748) with a copy button.

## 0.3.17

- Screen read: the list read again by itself while its labels are shown (every 2 s by default, Options → Experimental, and as soon as its page changes, by the share of changed cells), only the list's area; a green "OCR ON" dot on the note; stops with the labels.
- Screen read: a number in a priced name must be the line's (gem and flux levels); stack lines without a price get "no price"; labels only for the main column of lines; a line one read misses keeps its label; the note above all labels.
- Price check: the poe.ninja line links to the item's page (league and category slugs from poe.ninja; Forgemarks have none).
- Negative values keep their sign (the dash after a digit excepted): price check (searched as a minimum, with its slider), totals, and the screen read's values and tier ranges; reduced lines unchanged.
- Options search: result count with previous/next (Enter, Shift + Enter) and a button per section found.

## 0.3.16

- Help page: a ? button in the title bar and on the overlay; each feature's steps with the user's own keys.
- Options: a search box (accents and case ignored) keeps the matching sections, opened, with the matching lines outlined.
- Currency bar: one currency at a time by default, or several at once (Options → Currency bar); the default currencies follow the mode.
- Option: strike through the modifiers a currency would remove (on by default) or only colour them.
- Overlay: a click in a box to type in gives the overlay the keyboard; leaving it gives it back to the game.
- Back from the options or help opened from the overlay shows the overlay again; the main window shows currencies and stackables with their price.
- Go to hideout: the keys go in one SendInput call, so the chat isn't drawn.
- Currency grades: a gap between the name and its level.
- Development builds: no console window, can't register to start with Windows.

## 0.3.15

- Main window: the help lists every feature with its shortcut (a "no key" button opens the options); how the overlay closes is folded; the data version moves to the bottom.
- Screen read: two OCR reads (enlarged and as is) merged, for lines Windows OCR leaves out at one scale; used by the price labels and the Well of Souls read.
- Screen read: names matched over the line's words without spaces, the longer name winning ("3x Greater Exalted Orb" was priced as Exalted Orbs).
- Screen read: greyed "no price" labels for unpriced rewards (stacks, named skill and support gems); an experimental note above the labels and in the screen read panel.

## 0.3.14

- Currencies: Reforging (Conquerors of Wraeclast), one bar entry with the item's own materials: Forgemark, Greater (level 35+), Perfect (level 50+), Upgrading (items of level 35 or less), Bloodmark (a suffix, Bloodforged modifiers of the item's kind, item level 65+). Items with a Fractured modifier can't be marked. Bloodforged modifiers and material icons from the game data.
- Overlay: a refit that leaves the cursor outside (fewer lists, one column) no longer closes it; the columns are kept while working in it.

## 0.3.13

- Map check: waystones and tablets open on a map check; modifiers marked brick, dangerous or wanted, by build profile, from the overlay or Options → Map check. Copy suffixes such as " — Unscalable Value" are ignored.
- Item check: per-modifier tier ranges coloured green, orange or red (a mark without range: every tier), in three modes (global, global with exceptions by item type, by item type); click a modifier in the overlay to edit its rule; Options → Item check lists every equipment modifier (same-text modifiers share one rule).
- Build profiles: shared by the map check and the item check (Options → Build profiles).
- Backup: export and import of every setting or of the build profiles only; personal data (POESESSID, account name, supporter code) left out by default.
- Tooltips: ancestors' titles put away while a child's tooltip shows; tooltips placed under or above the hovered element.
- Options: the section arrows no longer start a drag; map check, item check and profiles use the full width.
- French items: Gloves and Boots class labels.

## 0.3.12

- Price check: local stat ids only for the trade site's 8 "(Local)" stats where they are local: a weapon's accuracy and attack speed, an armour's defences, a shield's block. Attack speed and accuracy on gloves and helmets were searched as local (no results).
- Price check: socketed runes use the local stat id for those stats too.
- Price check: "Requires level … or less" (the trade site's requirement filter), starting at the item's required level, editable.

## 0.3.11

- Screen read (Alt + B, experimental, can be turned off in Options → Experimental): Windows OCR of the game window, only on the key press.
- Screen read: on the Runeshape tome, each rune's poe.ninja price beside its line, in a click-through layer, gone as soon as the tome closes.
- Screen read: on the Well of Souls, the tier of each option for the last item checked.
- Abyssal bones: desecration-only modifiers are listed whatever the item level.
- What's new: the last 10 releases, the new ones marked, with a link to GitHub.
- Shortcuts: "Mod check (stays open)" has no default key.

## 0.3.10

- Overlay: fractured modifiers in the game's gold, with a Fractured badge and tooltip.
- Overlay: a currency clicked in the bar always shows what it can add, even with the possible mods hidden in the options.

## 0.3.9

- Price check: an eye button shows each listing's item under its row (properties, implicit, modifiers with their tiers), from the answer the price check already has.

## 0.3.8

- Price check: defences and Physical DPS at 20% quality count quality as its own multiplier, as the trade site does (they were up to 5% too low).
- Price check: an "at 20% quality" badge and the current value on those rows.
- Price check: total Life counts 2 per Strength, total Mana 2 per Intelligence, as the trade site does.

## 0.3.7

- Price check: the value bars are thinner (3 px, filled up to the handle) and a softer green; their colour is in Options → Overlay, with the text colours.

## 0.3.6

- Price check (Alt + F): the item as rows (defences at 20% quality, weapon DPS, life / resistance / attribute totals, modifiers) with their tiers, pre-ticked by tier, and the 10 or 20 cheapest offers from the official trade API in the overlay. Similar / Exact / Base only, Tick all / Untick all, sliders and min / max values; Alt + T or "Trade site" opens the same search on pathofexile.com.
- Price check options: listings searched (Instant Buyout by default), tiers ticked (from T-min to T-max, otherwise the N best), totals searched by total, by modifier or both, totals always ticked (defences, resistances, life, attributes, DPS), rows ticked at first (as set, all or none), a unique's lines ticked (rolled, all, none).
- Uniques: rolled lines and implicits ticked, fixed lines (" — Unscalable Value") and every trade-site stat found, runes and granted skills listed.
- Currency-like items (every poe.ninja category: currency, essences, runes, soul cores, fragments, omens…): Alt + V shows the price, the last 7 days and the volume; Alt + F lists the currency exchange's sellers, with "Exchange on the trade site".
- Travel to a seller's hideout from the overlay (opt-in trade-site login, POESESSID never logged, your own listings hidden). Chat commands (F5 = /hideout) as an opt-in option, off by default.
- Shortcuts: a main and an alternate key for every shortcut. Main window: a pin keeps it above the game. "What's new" shown once after an update.
- Item copy: Ctrl+C as Exiled Exchange 2 (the game puts tiers and ranges in it, and answers it on every item), the shortcut's own key released first, the clipboard read once per key press.
- Defaults on install: hot corner top right (2 s, in game), price check at 100% with totals and modifiers, overlay opacity 95%.

## 0.3.5

- Overlay: the currency bar (the coin button at the top) is shown by default. Hide it with the button: LazyPoe2 remembers it, and shows it again only when you click it again.

## 0.3.4

- Shortcuts: a warning under "Mod check" and "Mod check (stays open)" when they are set to a key without Ctrl, Alt or Shift: while the game is in front, the game and other tools no longer receive that key (F5 is Exiled Exchange's hideout key).
- Shortcuts: "Open the LazyPoe2 window" no longer keeps its key from other apps: the key is only watched, so it still works in the game, Exiled Exchange (F5 for the hideout…) and everywhere else. The crafting shortcuts still keep theirs while the game is in front (one press, one action in the game).
- About: "Record a problem". While it records (15 minutes at most, never kept on after a restart), a separate report notes the shortcuts LazyPoe2 reserves and receives, the window in front, the item copies, where the overlay opens and why it closes, the item read, the ticked currencies and the mods and chances shown, settings saves, prices and update checks. "Copy the report" puts it on the clipboard with the system summary; the Windows user name is removed from paths.
- About: a "Discord server" button (https://discord.gg/97XVhFRtr5).

## 0.3.3

- Settings: fixed all settings going back to the defaults at a restart. On a slow start, a window could read the settings before they were loaded from the file, and save those defaults over them (the daily update check did). Settings are now loaded by whoever reads them first.
- Overlay: a hidden overlay never saves its size, and a size is saved over the current settings.
- Settings: a save is tried again when the file is held a moment (an antivirus scanning it); the first save of each run, and any failed save, are written to the log.

## 0.3.2

- Settings: a copy of the last good settings (settings.backup.json) is made at each start and used if settings.json is missing, empty or unreadable; a briefly locked file is read again; each step is written to the log.

## 0.3.1

- Prices: a ticked currency shows its price next to its name (at its grade, Greater and Perfect included), from poe.ninja. Options → Prices: on/off, the league (the current softcore league by default, named and followed by itself when a new league starts; Hardcore, Standard…) and the currencies the price is shown in (Exalted, Chaos, Divine, several at once). Refreshed at most once an hour, or now with the "Refresh prices now" button.
- Options → Overlay: when the overlay is too tall for the game window, choose two columns (prefixes and suffixes side by side, as before) or one column that scrolls.
- Omen of Whittling (Chaos Orb): only your lowest level modifier is struck through, with its level (a tie: one of them at random, with the chance), instead of every modifier.
- Settings are never lost silently: a settings file the app can't read is kept aside as settings.broken.json before the defaults are used (it used to be overwritten at the next save). A test checks that settings written by older versions load with every value.

## 0.3.0

- Abyssal bones (desecration) are back: the desecrated modifiers (regular and Abyssal ◆) the Well of Souls can offer, without chances (their weights aren't published). With only the bones picked, the whole list is purple. On a full item, the red line says a random modifier is removed first.
- Modifiers a picked currency can remove (Annulment, Chaos, Perfect essences, Alchemy on Magic, bones on a full item) are struck through in red, with each one's chance; the currency says in red how it removes them, and whether at random.
- Fracturing Orb: each modifier shows its chance to be fractured.
- Chances: with several adding currencies picked, a chance per currency; with none picked, a free side counts as an Exalted Orb and a full side as a Chaos Orb (which removes a mod first). The Chaos Orb's chances now follow the side the new mod can land on.
- The ticked currencies apply even with the currency bar closed (a small line shows which). When none of them can be used on the item, a line says so instead of the generic "can roll" lists (which only show when nothing is ticked).
- Possible mods follow the copied item's language: a French item shows French mod lines, whatever the interface language.
- "Unidentified (Tier N)" items are read, and say their modifiers are hidden (no more false "simple copy" warning).
- Overlay: resizable when not pinned too (the text follows, the size is kept); pinned, its height follows the content when a currency is ticked (as far as the game window allows); a drag started on it no longer closes it. The item name, the buttons and the currency icons stay in place while scrolling. A "Support LazyPoe2" line at the bottom (hidden for donors).
- Link buttons (Donate, GitHub page, Send feedback, Report the bug) did nothing and were logged as crashes: fixed.
- No browser menu on right click; no stray Windows tooltip after clicking an icon.
- Orb of Chance removed: the app can't tell which uniques it can give.
- New installs: the Chaos Orb is no longer ticked by default (only the orbs that add a mod).
- Shortcut options: Change and Clear spaced out.
- The currency bar button shows a coin ($) instead of a database icon.

## 0.2.2

- With a mod check shortcut without Alt (a key like 8, or a mouse button bound to a key), the item's detailed tooltip stayed open and stuck in game: the Ctrl+Alt+C copy was sent too fast for the game to see Alt released. The keys are now spaced out (same single copy).

## 0.2.1

- In-app updates failed ("Cannot read private member…"): fixed. From 0.1.0 or 0.2.0, install this version from the GitHub page once.
- A mod check key repeated by mouse software (or key repeat) made about 20 copies a second, failed copies and a closing overlay: a repeated key now makes one copy, and counts as held (the overlay stays open).
- A failed copy no longer clears the item shown.
- French item copies were not picked up from the clipboard.
- No more "Simple copy" warning on Normal items (they have no modifiers, so nothing to tell the two copies apart).

## 0.2.0

- Weapon DPS: total, physical, elemental and chaos, and physical DPS at 20% quality (can be hidden in ⚙ Options → Overlay).
- Tooltips in the app's style, never cut (the list of crossbow bases was cut after about 20 lines); the item's own base and tier are highlighted. A tall tooltip grows the overlay, and only uses columns when there is no more height.
- The bases list shows each base's physical DPS.
- New shortcut "Mod check (stays open)" (Alt + B): the overlay doesn't close when the mouse moves away.
- Holding the mod check key keeps the overlay open, like the keep-open key (it closed with a mouse button bound to a key).
- Crash report like LazyScreen: logged, then shown with "Report the bug" and "Copy diagnostic info"; an error that closed the app is shown at the next start.
- Tiers the item can't roll yet are greyed out in tooltips.
- Abyssal bones (desecration) temporarily removed: their mod lists are not reliable yet.

## 0.1.0

First release.

- Mod check overlay: prefixes and suffixes with tiers, free affix slots, the mods that can still roll and their tier ranges at the item's level; every tier on hover, for mods and bases.
- Equipment, jewels, flasks, charms, waystones and tablets.
- Currency bar in two columns (basic orbs, then the others): Transmutation, Augmentation, Regal, Alchemy, Exalted, Chaos, Divine, Annulment, Fracturing, Vaal and Chance, with their Greater and Perfect versions. The tooltip of each line shows the tiers each ticked currency can roll.
- Essences, abyssal bones (desecration) and omens.
- Default currencies picked in the settings (the basic orbs at first).
- Overlay that never takes the focus, closes by itself, and can be pinned, moved and resized; size and position are saved.
- Configurable shortcuts (keyboard keys or mouse buttons, with modifiers).
- System tray app, dark window with its own title bar.
- Options screen (⚙): shortcuts, start with Windows, hot corner (top left or top right) and an optional shortcut to open the window, default currencies, about.
- Mod data refreshed daily on GitHub and downloaded by the app, so a game patch doesn't need a new version.
- Only one copy runs at a time.
- Experimental, on by default: chance of each possible mod and of each tier, from poe2db's spawn weights (Options → Experimental).
- Item classes poe2db has no weights for (swords, axes, daggers, claws, flails, traps, some shields): chances estimated from the same mods on other items, said in the tooltip.
- "Can roll" titles in red when the currency removes or replaces existing mods.
- Overlay options: text size, background opacity, text colours, and which parts of the item view it shows. A ⚙ button in the overlay opens the options.
- English and French: interface language in the options (Windows language by default), and items copied from a French game client are read (bases, tiers and possible mods).
- Updates from GitHub in one click (signed installers), log file, "Copy diagnostic info", donation and donor codes.
