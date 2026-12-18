//! User settings, stored as JSON in the app's config folder.

use std::fs;
use std::path::{Path, PathBuf};
use std::sync::Mutex;

use serde::{Deserialize, Serialize};
use tauri::{AppHandle, Emitter, Manager};

use crate::log;

/// A keyboard key or mouse button, with optional modifiers.
#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Binding {
    /// W3C key code ("KeyV", "F5", "AltLeft"…) or a mouse button
    /// ("MouseLeft", "MouseRight", "MouseMiddle", "MouseBack", "MouseForward").
    pub code: String,
    /// Windows virtual-key code of `code` (mouse buttons included).
    pub vk: u32,
    /// Any of "Ctrl", "Alt", "Shift".
    #[serde(default)]
    pub modifiers: Vec<String>,
    /// Human-readable name, e.g. "Alt + V".
    pub label: String,
}

impl Binding {
    fn key(code: &str, vk: u32, modifiers: &[&str], label: &str) -> Self {
        Self {
            code: code.into(),
            vk,
            modifiers: modifiers.iter().map(|m| m.to_string()).collect(),
            label: label.into(),
        }
    }

    /// No key: the shortcut is off.
    pub fn none() -> Self {
        Self { code: String::new(), vk: 0, modifiers: Vec::new(), label: "Not set".into() }
    }

    pub fn is_set(&self) -> bool {
        !self.code.is_empty()
    }

    pub fn is_mouse(&self) -> bool {
        self.code.starts_with("Mouse")
    }

    pub fn has(&self, modifier: &str) -> bool {
        self.modifiers.iter().any(|m| m == modifier)
    }
}

#[derive(Clone, Debug, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct Shortcuts {
    /// Copy the hovered item and show its possible mods.
    pub mod_check: Binding,
    /// Same, but the overlay stays open when the mouse moves away (no key to hold).
    #[serde(default = "default_mod_check_sticky")]
    pub mod_check_sticky: Binding,
    /// Held: keeps the overlay open while the mouse moves away.
    pub keep_open: Binding,
    /// Closes the overlay (only active while it is shown).
    pub close_overlay: Binding,
    /// Opens the LazyPoe2 window, from anywhere. Not set by default.
    pub show_window: Binding,
    /// Copies the hovered item and shows the price check in the overlay.
    #[serde(default = "default_trade_search")]
    pub trade_search: Binding,
    /// Copies the hovered item and opens its search on the trade site, in the browser.
    #[serde(default = "default_trade_site")]
    pub trade_site: Binding,
    /// Chat command: types /hideout in the game (only while chat commands are turned on).
    #[serde(default = "default_hideout")]
    pub hideout: Binding,
    /// Reads the modifiers on screen (OCR), for what can't be copied (the Well of Souls…).
    #[serde(default = "default_screen_read")]
    pub screen_read: Binding,
    /// Copies the hovered item and compares it with the user's saved gear. Not set by default.
    pub compare: Binding,
}

impl Default for Shortcuts {
    fn default() -> Self {
        Self {
            mod_check: Binding::key("KeyV", 0x56, &["Alt"], "Alt + V"),
            mod_check_sticky: default_mod_check_sticky(),
            keep_open: Binding::key("AltLeft", 0x12, &[], "Alt"),
            close_overlay: Binding::key("Escape", 0x1B, &[], "Escape"),
            show_window: Binding::none(),
            trade_search: default_trade_search(),
            trade_site: default_trade_site(),
            hideout: default_hideout(),
            screen_read: default_screen_read(),
            compare: Binding::none(),
        }
    }
}

impl Shortcuts {
    /// No key at all: the alternate shortcuts' default.
    pub fn none() -> Self {
        Self {
            mod_check: Binding::none(),
            mod_check_sticky: Binding::none(),
            keep_open: Binding::none(),
            close_overlay: Binding::none(),
            show_window: Binding::none(),
            trade_search: Binding::none(),
            trade_site: Binding::none(),
            hideout: Binding::none(),
            screen_read: Binding::none(),
            compare: Binding::none(),
        }
    }
}

fn default_hideout() -> Binding {
    Binding::key("F5", 0x74, &[], "F5")
}

