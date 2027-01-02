# Changelog
## 0.3.65

**Stash search: your map check rules as a text for your stash**

- New: **Stash search**, in the main window and beside the map check of a waystone. It turns the rules of your build profile (brick, dangerous, good, and limits by value) into a short text. **Copy the text**, click the search box of your stash, press Ctrl + V: the game lights up the waystones that suit you. LazyPoe2 never types or clicks in the game.
- The game takes 250 characters at most. Brick lines go first, then dangerous, then good, and each rule that doesn't fit is named on screen. Rules that contradict each other are pointed out too.
- For waystones only, with the game in English for now: in another language, it says so and gives no text. An unidentified waystone can light up, as its modifiers can't be read yet.
- The developer tried it in the game, in English, and it seems to work. Check a few waystones before you trust it, and tell us what you see.

**Colours with Alt**

- Fixed: in a game smaller than 1440p (1080p, for one), a modifier such as "14(11-14)% increased Rarity of Items found" could stay without its colours, its tier label included, because the "-" of its range is only one pixel high there. A number that isn't read for certain still gets no colour.

**Ritual rewards: work in progress, off by default**

- New, in **Options → Experimental → Ritual rewards**: on the Ritual's Favours window, the screen read key writes the price at the bottom of each reward it recognises by its picture. A small column names the best one and those to check.
- It may not work for you, or may not name every item: "?" means that it isn't sure. It needs the game in English, and was only tried in the game on one screen. Your feedback is welcome on [Discord](https://discord.gg/97XVhFRtr5).
- **It is a grey area.** LazyPoe2 then downloads about 1,100 pictures that belong to GGG: about 15 MB, made smaller and kept on your PC (about 5 MB). GGG has not approved this. Its Terms of Use forbid automated access and copying without its written approval, and a use that breaks its rules can lead to sanctions on accounts. You decide.
- We have no approval from GGG. It publishes no procedure to ask for this kind of use, and says that it can't process new applications at the moment.
- Nothing is downloaded before you press **Download**, under that warning. Until then the Favours window isn't looked for and no price is asked for it. The download shows its progress, can be cancelled, and goes on where it stopped. **Redownload** gets the list and the pictures again when the game adds items; turning the option off can delete them.
- These pictures aren't in the installer: we don't redistribute them ourselves, and the installer stays small (about 7 MB instead of 12) for everyone who doesn't use the option. That doesn't make the download approved.
- This product isn't affiliated with or endorsed by Grinding Gear Games in any way.

**Installation**

- README, FAQ: "Error opening file for writing" means that the chosen folder needs administrator rights. Keep the folder the installer proposes.

## 0.3.64

**Price check: a simple view**

- **Simple** and **Full**, under the item's name, choose how much the price check shows. Simple is one column: a suggested price, the prices it comes from, about five lines to tick and the four cheapest listings, with their gear score in its colour. Full is the price check as it was. A new player starts in Simple; if you used LazyPoe2 before, yours stays Full until you change it. Your last choice is kept, and Options → Price check has it too.
- Changing view keeps the search, its prices and your ticks, and sends nothing to the trade site. In Simple, a line says which filters count without being shown.
- The suggested price is the middle one of the 10 cheapest listings, each seller counted once, currencies compared at poe.ninja's rates. These are asking prices, not sales. There is none, and it says why, with fewer than 5 sellers, prices too far apart or unknown rates.
- A rare or magic item with more than 200 matches keeps its price, with a warning: **Very broad search**, how many listings match, and that yours may be worth more. Tick more lines for a more accurate price.
- Currency in Simple: poe.ninja's price, the stack and the last 7 days. The trade site's sellers are asked for only with **Show the sellers**.

**A first setup**

- New: a short setup, once for everyone. A new player goes through four steps: language, main shortcuts, the price check's default view (Simple or Full), then how to try it, with *Start with Windows*. **Skip setup** is always there.
- If you already used LazyPoe2, you see one screen, **Your settings, at a glance**, with the settings you have. Nothing changes unless you change it: **Keep these settings** closes it in one click.
- Each choice is saved as you make it. The window's cross ends the setup, as Skip setup does. **Open the setup**, at the top of the options, brings it back.
- It never opens over the game: it waits until the game is closed, or until you open LazyPoe2 yourself. What's new comes after it, and now waits for the game too.

**Fixed**

- A new version is looked for once a day as long as LazyPoe2 stays open, also after the computer slept, not only when it starts. As before, it only says so at the top of the main window: nothing is downloaded or installed without your click, and **Check once a day** in the options turns it off.
- A league that starts while LazyPoe2 is running is noticed within the hour, not at the next start.
- Wealth: when the storage is full, the space taken by the downloaded mod data is given to your records, which could no longer be saved. Mod data older than the one LazyPoe2 comes with is dropped.
- **Copy diagnostic info** and the log: an error that names a file no longer shows your Windows user name. A problem recording no longer says which seller an Advanced Trading search asked for.

**Lighter**

- Each window loads only its own part of the program: less memory, above all for each screen note and for the price labels.
- LazyPoe2 uses much less processor time while it waits.
- Wealth: the image of the stash reaches the window faster.
- Russian, Korean and Traditional Chinese, the game's words and the interface's, are read only once they are needed: an item copied in one of them, or the interface set to it. The game's language and the interface's stay independent, and the first item is shown complete. Measured on one PC, before and after this change alone: 526 to 456 MB of memory, and the first item copied in one of these languages takes 0.05 to 0.08 seconds longer.

## 0.3.63

**Price check: the results beside the filters, no longer under them**

- After a search, the prices open in a second column of the same window: always at the right of the filters. The text keeps its size, and each column scrolls on its own. Before the first answer, the window keeps its width.
- At the edge of the screen, with no other display after it, the whole window moves left, just enough for both columns to be visible. It opens there at once, so that the filters don't move when the prices come. Dragged too far right, it comes back when you release the mouse. Back to the mods, it returns to where you had it.
- With another display at the right, the column goes on over it. Not when that display has another scale in Windows, or doesn't cover the window's whole height: the window then moves left as at the edge.
- Everything about the results goes there: listings, sort orders, comparison, errors, the saved login's message.
- When the game is too narrow for both columns (large text…), the prices stay under the filters and the view goes down to them by itself, unless you clicked, typed or scrolled meanwhile.
- A pinned window keeps its place and width: its prices stay under the filters, unless it was pinned with both columns. Dropped past the edge of the screen, that one comes back too. The window moves aside to leave another pinned one uncovered, when moving left or right is enough.
- Neither the wider window nor its move is saved as your size or your position. **Options → Overlay → One column** keeps everything in one column.
- Small text: "Search prices" no longer moves up a few pixels when the prices come. The window opened a little too tall after another check.
- The column can cover the inventory.

**Fixed: a pinned overlay was replaced by the next check**

- With "Opens another overlay: the pinned one stays" chosen (the default), a key pressed about a second or less after pinning still took the pinned window: the other one was loading. It is now waited for, and the pinned window is never used in its place. That goes for every key: item check, price check, compare, Advanced Crafting and Trading, and a screen read (**Alt + B**), which always took the pinned window.
- The new window no longer opens over the pinned one while there is room beside it, above or below it. Without room, it covers as little of it as it can: it used to go to the left side of the game, over most of a wide one.
- A pinned window whose height follows its content no longer changes the place saved for the next ones.
- "Replace the pinned item" works as before.

**When an item can't be copied, the message says what to do**

- If the game runs as administrator and LazyPoe2 doesn't, Windows keeps LazyPoe2's keys from the game: the message now says so, and to restart the game and Steam without those rights. Otherwise, it advises restarting them if it happens every time.
- These messages, and the errors of the screen read, the prices and the trade site, are translated in every language.
- **Copy diagnostic info** also says the rights of both programs, whether the colours on the game's tooltip are on, and how the last copy went. Never what was copied.
- A Russian belt with two charm slots is searched with them, and a belt's "Fecund" flask modifier shows its own tiers, no longer those of Life.

**A new theme, now the default: Stained slate**

- Stained glass's colours on Slate and gold's dark stone: coloured panes for prefixes, suffixes, implicits and defences, golden main button and white ticks, on a calmer background that is easier to read.
- It is the theme of a new install. If you were on Stained glass, the former default, it changes once to Stained slate; to go back: **Options → Language and window → Theme → Stained glass**, and it stays. Slate and gold, Amethyst and gold, Minimal, the colours you chose and your notes' styles don't change.
- The coloured glass of the headers has no frame: it fades into the stone, towards the name and towards the bottom, and follows the corner of the window.
- The colour of a header (your tier marks' or the gear score's) fades towards the bottom too, with no line where it ends; what scrolls under it fades out just before it.
- The score of a listing is filled with its verdict's colour, hollow for a weak one, as in Stained glass, and that colour washes over the start of its line. The ticked modifiers of Advanced Trading, the changed ones of Advanced Crafting, the item check's rules and the map check's verdict have their colour back too.
- In the map check, the signs beside the lines no longer sit in a small dark frame with the stone themes.

