<p align="center">
  <img src="src-tauri/icons/128x128.png" width="96" alt="LazyPoe2 icon">
</p>

<h1 align="center">LazyPoe2</h1>

<p align="center">
  <b>A crafting and price check overlay for Path of Exile 2: hover an item, press a key, and see its tiers, what every currency can still add, and what it's worth.</b>
</p>

<p align="center">
  <a href="../../releases/latest"><img src="https://img.shields.io/badge/Download-Windows%2010%20%2F%2011-4C8DFF?style=for-the-badge&logo=windows" alt="Download"></a>
  &nbsp;
  <a href="https://discord.gg/97XVhFRtr5"><img src="https://img.shields.io/badge/Discord-Join%20us-5865F2?style=for-the-badge&logo=discord&logoColor=white" alt="Join the Discord"></a>
  &nbsp;
  <a href="https://paypal.me/ANTHOINEAndy"><img src="https://img.shields.io/badge/Donate-PayPal-FF6E8C?style=for-the-badge&logo=paypal&logoColor=white" alt="Donate with PayPal"></a>
</p>

<p align="center">
  <sub>Free and open source (GPL-3.0) · English and French · inspired by Exiled Exchange 2 · a small donation of any amount removes the donate bar (<a href="#support-the-project-">how</a>)</sub>
</p>

<p align="center">
  <img src="docs/overlay-exalted.png" width="400" alt="The overlay on a rare crossbow: its tiers, and what an Exalted Orb can add, with the chance of each mod">
  &nbsp;
  <img src="docs/price-check.png" width="300" alt="The price check on a rare dagger: its DPS and modifiers with their tiers, the best ones ticked, and the cheapest offers">
</p>

---

## Screenshots

| Exalted Orb on a rare crossbow | Chaos Orb: the mod lists turn red | Regal Orb on a magic sword |
|:---:|:---:|:---:|
| <img src="docs/overlay-exalted.png" width="260" alt="Exalted Orb"> | <img src="docs/overlay-chaos.png" width="260" alt="Chaos Orb"> | <img src="docs/overlay-regal.png" width="260" alt="Regal Orb"> |

| Price check on a rare dagger | Main window | Options |
|:---:|:---:|:---:|
| <img src="docs/price-check.png" width="260" alt="Price check"> | <img src="docs/main-window.png" width="300" alt="Main window"> | <img src="docs/options.png" width="300" alt="Options"> |

| Map check on a waystone | Item check: your tiers in colour | Item check rules in the options |
|:---:|:---:|:---:|
| <img src="docs/map-check.png" width="280" alt="Map check: a brick, a dangerous and a wanted modifier on a waystone"> | <img src="docs/item-check.png" width="280" alt="Item check on rare gloves: a good modifier in green, a low tier in red, and the rule editor open"> | <img src="docs/options-item-check.png" width="300" alt="Options, Item check: the three modes and every modifier with its tier marks"> |

## Safe to use

LazyPoe2 follows Grinding Gear Games' rules for third-party tools:

- it **never reads or writes the game's memory**, injects nothing and doesn't touch network traffic;
- **one key press = at most one action in the game** (the item copy), no macro, no automation;
- it only uses the **clipboard** (the game's own item copy, read once per key press), the **Client.txt** log file (read only), **public APIs** (the official trade site, poe.ninja) and, only when you press **Alt + B**, a **screenshot of the game window** read by Windows' text recognition (read only, nothing sent to the game).

One optional feature goes beyond these rules and is **off by default**: chat commands (F5 types `/hideout` in the chat). Turn it on only if you accept that risk.

## Features

**Crafting**

- 🔍 **Mod check** — hover an item and press **Alt + V**: prefixes and suffixes with their tier, free affix slots, and every mod that can still roll, with its tier range at the item's level. Hover a line to see every tier.
- ⚔️ **Weapon DPS** — total, physical, elemental and chaos DPS of a weapon, and its physical DPS at 20% quality.
- 🎲 **Mod chances** *(experimental)* — the chance of each possible mod, from the real spawn weights, and the odds of each tier on hover.
- 🟥 **Destructive crafts in red** — when the listed mods come at the cost of existing ones (Chaos Orb, Annulment, Alchemy on a Magic item, an essence or a bone on a full Rare), the list title turns red.
- 🪙 **Currencies** — a side bar with the basic orbs (Transmutation, Augmentation, Regal, Alchemy, Exalted, Chaos) and the others (Divine, Annulment, Fracturing, Vaal). Tick some and the lists show only what they can add; Greater and Perfect versions filter by modifier level.
- 💎 **Essences** — the essences usable on the item and the modifier each one guarantees.
- 🦴 **Abyssal bones** — the desecrated modifiers (regular and Abyssal, ◆) the Well of Souls can offer for the item, without chances: their weights are not published.
- 🔮 **Omens** — tick an omen (Sinistral, Dextral, Greater, the Abyssal lords'…) and the lists follow it.
- 💰 **Currency prices** — a ticked currency shows its price from poe.ninja, in Exalted, Chaos and/or Divine Orbs, for the league you play (the current one by default).

**Maps and builds**

- 🗺️ **Map check** — copy a waystone or tablet with **Alt + V** and it opens on its map check. Click a modifier to mark it ⛔ **brick** (you can't run the map with this build), ⚠ **dangerous** or ★ **wanted**: next time, the banner tells you at a glance ("Don't run this map", "1 dangerous modifier"…). The **Crafting** and **Price** tabs are one click away. Every waystone and tablet modifier is also listed in Options → Map check, with a search.
- 🎯 **Item check** — decide which tiers you want on each modifier: ★ green (wanted), ⚠ orange (fair), ⛔ red (too low), each with a tier range ("T1 only", "T8–T9") or every tier. The overlay colours your item's modifiers and sums them up ("★ 2 good modifiers · ⛔ 1 low tier"). Click a modifier in the overlay to set its rule on the spot.
- 🏆 **Gear score** — every modifier's tier is worth points (100 for T1, 90 for T2, 80 for T3…, all yours to change, per modifier or per tier), added up at the top of the item with a verdict: **Bad**, **Good** or **Awesome gear**, with the names, colours and score ranges you choose. The price check scores every listing in its verdict's colour (highlighted, normal or dimmed, your choice), and the overlay's title bar or border can take the verdict's colour.
- ⇄ **Compare with your gear** — copy your own item in game and click **This is my gear**: other items of that slot get a **Compare** button, side by side with yours (gear score, defences, damage, totals). Saved by hand only: reading what your character wears from the game would break GGG's rules.
- 🧩 **Rules your way** — pick how rules apply: **global** (one rule per modifier for every item), **global with exceptions** (other tiers for some item types, like life on helmets), or **by item type** only. Options → Item check lists every equipment modifier, with where it rolls and a search.
- 👤 **Build profiles** — one per character: each has its own map marks and item rules, and the overlay can switch between them.
- 💾 **Backup** — Options → Backup exports your settings to a file and imports them back (another PC, a reinstall), or shares only your build profiles with a friend. Your trade-site login, account name and supporter code are left out unless you choose otherwise.

**Price check**

- 🏷️ **Price check** — hover an item and press **Alt + F**: the overlay lists its defences (at 20% quality), weapon DPS, totals (life, resistances, attributes) and modifiers, each with its tier, ticks the best ones, and shows the 10 or 20 cheapest offers from the official trade site. Untick, move a slider or type a min / max, and search again. **Similar**, **Exact**, **Base only**, **Tick all** and **Untick all** in one click; **Trade site ↗** (or **Alt + T**) opens the same search on pathofexile.com.
- ⚙️ **Search your way** — the listings (Instant Buyout by default), the tiers ticked (T1 to T2, or the item's best ones), totals searched by total, by modifier or both, totals always ticked (defences, resistances, life, attributes, DPS), or everything / nothing ticked at first.
- 💎 **Uniques** — the lines whose value was rolled are ticked (or all, or none), with runes and granted skills listed.
- 🪙 **Currency and stackables** — currency, essences, runes, soul cores, fragments, omens…: **Alt + V** shows the poe.ninja price for one and for the stack, its last 7 days and the volume traded; **Alt + F** also lists the currency exchange's sellers.
- 🏠 **Travel to the seller's hideout** *(optional)* — add your trade-site login in the options, and the house button next to an offer takes you there. Your own listings are hidden from the prices; the login stays on your PC and is never written to the log.

**Reading the screen** *(experimental, can be turned off)*

- 👁️ **Alt + B** reads the game window with Windows' own text recognition, only when you press it: on the **Runeshape tome**, each rune's poe.ninja price appears beside its line until you close the tome; on the **Well of Souls**, the tier of each option for the item you last checked.

**Everything else**

- 📌 **An overlay that stays out of the way** — it never takes the focus (the game's "mute in background" keeps the sound on), closes when you click elsewhere, move away or leave the game, and can be pinned, moved and resized. Its ⚙ button opens the options.
- 🎨 **Make it yours** — text size, background opacity, text colours, and which parts of the overlay are shown.
- ⌨️ **Every shortcut is configurable**, keyboard keys or mouse buttons, with modifiers, and each one can have an alternate key.
- 📍 **A pin** keeps the main window above the game, and a **What's new** page shows once after each update.
- 🧭 Equipment, jewels, flasks, charms, waystones and tablets.
- 💬 **Tooltips that stay out of the way** — hover a line for every tier and more, in the app's own style, never over the text you're pointing at.
- ⬆️ **Updates in one click**, a log and a "Copy diagnostic info" button for bug reports.
- 🎙️ **Record a problem** — something goes wrong? Start a recording in Options → About, do it again, stop, and copy the report: it shows what LazyPoe2 did (shortcuts, the game window, the item read, what the overlay showed). Questions and reports are welcome on [Discord](https://discord.gg/97XVhFRtr5).
- 🇫🇷 **English and French** — the interface (⚙ Options → Language, Windows language by default), and items copied from a French game client.
- 🪶 **Lives in the system tray**, starts with Windows if you want, opens from a hot corner or a shortcut, and only one copy runs at a time.
- 🔄 **Up to date without new versions** — the mod data is refreshed every day and downloaded by the app.

Mod data comes from [RePoE PoE2](https://repoe-fork.github.io/poe2/) (extracted from the game files), essences and mod spawn weights from [poe2db](https://poe2db.tw/) (read once a day by the data build, never by the app itself), French texts from [Exiled Exchange 2](https://github.com/Kvan7/Exiled-Exchange-2)'s data (MIT licence, built from the game and the official trade API).

## Download

Get the installer from the [**latest release**](../../releases/latest) (`LazyPoe2_x.y.z_x64-setup.exe`) and run it. No administrator rights needed.

> **"Windows protected your PC"?** The installer isn't code-signed (certificates are expensive for a free tool). Click **More info → Run anyway**.

### Linux (Steam / Proton)

LazyPoe2 runs natively on Linux; only the game goes through Proton (or Wine). Build it from source (see [Building from source](#building-from-source)): `npm run tauri build` makes a `.deb`, an `.rpm` and an AppImage. It picks one of three backends at startup:

- **Hyprland** (0.55 or later): everything through Hyprland's own IPC.
- **KDE Plasma on Wayland** (with `gtk-layer-shell` installed): a KWin script, KWin shortcuts and a virtual keyboard; works with the game as a native Wayland window (`PROTON_ENABLE_WAYLAND=1`) or an XWayland one.
- **X11** (any other desktop): the game must be an X11/XWayland window (Proton's default).

Requirements, what each backend can and can't do, and troubleshooting: **[LINUX.md](LINUX.md)**.

## Getting started

1. Start LazyPoe2: an icon appears in the system tray, near the clock. Click it to open the window, and the ⚙ button for the options (tick *Start with Windows* there).
2. In Path of Exile 2, hover an item and press **Alt + V** for the mod check, or **Alt + F** for the price check (change them in the settings).
3. Click the coin button in the overlay to show the currency bar, and tick the currencies you want to use.
4. For the price check, pick your league at the top of the options, and the way it searches under *Price check*.

## FAQ

**Does it send any data?** No personal data. LazyPoe2 talks to GitHub once a day, to check for a new version (turn it off in the options, under *About*) and to download the latest mod data; to poe.ninja for prices (at most once an hour); and to the official trade site when you run a price check. They see your IP address, like any visit to these sites. If you add your trade-site login for hideout travel, it is only sent to pathofexile.com. Settings are stored in `%APPDATA%\com.lazypoe2.app`.

**Will the price check get me rate-limited?** Each price check is one search, plus one request per 10 prices. LazyPoe2 follows the trade site's limits and tells you when to wait.

**Are the mod chances exact?** They are the game's spawn weights as published by [poe2db](https://poe2db.tw/), so they are as good as that data. A few mods have no known weight (shown as **?**), and desecrated mods have none at all, so no chance is shown for abyssal bones. For a few item classes (swords, axes, daggers, claws, flails, traps, some shields) poe2db has no weights yet: the chances use the same mods' weights on other items, and the tooltip says so. Flasks, charms and jewels have none. It's marked experimental: turn it off in ⚙ Options → Experimental if you prefer.

**Does it need an update after each game patch?** Usually not: the mod data is refreshed every day on this repository, and LazyPoe2 downloads it by itself (once a day). New versions of the app are only needed for new features.

**How do I update it?** When a new version is out, a banner appears at the top of the main window: one click downloads it from this page's releases, checks its signature, installs it and restarts, keeping your settings.

**Something went wrong, is there a log?** Yes: `lazypoe2.log` in `%LOCALAPPDATA%\com.lazypoe2.app\logs`. It stays on your PC and never grows past about 512 KB. Open it with **Open the log** in the settings. The easiest way to share it: **Copy diagnostic info**, then paste it in a [bug report](../../issues/new). It has your settings and the end of the log, but no donor name or code.

**How do I uninstall it?** From Windows' *Installed apps*, then delete the `%APPDATA%\com.lazypoe2.app` folder if you want your settings gone too.

## Feedback, bugs and ideas 💬

- 🐞 **Found a bug?** [Report it here](../../issues/new), with the diagnostic info if you can.
- 💡 **Have an idea?** [Suggest it](../../issues/new).
- 💬 **Questions, or just want to share a craft?** Head to [Discussions](../../discussions).

## Support the project 💛

LazyPoe2 is free, with no ads and no tracking. If it saves you time, you can [**make a donation with PayPal**](https://paypal.me/ANTHOINEAndy), any amount helps.

**Removing the donate bar:** after a donation, you get a personal code by e-mail, at the address of your PayPal account. Click **♥ Support LazyPoe2 → I have a code** at the bottom of the window (or ⚙ Options → *About*), and enter that e-mail and the code. The bar disappears for good.

Never post your e-mail or payment details in a public issue: if your code doesn't arrive, open an issue with only your first name and the date of the donation.

## Building from source

Needs [Node.js](https://nodejs.org/) and [Rust](https://rustup.rs/). On Linux, also the [Tauri prerequisites](https://tauri.app/start/prerequisites/#linux) (WebKitGTK 4.1, libayatana-appindicator, …), libxtst, and on Hyprland or KDE `gtk-layer-shell` (see [LINUX.md](LINUX.md)).

```
npm install
npm run tauri dev      # development
npm test               # tests
npm run data           # refresh the mod data from RePoE and poe2db
npm run tauri build    # installer
```

Builds made from the public source use a placeholder key for donor codes, so codes only work in the official releases.

## Licence

[GPL-3.0](LICENSE). Path of Exile is a trademark of Grinding Gear Games; LazyPoe2 isn't affiliated with or endorsed by them.