fn default_trade_site() -> Binding {
    Binding::key("KeyT", 0x54, &["Alt"], "Alt + T")
}

fn default_trade_search() -> Binding {
    Binding::key("KeyF", 0x46, &["Alt"], "Alt + F")
}

/// Not set: assignable in the options (Alt + B is the screen read's).
fn default_mod_check_sticky() -> Binding {
    Binding::none()
}

fn default_screen_read() -> Binding {
    Binding::key("KeyB", 0x42, &["Alt"], "Alt + B")
}

/// Overlay position, in physical pixels, relative to the game window's top-left corner.
#[derive(Clone, Copy, Debug, Serialize, Deserialize)]
pub struct Offset {
    pub x: i32,
    pub y: i32,
}

#[derive(Clone, Debug, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct OverlaySettings {
    /// Overlay size relative to the default, set by resizing a pinned overlay.
    pub scale: f64,
    /// Where the user last moved the overlay; None = next to the game's side panel.
    pub position: Option<Offset>,
    /// Background opacity, 0.3 to 1.
    pub opacity: f64,
    /// Parts of the item view the overlay hides: "possible", "enchants", "essences", "source".
    pub hidden_sections: Vec<String>,
    /// Too tall for the game window: prefixes and suffixes side by side (true) or one column that scrolls.
    pub two_columns: bool,
    /// The currency bar (the coin button at the top): shown until the user hides it.
    pub currency_bar: bool,
    /// A check while the overlay is pinned opens another overlay (true) or replaces the pinned one's item.
    pub pinned_stays: bool,
    /// The modifiers a currency would remove are struck through (as well as coloured).
    pub strike_removed: bool,
}

impl Default for OverlaySettings {
    fn default() -> Self {
        Self { scale: 1.0, position: None, opacity: 0.95, hidden_sections: Vec::new(), two_columns: true, currency_bar: true, pinned_stays: true, strike_removed: true }
    }
}

/// Text colours of the item view (CSS colours, "#rrggbb").
#[derive(Clone, Debug, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct TextColors {
    /// The item's own modifiers.
    pub current_mods: String,
    /// Modifiers that can roll.
    pub possible_mods: String,
    /// Titles of the "can roll" lists.
    pub can_roll: String,
    /// Those titles when the currency removes or replaces existing modifiers.
    pub destructive: String,
    /// The price check's value sliders.
    pub price_bars: String,
}

impl Default for TextColors {
    fn default() -> Self {
        Self {
            current_mods: "#8888ff".into(),
            possible_mods: "#c9c2ad".into(),
            can_roll: "#7bc67b".into(),
            destructive: "#e05a4f".into(),
            price_bars: "#4f8f7b".into(),
        }
    }
}

/// Opening the main window by pushing the mouse into a screen corner.
#[derive(Clone, Debug, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct HotCorner {
    pub enabled: bool,
    /// "topLeft" or "topRight", on any screen.
    pub corner: String,
    /// Time in the corner before the window opens, in milliseconds.
    pub delay_ms: u32,
    /// Also while the game is in front (off: the corner never pulls you out of the game).
    pub in_game: bool,
}

impl Default for HotCorner {
    fn default() -> Self {
        Self { enabled: true, corner: "topRight".into(), delay_ms: 2000, in_game: true }
    }
}

/// Currency prices from poe.ninja, shown next to a ticked currency's name.
#[derive(Clone, Debug, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct PriceSettings {
    pub enabled: bool,
    /// poe.ninja league name; empty = the current softcore trade league.
    pub league: String,
    /// Currencies the prices are shown in: any of "exalted", "chaos", "divine".
    pub units: Vec<String>,
}

impl Default for PriceSettings {
    fn default() -> Self {
        Self { enabled: true, league: String::new(), units: vec!["exalted".into()] }
    }
}

/// Map check: a waystone's or tablet's modifiers, the ones the user marked as dangerous or wanted
/// shown in colour, by profile (one per build).
#[derive(Clone, Debug, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct MapCheck {
    /// Off: waystones show the crafting view, as other items.
    pub enabled: bool,
    /// The profile used (index in `profiles`).
    pub active: usize,
    pub profiles: Vec<MapProfile>,
}