**Runeshape Combinations: the prices in a column beside the window** (idea and first code by Crystilac)

- With **Alt + B**, the prices no longer cover the window: they are in a panel past its frame, each level with its reward, in your theme and as see-through as the overlay. One price a line: in divines from one divine up, else in the first other currency you chose.
- The best price stands out with a star and a rim, in the colour of **Options → Experimental**. The background of the column can be chosen there too, and put back to your theme's; texts stay readable on any colour.
- A gem's **See the price** button is in the column, and what sellers ask is shown in its place, marked as asked: it never passes for a poe.ninja price nor for the best one. The column doesn't move or grow while it answers.
- When the game ends close to the window, the column is smaller, or goes before the rewards: it never covers them.
- The list is read a second time to check the first read, and twice more only when the two differ. That adds 0.02 to 0.06 s on saved pictures of the window, up to 0.8 s in 4K when they differ, and nothing on any other page.
- Checked on saved pictures of the window at 1440p and 4K; at 1080p, only on pictures made smaller. Tried in the game itself.

**Well of Souls: the tiers in a column beside the window** (idea and first code by Crystilac)

- With **Alt + B**, each option's tier and roll are in a column past the window, level with it, with the item's name above, or what to do when it isn't known. The best tier stands out. Same theme, opacity and background as the column of prices.
- The options are read a second time from the same picture, and twice more only when needed: 0.03 to 0.04 s more on saved pictures. That picture stays in memory for 3 seconds at most and is never saved.
- When a description is in the way, the column goes to the other side. Another screen's list of modifiers, or a second read that fails, keeps the labels beside each line. Heart of the Well keeps its own window.
- Checked on saved pictures at 1440p; at 1080p and 4K, only on resized ones. Not tried in the game itself yet.

**Runeshape Combinations: the price of a gem, on a click**

- With **Alt + B**, a gem poe.ninja has no price for ("Skill Level 20: Skyfall", "Support: Healing Runes"…) now has a **See the price** button instead of "no economy quote". One click makes one search on the trade site, for that gem at the level of its line, within the same limits as the price check. Nothing is searched without a click. A gem poe.ninja quotes keeps its price.
- It shows what sellers ask, not what the gem sells for: the middle price of the five cheapest sellers, so that a lone listing far below the others doesn't pass for the price; that lowest one is written beside it, with the number of listings. A line without a level is searched at every level, and says so.
- It says when it is searching, when there is no listing, when the trade site asks to wait and for how long, and when it failed. A second click while it searches sends nothing. A price is kept for 10 minutes by league, gem and level, the window closed and opened again too.
- Only the button takes the mouse: every other click goes to the game as before, and the game keeps the focus. With such a button the labels stay up to 20 seconds, and longer while a search is under way.
- A gem whose name or level can't be read for certain has no button, and says why.
- Not tried in the game itself yet.

**Fixed: with Alt held, "no tier seen" on an item whose tiers were on screen**

- With the mouse on the item, the tooltip's sides are found from its title. When the edge of an inventory cell came right at the height of the title's last line, it passed for a longer title: the tiers were then looked for beside the tooltip, and nothing was coloured. It depended on where the tooltip opened, not on the item or on the delay.
- The right side is now checked against the middle of the item's name, which the game always centres.
- **Delay before reading the tooltip**: a value typed there is now saved while you type. It was only saved once you left the box, so going back to the game to try it could lose it. The delay itself stays at 50 ms by default.
- Checked on saved pictures of the game at 1440p and 4K. At 1080p, the tiers were only checked on pictures made smaller, not on a real one.

**Map check: a waystone's own stats, marked by their value** (idea and first code by Crystilac)

- Monster level, revives, item rarity, pack size, monster rarity, monster effectiveness and waystone drop chance can be clicked in the map check, like the modifiers. A small menu opens in place: **Good from**, **Best from**, and a range for dangerous and for brick, such as brick at 0 revives. An empty end of a range has no limit; good or best at 0 or empty is never.
- When several fit, brick wins, then dangerous, best and good. Brick and dangerous stats count in the banner, as modifiers do.
- Off by default: turn it on from any stat, or in **Options → Map check**, where the same limits are in one table. They belong to each build profile, and go with it in a copy, an export or a backup. Settings and backups from before are read as they were.
- The limits set at first are only a starting point, to adjust: they suppose that every modifier is as likely as another, which isn't known.
- Four colours of their own, beside the table, the same for every profile: at first **best is green, good is yellow orange**, dangerous an orange closer to red, brick red. Until you change one, best, good and brick follow the colours of your tier marks. A colour you chose stays.
- **With Alt held on a rare or magic waystone**, each of these lines takes the same colour on the game's own tooltip, only when its name and its value are read for certain: two looks at the one screenshot must agree, and none disagree. Only waystones have their top read: other items take no longer than before.
- **Hover a stat to see the lowest and the highest it can be** on a waystone of that tier: with 6 modifiers, with one of them Desecrated, and with as many as yours. It is added up from what each modifier gives in the game's files. Delirium and corruption aren't counted. Revives and monster level come from no modifier: nothing is said of theirs.
- The first limits were counted again from the same data. One was wrong: Monster Rarity is good from 36%, not 25%. Limits you set yourself don't change. The menu now says where the first ones come from.
- With a stat's menu open, its hover text shows above it instead of over the boxes.
- Checked on three saved pictures of real waystones, in English, not in the game itself yet.

## 0.3.62

**Fixed: with Alt held, magic items with a long name kept the game's colour**

- A name that fills the title, like "Ranger's Engraved Bracers of the Polar Bear", lost its first and last letters: the item's base wasn't known, so nothing was coloured. The name is now read whole.
- A bright place of the game right above a magic item's tooltip could pass for its title. The one with the item's name is now taken.
- Checked on saved pictures, not in the game itself yet.

**Item check: how close each modifier is to its best roll**

- New option in **Options → Item check**, off by default: a small percentage beside each prefix and suffix, its value divided by the best one possible on that base, all tiers together. +118 to maximum Life on boots that can have 159 is 74%. Hover it for the detail.
- When the item's level is too low for the best tier, the best stays the same and the hover text adds what this level allows. Hybrids and "Adds x to y" show the average of their values, each one in the hover text. A number that never changes isn't counted.
- The gear score and its points don't change.
- No percentage when the best roll isn't known for sure: uniques, implicits, waystones, tablets, relics, coins, modifiers or ranges the data doesn't have (some items from before a patch), values outside their tier's range (Sanctified, for example), and the few modifiers whose better direction isn't certain, such as costs converted from Mana to Life. A Desecrated-only modifier is compared with the Desecrated ones. A catalyst changes nothing: the game copies the value without its bonus.
- The texts of the Expedition options and of its overlay are now translated in every language. The descriptions of the list stay in English.

**Expedition: tiers and descriptions, on Uncharted Waters and in the options**