/// One build's marks: modifier texts with "#" for numbers ("monsters deal #% of damage as extra fire").
#[derive(Clone, Debug, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct MapProfile {
    pub name: String,
    /// The map can't be run with this build ("bricked").
    pub brick: Vec<String>,
    pub danger: Vec<String>,
    pub wanted: Vec<String>,
    /// Item check: the tiers wanted on each modifier family.
    pub items: ItemRules,
}

/// Item check rules: "global" (one rule per modifier), "exceptions" (global, and some by item
/// type) or "perType" (by item type only).
#[derive(Clone, Debug, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct ItemRules {
    pub mode: String,
    pub rules: Vec<ItemRule>,
}

impl Default for ItemRules {
    fn default() -> Self {
        Self { mode: "global".into(), rules: Vec::new() }
    }
}

/// Tier ranges coloured green (good), orange (fair) and red (low), each optional (empty: every
/// tier), for one
/// modifier (its text) on one item type ("" = every item).
#[derive(Clone, Debug, Default, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct ItemRule {
    pub r#type: String,
    pub item_class: String,
    /// [from, to], or empty for every tier.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub good: Option<Vec<u32>>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub fair: Option<Vec<u32>>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub low: Option<Vec<u32>>,
    /// Gear score: points of the best tier (T1); lower tiers get 10% of it less each.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub score: Option<f64>,
    /// Points typed for some tiers (index 0 = T1), over the automatic ones.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub scores: Option<Vec<Option<f64>>>,
}

/// Item check: modifiers coloured by the active build profile's tier rules.
#[derive(Clone, Debug, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct ItemCheck {
    pub enabled: bool,
    /// The item's gear score and verdict above its modifiers (when a rule has points).
    pub show_score: bool,
    /// "Set as my gear" and "Compare" buttons on equipment.
    pub compare: bool,
    /// Verdicts, worst first: a score from `min` to `max` (either empty: no limit) gets this label.
    pub levels: Vec<ScoreLevel>,
    /// Price check listings coloured by their verdict (the worst one dimmed).
    pub trade_verdicts: bool,
    /// The overlay's title bar or border ("title", "border", "none") in the colour of the
    /// item's most frequent tier mark.
    pub grade_frame: String,
    /// Same, in the colour of the gear score's verdict.
    pub score_frame: String,
    /// Item types without a gear score (item classes as shown, "Unique" for every unique).
    pub score_skip: Vec<String>,
    /// Item types whose price check listings are neither scored nor coloured.
    pub trade_skip: Vec<String>,
    /// Weapon sets in my gear: "swap" (only the set in use counts, swapped in the options) or
    /// "both" (both sets count).
    pub weapon_sets: String,
    /// The weapon set in use (1 or 2), in "swap" mode.
    pub active_set: u8,
    /// Tablets added once to both lists of types left out (settings saved before they were listed).
    /// Missing from a saved file: false (not the struct's default), so they're added at the next load.
    #[serde(default)]
    pub tablets_left_out: bool,
}

/// Item types left out of the gear score and of the price check's colours by default: uniques
/// (hard to scale), charms, flasks and coins (they would always look bad).
fn default_skip() -> Vec<String> {
    ["Unique", "Charms", "Life Flasks", "Mana Flasks", "Coins", "Tablets"].map(String::from).to_vec()
}

#[derive(Clone, Debug, Default, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct ScoreLevel {
    pub min: Option<f64>,
    pub max: Option<f64>,
    pub label: String,
    /// "#rrggbb"; empty: red, orange or green by its place.
    pub color: String,
    /// Its price check listings: "highlight", "normal" or "dim" (empty: the best verdict
    /// highlighted, the worst dimmed).
    pub listing: String,
}

impl ItemCheck {
    /// Verdicts set before every tier had 100 points by default (0, 20, 40…): far too low now,
    /// back to the defaults. Run at each load; does nothing once the bounds are on the new scale.
    fn migrate(&mut self) {
        let bounds = self.levels.iter().flat_map(|l| [l.min, l.max]).flatten();
        if !self.levels.is_empty() && bounds.clone().count() > 0 && bounds.fold(f64::MIN, f64::max) <= 60.0 {
            self.levels = ItemCheck::default().levels;
        }
        // Tablets, listed since 0.3.24: left out by default, as charms and flasks.
        if !self.tablets_left_out {
            for list in [&mut self.score_skip, &mut self.trade_skip] {
                if !list.iter().any(|s| s == "Tablets") {
                    list.push("Tablets".into());
                }
            }
            self.tablets_left_out = true;
        }
    }
}

impl Default for ItemCheck {
    fn default() -> Self {
        let level = |min: Option<f64>, max: Option<f64>, label: &str, color: &str, listing: &str| ScoreLevel {
            min,
            max,
            label: label.into(),
            color: color.into(),
            listing: listing.into(),
        };
        Self {
            enabled: true,
            show_score: true,
            compare: true,
            levels: vec![
                level(None, Some(300.0), "Bad gear", "#ff8a8a", "dim"),
                level(Some(300.0), Some(420.0), "Good gear", "#f0a65a", "normal"),
                level(Some(420.0), None, "Awesome gear", "#8fd6a8", "highlight"),
            ],
            trade_verdicts: true,
            grade_frame: "none".into(),
            score_frame: "none".into(),
            score_skip: default_skip(),
            trade_skip: default_skip(),
            weapon_sets: "swap".into(),
            active_set: 1,
            tablets_left_out: true,
        }
    }
}

impl Default for MapProfile {
    fn default() -> Self {
        Self { name: "Default".into(), brick: Vec::new(), danger: Vec::new(), wanted: Vec::new(), items: ItemRules::default() }
    }
}

impl Default for MapCheck {
    fn default() -> Self {
        Self { enabled: true, active: 0, profiles: vec![MapProfile::default()] }
    }
}

/// "Search on the trade site" (Alt + F, the magnifier in the overlay).
#[derive(Clone, Debug, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct TradeSettings {
    /// Only the item's base (true) or any item of its kind ("Body Armour"…).
    pub same_base: bool,
    /// Each modifier is searched from this share of the item's value, in percent (50 to 100).
    pub min_percent: u32,
    /// Which listings: the trade site's "status" ("securable" = Instant Buyout, "available" =
    /// Instant Buyout and In Person, "onlineleague", "online" = In Person (Online), "any").
    pub sale_type: String,
    /// Pre-ticked: the modifiers from this tier…
    pub tick_tier_min: u32,
    /// …to this one (T1–T2 by default)…
    pub tick_tier: u32,
    /// …or, when the item has none, the modifiers in its N best tiers.
    pub best_tiers: u32,
    /// Listings shown in the overlay's price check: 10 (one request) or 20 (two).
    pub listings: u32,
    /// Life, mana, resistances, attributes ticked as "total" (the trade site's sums), "mods" or "both".
    pub totals: String,
    /// A unique's lines ticked at first: "rolled", "all" or "none".
    pub unique_ticks: String,
    /// Rows ticked whatever their modifiers' tiers: "defences", "resistances", "life", "attributes", "dps", "pdps", "edps".
    pub always_tick: Vec<String>,
    /// Rows ticked at first: "settings" (as the options say), "all" or "none" (overriding them).
    pub start_ticks: String,
    /// The user's account ("Name#1234"): their own listings are left out of the prices.
    pub account: String,
    /// The rarity searched at first: "none" (every rarity but unique) or "item" (the item's own).
    pub rarity_filter: String,
}

impl Default for TradeSettings {
    fn default() -> Self {
        Self { same_base: false, min_percent: 100, sale_type: "securable".into(), tick_tier_min: 1, tick_tier: 2, best_tiers: 2, listings: 10, totals: "both".into(), unique_ticks: "rolled".into(), always_tick: Vec::new(), start_ticks: "settings".into(), account: String::new(), rarity_filter: "none".into() }
    }
}

/// Currencies ticked by default on each new item: the basic crafting orbs that only add (no Chaos Orb).
pub const BASIC_CURRENCIES: [&str; 5] = ["transmute", "aug", "regal", "alch", "exalted"];