- **Alt + B on the Atlas' Uncharted Waters**: each island rumour shows with its tier in colour, its zone and a short description, in the order of the screen. The best one stands out. A line that could be two rumours, or none, is shown as not recognised, never guessed.
- **Options → Expedition**: the 20 island rumours, 33 runes of the Remnants and 4 Sagas. Every tier (S to F), name, zone or effect and description can be changed; entries can be deleted, brought back or added. Reset puts back one entry, or the whole section.
- Only what you change is saved, so a later list never undoes it. It is in the backup of your settings; a backup made before this version leaves your Expedition changes as they are.
- The tiers come from [ConquestCapped's Expedition tier list](https://conquestcapped.com/guides/path-of-exile-2/expedition-tier-list/); the descriptions are in our own words. Names and zones were checked with the game's files (1.0.1.2.2). For "Somethin' fishy..." and "Bleak and awful...", the guide has the two zones the other way round: here, each tier follows its zone.
- Read on one real screenshot, in English, 1440 px high, alone and pasted in 16 full screens: both its rumours, every time. The other rumours were tried on pictures made with the game's font, at three sizes: 557 lines of 558 recognised in English, French and Spanish, none wrong. Russian, Korean and Chinese aren't read.
- The runes and the Sagas are only listed in the options: the screen isn't read for them.

## 0.3.61

**Fixed: with Alt held, some lines of an item kept the game's colour**

- Windows' text recognition loses some numbers: "+41(41-45)% to Fire Resistance" was read without its number, so a T1 stayed white. A lost number is now read by the shapes of the game's own digits, in the same single screenshot, and still checked against the game's data.
- Modifiers of several lines that the game shows in another order than its data (Evasion Rating, Energy Shield, then their %) are recognised.
- Lines the game marks "CoW" instead of a tier (fractured and Reforging modifiers) take your colour when their text and range are those of one tier of one modifier of this base. Otherwise they stay as they are. The "CoW" label itself never turns gold.
- Tier labels over a bright background are read more often, not always: on pictures reduced to 1080p, 5 labels out of 9 were read.
- Checked on saved pictures, not in the game itself yet.

**Fixed: Alt + B left the "Skill Level 20: …" rewards of the Runeshape Combinations window without a label**

- They now say "no economy quote", as the other gems do, or show their price when poe.ninja has one for that very gem at that very level. Never the price of a rune with the same name, nor of another level.
- "no economy quote" is now translated in every language of the application.

## 0.3.60

**Price check: one slider for every minimum**

- **Minimum values**, under Similar, Exact and Base only, sets what the modifiers, totals, defences and DPS are searched from, from 50 to 100% of the item's values. The ticks don't change, and a row ticked afterwards uses the same share.
- It starts from the share chosen in Options → Price check. Similar puts it back there, Exact puts it at 100%. It is for the item shown only: your options don't change.
- A minimum or maximum you set yourself on a row stays, until you press Similar, Exact or Base only. Values under 10, a waystone's tier, sockets and quality are searched as they are, as before.
- Moving it searches nothing: press Search prices.
- Fixed: some shares were one too low (57% of 100 was searched from 56).

**Alt held on an item: the colours in every language of the game LazyPoe2 knows**

- French, Spanish, Russian, Korean and Traditional Chinese, on gear, waystones and tablets. Your marks stay as they are saved: nothing to set again. In English, nothing changes.
- **Only English was tested in the game.** In the other languages, colours may be missing or wrong: please tell us on [Discord](https://discord.gg/97XVhFRtr5) whether it works or not, with a screenshot of the item's tooltip if you can. The application says so in Options → Item check, in the help, and once in the overlay, the first time the colours are used in that language. With a game in English, it says nothing.
- Russian, Korean and Traditional Chinese need Windows' text recognition for that language. Without it nothing is coloured, and Options → Item check says how to add it. LazyPoe2 installs nothing by itself.
- LazyPoe2 knows the game's language from the last item you copied. Before the first one, it tries English, then French, then Spanish; for the three others, copy an item first.
- As in English, a line is coloured only when its text, its range and its tier are those of one modifier this item can have. Bases that share one name in a language and don't have the same modifiers ("Brassards raffinés", "Guantes sombríos"…) are left alone.
- French and Spanish were tried on made-up pictures: real English tooltips whose text was written again in the game's font. Russian, Korean and Traditional Chinese were only tried on texts, never on a picture: this computer has no text recognition for them.
- Options → Item check now says when Windows has no text recognition to read the tooltip with, and how to add it.

**Alt held on a waystone or a tablet: your map check marks on the game's own tooltip**

- Each line marked in the map check takes its mark's colour: brick as low tiers, dangerous as fair, wanted as good (the three colours of Options → Item check). A modifier of two lines has a mark for each.
- As on gear, a line is coloured only when its text, its range and its tier are those of one modifier this waystone or tablet can have. On a tablet, what it adds to a map ("Empowers the Map Boss of a Map") can be coloured too.
- With the map check turned off, nothing is coloured on them. The item check's rules don't apply to them.
- Their tier labels no longer turn gold: a tablet's modifiers have only one tier, and nearly all of a waystone's are "T1".
- Checked on full screenshots of three rare tier 15 waystones, then seen working in the game, in English, on one waystone and one Breach Tablet. Magic waystones, other tiers and other tablets were tried with made-up items only. Not for unique tablets.
- Print Screen no longer takes the colours away nor stops the read: keep Alt held to take a picture of the tooltip. Any other key still does.

**Alt colours: a sign when no tier is seen**

- When a rare or magic item is seen without its tiers, maybe because the game hadn't shown them yet, a small sign says to release Alt and press it again. The screen is never read twice for one press.

**Fixed: a modifier left without its colour when its number wasn't read**

- "Causes 73(71-80)% increased Stun Buildup" stayed uncoloured on two weapons: Windows' text recognition lost its number every time. The same single screenshot is now also read enlarged with soft pixels. On every saved picture, no line known before is lost, and a few more are found. Reading takes about 2 ms more.

**Fixed: Alt + B priced the loot on the ground instead of the Runeshape Combinations window**

- With the window open, only its rewards get a price, however many names lie on the ground, even when it has a single reward.
- The window is known by its rows: they end at the same place on the right, and are in small letters when names on the ground are in capitals. Windows' text recognition seldom reads its title.
- Checked with what Windows' text recognition reads on real screenshots, not in the game itself yet.
## 0.3.59

**The trade site now refuses most searches sent without an account**

- On 30 December 2026 the official trade site became much stricter with visitors: it answers "Query is too complex" to searches it accepted that same morning. Measured that evening without a login: a type or a name with one or two modifiers still passes; three modifiers, a DPS filter alone, or a unique with the Corrupted filter don't. LazyPoe2 can't lift that limit, and GGG can change it again.
- A trade-site login (Options → Price check) is now recommended. It stays optional, and at your own risk.
- The price check and Advanced Trading say why such a search was refused, with a button to the login's setting and one that opens the same search on the trade site.
- When the search went with a saved login the site no longer knows, the first refusal says that it has most likely expired. The login isn't deleted nor stopped for that alone.
- A total and its only modifier ("total maximum Mana: 276" and "+276 to maximum Mana") are one condition: it is sent once instead of twice, with the same results. Both stay ticked, and the total says so. In Advanced Trading, that total is there, switched off.
- Not in this version: a lighter search made for visitors. Nothing is left out of a search without telling you.

## 0.3.58

**New, on by default: your tier marks on the game's own tooltip, while Alt is held**

- Hold Alt over an item in the game: each modifier you marked in Options → Item check takes its mark's colour on the game's tooltip, and the tier labels you choose (T1 and T2 by default) are drawn in gold. A marked implicit takes its colour too.
- It is on for everyone, and turned off in Options → Item check, where the tiers, every colour and the delay can be changed. If you had turned it off in a beta, it stays off.
- For a game in English, and for rare and magic items. Not for unique or normal items, nor waystones. Jewels, flasks, charms, relics and tablets were never tried on a real screen. When the last item you copied is in another language, or when Windows has no text recognition to use, nothing is read.
- The game must be the active window: if nothing is coloured, click in it first.
- One press of Alt reads the screen once: for another item, release Alt and press it again. LazyPoe2 sends no key and never touches the clipboard.
- A line is coloured only when its text, its range and its tier are all those of one modifier this item can have. Anything else keeps the game's colour: a league's modifier ("CoW"), a line under the cursor or a line in doubt. When two different bases fit a magic item's name, nothing is coloured.
- The colours stay as long as Alt is held, wherever the mouse goes, like the game's tooltip. Alt released, another key, a click, the wheel or leaving the game take them away.
- The delay between Alt and the read is 50 ms (0 to 500). If nothing is coloured, or if the colours are out of place, make it longer: a slower computer needs more time to show the game's detailed tooltip.
- No press is noted in the log and no picture is kept, except while you record a problem (Options → About): the recording then notes the steps of each press (never which keys), and keeps up to 5 pictures of the game when something wasn't recognised. A picture shows the whole game window, chat included. They aren't in the report and nothing is sent; a button opens their folder. They are deleted an hour after the recording stops, when a new one starts, at the next start of LazyPoe2, or when the option is turned off.
- It works in the game on rare gear. Magic items were tried on full screenshots of the game only.

**New: implicits can be marked and scored, by their value**

- Click an implicit in the item check, such as "+13(10-15) to Spirit": the same menu as for a prefix or a suffix opens. An implicit has no tier, so each mark (★ ⚠ ⛔) takes the values it is for, "from" and "to"; an empty box has no limit. The menu says what the implicit can roll on this item, and which end is the better one when the game's data tells.
- Without a range to choose from, or with two numbers ("Adds 2 to 6 damage"), an implicit has one colour, whatever its value. When an implicit has several lines, each line is marked on its own.
- Gear score: an implicit has no points until you type some, so no score changes by itself. Give points to each range of values, or one number for any value; 0 and negative numbers work too. They are added to the score and to the potential, but an implicit doesn't fill a slot, and isn't counted in the average nor among the 3 modifiers a potential needs.
- The points count everywhere the score is shown: the item, your saved gear, the comparisons and the price check's listings.
- A rule applies to the same implicit on every base, for every item or only one item type, and is never mixed up with a prefix or a suffix of the same text. Those you marked are listed in Options → Item check, where they can be searched, changed and removed. "Default points" removes their points and keeps their colours.
- Uniques, relics, enchantments and runes don't change. If you go back to an older version, it keeps your other rules but forgets the implicits' marks.
- Tested with sample items, not in the game itself yet.

**Comparison: a changed line is green when it is better, red when it is worse**

- "Compare with my item" in the price check, and the comparison with your saved gear: "+3% (was 36%)" was always yellow. It is now green or red, in every game language.
- The direction comes from the game's own tiers, not from the sign: less "Ignite Duration on you" or fewer "Flask Charges used" is green. A modifier without tiers is judged only when it is a plain gain, and a tablet's only when it gives more of a reward or an optional reward (waystones, Shrines, gold, Tribute…).
- It keeps its usual colour when LazyPoe2 can't be sure: waystone modifiers, a tablet's harder monsters, trade-offs, "Adds 10 to 20" when one number rises and the other falls, and lines the game's data doesn't know.
- A colour judges one line, not the whole item. The sentence under the comparison says so.
- Tested with sample items, not in the game itself yet.

## 0.3.57

**New: the gear score shows the potential of an unfinished item**

- An item with free slots shows a second number beside its gear score, such as "Gear score 360 · Potential 540 (2 free)": the score it would have if its free slots were filled with modifiers as good, on average, as the ones it has. A focus with four T2 modifiers has a score of 360, and a potential of 540. Hover the potential to read what it means. It is an estimate, not a promise of what crafting will give.
- The verdict, and the colour of the title bar or border, follow the potential when there is one, the same in the item check and at the top of the price check. The score itself, your points and your verdicts' names and ranges don't change.
- No potential for a full item, an item with fewer than 3 modifiers with points, nor one that can't be modified any more (corrupted, mirrored or sanctified). A modifier without known points keeps its slot: it isn't counted as free. One you set to 0 points counts in the average.
- Compare, your saved gear and its total, and the price check's listings with their verdicts keep the score alone.
- Tested with sample items, not in the game itself yet.

**New: Wealth reads the other fixed stash tabs**

- Open a tab in the game and click Refresh: LazyPoe2 recognises it by itself and reads its counts. As well as Currency: Expedition, Breach (Catalysts), Abyss, Fragments, Essences, Delirium, Ritual, Runes, Kalguuran Runes, Soul Cores, Idols and Ancient Augments. Any other screen is refused, and nothing is saved.
- Each tab has its own line, with its counts, prices and total, and the total at the top adds them all. Reading one tab leaves the others as they were. One tab of each kind is kept in a league; you can still have several Currency tabs.
- An empty slot counts as 0 only when it is recognised for certain. A count in doubt is "Unknown" and left out of the total, and an item without a price says so.
- Not read yet: the Wombgifts page of Breach, and the Tablets and Trials pages of Fragments.
- Your history is kept, and now holds the last 600 readings of each league instead of 200.
- Still one screen read per click: nothing is sent to the game, and nothing is read by itself.
- Tested on screenshots of a game window 1440 px high, not in the game itself yet. Other sizes were only simulated from them, or seen on a few public images at 1080. Ancient Augments was only seen empty. If a count is wrong, tell us on Discord.

## 0.3.56

**New: a unique is priced among copies in the same Corrupted state**

- The price check of a unique starts with Corrupted on Yes if it is corrupted, on No if it isn't. The same goes for the Trade site button, Alt + T, Advanced Trading, unidentified uniques and the Price button of the uniques they can be. Nothing changes for other items, nor for Mirrored, Sanctified and Fractured.
- A note under Corrupted says so, until you choose a value yourself. Your choice stays while you check the same item, even with the panel closed and opened again.
- Options → Price check → "Corrupted, for uniques, at first" goes back to any copy, corrupted or not. "Rows ticked at first" and "Base only" don't change it.
- When nothing is listed and Corrupted filters the search, for any item, LazyPoe2 says which items were left out and how to include them. It doesn't search again by itself.

**New: waystones are priced by their tier and stats (#17)**

- The price check of a waystone lists what it shows at the top: its tier, revives, item rarity, pack size, monster rarity, monster effectiveness and waystone drop chance. They are ticked at first, the tier exactly and the others from their value, with a slider. The modifiers stay in the list, unticked.
- Zero revives isn't ticked: a minimum of 0 leaves nothing out.
- The same search starts from the Trade site button, Alt + T and Advanced Trading, for normal, magic, rare and corrupted waystones, in every game language. An unidentified waystone shows no stats: it is searched by its base, as before. Tablets don't change.
- Options → Price check → "Waystones: ticked at first": the tier and all its stats, the tier only, or its modifiers as on other items. "Rows ticked at first" on All or None comes before it, and "Base only" unticks everything.
- No result, or too few? Untick a row or lower a slider, then search again.
- Tested with sample items and a few real searches on the trade site, not in the game itself yet; the same goes for uniques, above.

## 0.3.55

**New: Heart of the Well at the Well of Souls (Alt + B)**

- The three modifiers the Well of Souls offers for Heart of the Well are recognised, whatever item you checked before. Each has a single range and no tiers: LazyPoe2 shows the range and where the value falls in it (57 in 40-60: 85%). The window opens beside the options, not over them.
- One click opens the whole list of what it can be offered: 35 prefixes and 38 suffixes with their ranges, one side at a time, the side offered first and the modifiers read at the top. Pinned, the window stays where you put it while you play, and Alt + B updates the options read in it, even when you check other items meanwhile. Five of the 73 have a weight of 0 in the game's data: they are listed last and say so.
- Heart of the Well is named only when what is read proves it: its name on screen, or options no other item could be offered together. With the game in English, French or Spanish; a game in Russian, Korean or Traditional Chinese can't be read by Alt + B yet.
- Tested on screenshots of the game, not in the game itself yet; so were the empty slots of Wealth, below.

**Fixed: Alt + B at the Well of Souls**

- When nothing read can be on the last item you checked, the message no longer names that item: it asks you to hover yours, check it and read again.
- A modifier written on two or three lines is read whole, with its tier.
- Small values: "2%" read as "20/0" by Windows is understood, a lone digit missed by one of the two reads is taken from the other, and a value that can't be read says so instead of being guessed.
- Modifiers the game writes from the highest value ("(45-41)% reduced Duration of Bleeding on You") now get their tier.
- The note about games in a language Alt + B can't read shows again in "Read on screen".

**Fixed: the price check's filters for jewels, charms and flasks**

- "Recover #% of maximum Mana on Kill" on a jewel (Heart of the Well included) searches the trade site's "(Jewel)" filter: it searched the one of other items, which no jewel has, without a word about it. An amulet's Desecrated one, which the site files under the same filter, is found too.
- "#% increased Duration" on a charm or a flask was said to be missing from the trade site: it now uses the filter the site marks "(Charm)" or "(Flask)".
- Also searched now: a belt's "Has 2 Charm Slots" and "+1 Charm Slot", and a tablet's "increased Gold found in Map".
- In every game language, for the price check, Advanced Trading and the comparison with a listing. A filter the site marks this way later works with the daily data, without an update.

**Fixed: changes and answers arriving late (#18)**

- Map and item profiles: two changes made close together, one in the overlay and one in the options, are both kept, on different profiles or on the same one. The later one used to put back the other profiles as it had read them. Your profiles, old settings files and exports are read as before.
- Alt + T, when the current league isn't known yet: the page opens for the item it was pressed on, and no longer opens once you checked another item or closed the overlay.
- The main window's item price follows the league chosen in the options, as the overlay does. While the current league isn't known it says so, instead of opening the exchange in Standard.
- With prices turned off, or just after a change of league, the prices kept from another league are no longer shown for an item.

**Fixed: notes changed in two places at once**

- A change made in Notepad no longer puts back the other notes, or the rest of the same note, as Notepad had read them: a note moved, resized or closed with its × on screen meanwhile stays so. A deleted note doesn't come back, and deleting one never makes another note's window show or change the wrong note.
- The same text changed in two places at once: both are kept. The last one saved is the note's, the other goes in a note just after it, not shown on screen (in a list: on the line below).
- What you are typing is no longer replaced when something else is saved meanwhile. A title or a list item is saved after a short pause in typing, and when you leave Notepad or the window.
- A text written but not saved yet is found again when Notepad, the window or LazyPoe2 is closed and opened again, until you choose Save text or Cancel. Opening another note for editing no longer replaces it: LazyPoe2 asks you to save or cancel it first.
- Notepad opened from its button or its shortcut no longer opens again the last note you double-clicked.
- Your notes from earlier versions are read as before.

**Fixed: empty slots in Wealth**

- An empty slot of the Currency tab counts as 0 instead of "unreadable": Perfect Exalted Orb in a window 1440 px high, where the fault was found, and 16 other named slots at every height read, 1080 to 2880. The 20 others, never seen empty on a capture, are recognised when they look enough like these. It takes several signs at once (the slot's grey picture, no blue background, no digit, frame in place, enough counts read around it); with any doubt the slot stays unreadable, never 0. Alt + B on the Currency tab no longer writes "?" on these slots either.
- The summary names what isn't counted, and why: "not counted: Perfect Exalted Orb (unreadable)". Beyond three names it says how many more. A click on it opens the tab's list.
- Readings already in the history don't change.

## 0.3.54

**Fixed**

- The overlay was cut on the right and at the bottom, "Search prices" out of sight, on computers where Windows' Text size (Settings → Accessibility → Text size) is above 100 %. Windows enlarges what LazyPoe2 shows by that much, and the overlay's window didn't follow: resizing it only helped for a second. All the windows now follow it, from 100 to 225 %, with any display scale, on every display, and at once when you change it. There is nothing to change in Windows.
- With that setting, each resize also made the saved text of the overlay smaller. It no longer does; a size too small to be read goes back to normal, and one still too small for you only has to be enlarged once, from the overlay's edges.
- The main window opens larger with that setting, so that as much of it stays in view. The overlay and the notes stay under the mouse while you move them.
- Price check: when the overlay is taller than the game (small screen, large text), "Search prices", "Trade site" and "Back to the mods" stay in sight at the bottom.
- An overlay too wide for the place beside the stash or the inventory covers part of it instead of going out of the screen.
- A pinned overlay no longer changes the saved text size when its currencies are shown or hidden, or when it goes from the price check to the mods.
- "Record a problem" and the log say the page's scale beside the display's.

**Changed: your trade-site login is no longer given up at the first bad answer**

- Until now, a single list of offers without your account, or one refusal, stopped your login until LazyPoe2 restarted. It now takes several signs of two kinds, and more of them, over five minutes, for a login the site has already recognised. A site that is down or a Cloudflare page no longer counts against it.
- When the site really stops recognising it, your login stays saved. LazyPoe2 tries it again by itself with one of your later searches (after 15 minutes, then 30, 60 and 120), without any extra request, and uses it again as soon as the site knows it.
- "Search again with my saved login", under the prices, tries it at once without pasting it. The same is in Options → Price check.
- This can't bring back a session the site has ended: a new POESESSID then has to be saved. The message no longer says that your login expired, which LazyPoe2 can't know, but when it has to be replaced: GGG writes that logging out of its website and back in changes your POESESSID. Options and the detailed help say what is known of how long one lasts, and what is only a player's account.
- The log says why the login is stopped or used again, and whether a newly saved one differs from the one before, never the login itself.

## 0.3.53

**New: guided recipes in Advanced Crafting (experimental)**

- Three recipes beside Method 1: a ring, a helmet with Energy Shield only, a body armour with Armour only or Evasion only. Tick the modifiers you accept and the worst tier of each, then follow: LazyPoe2 reads the item as it is, even already begun, and says the next step, why, the omens to turn on, what to hope for and what to do if it fails. It also says when the recipe is over, and when the item is lost for it.
- Your choices stay yours, shown with their known prices: Omen of Abyssal Echoes, Perfect orbs, Ancient or Preserved bones, a craft without catalysts, and the marks at the Reforging Bench. Those give random, Fractured modifiers for good and can be made only once, so all the unwanted modifiers are listed for a single pass.
- What isn't confirmed says so, such as catalyst quality with Omen of Greater Exaltation. Corruption by a Vaal Armourer's Infuser comes last, with a warning.
- Adapted from a Reddit post by a player of the community. No result is promised, and nothing is done in the game.

**Changed: Method 1 can't be filled wrong any more**

- Its lists only let you take what keeps your goal possible. The rest is greyed out and says why: already chosen and where, excluded by which modifier, prefixes or suffixes full, item level too low, or the item's Fractured modifier. Changing or emptying a slot, BIG MOD 1 and 2 included, frees the other lists at once.
- A goal kept from another item, or that the item can't have any more, is shown to be corrected, with the reason beside the slot concerned. A goal that needs another base says so before you start.
- The guided recipes say in the same way which modifiers the item can't have, and stop at once when its Fractured modifier leaves no place for what the recipe is built around, instead of letting you spend more on it.

**Fixed**

- Price check: Lineage Support Gems show their poe.ninja price at the top, with its league, even when the trade site finds nothing or doesn't answer. They are traded at the game's Currency Exchange, which the trade site doesn't list, so an Instant Buyout search often finds none. Nothing more is sent: the prices are those already loaded. When neither has a price, it says so.
- Price check: skill and support gems copied from the game in French or Spanish are recognised too.
- Price check: when nothing is listed and no filter can be loosened, it no longer tells you to untick one, but says what can find sellers. On gems, the buttons and filters that had no effect are gone, and so is the "Item Quality ≥ 0" filter.
- Method 1 recognises the modifiers Essences give, on an item copied from the game. A modifier it can't read is said to be unknown: it is no longer taken for one you don't want.
- Method 1 refused as a BIG MOD, or numbered wrongly, the few modifiers that also have a Desecrated version: additional Fissure (maces), Maximum Darkness and Shade Limit (daggers), 2 additional Projectiles (staves), Trap Limit.
- Lists show the values of the best tier the item's level allows, no longer those of a T1 out of reach.

## 0.3.52

**Fixed**

- Price check: the lines a unique draws from a list can be ticked and searched, such as "Grants Lesser Molten Affinity" on Pale Sovereign's Demand. All 97 Affinities of the trade site are known (19 Lesser, 59 Moderate, 19 Greater), alone or in any combination, and those the site adds later will be with the daily data. The same goes for "Passives in Radius of … can be Allocated", keystones, "Legacy of …", ring sizes, and "+# to Level of all … Skills", whose value is now searched too.
- These searches found nothing even when the line was known: passives instilled on an amulet or allocated by an item ("Allocates …") are now searched the way the trade site expects.
- The game's own notes, "(...)" and "Unscalable Value", are no longer shown on the lines, in the price check, the mod check and the comparisons.

**Changed**

- These lines are ticked at first on a unique, like a rolled value, as they tell copies apart. Options → Price check → A unique's lines ticked at first still decides: all of them, or none.

## 0.3.51

**Price check of crafting bases**

- A normal or magic item you can still craft, identified or not, is now searched from its own item level: the box is ticked at first, for weapons, armour, jewellery, quivers, flasks, charms and relics. Jewels, waystones and tablets stay as they were: all their modifiers are open from item level 1.
- An exceptional base has what makes it one ticked too, from the item's own value: quality above the usual maximum (20%, or 40% on the two bows made for it), or more augment sockets than its type usually has (Augmentable Sockets). A small "exceptional" mark says so, with the usual number under it.
- Usual sockets: 2 for body armours, two-handed weapons, bows, crossbows, staves, talismans and traps; 1 for helmets, gloves, boots, shields, bucklers, foci and one-handed weapons, wands and sceptres. Where the usual number isn't established (a base LazyPoe2 doesn't know, one whose own line changes its sockets, a unique with its own number), nothing is ticked or marked.
- Rare, unique, corrupted, mirrored and sanctified items: the mark only, nothing more is ticked.
- New Item Quality row, on normal and magic weapons and armour, and on any exceptional one.
- When nothing is listed, the filters the search used are shown, so that you can untick or lower one. No other search is sent by itself.
- Options → Price check → Rows ticked at first → None of them: none of this is ticked.

## 0.3.50

**Your own chat commands and messages**

- Options → Chat commands: add your own commands, such as /kills, and messages, such as thanks, up to 20 in all. Each has its text, a main and an alternate key (mouse buttons too), an on/off switch and Delete, which asks first. There is none until you add one; /hideout and Send /played keep their own switches.
- One press sends one command or message, once, and only while the game is in front: no list on a key, no repeat while it is held, and a press made while another one is being sent is dropped. Only one line, 100 characters at most, is ever sent.
- A message goes to the channel open in the game's chat, and everyone there may read it: a line under it says so. Start it with % (party), & (guild), # (global), $ (trade) or @ and a character's name (whisper) to choose the channel.
- A line also says why a command or message does nothing (no key, no text) or that its key is already used elsewhere.
- Exported with your settings, as you typed them. Imported, they arrive turned off, so that a file from someone else can't send anything before you have read it. The log and the diagnostics give their number and their keys, never their text.

**Fixed**

- Enter and Ctrl + V can't send a chat command any more, /hideout included: LazyPoe2 presses them itself to send it, and the command would have started again.
- "Press a key…" can be read in the Slate and gold theme.

## 0.3.49

**What an unidentified unique can be**

- Price check of an unidentified unique: the uniques the trade site lists on its base are shown (Megalomaniac, From Nothing, The Adorned… for a Diamond), with the day that list was read. LazyPoe2 can't tell which one the item is, nor how likely each one is, and says that the list may be incomplete. Old versions the trade site marks as legacy come last, with that mark. No list when no unique is known on the base.
- **Price** next to a name searches identified copies of that unique, only when pressed: one search each time, through the same limits as the others. The name stands above the prices, and "Back to the unidentified item" shows the item's own prices again without a new search.
- The unique the site's list calls "INCOMPLETE", on 29 weapon bases, is left out; a base that has no other shows no list.

**Listings sorted by a line, as on the trade site**

- Price check and Advanced Trading: on a listing opened with the eye, click a modifier line ("Adds 256 to 408 Fire Damage", "18% increased Attack Speed"…) and the listings are searched again with the highest value first; click again for the lowest first, a third time for the price order. The whole result of the trade site is sorted, not only the listings shown, and the first listing opens with its line marked by an arrow. Works for the possible uniques of an unidentified unique too.
- The lines above the modifiers sort too: physical, fire, cold and lightning damage (by physical or elemental DPS), critical hit chance, attacks per second, evasion and energy shield. Physical DPS, evasion and energy shield are those at 20% quality, as the trade site counts them, and their value is shown on the line.
- While the listings aren't sorted by price, a note says so, and that the first ones aren't the cheapest, with **Back to price order**. A line without a value ("No Physical Damage") can't be clicked; neither can, for now, implicit, fractured, desecrated, rune and enchantment lines, armour, quality and chaos damage: the trade site wasn't seen to sort by them yet.
- One search per click, through the same limits; no click is taken while a search is on its way, and an order clicked again within 2 minutes is shown again without a request. A new item is searched by price again. In Advanced Trading the Sort by list and its arrow follow the clicks, a modifier the search has no filter on included, and a saved trade keeps that order.

**Which currency to sell or buy with: prices that rounding distorts**

- A price that rounding changes by more than 5% keeps its rounded number but gets no colour, no "Best" and no "Worst": one Orb of Alchemy at 1.5 ex, rounded to 2 ex, was wrongly the best way to sell it. A line sends you to the stack, or to a larger one. From 10 of a currency up, rounding never changes a price that much.
- The other currencies are still compared, and one is called the best or the worst only if that also holds against the price left out. The stack follows the same rule.

## 0.3.48

**Price check of unidentified items**

- Magic, rare and unique items can now be price checked before they are identified, "Unidentified (Tier N)", waystones and tablets included: the magnifier, Alt + F, Alt + T, the Price tab and Advanced Trading. The search uses what is known: the base, the item's own rarity and Identified: No. A unique is searched among unidentified uniques of its base, never by a name.
- A note says that the modifiers are hidden, that the prices are those of unidentified items of the same base, and that several uniques can share it. No total, DPS or gear score is shown for the item or for unidentified listings, and Compare stays absent.
- The item level, and the unidentified tier when the item shows one, are offered but not ticked. The rarity and the base can be changed.

**Sliders in Advanced Trading**

- A search started from an item has the price check's sliders: under each ticked modifier with a rolled value, over its tier's range, and under the filters on the left that ask for one of the item's values (defences, DPS, item level, sockets…), from half the value up to it. Moving one sets the minimum and searches nothing; min and max still take any value. No slider for a modifier the item doesn't have, nor in weighted groups.
- Price check: a modifier whose value is always the same ("Gain 12% of Damage as Extra Fire Damage" on Oro's Sacrifice, a rune, a granted skill) has no slider any more, there is nothing to adjust: its min and max boxes stay.

**The trade-site login without travel to hideout**

- Options → Price check has two separate choices. **Trade-site login**: once your login (POESESSID) is saved, your price checks and searches go with your account, which allows more of them. What it is used for, that it gives access to your account and that GGG hasn't documented this use is said before the field. **Travel to a seller's hideout**: still off by default, with its warning and its box to tick.
- Turning travel off now only hides the house buttons and refuses any travel: the login stays, for the searches ("Turn off" instead of "Turn off and delete my login"). Sign out deletes the login and turns travel off.
- Nothing changes for players who had travel on: travel, login and searches go on as before. A login left on the PC by an earlier version with travel off is deleted, never used. As before, neither the login nor these two choices go in a backup.

**Which currency to sell or buy with**

- Currency, runes, essences, fragments… (Alt + V, Alt + F): under the price, poe.ninja's real rates in Divine, Exalted and Chaos Orbs, each also written in one same currency. Only whole currency can be traded, so the nearest whole number stands next to each rate (25 c for 25.1), with what it is then worth; an item worth less than one reads "11× for 1 c". A copied stack is also shown as a whole, rounded once. "Best" in green and "Worst" in red go by these rounded prices, with the difference in % (a decimal under 1%): to sell, the best is the currency that pays you the most; to buy, the one that costs you the least.
- No best or worst when the rounded prices are exactly the same; when the exact rates are within 2% of each other, a line says that the difference comes mostly from rounding. A pair with too few trades (under 10 Divine Orbs an hour, or under 2% of the busiest pair's) says so and isn't compared; a missing one isn't shown.
- One request to poe.ninja per item looked at, kept for an hour. When it doesn't answer, the price shows as before.

## 0.3.47

**A listing compared with your item**

- Price check and Advanced Trading: once a listing's item is opened with the eye, "Compare with my item" puts it side by side with the item you copied; a second click closes it. What you gain, lose or change by taking the listing: damage and defences (at 20% quality on both sides while the item can still be improved), attack speed, critical hit chance, block, Runic Ward, sockets, life, mana, attributes and resistances, every other line of the modifiers, runes, enchantments, implicits and granted skills, and both gear scores when the score is on. The site adds up the lines of a same stat: your item's are added up the same way, and lines are matched by the trade site's own number for the stat, so an item copied in another language is compared too. The lines of your item LazyPoe2 can't name are listed as not compared, never as lost.
- It reads the answer the overlay already has: no request to the trade site. No button without a copied item, for currency and gems, nor with an unidentified item or a simple copy (Ctrl + C, without the modifiers).
- The gear score of a listing counts each modifier once, as on your own item: a modifier the site writes on two lines counted twice, and two modifiers added up in one line counted as one.

**Normal and magic items searched in their own rarity**

- A normal (white) item is now searched among normal items, and a magic (blue) one among magic items, everywhere a search starts from a copied item: the price check, the trade site, Advanced Trading. Rare items are searched as before (every rarity but unique), and uniques don't change. The kinds of items that don't come in several rarities (currency, gems, keys, coins…) get no filter.
- A third choice in Options → Price check → Rarity searched at first, on by default. It is also turned on once for existing players who had "No rarity filter", the former default; "The item's own rarity" is kept, and a "No rarity filter" chosen from now on stays. The rarity can still be changed for each search.

**The bases of the same type, in the price check too**

- Price check (Alt + F): hovering the item's name lists the bases of the same type with their level and base values, the item's own marked, as in the mod check (Alt + V). Items without a known base (gems, currency…) have no list.

**Advanced Crafting lists what works first**

- "Only what works on this item" is now ticked at first. How many methods it hides is written above the list, also when a search only finds methods that don't work on the item: untick the box to see them, each with the reason.

**Fewer wasted trade searches**

- The same search asked again within two minutes (the price check closed and opened again on the same item, a view left and opened again, Search pressed twice) is no longer sent to the trade site: the result is shown again, with its age. The new Refresh button, above the listings, sends it for real. Nothing is refreshed by itself.
- When the trade site asks to wait, the time left is counted down, in minutes and seconds. A wait is never shortened by a later answer, nor by signing in or out.
- LazyPoe2 now follows the trade site's own count of your requests when it is higher than its own, to stop before the site blocks searches for minutes. Several limits in one answer (by account, by internet address) are read whatever their case and spaces.
- Travel to a seller's hideout (optional, off by default): while it is on and a login is saved, your login now also goes with the searches, no longer only with a travel and the offers. There is nothing to set: a login saved, searches go with your account; none, without. To avoid it, sign out or turn travel off in Options → Price check. The warning, the explanation, the help and the README say so. Idea: FXKrueger (pull request 14).
- When the site recognises the account, it allows more searches: measured on 27 December 2026, up to 60 in 5 minutes instead of 30, and 600 in 3 hours instead of 6; still 15 a minute, and at most 3 in 5 seconds for the account. This isn't guaranteed: GGG can change these limits, and waits remain possible. LazyPoe2 follows all of them at once, and starts with the lower ones until the site has answered. Travel remains at your own risk: don't turn it on just for this.
- The log now has one line per search sent, with the limits the site gives, whether it recognised the account and how long the answer took, and a shorter one for its offers: nothing about you or your search.
- If the trade site refuses the login (401 or 403), or no longer recognises it (several Instant Buyout offers of several sellers, and not one travel ticket), it isn't sent any more: searches go without your account, and a short note asks for a new one, in the price check and in the options. Nothing extra is sent to find out, and the saved login isn't deleted. Options → Price check says whether searches go with your account.
- The search of the crafting methods is faster.

**Other fixes**

- Fixed: Lesser, normal and Greater essences were offered on a magic item that already has a modifier of the guaranteed one's family, though the game refuses them (Greater Essence of Opulence on a ring with an item rarity suffix; the rarity prefix is another family and doesn't prevent it). The same for a Perfect or Corrupted essence, an alloy or an emotion when that modifier can't be the one removed (Fractured, for example). Advanced Crafting and the currency bar say why.
- Fixed: when the price of an essence, an alloy or a liquid emotion was missing (poe.ninja unavailable, or no price known), a long message squeezed the modifier it guarantees out of its frame. The list now says "price unknown", and in a narrow window the modifier goes under its name. The same happened with prices shown in several currencies.

## 0.3.46

**The mod check shows runes, enchantments, implicits and granted skills**

- Mod check (Alt + V): the implicits, the enchantments, the granted skills and the effects of runes and other augments are now shown above the prefixes, for every item type and rarity, uniques included. They were missing: 5% increased Movement Speed from a rune in boots, for example. The rune's name is written beside its effect when only one can give it; otherwise the line is shown alone. Tiers, free slots and gear score don't change.
- Known limit: with a simple copy (Ctrl+C, without the modifiers' types and tiers; the overlay says so), implicits aren't read.
- Narrow main window: the texts of the home page no longer go past the window (Russian, French, Spanish); they go under their names. The Wealth table fits in Russian.

## 0.3.45

**Korean and Traditional Chinese, in beta**

- New languages: Korean and Traditional Chinese, for the whole interface and for items copied from a game in these languages. Choose the language yourself in Options → Language and window → Language: it is never picked automatically.
- Spanish, Russian, Korean and Traditional Chinese are now marked Beta: translated by AI. The developer doesn't speak these languages, so mistakes are likely. Please report them! The buttons are under the language, in the options.
- These translations haven't been reviewed by native speakers, nor tried in the real game. With the game in Russian, Korean or Traditional Chinese, Alt + B can't read the texts on screen yet (Well of Souls, Runeshape tome), and the time given by /played isn't read either.
- Fixed, with the game in Russian: the skill gem Elemental Conflux (Слияние стихий) was taken for the support gem Elemental Confluence, and got its price. When the copied text can't tell two gems of the same name apart, the gem is left unrecognised.
- Advanced Trading in Russian: a few more passive skills are shown in Russian.

## 0.3.44

**Backgrounds are back on older WebView2**

- Fixed: with an old version of Microsoft WebView2 (109, for example), the backgrounds of the overlay disappeared and the Background opacity slider did nothing.
- Options → Overlay → Background opacity now acts on every background of the overlay: header, rows, notices, buttons, icons and the bottom bar. Texts and images stay sharp; at 100 % everything is solid.
- “Copy diagnostic info” now includes the WebView2 version.
- Checked in WebView2 109 and in a recent version with sample items, not with the game: tell us if a background is still missing.

## 0.3.43

**The gear comparison opens again**

- Fixed: with the “Compare with my gear” shortcut, the item opened without the comparison when it wasn't already on screen.
- Checked by automatic tests, not yet in the game: tell us if the comparison still doesn't open.

## 0.3.42

**LazyPoe2 in Russian**

- New language: Russian. Choose it yourself in Options → Language and window → Language: it is never picked automatically.
- Items copied from a game in Russian are read: price check, Advanced Trading, crafting, map check and comparison, with the game's own names.
- Russian hasn't been reviewed by a native speaker, nor tried with the game running in Russian: corrections are welcome. With the game in Russian, the screen read (Alt + B by default) can't read modifiers or rune names yet, nor can LazyPoe2 read the time given by /played.
- Screen read (Alt + B) with the game in French or Spanish: the tiers at the Well of Souls and the prices of the Runeshape tome, as in English. A doubtful line gets no tier or price.
- This hasn't been tried yet at a real Well of Souls or Runeshape tome in French or Spanish: tell us if a line is wrong or missing.
- Skills granted by items: 217 Spanish names are now recognised in searches, and two recent ones in French (Kinetic Overload, Stormhunt).
- Patch 1.0.1 data now comes from the game files themselves: seven more Runemastered bases, six more Prospero's Coins, and corrected values on two Coins.

## 0.3.41

**Ready for patch 1.0.1**

- Patch 1.0.1 data: new values and chances on rings and amulets, new bases, essences and Runeforging recipes, reforging modifiers, instilling recipes, and new items in price searches.
- An item found before the patch keeps its tier. A chance marked “≈” is approximate: GGG only gives rounded figures. What has no known rule yet is said so.
- Wealth reads the game's Currency tab again: the patch had changed its look.
- New: the screen read (Alt + B by default) on the Currency tab shows the price of each stack in its cell, and the total. The free slots at the bottom aren't read.
- This reading was checked in the game at 1440p only. At other sizes (1080p, 4K…), it hasn't been checked yet on real captures of the new tab: compare the counts with the game.

## 0.3.40

**A quieter theme: Slate and gold**

- New theme, Slate and gold, for players who find Stained glass too colourful: dark slate with thin gold lines.
- Choose it in Options → Language and window → Theme. Stained glass stays the default.

## 0.3.39

**NOW I HAVE A NEW SKIN HO-HO-HO**

- New look, Stained glass, for every window. What you ticked is lit, the rest stays calm over the game.
- Functions and shortcuts are unchanged.
- The colours you chose are kept. One too dark to read is shown lighter, without changing your setting.
- If you still had the former default theme, it changes once to Stained glass. Amethyst and gold, and Minimal, stay available in Options → Language and window.
- Easier to read: tiers, ticks and states are never told by colour alone, and the element reached with the keyboard is outlined.
- New font made for easy reading, Atkinson Hyperlegible Next. It comes with the application, nothing is downloaded.

## 0.3.38

- Wealth: Refresh now works in 4K, 16:9 or ultrawide, and in any game window from 1080 to 2880 px high. Before, only 1080 and 1440 were accepted. Nothing changes at 1080 and 1440.
- Reading at these new sizes is still being tested: compare the counts with the game.
- If a count is wrong, report it on [Discord](https://discord.gg/97XVhFRtr5) with two screenshots: the full game screen with the Currency tab open (PNG, not resized or cropped), and LazyPoe2's result showing the error. Also give your screen resolution and whether HDR is on. Hide the names, not the numbers.
- Unreadable counters are left out of the total, so it can be too low. “Unreadable” (“Unknown” in the list) is not a wrong count. At these new sizes, empty slots are shown as unreadable too.
- You take the screenshots: LazyPoe2 sends and saves none.

## 0.3.37

- At the Well of Souls, the tiers shown on screen are now those of the item you are revealing. They could be those of another kind of item: evasion boots showed the tiers of a shield.
- The item is named above the tiers. If LazyPoe2 doesn't recognise it, it no longer shows a doubtful tier: a message says what to do, with your own shortcuts.
- Items copied from a French or Spanish game: the tiers of a modifier are now those of the item's own base.
- Advanced Trading and Advanced Crafting no longer close by themselves when you search, pick something, use a list or move the mouse away. A click in the game, Alt-Tab, the close shortcut and the × still close them. The price check and the mod check are protected too, except that the mod check still closes when you move the mouse away.
- Copy the same item again, and Advanced Trading and Advanced Crafting show your search, its results and your steps as you left them, until LazyPoe2 restarts.

## 0.3.36

- Price searches no longer leave out any item because of its state: Corrupted, Mirrored, Sanctified and Fractured all start on “With or without”, gems included. To filter, choose Yes or No in the lists of the price check or of Advanced Trading, then search again.
- New and experimental: Method 1, in Advanced Crafting. Choose the modifiers you want, and LazyPoe2 tells you the next step, why, its known cost and what to do if it fails. It follows a players' chart: no result is promised, and nothing is done in the game.
- Travel to a seller's hideout, removed in 0.3.35, is back as an option, off by default. It uses a part of GGG's site that GGG hasn't documented for other apps, and your account can be sanctioned. Read the warning in Options → Price check before turning it on.
- Price check: enchantments, instilled passive skills and sockets have their own rows. They are unticked at first: tick one to search for it.
- The crafting simulation goes further: Fluxes to the end, a socketed augment replaced by another, more Vaal Orb results, and defences and physical damage recalculated after a quality change.
- Crafting rules corrected: opposite omens can't be active together, an omen that would do nothing is greyed out with the reason, and a step that can't work is refused with the reason. What isn't established is said.
- Bulk exchange offers are sorted by price in every currency poe.ninja knows. When a poe.ninja category doesn't answer, the other prices still show.
- Items copied from a French or Spanish game: stack sizes, granted skills and the maximum quality are now read.
- The options now describe the /hideout and Send /played commands correctly: one press or click sends one command, once. They stay off by default.
- The main window and Options → About show GGG's notice: “This product isn't affiliated with or endorsed by Grinding Gear Games in any way.”

## 0.3.35

- The button that took you to a seller's hideout, in the price check, the exchange sellers and Advanced Trading, is removed: GGG's rules don't allow it. Please update.
- The trade-site login in the options only served that button: it is removed too. The one saved by an older version is deleted from your PC when LazyPoe2 starts.

## 0.3.34

- Instil an amulet in Advanced Crafting: search a passive skill by name or effect, and see its three Liquid Emotions, their order and the total price. Or place the emotions and see what they give: 960 passive skills, from GGG's own data.
- The passive skill already on the amulet is read, then replaced in the simulation. No official text confirms that rule, nor says whether a Corrupted amulet can be instilled: LazyPoe2 tells you so.

## 0.3.33

- Advanced Crafting: every crafting method, sorted by family, with a search. For your item it says what works and why, the possible results, the omens that change them and the price. Open it with the hammer on an item or in its price check.
- Chain the steps on a copy of the item: click the modifier to remove, choose the result, undo, and see the total cost. It is a simulation: nothing is done in the game, you choose the result yourself, and some methods or results can't be simulated. LazyPoe2 then says so.
- Advanced Trading: the filters of the official trade site inside the overlay, with groups of modifiers, free prefixes and suffixes, many sort orders and the bulk exchange. It starts from your item or empty, and searches only when you press Search.
- Live search and weighted sums need your login: they open on the official trade site, with the same search. Item and modifier names in Advanced Trading are in English for now.
- Save your crafts and your trades under a name, then open them again later, even without the item. You can rename, replace or delete them. They stay on your PC and go with the settings when you export them.
- Two new shortcuts open Advanced Crafting and Advanced Trading directly. They have no key at first: choose yours in Options → Shortcuts.
- The Amethyst theme now colours its buttons too.
- The icons of Mirrors and of Greater and Perfect Orbs show in the prices again.

## 0.3.32

- A close button (×) is now at the top right of the in-game window in every view: item check, price check, currency exchange, map check and screen reading. It works whether the window is pinned or not, and closes only that window.
- Notepad: deleting a note now asks for confirmation, so a note is no longer lost by a wrong click.
- Screen notes stay on the right monitor when you use several.
- Shortcuts now show and use the letter you really type, on AZERTY, QWERTZ and other keyboards. Your saved shortcuts are converted automatically. "Reset shortcuts" now includes the Notepad one.
- Prices are never searched in the wrong league: if the current league isn't known yet, LazyPoe2 says so and asks poe.ninja again.
- Prices and tiers read on screen disappear as soon as you press a key, click or scroll, and after 10 seconds at most. Press the shortcut again to read the page again.
- Wealth keeps the last 200 readings of each league: a new league no longer erases the history of the others.

## 0.3.31

- Lucide icons unify interface actions and navigation. Selected crafting currencies keep their green highlight in Amethyst.
- Choose a note’s title, format, task priorities and screen style before saving. New notes start with transparent backgrounds; opacity remains directly accessible. Cancel discards unsaved changes. Existing notes keep their settings.
- Updated French and Spanish help for note creation. README screenshots retain their documented simulated-data provenance.

## 0.3.30

- Screen notes: titles, text, bullets and tasks, custom styles, drag and resize while the main menu has focus; locked notes let clicks pass through. Double-click an unlocked note to edit it in Notepad.
- Amethyst and gold is the default theme; Minimal remains available. Windows remember the selected theme from startup, and item title colors extend across the artwork.
- Optional quit with Path of Exile 2, disabled by default, with a 10-second delay after the game closes.
- Well of Souls modifier tiers remain available when the last checked item was an omen or currency. New interface texts are translated into French and Spanish.

Existing contributor credits preserved: Niou7, Far0n, shoko131, NigelvanDuijvendijk, thereallordgru, mschoenbein.

## 0.3.29

- Wealth: manual Currency stash surveys, local history, sortable tables, totals in divines and divines per hour. Optional Send /played; no automatic game action.
- Notepad: local notes with exact copy, editing and deletion, an optional configurable shortcut and a poe.re link. No automatic regex execution or game input.
- Spanish interface and copied-item support, translated crafting choices and previews, and a flag language picker. Spanish has not had native-speaker review; names without an available translation may remain in English.
- Options remember their section, scroll and filters locally. Modifier rules are easier to read. Price-check payment currency stays visible, with an optional minimum item level. Relics are supported in price checks and excluded from gear and price scores by default; magic-item searches use the base name.
- Stale overlay callbacks are rejected. The initial window focus request was removed. The user reported stability, but a definitive cause or fix for display flashing has not been proved. Wealth returns after a manual /played command settles.

Existing contributor credits preserved: Niou7, Far0n, shoko131, NigelvanDuijvendijk, thereallordgru, mschoenbein.

## 0.3.28

- Crafting previews for alloys, liquid emotions, quality currencies, catalysts, sockets, augments, Flux and Runeforging, with their limits. Random results are never invented. Part of these new panels is in English only for now.
- Price check: choose the currency of the listings, or hide some currencies (Chance, for example).
- Skill and support gems: a copied gem is searched as a gem, and a gem reward without a reliable price says so instead of showing a Rune's price.
- The overlay closes when the game does, and can no longer come back late: this addresses the flickering or black screen.
- Screen-read price labels go away when the page changes or the game loses focus. Reading again by itself is removed: press the shortcut for each read.
- The main window closes when you click outside it or return to the game, and stays out of the taskbar (the notification-area icon remains).
- Currency exchange: the offers returned are sorted by their real unit cost.
- Instant Buyout listings are recognised correctly.
- A missing price no longer counts as zero or hides the total, and prices from another league are no longer kept.
- Discontinued omens are no longer offered for new crafts.
- A setting that can't be saved shows an error.
- A note from the developer: The Spanish version was among the priorities for this release, along with other features. But a bug introduced by a GitHub PR (the screen flickering or going black) used up all my AI credits to fix, so they are postponed. In future I may keep developing solo and stop taking PRs, unless people donate: fixing the errors other people may introduce costs too many tokens. Thank you for your understanding and your support <3
- Un mot du développeur : La version espagnole faisait partie des priorités de cette version, tout comme d'autres fonctionnalités. Mais un bug introduit par une PR GitHub (l'écran qui clignote ou s'éteint) a consommé tous mes crédits d'IA pour le corriger : elles sont donc reportées. À l'avenir, je risque de continuer à développer en solo et de ne plus prendre de PR, sauf si des gens font des dons : corriger les erreurs que d'autres personnes peuvent introduire coûte trop de tokens. Merci pour votre compréhension et votre soutien <3
- Thank you to Niou7, for the report about gem prices.
- Thank you to Far0n, for the report about Instant Buyout listings.
- Thank you to shoko131 and NigelvanDuijvendijk, for the listing currency filters.
- Thank you to thereallordgru, for reporting the order of the exchange offers.
- Thank you to mschoenbein, for the idea behind the price labels going away with the page.

## 0.3.27

- Compare with my gear: effects gained, lost and changed; detail of each resistance and of the elemental DPS.
- Options: "Customize sections" chooses the sections shown; hidden ones keep working.
- Allocated passives shown (Distorted Amulet, anointments); the Distorted Amulet's searched in the price check.
- Definitions on elemental damage types; version in the title bar, opening the release notes.
- Shortcuts no longer stop responding until a restart.
- Settings saved field by field: two changes at once no longer overwrite each other.
- Separate permissions for each window, and a content security policy.
- Thank you to our contributor FreeBarbie for reviewing the code! Four points from this review are addressed in this version: shortcuts that could stop responding until a restart, settings that could overwrite each other, separate permissions for each window, and a content security policy.
- A big thank you to KingDJoshy for contributing some Claude credits <3

## 0.3.26

- Price check: a new item's search replaces the running one (no `reading 'listings'` error, no previous item's prices).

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