#[derive(Clone, Debug, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct Settings {
    pub shortcuts: Shortcuts,
    /// A second key for each shortcut (Options → Shortcuts, "Alternate"); none by default.
    #[serde(default = "Shortcuts::none")]
    pub alt_shortcuts: Shortcuts,
    pub overlay: OverlaySettings,
    pub hot_corner: HotCorner,
    /// Interface language: "auto" (Windows language), "en" or "fr".
    pub language: String,
    /// Experimental: chance of each possible mod, from poe2db's weights. On by default.
    pub show_chances: bool,
    /// Experimental: the screen read shortcut (OCR). Off: its key isn't taken from the game.
    pub screen_read: bool,
    /// Experimental: the screen read again by itself when the page under the price labels
    /// changes (a stash tab's page…), only that list's part of the screen; stops with the labels.
    pub screen_read_follow: bool,
    /// Seconds between two reads of that list while its labels are shown.
    pub screen_read_interval: f64,
    /// The most expensive line's price label stands out, in this colour ("#rrggbb").
    pub screen_read_best: bool,
    pub screen_read_best_color: String,
    pub text_colors: TextColors,
    /// Currency ids ticked in the overlay's currency bar when an item is shown (if usable on it).
    pub default_currencies: Vec<String>,
    /// Several currencies ticked at once in the bar; off: clicking one unticks the others.
    pub currency_multi: bool,
    pub prices: PriceSettings,
    pub trade: TradeSettings,
    /// Also holds the build profiles (used by the map check and the item check).
    pub map_check: MapCheck,
    pub item_check: ItemCheck,
    /// The user's own gear, saved by hand from a copy in game (slot → item text), to compare with.
    pub my_gear: std::collections::HashMap<String, String>,
    /// Chat commands (F5 = /hideout): against GGG's one-action-per-key-press rule, so off until
    /// the user turns them on, at their own risk.
    pub chat_commands: bool,
    /// Order of the option sections (ids), as the user arranged them; missing ones go last.
    pub options_order: Vec<String>,
    /// Option sections the user collapsed.
    pub options_collapsed: Vec<String>,
    /// Looks for a new version on GitHub once a day.
    pub check_updates: bool,
    /// Last update check, in seconds since 1970.
    pub last_update_check: u64,
    /// Name or e-mail used for a donation, and the code received for it (hides the donate button).
    pub supporter: Option<SupporterCode>,
    /// The version whose "What's new" the user has seen. Empty in settings from before it existed
    /// (so an update shows it); a new install starts at its own version (nothing to show).
    pub last_seen_version: String,
}

#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct SupporterCode {
    pub name: String,
    pub code: String,
}

impl Default for Settings {
    fn default() -> Self {
        Self {
            shortcuts: Shortcuts::default(),
            alt_shortcuts: Shortcuts::none(),
            overlay: OverlaySettings::default(),
            hot_corner: HotCorner::default(),
            language: "auto".into(),
            show_chances: true,
            screen_read: true,
            screen_read_follow: true,
            screen_read_interval: 2.0,
            screen_read_best: true,
            screen_read_best_color: "#2fd6a6".into(),
            text_colors: TextColors::default(),
            default_currencies: BASIC_CURRENCIES.iter().map(|c| c.to_string()).collect(),
            currency_multi: false,
            prices: PriceSettings::default(),
            trade: TradeSettings::default(),
            map_check: MapCheck::default(),
            item_check: ItemCheck::default(),
            my_gear: Default::default(),
            chat_commands: false,
            options_order: Vec::new(),
            options_collapsed: Vec::new(),
            check_updates: true,
            last_update_check: 0,
            supporter: None,
            last_seen_version: String::new(),
        }
    }
}

#[derive(Default)]
/// The settings in memory: None until first read. The windows are created (and can ask for the
/// settings) before the app's setup runs, so whoever reads them first loads them from the file:
/// never the defaults, which a save would then write over the user's settings.
pub struct SettingsState(pub Mutex<Option<Settings>>);

fn settings_path(app: &AppHandle) -> Option<PathBuf> {
    app.path().app_config_dir().ok().map(|dir| dir.join("settings.json"))
}

/// Settings file of the app's former name (OverlayPoe2), copied over on first run.
fn legacy_settings_path(app: &AppHandle) -> Option<PathBuf> {
    let dir = app.path().app_config_dir().ok()?;
    Some(dir.parent()?.join("com.overlaypoe2.app").join("settings.json"))
}

/// Reads and parses a settings file. A read that fails (file briefly locked, by an antivirus or
/// the installer) is tried again a few times.
/// The weapon set slots ("Weapon 1", "Offhand 1", "Weapon 2", "Offhand 2") an item type can take.
/// Same lists as src/item/gear-slots.ts.
fn weapon_slots(class: &str) -> Option<&'static [&'static str]> {
    const TWO_HANDED: [&str; 8] = ["Two Hand Swords", "Two Hand Axes", "Two Hand Maces", "Quarterstaves", "Staves", "Bows", "Crossbows", "Talismans"];
    const ONE_HANDED: [&str; 10] = ["One Hand Swords", "One Hand Axes", "One Hand Maces", "Spears", "Claws", "Daggers", "Flails", "Wands", "Sceptres", "Traps"];
    const OFF_HAND: [&str; 4] = ["Shields", "Bucklers", "Foci", "Quivers"];
    if TWO_HANDED.contains(&class) {
        Some(&["Weapon 1", "Weapon 2"])
    } else if ONE_HANDED.contains(&class) {
        Some(&["Weapon 1", "Offhand 1", "Weapon 2", "Offhand 2"])
    } else if OFF_HAND.contains(&class) {
        Some(&["Offhand 1", "Offhand 2"])
    } else {
        None
    }
}

/// Weapons saved by 0.3.19 and 0.3.20 under their own type ("Daggers", "Daggers #2") move to the
/// weapon set slots, each to the first free one it can take.
fn migrate_gear(gear: &mut std::collections::HashMap<String, String>) {
    let mut old: Vec<String> = gear.keys().filter(|k| weapon_slots(k.trim_end_matches(" #2")).is_some()).cloned().collect();
    old.sort();
    for key in old {
        let Some(text) = gear.remove(&key) else { continue };
        let slots = weapon_slots(key.trim_end_matches(" #2")).unwrap_or(&[]);
        if let Some(free) = slots.iter().find(|s| !gear.contains_key(**s)) {
            gear.insert((*free).to_string(), text);
        }
    }
}

fn read_settings(path: &Path) -> Result<Settings, String> {
    let mut last = String::new();
    for attempt in 0..5 {
        if attempt > 0 {
            std::thread::sleep(std::time::Duration::from_millis(150));
        }
        match fs::read_to_string(path) {
            Ok(text) => {
                let mut settings: Settings = serde_json::from_str(&text).map_err(|e| format!("unreadable ({e})"))?;
                settings.item_check.migrate();
                migrate_gear(&mut settings.my_gear);
                return Ok(settings);
            }
            Err(e) if e.kind() == std::io::ErrorKind::NotFound => return Err("missing".into()),
            Err(e) => last = format!("can't be read ({e})"),
        }
    }
    Err(last)
}

/// Loads the settings. They are never lost silently: a settings.json that can't be used is kept
/// as settings.broken.json, and the copy of the last good one (settings.backup.json, made at
/// each start) is used instead. Every step goes to the log.
pub fn load(app: &AppHandle) -> Settings {
    // Can run before the app's setup (a window asked first): the log must be ready.
    log::init(app);
    if let (Some(path), Some(legacy)) = (settings_path(app), legacy_settings_path(app))
        && !path.exists()
        && legacy.exists()
    {
        let _ = path.parent().map(fs::create_dir_all);
        let _ = fs::copy(&legacy, &path);
    }
    let Some(path) = settings_path(app) else {
        log::line("Settings: no config folder, defaults used.");
        return Settings::default();
    };
    let new_install = !path.exists();
    let backup = path.with_file_name("settings.backup.json");
    match read_settings(&path) {
        Ok(settings) => {
            let _ = fs::copy(&path, &backup);
            log::line("Settings loaded.");
            return settings;
        }
        Err(e) => {
            log::line(format!("Settings: settings.json {e}."));
            if path.exists() {
                let _ = fs::copy(&path, path.with_file_name("settings.broken.json"));
                log::line("Settings: settings.json kept as settings.broken.json.");
            }
        }
    }
    // An interrupted save leaves its temporary file; then the last good copy.
    for (name, file) in [("settings.json.tmp", path.with_extension("json.tmp")), ("settings.backup.json", backup)] {
        if let Ok(settings) = read_settings(&file) {
            log::line(format!("Settings restored from {name}."));
            return settings;
        }
    }
    log::line("Settings: defaults used.");
    let mut settings = Settings::default();
    if new_install {
        settings.last_seen_version = app.package_info().version.to_string();
    }
    settings
}

pub fn current(app: &AppHandle) -> Settings {
    let state = app.state::<SettingsState>();
    let mut settings = state.0.lock().unwrap();
    settings.get_or_insert_with(|| load(app)).clone()
}

#[tauri::command]
pub fn get_settings(app: AppHandle) -> Settings {
    current(&app)
}

#[tauri::command]
pub fn save_settings(app: AppHandle, mut settings: Settings) -> Result<(), String> {
    // A window may save a copy read before "What's new" was closed: keep the version seen.
    if settings.last_seen_version.is_empty() {
        settings.last_seen_version = current(&app).last_seen_version;
    }
    persist(&app, settings)
}

/// Saves settings to disk, updates the in-memory copy and notifies the windows.
pub fn persist(app: &AppHandle, settings: Settings) -> Result<(), String> {
    let result = write_settings(app, settings);
    match &result {
        Ok(()) if !SAVED_ONCE.swap(true, std::sync::atomic::Ordering::Relaxed) => log::line("Settings saved."),
        Ok(()) => {}
        Err(e) => log::line(format!("Settings NOT saved: {e}")),
    }
    if crate::debug::on() {
        match &result {
            Ok(()) => crate::debug::line("[settings] saved"),
            Err(e) => crate::debug::line(format!("[settings] NOT saved: {e}")),
        }
    }
    result
}

/// First save of this run already logged (the next ones aren't, only failures).
static SAVED_ONCE: std::sync::atomic::AtomicBool = std::sync::atomic::AtomicBool::new(false);

fn write_settings(app: &AppHandle, settings: Settings) -> Result<(), String> {
    let path = settings_path(app).ok_or("no config folder")?;
    if let Some(dir) = path.parent() {
        fs::create_dir_all(dir).map_err(|e| e.to_string())?;
    }
    let json = serde_json::to_string_pretty(&settings).map_err(|e| e.to_string())?;
    // Write then rename, so a crash mid-write never leaves a truncated settings file.
    let tmp = path.with_extension("json.tmp");
    fs::write(&tmp, json).map_err(|e| e.to_string())?;
    // An antivirus scanning the new file can hold it a moment: try the rename again.
    let mut renamed = fs::rename(&tmp, &path);
    for _ in 0..10 {
        if renamed.is_ok() {
            break;
        }
        std::thread::sleep(std::time::Duration::from_millis(100));
        renamed = fs::rename(&tmp, &path);
    }
    renamed.map_err(|e| e.to_string())?;
    *app.state::<SettingsState>().0.lock().unwrap() = Some(settings.clone());
    let _ = app.emit("settings-changed", settings);
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    /// The DPS and the possible mods are what the overlay is for: shown unless the user hides them.
    #[test]
    fn overlay_shows_every_section_by_default() {
        assert!(Settings::default().overlay.hidden_sections.is_empty());
        let old: Settings = serde_json::from_str("{}").unwrap();
        assert!(old.overlay.hidden_sections.is_empty());
    }

    #[test]
    fn tablets_left_out_once() {
        let mut check: ItemCheck = serde_json::from_str(r#"{"scoreSkip":["Charms"],"tradeSkip":[]}"#).unwrap();
        check.migrate();
        assert_eq!(check.score_skip, ["Charms", "Tablets"]);
        assert_eq!(check.trade_skip, ["Tablets"]);
        // Ticked back by the user afterwards: not added again.
        check.trade_skip.clear();
        check.migrate();
        assert!(check.trade_skip.is_empty());
    }

    #[test]
    fn weapons_move_to_weapon_sets() {
        let mut gear: std::collections::HashMap<String, String> =
            [("Daggers", "a"), ("Daggers #2", "b"), ("Gloves", "g"), ("Bows", "c")].map(|(k, v)| (k.to_string(), v.to_string())).into();
        migrate_gear(&mut gear);
        assert_eq!(gear.get("Weapon 1").map(String::as_str), Some("c"));
        assert_eq!(gear.get("Offhand 1").map(String::as_str), Some("a"));
        assert_eq!(gear.get("Weapon 2").map(String::as_str), Some("b"));
        assert_eq!(gear.get("Gloves").map(String::as_str), Some("g"));
        assert_eq!(gear.len(), 4);
    }

    /// A settings file written by 0.1.0 (fewer fields) keeps every value after an update.
    #[test]
    fn old_settings_file_loads() {
        let v010 = r##"{
          "shortcuts": {
            "modCheck": { "code": "KeyD", "vk": 68, "modifiers": ["Alt"], "label": "Alt + D" },
            "keepOpen": { "code": "ShiftLeft", "vk": 160, "modifiers": [], "label": "Shift" },
            "closeOverlay": { "code": "Escape", "vk": 27, "modifiers": [], "label": "Escape" },
            "showWindow": { "code": "F6", "vk": 117, "modifiers": [], "label": "F6" }
          },
          "overlay": { "scale": 1.3, "position": { "x": 40, "y": 80 }, "opacity": 0.8 },
          "language": "fr",
          "showChances": false,
          "unknownFutureField": 1
        }"##;
        let s: Settings = serde_json::from_str(v010).expect("0.1.0 settings must load");
        assert_eq!(s.shortcuts.mod_check.label, "Alt + D");
        assert_eq!(s.shortcuts.show_window.code, "F6");
        assert_eq!(s.overlay.scale, 1.3);
        assert_eq!(s.overlay.position.map(|p| (p.x, p.y)), Some((40, 80)));
        assert_eq!(s.overlay.opacity, 0.8);
        assert_eq!(s.language, "fr");
        assert!(!s.show_chances);
        // Fields added later take their defaults.
        assert!(s.check_updates);
        assert!(s.overlay.two_columns);
        assert_eq!(s.text_colors.can_roll, TextColors::default().can_roll);
    }

    #[test]
    fn read_settings_cases() {
        let dir = std::env::temp_dir().join(format!("lazypoe2-settings-test-{}", std::process::id()));
        fs::create_dir_all(&dir).unwrap();
        let file = dir.join("settings.json");
        assert_eq!(read_settings(&file).unwrap_err(), "missing");
        fs::write(&file, "").unwrap();
        assert!(read_settings(&file).unwrap_err().starts_with("unreadable"));
        fs::write(&file, r#"{"language":"fr","overlay":{"scale":1.2}}"#).unwrap();
        let s = read_settings(&file).unwrap();
        assert_eq!(s.language, "fr");
        // Verdicts on the old scale (before 100 points per T1): back to the defaults.
        fs::write(&file, r#"{"itemCheck":{"levels":[{"min":0,"max":19,"label":"Bad gear"},{"min":20,"max":39,"label":"Good gear"},{"min":40,"label":"Awesome gear"}]}}"#).unwrap();
        assert_eq!(read_settings(&file).unwrap().item_check.levels[1].min, Some(300.0));
        fs::write(&file, r#"{"itemCheck":{"levels":[{"min":0,"max":500,"label":"Bad gear"}]}}"#).unwrap();
        assert_eq!(read_settings(&file).unwrap().item_check.levels[0].max, Some(500.0));
        fs::write(&file, r#"{"language":"fr","overlay":{"scale":1.2}}"#).unwrap();
        let s = read_settings(&file).unwrap();
        assert_eq!(s.overlay.scale, 1.2);
        let _ = fs::remove_dir_all(&dir);
    }
}
