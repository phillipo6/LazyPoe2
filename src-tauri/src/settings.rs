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
    /// ("MouseLeft", "MouseRight", "MouseMiddle", "MouseBack", "MouseForward"). For letters, digits
    /// and punctuation: the key typed (its place on a QWERTY keyboard), not the place pressed.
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

/// A chat command of the user's own (Options → Chat commands). A list, not fields of `Shortcuts`:
/// whatever goes through the shortcuts must go through it too.
#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct ChatCommand {
    /// Tells the commands apart whatever their order; never two the same (`number_commands`).
    pub id: u32,
    /// As typed by the user, checked each time it is sent (chat_command.rs). Can hold a player's
    /// name: never in the log nor the diagnostics.
    pub text: String,
    pub enabled: bool,
    pub key: Binding,
    pub alt_key: Binding,
}

impl Default for ChatCommand {
    fn default() -> Self {
        Self { id: 0, text: String::new(), enabled: false, key: Binding::none(), alt_key: Binding::none() }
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
    /// Copies the hovered item and opens Advanced Crafting on it. Not set by default.
    pub advanced_crafting: Binding,
    /// Copies the hovered item, if any, and opens Advanced Trading. Not set by default.
    pub advanced_trading: Binding,
    /// Opens the local notepad; unassigned by default.
    pub notepad: Binding,
}

impl Default for Shortcuts {
    fn default() -> Self {
        Self {
            mod_check: Binding::key("KeyV", 0x56, &["Alt"], "Alt + V"),
            mod_check_sticky: default_mod_check_sticky(),
            keep_open: Binding::key("AltLeft", 0x12, &[], "Alt"),
            close_overlay: Binding::key("Escape", 0x1B, &[], "Escape"),
            show_window: Binding::none(),
            notepad: Binding::none(),
            trade_search: default_trade_search(),
            trade_site: default_trade_site(),
            hideout: default_hideout(),
            screen_read: default_screen_read(),
            compare: Binding::none(),
            advanced_crafting: Binding::none(),
            advanced_trading: Binding::none(),
        }
    }
}

impl Shortcuts {
    /// Every shortcut that acts when pressed (all but `keep_open`, held), with its name for the log.
    fn pressed(&mut self) -> [(&'static str, &mut Binding); 12] {
        // Every field named: a new shortcut doesn't compile until it is listed here.
        let Self { mod_check, mod_check_sticky, keep_open: _, close_overlay, show_window, trade_search, trade_site, hideout, screen_read, compare, advanced_crafting, advanced_trading, notepad } = self;
        [
            ("mod check", mod_check), ("mod check (stays open)", mod_check_sticky), ("close overlay", close_overlay), ("open window", show_window),
            ("price check", trade_search), ("trade site", trade_site), ("hideout", hideout), ("screen read", screen_read), ("compare", compare), ("advanced crafting", advanced_crafting), ("advanced trading", advanced_trading), ("notepad", notepad),
        ]
    }

    /// No key at all: the alternate shortcuts' default.
    pub fn none() -> Self {
        Self {
            mod_check: Binding::none(),
            mod_check_sticky: Binding::none(),
            keep_open: Binding::none(),
            close_overlay: Binding::none(),
            show_window: Binding::none(),
            notepad: Binding::none(),
            trade_search: Binding::none(),
            trade_site: Binding::none(),
            hideout: Binding::none(),
            screen_read: Binding::none(),
            compare: Binding::none(),
            advanced_crafting: Binding::none(),
            advanced_trading: Binding::none(),
        }
    }
}

/// Punctuation keys by virtual-key code. The last two have no code of their own on a QWERTY
/// keyboard ("Oem8": the ! of an AZERTY one). Same list as src/settings.ts.
const PUNCTUATION: [(u32, &str); 13] = [
    (0xBA, "Semicolon"), (0xBB, "Equal"), (0xBC, "Comma"), (0xBD, "Minus"), (0xBE, "Period"), (0xBF, "Slash"), (0xC0, "Backquote"),
    (0xDB, "BracketLeft"), (0xDC, "Backslash"), (0xDD, "BracketRight"), (0xDE, "Quote"), (0xDF, "Oem8"), (0xE2, "IntlBackslash"),
];

/// The code of a key a keyboard layout can move (letters, digits, punctuation), from what it types.
fn typed_code(vk: u32) -> Option<String> {
    match vk {
        0x41..=0x5A => Some(format!("Key{}", vk as u8 as char)),
        0x30..=0x39 => Some(format!("Digit{}", vk as u8 as char)),
        _ => PUNCTUATION.iter().find(|(v, _)| *v == vk).map(|(_, code)| (*code).to_string()),
    }
}

/// What such a code types: the reverse of `typed_code`.
fn typed_vk(code: &str) -> Option<u32> {
    (0x30..=0xE2).find(|vk| typed_code(*vk).is_some_and(|c| c == code))
}

/// The character a key types alone on the user's keyboard.
fn layout_char(vk: u32) -> Option<char> {
    use windows::Win32::UI::Input::KeyboardAndMouse::{MAPVK_VK_TO_CHAR, MapVirtualKeyW};
    // SAFETY: plain Win32 call. The top bit only marks an accent key (^).
    let c = unsafe { MapVirtualKeyW(vk, MAPVK_VK_TO_CHAR) } & 0xFFFF;
    char::from_u32(c).filter(|c| !c.is_control() && *c != ' ')
}

/// Shortcuts saved up to 0.3.31 kept the place of the key pressed (the A of an AZERTY keyboard was
/// saved, shown and reserved as Q) beside the key typed, `vk`: the key typed wins. Nothing changes
/// where both agree (QWERTY), nor for the keys no layout moves, mouse buttons and unknown codes.
/// Two shortcuts never end up on the same key: the one already there stays, the other keeps the key
/// it worked with so far. Returns whether something changed.
fn migrate_shortcuts(main: &mut Shortcuts, alt: &mut Shortcuts, layout: impl Fn(u32) -> Option<char>) -> bool {
    // Held, not pressed: it can share its key with a shortcut.
    let mut changed = false;
    for hold in [&mut main.keep_open, &mut alt.keep_open] {
        if let Some(fixed) = typed_binding(hold, &layout) {
            *hold = fixed;
            changed = true;
        }
    }
    let same_key = |a: &Binding, b: &Binding| a.is_set() && a.vk == b.vk && ["Ctrl", "Alt", "Shift"].iter().all(|m| a.has(m) == b.has(m));
    let mut all: Vec<(String, &mut Binding)> = main.pressed().into_iter().map(|(n, b)| (n.to_string(), b)).collect();
    all.extend(alt.pressed().into_iter().map(|(n, b)| (format!("{n} (alternate)"), b)));
    let moved: Vec<Option<Binding>> = all.iter().map(|(_, b)| typed_binding(b, &layout)).collect();
    let mut taken: Vec<Binding> = all.iter().zip(&moved).filter(|(_, m)| m.is_none()).map(|((_, b), _)| (**b).clone()).collect();
    let mut refused = Vec::new();
    for (i, fixed) in moved.into_iter().enumerate() {
        let Some(fixed) = fixed else { continue };
        changed = true;
        if taken.iter().any(|t| same_key(t, &fixed)) {
            refused.push((i, fixed));
            continue;
        }
        log::line(format!("Settings: shortcut {} moved from {} to {}, the key typed.", all[i].0, all[i].1.code, fixed.code));
        taken.push(fixed.clone());
        *all[i].1 = fixed;
    }
    for (i, fixed) in refused {
        let (name, binding) = &mut all[i];
        let mut kept = binding.clone();
        kept.vk = typed_vk(&kept.code).unwrap_or(kept.vk);
        if same_key(&kept, &fixed) || taken.iter().any(|t| same_key(t, &kept)) {
            log::line(format!("Settings: shortcut {name} removed, both {} and {} are used by other shortcuts.", kept.code, fixed.code));
            kept = Binding::none();
        } else {
            log::line(format!("Settings: shortcut {name} stays on {}, {} is used by another shortcut.", kept.code, fixed.code));
            taken.push(kept.clone());
        }
        **binding = kept;
    }
    changed
}

/// The binding on the key typed; None when it already is (or isn't a key a layout moves).
fn typed_binding(binding: &Binding, layout: &impl Fn(u32) -> Option<char>) -> Option<Binding> {
    if typed_vk(&binding.code).is_none() && !matches!(binding.code.as_str(), "IntlRo" | "IntlYen") {
        return None;
    }
    let code = typed_code(binding.vk).filter(|code| *code != binding.code)?;
    let letter_or_digit = |code: &str| code.strip_prefix("Key").or(code.strip_prefix("Digit")).map(String::from);
    let old_name = binding.label.rsplit(" + ").next().unwrap_or_default();
    let name = letter_or_digit(&code)
        // Punctuation was already shown as typed, unless it took a letter's or digit's place, or is an accent key.
        .or_else(|| (letter_or_digit(&binding.code).is_none() && old_name != binding.code).then(|| old_name.to_string()))
        .or_else(|| layout(binding.vk).map(|c| c.to_uppercase().collect()))
        .unwrap_or_else(|| code.clone());
    let modifiers = binding.modifiers.iter().map(String::as_str);
    let label = modifiers.chain([name.as_str()]).collect::<Vec<_>>().join(" + ");
    Some(Binding { code, label, ..binding.clone() })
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
    pub stats: WaystoneStats,
}

/// What a waystone shows at its top, marked by its value: the limits are in each profile, this is for all of them.
#[derive(Clone, Debug, Default, PartialEq, Serialize, Deserialize)]
#[serde(default)]
pub struct WaystoneStats {
    pub enabled: bool,
    pub colors: StatColors,
}

/// The colours chosen for these marks ("#rrggbb"). None: that of the tier marks on the game's tooltip.
#[derive(Clone, Debug, Default, PartialEq, Serialize, Deserialize)]
#[serde(default)]
pub struct StatColors {
    #[serde(skip_serializing_if = "Option::is_none")]
    pub good: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub best: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub danger: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub brick: Option<String>,
}

/// The marks of one waystone stat. Good and best: from this value, 0 for never, None for the limit it has at first
/// (src/item/waystone-stats.ts).
#[derive(Clone, Debug, Default, PartialEq, Serialize, Deserialize)]
#[serde(default)]
pub struct StatMarks {
    #[serde(skip_serializing_if = "Option::is_none")]
    pub good: Option<f64>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub best: Option<f64>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub danger: Option<StatRange>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub brick: Option<StatRange>,
}

/// From a value to another; None: no limit.
#[derive(Clone, Debug, Default, PartialEq, Serialize, Deserialize)]
#[serde(default)]
pub struct StatRange {
    #[serde(skip_serializing_if = "Option::is_none")]
    pub from: Option<f64>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub to: Option<f64>,
}

/// One build's marks: modifier texts with "#" for numbers ("monsters deal #% of damage as extra fire").
#[derive(Clone, Debug, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct MapProfile {
    /// Tells it apart from the others whatever its name and place; 0: not given yet (`number_profiles`).
    pub id: u64,
    pub name: String,
    /// The map can't be run with this build ("bricked").
    pub brick: Vec<String>,
    pub danger: Vec<String>,
    pub wanted: Vec<String>,
    /// Item check: the tiers wanted on each modifier family.
    pub items: ItemRules,
    /// Marks of what a waystone shows at its top, by stat; only those changed.
    #[serde(skip_serializing_if = "std::collections::BTreeMap::is_empty")]
    pub stats: std::collections::BTreeMap<String, StatMarks>,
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
    /// An implicit's marks, by the value it rolled in place of a tier (its `type` starts with "implicit: ").
    #[serde(skip_serializing_if = "Option::is_none")]
    pub values: Option<ValueMarks>,
}

/// The values of an implicit marked green, orange and red.
#[derive(Clone, Debug, Default, PartialEq, Serialize, Deserialize)]
#[serde(default)]
pub struct ValueMarks {
    #[serde(skip_serializing_if = "Option::is_none")]
    pub good: Option<ValueMark>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub fair: Option<ValueMark>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub low: Option<ValueMark>,
}

/// From a value to another (none: no limit), and the gear score points of these values.
#[derive(Clone, Debug, Default, PartialEq, Serialize, Deserialize)]
#[serde(default)]
pub struct ValueMark {
    #[serde(skip_serializing_if = "Option::is_none")]
    pub from: Option<f64>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub to: Option<f64>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub points: Option<f64>,
}

/// What the user changed in an entry of the Expedition list (src/item/expedition.ts), or a whole entry of
/// their own. Only what differs from the list that comes with the app is kept, so a newer list still
/// updates the rest.
#[derive(Clone, Debug, Default, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct ExpeditionEdit {
    /// "rumour", "rune" or "saga": an entry the user added.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub kind: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub name: Option<String>,
    /// The zone of a rumour, the effect of a rune.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub detail: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub tier: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub text: Option<String>,
    /// An entry of the app's list the user deleted.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub removed: Option<bool>,
}

/// Colours on the game's own advanced tooltip, while Alt is held.
#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct TooltipMarks {
    pub enabled: bool,
    /// Between the press of Alt and the screenshot, in milliseconds (see alt_marks.rs).
    pub delay_ms: u32,
    /// The tier labels ("T1") highlighted too, for these tiers and in this colour.
    pub tier_labels: bool,
    pub tiers: Vec<u32>,
    pub tier_color: String,
    /// The colours of the user's tier marks there ("#rrggbb").
    pub good: String,
    pub fair: String,
    pub low: String,
}

impl Default for TooltipMarks {
    fn default() -> Self {
        Self {
            enabled: true,
            delay_ms: 50,
            tier_labels: true,
            tiers: vec![1, 2],
            tier_color: "#ffc53d".into(),
            good: "#8fd6a8".into(),
            fair: "#f0a65a".into(),
            low: "#ff7a6b".into(),
        }
    }
}

/// Item check: modifiers coloured by the active build profile's tier rules.
#[derive(Clone, Debug, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct ItemCheck {
    pub enabled: bool,
    /// The item's gear score and verdict above its modifiers (when a rule has points).
    pub show_score: bool,
    /// Each modifier's share of the best roll possible on its base, beside its points.
    pub show_shares: bool,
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
    /// Relics added once; missing saved fields must trigger migration.
    #[serde(default)]
    pub relics_left_out: bool,
}

/// Item types left out of the gear score and of the price check's colours by default: uniques
/// (hard to scale), charms, flasks, coins, tablets and relics (they would always look bad).
fn default_skip() -> Vec<String> {
    ["Unique", "Charms", "Life Flasks", "Mana Flasks", "Coins", "Tablets", "Relics"].map(String::from).to_vec()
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
        let legacy = self.levels.len() == 3 && self.levels.iter().zip([
            (Some(0.0), Some(19.0), "Bad gear"),
            (Some(20.0), Some(39.0), "Good gear"),
            (Some(40.0), None, "Awesome gear"),
        ]).all(|(level, (min, max, label))| level.min == min && level.max == max && level.label == label && level.color.is_empty() && level.listing.is_empty());
        if legacy { self.levels = ItemCheck::default().levels; }
        // Tablets, listed since 0.3.24: left out by default, as charms and flasks.
        if !self.tablets_left_out {
            for list in [&mut self.score_skip, &mut self.trade_skip] {
                if !list.iter().any(|s| s == "Tablets") {
                    list.push("Tablets".into());
                }
            }
            self.tablets_left_out = true;
        }
        if !self.relics_left_out {
            for list in [&mut self.score_skip, &mut self.trade_skip] {
                if !list.iter().any(|s| s == "Relics") { list.push("Relics".into()); }
            }
            self.relics_left_out = true;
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
            show_shares: false,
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
            relics_left_out: true,
        }
    }
}

impl Default for MapProfile {
    fn default() -> Self {
        Self { id: 0, name: "Default".into(), brick: Vec::new(), danger: Vec::new(), wanted: Vec::new(), items: ItemRules::default(), stats: Default::default() }
    }
}

impl Default for MapCheck {
    fn default() -> Self {
        Self { enabled: true, active: 0, profiles: vec![MapProfile { id: 1, ..Default::default() }], stats: WaystoneStats::default() }
    }
}

/// What a window changed in the build profiles, and nothing else: the list as another window or an
/// overlay just saved it is kept. Written by mapCheckChanges in src/profiles.ts.
#[derive(Debug, Default, Deserialize)]
#[serde(rename_all = "camelCase", default)]
struct ProfileEdits {
    edit: Vec<ProfileEdit>,
    add: Vec<MapProfile>,
    remove: Vec<u64>,
    /// The profiles in their new order.
    order: Vec<u64>,
    /// The profile used from now on.
    active: Option<u64>,
}

#[derive(Debug, Default, Deserialize)]
#[serde(rename_all = "camelCase", default)]
struct ProfileEdit {
    id: u64,
    name: Option<String>,
    brick: MarkEdit,
    danger: MarkEdit,
    wanted: MarkEdit,
    mode: Option<String>,
    /// The waystone stats whose marks changed, whole; None: back to those it had at first.
    stats: std::collections::BTreeMap<String, Option<StatMarks>>,
    /// Rules added or changed, whole.
    rules: Vec<ItemRule>,
    /// Rules removed: modifier and item type.
    remove_rules: Vec<(String, String)>,
}

#[derive(Debug, Default, Deserialize)]
#[serde(default)]
struct MarkEdit {
    add: Vec<String>,
    remove: Vec<String>,
}

impl MapProfile {
    fn apply(&mut self, edit: ProfileEdit) {
        if let Some(name) = edit.name {
            self.name = name;
        }
        for (list, marks) in [(&mut self.brick, &edit.brick), (&mut self.danger, &edit.danger), (&mut self.wanted, &edit.wanted)] {
            list.retain(|k| !marks.remove.contains(k));
        }
        // A modifier has one mark: the last one given.
        for (which, marks) in [edit.brick.add, edit.danger.add, edit.wanted.add].into_iter().enumerate() {
            for key in marks {
                for list in [&mut self.brick, &mut self.danger, &mut self.wanted] {
                    list.retain(|k| *k != key);
                }
                [&mut self.brick, &mut self.danger, &mut self.wanted][which].push(key);
            }
        }
        for (stat, marks) in edit.stats {
            match marks {
                Some(marks) => self.stats.insert(stat, marks),
                None => self.stats.remove(&stat),
            };
        }
        if let Some(mode) = edit.mode {
            self.items.mode = mode;
        }
        self.items.rules.retain(|r| {
            !edit.remove_rules.iter().any(|(modifier, class)| *modifier == r.r#type && *class == r.item_class)
                && !edit.rules.iter().any(|new| new.r#type == r.r#type && new.item_class == r.item_class)
        });
        self.items.rules.extend(edit.rules);
    }
}

impl MapCheck {
    /// Changes the profiles as they are now. An edit of a profile removed meanwhile is dropped.
    fn apply(&mut self, edits: ProfileEdits) {
        let used = |check: &Self| check.profiles.get(check.active).or(check.profiles.last()).map(|p| p.id);
        let before = used(self);
        for edit in edits.edit {
            if let Some(profile) = self.profiles.iter_mut().find(|p| p.id == edit.id) {
                profile.apply(edit);
            }
        }
        for profile in edits.add {
            if profile.id == 0 || !self.profiles.iter().any(|p| p.id == profile.id) {
                self.profiles.push(profile);
            }
        }
        // There is always one left.
        if self.profiles.iter().any(|p| !edits.remove.contains(&p.id)) {
            self.profiles.retain(|p| !edits.remove.contains(&p.id));
        }
        // Those the window knew, in its order, in the places they have; the others don't move.
        let rank = |p: &MapProfile| edits.order.iter().position(|id| *id == p.id);
        let places: Vec<usize> = (0..self.profiles.len()).filter(|i| rank(&self.profiles[*i]).is_some()).collect();
        let mut moved: Vec<MapProfile> = places.iter().map(|i| self.profiles[*i].clone()).collect();
        moved.sort_by_key(|p| rank(p));
        for (place, profile) in places.into_iter().zip(moved) {
            self.profiles[place] = profile;
        }
        let at = |id: Option<u64>| self.profiles.iter().position(|p| Some(p.id) == id);
        self.active = at(edits.active).or_else(|| at(before)).unwrap_or(0);
    }

    /// Gives a number to the profiles without one (settings from before they had any) and to one that
    /// has the number of a profile before it.
    pub fn number_profiles(&mut self) {
        let mut seen = std::collections::HashSet::from([0]);
        let mut next = self.profiles.iter().map(|p| p.id).max().unwrap_or(0);
        for profile in &mut self.profiles {
            if !seen.insert(profile.id) {
                // Never the number of another profile, even one further in the list.
                next = next.saturating_add(1);
                profile.id = next;
                seen.insert(next);
            }
        }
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
    /// The Corrupted state a unique is searched in at first: "item" (its own) or "any".
    pub unique_corrupted: String,
    /// What of a waystone is ticked at first: "stats" (its tier and all it shows), "tier" or "mods" (as other items).
    pub waystone_ticks: String,
    /// Rows ticked whatever their modifiers' tiers: "defences", "resistances", "life", "attributes", "dps", "pdps", "edps".
    pub always_tick: Vec<String>,
    /// Rows ticked at first: "settings" (as the options say), "all" or "none" (overriding them).
    pub start_ticks: String,
    /// The user's account ("Name#1234"): their own listings are left out of the prices.
    pub account: String,
    /// The rarity searched at first: "normal-magic" (the item's own when it is Normal or Magic, else every
    /// rarity but unique), "none" (every rarity but unique) or "item" (the item's own, Rare included).
    pub rarity_filter: String,
    /// What the price check shows: "full" (every filter and option) or "simple" (the price at a glance).
    pub view: String,
}

impl Default for TradeSettings {
    fn default() -> Self {
        Self { same_base: false, min_percent: 100, sale_type: "securable".into(), tick_tier_min: 1, tick_tier: 2, best_tiers: 2, listings: 10, totals: "both".into(), unique_ticks: "rolled".into(), unique_corrupted: "item".into(), waystone_ticks: "stats".into(), always_tick: Vec::new(), start_ticks: "settings".into(), account: String::new(), rarity_filter: "normal-magic".into(), view: "full".into() }
    }
}

/// The theme of a new install, and of settings with none or an unknown one. Same as DEFAULT_THEME in src/theme.ts.
const DEFAULT_THEME: &str = "stained-slate";

/// Currencies ticked by default on each new item: the basic crafting orbs that only add (no Chaos Orb).
pub const BASIC_CURRENCIES: [&str; 5] = ["transmute", "aug", "regal", "alch", "exalted"];

#[derive(Clone, Debug, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct Settings {
    pub theme: String,
    #[serde(default)]
    pub theme_migrated: bool,
    /// Amethyst was the default until 0.3.38: moved to Stained glass once, after which a choice of it stays.
    #[serde(default)]
    pub glass_migrated: bool,
    /// Stained glass was the default until 0.3.62: moved to Stained slate once, after which a choice of it stays.
    #[serde(default)]
    pub slate_migrated: bool,
    /// "none" was the default rarity filter until 0.3.46: moved to "normal-magic" once, after which a choice of it stays.
    #[serde(default)]
    pub rarity_migrated: bool,
    /// User text, stored locally without interpretation. Never included in diagnostics.
    pub notepad: Vec<String>,
    pub note_details: Vec<crate::note_overlay::NoteDetails>,
    pub shortcuts: Shortcuts,
    /// A second key for each shortcut (Options → Shortcuts, "Alternate"); none by default.
    #[serde(default = "Shortcuts::none")]
    pub alt_shortcuts: Shortcuts,
    pub overlay: OverlaySettings,
    pub hot_corner: HotCorner,
    /// Interface language: "auto" (Windows language, English or French), "en", "fr", "es", "ru", "ko" or "zh-Hant".
    pub language: String,
    /// Experimental: chance of each possible mod, from poe2db's weights. On by default.
    pub show_chances: bool,
    /// Experimental: the screen read shortcut (OCR). Off: its key isn't taken from the game.
    pub screen_read: bool,
    /// The most expensive line's price label stands out, in this colour ("#rrggbb").
    pub screen_read_best: bool,
    pub screen_read_best_color: String,
    /// The background of the column of prices ("#rrggbb"); empty: the theme's.
    pub screen_read_column_color: String,
    /// Tier marks coloured on the game's own tooltip while Alt is held (alt_marks.rs). On by default.
    pub tooltip_marks: TooltipMarks,
    /// The game's languages whose "never tried in the game" notice about these colours was shown and closed.
    pub tooltip_notices: Vec<String>,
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
    /// The user's changes to the Expedition tiers and descriptions, by entry id.
    pub expedition: std::collections::BTreeMap<String, ExpeditionEdit>,
    /// Chat commands (F5 = /hideout): one press sends one command, once. Off until the user
    /// turns them on.
    pub chat_commands: bool,
    /// Wealth's "Send /played" button: a chat command too, with its own switch, so that neither
    /// turns the other on.
    pub played_command: bool,
    /// The user's own chat commands, each with its keys and its switch. None by default.
    pub custom_commands: Vec<ChatCommand>,
    /// Order of the option sections (ids), as the user arranged them; missing ones go last.
    pub options_order: Vec<String>,
    /// Option sections the user collapsed.
    pub options_collapsed: Vec<String>,
    /// Hidden options UI only; features and shortcuts remain active.
    pub options_hidden: Vec<String>,
    /// Looks for a new version on GitHub once a day.
    pub check_updates: bool,
    /// Quits LazyPoe2 once Path of Exile 2, seen running this session, has been closed for a while.
    pub quit_with_game: bool,
    /// Last update check, in seconds since 1970.
    pub last_update_check: u64,
    /// Name or e-mail used for a donation, and the code received for it (hides the donate button).
    pub supporter: Option<SupporterCode>,
    /// The version whose "What's new" the user has seen. Empty in settings from before it existed
    /// (so an update shows it); a new install starts at its own version (nothing to show).
    pub last_seen_version: String,
    /// The first setup (src/first-setup.ts) was finished, skipped or closed: it never comes back by itself.
    /// False in settings from before it existed, so that everyone sees it once.
    pub setup_done: bool,
    /// It already opened the main window by itself, or was left for the game: from then on it waits for the
    /// player to open the window.
    pub setup_opened: bool,
    /// These settings were made by a first start on this computer (see `is_first_start`), not by an update.
    pub new_player: bool,
    /// Travel to a seller's hideout (trade_session.rs): the version of its warning the user accepted,
    /// 0 = off. Only `travel_turn_on` and `travel_turn_off` change it: not a window's save, nor a backup.
    pub travel_accepted: u32,
    /// The trade-site login was saved on its own, for the searches, travel turned on or not: the version of
    /// what is said before saving it, 0 = never. Changed by trade_session.rs only, as the one above.
    pub trade_login: u32,
}

#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct SupporterCode {
    pub name: String,
    pub code: String,
}

impl Default for Settings {
    fn default() -> Self {
        Self {
            theme: DEFAULT_THEME.into(),
            theme_migrated: true,
            glass_migrated: true,
            slate_migrated: true,
            rarity_migrated: true,
            notepad: Vec::new(),
            note_details: Vec::new(),
            shortcuts: Shortcuts::default(),
            alt_shortcuts: Shortcuts::none(),
            overlay: OverlaySettings::default(),
            hot_corner: HotCorner::default(),
            language: "auto".into(),
            show_chances: true,
            screen_read: true,
            screen_read_best: true,
            screen_read_best_color: "#2fd6a6".into(),
            screen_read_column_color: String::new(),
            tooltip_marks: TooltipMarks::default(),
            tooltip_notices: Vec::new(),
            text_colors: TextColors::default(),
            default_currencies: BASIC_CURRENCIES.iter().map(|c| c.to_string()).collect(),
            currency_multi: false,
            prices: PriceSettings::default(),
            trade: TradeSettings::default(),
            map_check: MapCheck::default(),
            item_check: ItemCheck::default(),
            my_gear: Default::default(),
            expedition: Default::default(),
            chat_commands: false,
            played_command: false,
            custom_commands: Vec::new(),
            options_order: Vec::new(),
            options_collapsed: Vec::new(),
            options_hidden: Vec::new(),
            check_updates: true,
            quit_with_game: false,
            last_update_check: 0,
            supporter: None,
            last_seen_version: String::new(),
            setup_done: false,
            setup_opened: false,
            new_player: false,
            travel_accepted: 0,
            trade_login: 0,
        }
    }
}

#[derive(Default)]
/// The settings in memory: None until first read. The windows are created (and can ask for the
/// settings) before the app's setup runs, so whoever reads them first loads them from the file:
/// never the defaults, which a save would then write over the user's settings.
pub struct SettingsState {
    /// Held only to read or replace the copy: the keyboard and mouse hooks read it at each key.
    current: Mutex<Option<Settings>>,
    /// One change at a time, from reading the settings to their file written and the copy replaced.
    saving: Mutex<()>,
}

impl SettingsState {
    fn get(&self, load: impl FnOnce() -> Settings) -> Settings {
        self.read(load, Settings::clone)
    }

    fn read<T>(&self, load: impl FnOnce() -> Settings, part: impl FnOnce(&Settings) -> T) -> T {
        part(self.current.lock().unwrap_or_else(|e| e.into_inner()).get_or_insert_with(load))
    }

    /// Changes the settings as they are now. Nothing changes when `change` or `write` fails.
    /// `saved` is called before the next change starts, so the windows hear of them in order.
    fn update(
        &self, load: impl FnOnce() -> Settings, change: impl FnOnce(&mut Settings) -> Result<(), String>,
        write: impl FnOnce(&Settings) -> Result<(), String>, saved: impl FnOnce(&Settings),
    ) -> Result<Settings, String> {
        let _saving = self.saving.lock().unwrap_or_else(|e| e.into_inner());
        let mut next = self.get(load);
        change(&mut next)?;
        write(&next)?;
        *self.current.lock().unwrap_or_else(|e| e.into_inner()) = Some(next.clone());
        saved(&next);
        Ok(next)
    }
}

/// Applies changes sent by a window (a JSON merge patch, RFC 7396): objects are merged field by
/// field, lists replaced whole, and null removes a key (a setting then takes its empty value).
/// Same rules as applyChanges in src/settings.ts. The build profiles are changed one by one instead
/// (`ProfileEdits`), and so are the notes (note_edits.rs): two windows edit them.
pub(crate) fn merge_json(target: &mut serde_json::Value, changes: serde_json::Value) {
    let serde_json::Value::Object(changes) = changes else {
        *target = changes;
        return;
    };
    if !target.is_object() {
        *target = serde_json::json!({});
    }
    let Some(fields) = target.as_object_mut() else { return };
    for (key, value) in changes {
        if value.is_null() {
            fields.remove(&key);
        } else {
            merge_json(fields.entry(key).or_insert(serde_json::Value::Null), value);
        }
    }
}

fn apply_changes(settings: &mut Settings, mut changes: serde_json::Value) -> Result<(), String> {
    if !changes.is_object() {
        return Err("no changed settings given".into());
    }
    let edits = changes.get_mut("mapCheck").and_then(|c| c.as_object_mut()).and_then(|c| c.remove("profileEdits"));
    let edits: Option<ProfileEdits> = edits.map(serde_json::from_value).transpose().map_err(|e| e.to_string())?;
    let notes = changes.as_object_mut().and_then(|c| c.remove("noteEdits"));
    let notes: Option<crate::note_edits::NoteEdits> = notes.map(serde_json::from_value).transpose().map_err(|e| e.to_string())?;
    let mut value = serde_json::to_value(&*settings).map_err(|e| e.to_string())?;
    merge_json(&mut value, changes);
    let mut next: Settings = serde_json::from_value(value).map_err(|e| e.to_string())?;
    if let Some(edits) = edits {
        next.map_check.apply(edits);
    }
    next.map_check.number_profiles();
    match notes {
        Some(edits) => crate::note_edits::apply(&mut next, edits)?,
        None => crate::note_edits::number(&mut next),
    }
    // The version seen in "What's new" is never forgotten.
    if next.last_seen_version.is_empty() {
        next.last_seen_version = std::mem::take(&mut settings.last_seen_version);
    }
    // Nor is the first setup, once seen; and a window can't make a player new.
    next.setup_done |= settings.setup_done;
    next.setup_opened |= settings.setup_opened;
    next.new_player = settings.new_player;
    // Only turned on through its warning.
    next.travel_accepted = settings.travel_accepted;
    next.trade_login = settings.trade_login;
    if next.custom_commands.len() > settings.custom_commands.len().max(crate::chat_command::MAX_COMMANDS) {
        return Err("too many chat commands".into());
    }
    next.number_commands();
    *settings = next;
    Ok(())
}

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

impl Settings {
    /// See `migrate_shortcuts`; also run on imported settings.
    pub fn migrate_keys(&mut self) -> bool {
        migrate_shortcuts(&mut self.shortcuts, &mut self.alt_shortcuts, layout_char)
    }

    /// Gives another number to a chat command that has the number of one before it (a file changed by
    /// hand): a key press must never send another command than its own.
    pub fn number_commands(&mut self) {
        let mut seen = std::collections::HashSet::new();
        for command in &mut self.custom_commands {
            if !seen.insert(command.id) {
                command.id = (1..=u32::MAX).find(|id| !seen.contains(id)).unwrap_or_default();
                seen.insert(command.id);
            }
        }
    }

    /// True when something changed. Slate, Amethyst (since 0.3.39) and Minimal can only be a choice: they
    /// stay. So do the user's colours. Also run on imported settings.
    pub fn migrate_theme(&mut self) -> bool {
        let known = matches!(self.theme.as_str(), "glass" | "stained-slate" | "slate" | "amethyst" | "minimal");
        let before = (self.theme.clone(), self.theme_migrated, self.glass_migrated, self.slate_migrated);
        let former_default = (!self.glass_migrated && self.theme == "amethyst") || (!self.slate_migrated && self.theme == "glass");
        if !self.theme_migrated || !known || former_default {
            self.theme = DEFAULT_THEME.into();
        }
        self.theme_migrated = true;
        self.glass_migrated = true;
        self.slate_migrated = true;
        before != (self.theme.clone(), true, true, true)
    }

    /// True when something changed. Also run on imported settings.
    pub fn migrate_rarity(&mut self) -> bool {
        if self.rarity_migrated {
            return false;
        }
        if self.trade.rarity_filter == "none" {
            self.trade.rarity_filter = TradeSettings::default().rarity_filter;
        }
        self.rarity_migrated = true;
        true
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
                let theme_changed = settings.migrate_theme();
                settings.item_check.migrate();
                migrate_gear(&mut settings.my_gear);
                let keys_changed = settings.migrate_keys();
                let rarity_changed = settings.migrate_rarity();
                settings.number_commands();
                settings.map_check.number_profiles();
                crate::note_edits::number(&mut settings);
                // Read correctly: used even if the converted copy can't be written (done again at the next start).
                if (theme_changed || keys_changed || rarity_changed) && let Err(e) = write_settings(path, &settings) {
                    log::line(format!("Settings: converted settings not saved yet ({e})."));
                }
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
    let Some(path) = settings_path(app) else {
        log::line("Settings: no config folder, defaults used.");
        return Settings::default();
    };
    load_from(&path, legacy_settings_path(app).as_deref(), log::ran_before(), &app.package_info().version.to_string())
}

/// True when nothing says that LazyPoe2 was ever used on this computer: no settings, not even damaged,
/// interrupted, saved aside or of its former name, no saved crafts, and no log of an earlier start. A file that
/// can't be looked at counts as there: in doubt, the player isn't new, and nothing is chosen in their place.
fn is_first_start(path: &Path, legacy: Option<&Path>, ran_before: bool) -> bool {
    let absent = |file: &Path| matches!(file.try_exists(), Ok(false));
    let beside = ["settings.json", "settings.json.tmp", "settings.backup.json", "settings.broken.json", "saved.json", "saved.backup.json", "saved.broken.json"];
    !ran_before && beside.iter().all(|name| absent(&path.with_file_name(name))) && legacy.is_none_or(absent)
}

fn load_from(path: &Path, legacy: Option<&Path>, ran_before: bool, version: &str) -> Settings {
    let first_start = is_first_start(path, legacy, ran_before);
    if let Some(legacy) = legacy
        && !path.exists()
        && legacy.exists()
    {
        let _ = path.parent().map(fs::create_dir_all);
        let _ = fs::copy(legacy, path);
    }
    let backup = path.with_file_name("settings.backup.json");
    match read_settings(path) {
        Ok(settings) => {
            let _ = fs::copy(path, &backup);
            log::line("Settings loaded.");
            return settings;
        }
        Err(e) => {
            log::line(format!("Settings: settings.json {e}."));
            if path.exists() {
                let _ = fs::copy(path, path.with_file_name("settings.broken.json"));
                log::line("Settings: settings.json kept as settings.broken.json.");
            }
        }
    }
    // An interrupted save leaves its temporary file; then the last good copy.
    for (name, file) in [("settings.json.tmp", path.with_extension("json.tmp")), ("settings.backup.json", backup)] {
        if let Ok(mut settings) = read_settings(&file) {
            // An older copy, maybe from before it was turned off.
            settings.travel_accepted = 0;
            log::line(format!("Settings restored from {name}."));
            return settings;
        }
    }
    log::line("Settings: defaults used.");
    let mut settings = Settings::default();
    if first_start {
        settings.last_seen_version = version.into();
        settings.new_player = true;
        // Only here: in `Default`, it would also reach the players whose settings say nothing of the view.
        settings.trade.view = "simple".into();
        // At once: at the next start, the log of this one is there, and they would no longer pass for new.
        if let Err(e) = write_settings(path, &settings) {
            log::line(format!("Settings: first settings not saved yet ({e})."));
        }
    }
    settings
}

pub fn current(app: &AppHandle) -> Settings {
    app.state::<SettingsState>().get(|| load(app))
}

/// Only a part of the settings, without copying them all: for what looks at them many times a second.
/// `part` only reads: the settings are held meanwhile.
pub fn read<T>(app: &AppHandle, part: impl FnOnce(&Settings) -> T) -> T {
    app.state::<SettingsState>().read(|| load(app), part)
}

#[tauri::command]
pub fn get_settings(app: AppHandle) -> Settings {
    current(&app)
}

/// Saves the settings a window changed (only those, see `merge_json`); returns them all.
#[tauri::command]
pub fn save_settings(app: AppHandle, changes: serde_json::Value) -> Result<Settings, String> {
    let saved = update(&app, |settings| apply_changes(settings, changes))?;
    crate::alt_marks::settings_changed(&app, &saved);
    Ok(saved)
}

/// Changes the settings as they are now: saved to disk, then the in-memory copy updated and the
/// windows told. The only way to change them, so that no change undoes another.
pub fn update(app: &AppHandle, change: impl FnOnce(&mut Settings) -> Result<(), String>) -> Result<Settings, String> {
    update_with_write(app, change, |settings| write_settings(&settings_path(app).ok_or("no config folder")?, settings))
}

pub(crate) fn update_with_write(app: &AppHandle, change: impl FnOnce(&mut Settings) -> Result<(), String>, write: impl FnOnce(&Settings) -> Result<(), String>) -> Result<Settings, String> {
    let result = app.state::<SettingsState>().update(
        || load(app),
        change,
        write,
        |settings| {
            let _ = app.emit("settings-changed", settings);
        },
    );
    match &result {
        Ok(_) if !SAVED_ONCE.swap(true, std::sync::atomic::Ordering::Relaxed) => log::line("Settings saved."),
        Ok(_) => {}
        Err(e) => log::line(format!("Settings NOT saved: {e}")),
    }
    if crate::debug::on() {
        match &result {
            Ok(_) => crate::debug::line("[settings] saved"),
            Err(e) => crate::debug::line(format!("[settings] NOT saved: {e}")),
        }
    }
    result
}

/// First save of this run already logged (the next ones aren't, only failures).
static SAVED_ONCE: std::sync::atomic::AtomicBool = std::sync::atomic::AtomicBool::new(false);

fn write_settings(path: &Path, settings: &Settings) -> Result<(), String> {
    write_file(path, &serde_json::to_string_pretty(settings).map_err(|e| e.to_string())?)
}

/// Writes a JSON file of the settings folder, whole or not at all.
pub(crate) fn write_file(path: &Path, json: &str) -> Result<(), String> {
    if let Some(dir) = path.parent() {
        fs::create_dir_all(dir).map_err(|e| e.to_string())?;
    }
    // Write then rename, so a crash mid-write never leaves a truncated file.
    let tmp = path.with_extension("json.tmp");
    fs::write(&tmp, json).map_err(|e| e.to_string())?;
    // An antivirus scanning the new file can hold it a moment: try the rename again.
    let mut renamed = fs::rename(&tmp, path);
    for _ in 0..10 {
        if renamed.is_ok() {
            break;
        }
        std::thread::sleep(std::time::Duration::from_millis(100));
        renamed = fs::rename(&tmp, path);
    }
    renamed.map_err(|e| e.to_string())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn notepad_survives_disk_restart_without_changing_text() {
        let path = std::env::temp_dir().join(format!("lazypoe2-notepad-{}.json", std::process::id()));
        let texts = vec!["  /hideout  ".to_string(), r#""toto titi tata "ex" \d+\s"#.to_string(), "é漢字🙂\tend ".to_string()];
        let mut saved = Settings::default();
        apply_changes(&mut saved, serde_json::json!({"notepad": texts})).unwrap();
        write_settings(&path, &saved).unwrap();
        let loaded = read_settings(&path).unwrap();
        assert_eq!(loaded.notepad, texts);
        assert!(!loaded.shortcuts.notepad.is_set());
        assert!(!loaded.alt_shortcuts.notepad.is_set());
        apply_changes(&mut saved, serde_json::json!({"notepad": ["edited "]})).unwrap();
        write_settings(&path, &saved).unwrap();
        assert_eq!(read_settings(&path).unwrap().notepad, vec!["edited "]);
        apply_changes(&mut saved, serde_json::json!({"notepad": []})).unwrap();
        write_settings(&path, &saved).unwrap();
        assert!(read_settings(&path).unwrap().notepad.is_empty());
        std::fs::remove_file(path).unwrap();
    }

    /// The DPS and the possible mods are what the overlay is for: shown unless the user hides them.
    #[test]
    fn overlay_shows_every_section_by_default() {
        assert!(Settings::default().overlay.hidden_sections.is_empty());
        let old: Settings = serde_json::from_str("{}").unwrap();
        assert!(old.overlay.hidden_sections.is_empty());
    }

    /// Each only by the user's own choice, never through the other.
    #[test]
    fn chat_commands_are_off_and_separate() {
        for (saved, expected) in [
            ("{}", (false, false)),
            (r#"{"chatCommands":true}"#, (true, false)),
            (r#"{"playedCommand":true}"#, (false, true)),
        ] {
            let s: Settings = serde_json::from_str(saved).unwrap();
            assert_eq!((s.chat_commands, s.played_command), expected, "{saved}");
        }
        assert!(!Settings::default().played_command);
    }

    /// A file from before the user's own commands: none, and the other commands as they were.
    #[test]
    fn own_commands_start_empty_and_survive_a_restart() {
        let path = std::env::temp_dir().join(format!("lazypoe2-commands-{}.json", std::process::id()));
        fs::write(&path, r#"{"chatCommands":true,"playedCommand":true,"language":"fr","shortcuts":{"hideout":{"code":"F6","vk":117,"modifiers":[],"label":"F6"}}}"#).unwrap();
        let mut s = read_settings(&path).unwrap();
        assert!(s.custom_commands.is_empty() && Settings::default().custom_commands.is_empty());
        assert_eq!((s.chat_commands, s.played_command, s.language.as_str(), s.shortcuts.hideout.code.as_str()), (true, true, "fr", "F6"));
        apply_changes(&mut s, serde_json::json!({"customCommands": [
            {"id": 1, "text": "/kills", "enabled": true, "key": {"code": "F7", "vk": 118, "modifiers": [], "label": "F7"}},
            // Incomplete: loads, off and without a key.
            {"id": 2},
        ]})).unwrap();
        write_settings(&path, &s).unwrap();
        let read = read_settings(&path).unwrap().custom_commands;
        assert_eq!(read, s.custom_commands);
        assert_eq!((read[0].text.as_str(), read[0].enabled, read[0].key.code.as_str(), read[0].alt_key.is_set()), ("/kills", true, "F7", false));
        assert_eq!(read[1], ChatCommand { id: 2, ..Default::default() });
        fs::remove_file(path).unwrap();
    }

    #[test]
    fn own_commands_are_limited_and_never_share_a_number() {
        let list = |n: usize| serde_json::json!({ "customCommands": vec![serde_json::json!({ "id": 1, "text": "/kills" }); n] });
        let mut s = Settings::default();
        apply_changes(&mut s, list(crate::chat_command::MAX_COMMANDS)).unwrap();
        let mut ids: Vec<u32> = s.custom_commands.iter().map(|c| c.id).collect();
        ids.sort_unstable();
        ids.dedup();
        assert_eq!(ids.len(), crate::chat_command::MAX_COMMANDS);
        assert!(apply_changes(&mut s, list(crate::chat_command::MAX_COMMANDS + 1)).is_err());
        assert_eq!(s.custom_commands.len(), crate::chat_command::MAX_COMMANDS);
    }

    #[test]
    fn relics_left_out_once() {
        let fresh = ItemCheck::default();
        for list in [&fresh.score_skip, &fresh.trade_skip] { assert!(list.iter().any(|s| s == "Relics")); }
        let mut old: ItemCheck = serde_json::from_str(r#"{"scoreSkip":["Custom"],"tradeSkip":[],"tabletsLeftOut":true}"#).unwrap();
        old.migrate();
        assert_eq!(old.score_skip, ["Custom", "Relics"]);
        assert_eq!(old.trade_skip, ["Relics"]);
        old.score_skip.retain(|s| s != "Relics");
        old.trade_skip.clear();
        let mut saved: ItemCheck = serde_json::from_str(&serde_json::to_string(&old).unwrap()).unwrap();
        saved.migrate();
        assert_eq!(saved.score_skip, ["Custom"]);
        assert!(saved.trade_skip.is_empty());
    }

    #[test]
    fn tablets_left_out_once() {
        let mut check: ItemCheck = serde_json::from_str(r#"{"scoreSkip":["Charms"],"tradeSkip":[]}"#).unwrap();
        check.migrate();
        assert_eq!(check.score_skip, ["Charms", "Tablets", "Relics"]);
        assert_eq!(check.trade_skip, ["Tablets", "Relics"]);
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
        assert!(!s.quit_with_game);
        assert!(s.overlay.two_columns);
        assert_eq!(s.text_colors.can_roll, TextColors::default().can_roll);
    }

    #[test]
    fn shares_of_the_best_roll_are_off_until_asked_for_and_kept() {
        let saved: ItemCheck = serde_json::from_str(r#"{"showScore":true}"#).unwrap();
        assert!(!saved.show_shares && !ItemCheck::default().show_shares);
        let on: ItemCheck = serde_json::from_str(r#"{"showShares":true}"#).unwrap();
        assert_eq!(serde_json::to_value(&on).unwrap()["showShares"], true);
    }

    #[test]
    fn migration_preserves_custom_small_thresholds() {
        let mut custom: ItemCheck = serde_json::from_str(r#"{"levels":[{"max":15,"label":"Low"},{"min":15,"max":35,"label":"Medium"},{"min":35,"label":"High"}]}"#).unwrap();
        let before = serde_json::to_value(&custom.levels).unwrap();
        custom.migrate();
        assert_eq!(serde_json::to_value(&custom.levels).unwrap(), before);
        custom.migrate();
        assert_eq!(serde_json::to_value(&custom.levels).unwrap(), before);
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

#[cfg(test)]
mod update_tests {
    use super::*;
    use serde_json::json;

    fn folder(name: &str) -> PathBuf {
        let dir = std::env::temp_dir().join(format!("lazypoe2-update-{name}-{}", std::process::id()));
        let _ = fs::remove_dir_all(&dir);
        dir
    }

    fn save(state: &SettingsState, path: &Path, changes: serde_json::Value) -> Result<Settings, String> {
        state.update(Settings::default, |s| apply_changes(s, changes), |s| write_settings(path, s), |_| {})
    }

    #[test]
    fn changes_to_different_fields_are_all_kept() {
        let dir = folder("fields");
        let path = dir.join("settings.json");
        let state = SettingsState::default();
        save(&state, &path, json!({"language": "fr"})).unwrap();
        save(&state, &path, json!({"overlay": {"scale": 1.5}})).unwrap();
        save(&state, &path, json!({"overlay": {"opacity": 0.5}})).unwrap();
        for s in [state.get(|| panic!("already loaded")), read_settings(&path).unwrap()] {
            assert_eq!((s.language.as_str(), s.overlay.scale, s.overlay.opacity), ("fr", 1.5, 0.5));
            assert_eq!(s.overlay.two_columns, Settings::default().overlay.two_columns);
        }
        let _ = fs::remove_dir_all(&dir);
    }

    #[test]
    fn simultaneous_changes_are_all_kept() {
        let dir = folder("threads");
        let path = dir.join("settings.json");
        let state = SettingsState::default();
        std::thread::scope(|scope| {
            for n in 0..8 {
                let (state, path) = (&state, &path);
                scope.spawn(move || {
                    for i in 0..5 {
                        save(state, path, json!({"myGear": {format!("slot {n}.{i}"): "item"}})).unwrap();
                    }
                });
            }
        });
        assert_eq!(state.get(Settings::default).my_gear.len(), 40);
        assert_eq!(read_settings(&path).unwrap().my_gear.len(), 40);
        let _ = fs::remove_dir_all(&dir);
    }

    /// The cases of src/profile-edits.json: `edits` is what a window sends (src/profiles.test.ts), saved
    /// over `stored`, which another window changed since.
    #[test]
    fn build_profiles_are_changed_one_by_one() {
        let cases: Vec<serde_json::Value> = serde_json::from_str(include_str!("../../src/profile-edits.json")).unwrap();
        assert!(cases.len() >= 8);
        for case in cases {
            let check = |key: &str| -> MapCheck { serde_json::from_value(case[key].clone()).unwrap() };
            let mut s = Settings { map_check: check("stored"), ..Default::default() };
            apply_changes(&mut s, json!({"mapCheck": {"profileEdits": case["edits"]}})).unwrap();
            assert_eq!(serde_json::to_value(&s.map_check).unwrap(), serde_json::to_value(check("expected")).unwrap(), "{}", case["name"]);
        }
    }

    #[test]
    fn a_waystones_marks_are_the_profiles_and_its_colours_everyones() {
        // Settings from before they existed: nothing on, nothing more written in a profile.
        let old = json!({"mapCheck": {"profiles": [{"id": 1, "name": "A", "danger": ["d"]}, {"id": 2, "name": "B"}]}});
        let mut s: Settings = serde_json::from_value(old).unwrap();
        assert_eq!(s.map_check.stats, WaystoneStats::default());
        assert!(!s.map_check.stats.enabled && serde_json::to_value(&s.map_check.profiles[0]).unwrap().get("stats").is_none());
        let stat = |s: &Settings, p: usize| serde_json::to_value(&s.map_check.profiles[p].stats).unwrap();
        apply_changes(&mut s, json!({"mapCheck": {"stats": {"enabled": true, "colors": {"best": "#112233"}}, "profileEdits": {"edit": [
            {"id": 1, "stats": {"dropChance": {"good": 60, "best": 0}, "revives": {"brick": {"to": 0}}}}]}}})).unwrap();
        // Another window, another stat.
        apply_changes(&mut s, json!({"mapCheck": {"profileEdits": {"edit": [{"id": 1, "stats": {"packSize": {"danger": {"from": 30}}}}]}}})).unwrap();
        assert_eq!(stat(&s, 0), json!({"dropChance": {"good": 60.0, "best": 0.0}, "packSize": {"danger": {"from": 30.0}}, "revives": {"brick": {"to": 0.0}}}));
        assert_eq!((stat(&s, 1), s.map_check.profiles[0].danger.as_slice()), (json!({}), &["d".to_string()][..]));
        // Written and read back whole; then a stat, and a colour, as they were at first.
        let mut again: Settings = serde_json::from_str(&serde_json::to_string(&s).unwrap()).unwrap();
        assert_eq!((stat(&again, 0), &again.map_check.stats), (stat(&s, 0), &s.map_check.stats));
        apply_changes(&mut again, json!({"mapCheck": {"stats": {"colors": {"best": null}}, "profileEdits": {"edit": [{"id": 1, "stats": {"dropChance": null, "packSize": null}}]}}})).unwrap();
        assert_eq!((stat(&again, 0), again.map_check.stats), (json!({"revives": {"brick": {"to": 0.0}}}), WaystoneStats { enabled: true, ..Default::default() }));
    }

    /// Implicits: written only once marked, so that the rules from before stay as they were, and read back whole.
    #[test]
    fn implicit_marks_change_nothing_in_the_other_rules() {
        let old = r##"{"type":"# to maximum life","itemClass":"","good":[1,2],"score":10.0,"scores":[null,3.0]}"##;
        assert_eq!(serde_json::to_string(&serde_json::from_str::<ItemRule>(old).unwrap()).unwrap(), old);
        let marked = r##"{"type":"implicit: # to spirit","itemClass":"Amulets","score":5.0,"values":{"good":{"from":13.0,"points":40.5},"fair":{},"low":{"to":-2.0}}}"##;
        assert_eq!(serde_json::to_string(&serde_json::from_str::<ItemRule>(marked).unwrap()).unwrap(), marked);
    }

    #[test]
    fn simultaneous_profile_changes_are_all_kept() {
        let dir = folder("profiles");
        let path = dir.join("settings.json");
        let state = SettingsState::default();
        save(&state, &path, json!({"mapCheck": {"profiles": (1..=4).map(|id| json!({"id": id, "name": format!("P{id}")})).collect::<Vec<_>>()}})).unwrap();
        std::thread::scope(|scope| {
            for n in 0..8 {
                let (state, path) = (&state, &path);
                scope.spawn(move || {
                    for i in 0..5 {
                        save(state, path, json!({"mapCheck": {"profileEdits": {"edit": [{"id": n % 4 + 1, "danger": {"add": [format!("mark {n}.{i}")]}}]}}})).unwrap();
                    }
                });
            }
        });
        let saved = read_settings(&path).unwrap().map_check;
        assert_eq!(saved.profiles.iter().map(|p| p.danger.len()).collect::<Vec<_>>(), [10; 4]);
        let _ = fs::remove_dir_all(&dir);
    }

    /// Notepad's changes and those of the notes on screen, all at once: none undoes another.
    #[test]
    fn simultaneous_note_changes_are_all_kept() {
        let dir = folder("notes");
        let path = dir.join("settings.json");
        fs::create_dir_all(&dir).unwrap();
        // A file from before the numbers.
        fs::write(&path, r#"{"notepad":["a","b","c","d"],"noteDetails":[{"title":"A","appearance":{"pinned":true}}]}"#).unwrap();
        let state = SettingsState::default();
        state.get(|| read_settings(&path).unwrap());
        std::thread::scope(|scope| {
            for n in 0..4usize {
                let (state, path) = (&state, &path);
                let id = n + 1;
                scope.spawn(move || for i in 0..5 {
                    save(state, path, json!({"noteEdits": {"edit": [{"id": id, "addLines": [{"id": i + 1, "text": format!("{n}.{i}")}], "title": format!("T{n}")}]}})).unwrap();
                });
                scope.spawn(move || for i in 0..5 {
                    state.update(Settings::default, |s| { s.note_details[n].appearance.x = (100 * n + i) as f64; Ok(()) }, |s| write_settings(path, s), |_| {}).unwrap();
                });
            }
        });
        let saved = read_settings(&path).unwrap();
        assert_eq!(saved.notepad, ["a", "b", "c", "d"]);
        assert!(saved.note_details[0].appearance.pinned);
        for (n, d) in saved.note_details.iter().enumerate() {
            assert_eq!((d.id, d.title.as_str(), d.lines.len(), d.appearance.x), (n as u64 + 1, format!("T{n}").as_str(), 5, (100 * n + 4) as f64));
        }
        // Unreadable: nothing at all is changed, the other settings sent with it included.
        let mut s = saved.clone();
        assert!(apply_changes(&mut s, json!({"language": "fr", "noteEdits": {"edit": [{"id": 1, "title": "x", "appearance": {"x": "left"}}]}})).is_err());
        assert_eq!((s.language, s.note_details), (saved.language, saved.note_details));
        let _ = fs::remove_dir_all(&dir);
    }

    #[test]
    fn the_last_profile_is_never_removed_and_a_bad_change_does_nothing() {
        let mut s = Settings::default();
        apply_changes(&mut s, json!({"mapCheck": {"profileEdits": {"remove": [1]}}})).unwrap();
        assert_eq!(s.map_check.profiles.len(), 1);
        assert!(apply_changes(&mut s, json!({"mapCheck": {"enabled": false, "profileEdits": {"edit": "all"}}})).is_err());
        assert!(s.map_check.enabled);
    }

    #[test]
    fn profiles_of_older_settings_get_a_number_and_lose_nothing() {
        let dir = folder("numbers");
        let path = dir.join("settings.json");
        fs::create_dir_all(&dir).unwrap();
        let old = r#"{"mapCheck":{"enabled":false,"active":1,"profiles":[{"name":"A","brick":["b"],"danger":["d"],"wanted":["w"],"items":{"mode":"perType","rules":[{"type":"life","itemClass":"Gloves","good":[1,2],"score":10.0}]}},{"name":"A"},{"id":1,"name":"C"},{"id":1,"name":"D"}]}}"#;
        fs::write(&path, old).unwrap();
        let read = read_settings(&path).unwrap().map_check;
        assert_eq!(read.profiles.iter().map(|p| (p.id, p.name.as_str())).collect::<Vec<_>>(), [(2, "A"), (3, "A"), (1, "C"), (4, "D")]);
        assert_eq!((read.enabled, read.active), (false, 1));
        let mut after = serde_json::to_value(&read.profiles[0]).unwrap();
        after.as_object_mut().unwrap().remove("id");
        assert_eq!(after, serde_json::from_str::<serde_json::Value>(old).unwrap()["mapCheck"]["profiles"][0]);
        // The same ones at each start until they are saved.
        assert_eq!(serde_json::to_value(read_settings(&path).unwrap().map_check).unwrap(), serde_json::to_value(&read).unwrap());
        let _ = fs::remove_dir_all(&dir);
    }

    #[test]
    fn a_window_cannot_turn_travel_on_by_saving_settings() {
        let mut settings = Settings::default();
        apply_changes(&mut settings, serde_json::json!({ "travelAccepted": 1, "tradeLogin": 1, "language": "fr" })).unwrap();
        assert_eq!((settings.travel_accepted, settings.trade_login, settings.language.as_str()), (0, 0, "fr"));
        settings.travel_accepted = 1;
        settings.trade_login = 1;
        apply_changes(&mut settings, serde_json::json!({ "language": "es" })).unwrap();
        assert_eq!((settings.travel_accepted, settings.trade_login), (1, 1));
    }

    #[test]
    fn null_removes_and_lists_are_replaced() {
        let mut s = Settings { last_seen_version: "0.3.26".into(), ..Default::default() };
        apply_changes(&mut s, json!({
            "myGear": {"Gloves": "a", "Ring 1": "b"}, "overlay": {"position": {"x": 1, "y": 2}}, "optionsHidden": ["maps", "chat"],
            "itemCheck": {"levels": [{"min": null, "max": 10, "label": "Low", "color": "", "listing": ""}]},
        })).unwrap();
        assert!(s.overlay.position.is_some());
        assert_eq!((s.item_check.levels.len(), s.item_check.levels[0].min, s.item_check.levels[0].max), (1, None, Some(10.0)));
        apply_changes(&mut s, json!({"myGear": {"Gloves": null}, "overlay": {"position": null}, "optionsHidden": ["about"], "lastSeenVersion": ""})).unwrap();
        assert_eq!(s.my_gear.keys().collect::<Vec<_>>(), ["Ring 1"]);
        assert!(s.overlay.position.is_none());
        assert_eq!(s.options_hidden, ["about"]);
        assert_eq!(s.last_seen_version, "0.3.26");
        apply_changes(&mut s, json!({"optionsHidden": []})).unwrap();
        assert!(s.options_hidden.is_empty());
    }

    #[test]
    fn expedition_changes_are_kept_field_by_field_after_a_restart() {
        let dir = std::env::temp_dir().join(format!("lazypoe2-expedition-{}", std::process::id()));
        let path = dir.join("settings.json");
        // Settings from before the list could be changed.
        let mut s: Settings = serde_json::from_value(json!({"language": "fr"})).unwrap();
        assert!(s.expedition.is_empty());
        apply_changes(&mut s, json!({"expedition": {"rumour:stardrinker": {"tier": "S"}, "rune:rage": {"removed": true}, "own-1": {"kind": "rune", "name": "Gasp", "tier": "B"}}})).unwrap();
        // Another field, from another window: the first one stays. An emptied description isn't the original one.
        apply_changes(&mut s, json!({"expedition": {"rumour:stardrinker": {"text": ""}}})).unwrap();
        write_settings(&path, &s).unwrap();
        let mut s = read_settings(&path).unwrap();
        assert_eq!(serde_json::to_value(&s.expedition).unwrap(), json!({
            "own-1": {"kind": "rune", "name": "Gasp", "tier": "B"}, "rumour:stardrinker": {"tier": "S", "text": ""}, "rune:rage": {"removed": true},
        }));
        // One field, one entry, then everything back to the original.
        apply_changes(&mut s, json!({"expedition": {"rumour:stardrinker": {"tier": null}, "rune:rage": null}})).unwrap();
        assert_eq!(serde_json::to_value(&s.expedition).unwrap(), json!({"own-1": {"kind": "rune", "name": "Gasp", "tier": "B"}, "rumour:stardrinker": {"text": ""}}));
        apply_changes(&mut s, json!({"expedition": null})).unwrap();
        assert!(s.expedition.is_empty());
        let _ = fs::remove_dir_all(&dir);
    }

    #[test]
    fn no_change_leaves_the_settings_as_they_are() {
        let mut s = Settings::default();
        let before = serde_json::to_value(&s).unwrap();
        apply_changes(&mut s, json!({})).unwrap();
        assert_eq!(serde_json::to_value(&s).unwrap(), before);
        assert!(apply_changes(&mut s, json!(["not", "fields"])).is_err());
        assert!(apply_changes(&mut s, json!({"overlay": {"scale": "wide"}})).is_err());
        assert_eq!(serde_json::to_value(&s).unwrap(), before);
    }

    #[test]
    fn a_failed_write_keeps_the_old_settings() {
        let dir = folder("failure");
        let path = dir.join("settings.json");
        let state = SettingsState::default();
        save(&state, &path, json!({"language": "fr"})).unwrap();
        // A folder in place of the temporary file: the new settings can't be written.
        fs::create_dir(path.with_extension("json.tmp")).unwrap();
        let failed = state.update(Settings::default, |s| apply_changes(s, json!({"language": "en"})), |s| write_settings(&path, s), |_| panic!("told as saved"));
        assert!(failed.is_err());
        assert_eq!(state.get(Settings::default).language, "fr");
        assert_eq!(read_settings(&path).unwrap().language, "fr");
        let _ = fs::remove_dir_all(&dir);
    }

    #[test]
    fn a_failed_write_during_the_conversion_keeps_the_settings_read() {
        let dir = folder("conversion");
        let path = dir.join("settings.json");
        let old = r#"{"theme":"obsidian","language":"fr","notepad":["Keep"]}"#;
        fs::create_dir_all(path.with_extension("json.tmp")).unwrap();
        fs::write(&path, old).unwrap();
        let s = read_settings(&path).unwrap();
        assert_eq!((s.theme.as_str(), s.language.as_str(), s.notepad), ("stained-slate", "fr", vec!["Keep".to_string()]));
        assert_eq!(fs::read_to_string(&path).unwrap(), old);
        // Written once it can be.
        fs::remove_dir(path.with_extension("json.tmp")).unwrap();
        read_settings(&path).unwrap();
        assert!(fs::read_to_string(&path).unwrap().contains("\"themeMigrated\": true"));
        let _ = fs::remove_dir_all(&dir);
    }

    #[test]
    fn uniques_and_waystones_start_on_the_defaults_unless_chosen_otherwise() {
        let read = |old: serde_json::Value| serde_json::from_value::<Settings>(old).unwrap().trade;
        // Settings and exports from before it: the default, their other choices kept.
        let old = read(json!({"trade": {"uniqueTicks": "all", "startTicks": "none", "sameBase": true}}));
        assert_eq!((old.unique_corrupted.as_str(), old.unique_ticks.as_str(), old.start_ticks.as_str(), old.same_base), ("item", "all", "none", true));
        assert_eq!(old.waystone_ticks, "stats");
        assert_eq!((read(json!({})).unique_corrupted.as_str(), read(json!({})).waystone_ticks.as_str()), ("item", "stats"));
        // A choice, as Options saves it: written, read again, and left alone by another change.
        let mut settings = Settings::default();
        apply_changes(&mut settings, json!({"trade": {"uniqueCorrupted": "any", "waystoneTicks": "tier"}})).unwrap();
        apply_changes(&mut settings, json!({"trade": {"listings": 20}})).unwrap();
        let written = serde_json::to_value(&settings).unwrap();
        assert_eq!((&written["trade"]["uniqueCorrupted"], &written["trade"]["waystoneTicks"]), (&json!("any"), &json!("tier")));
        assert_eq!((read(written.clone()).unique_corrupted.as_str(), read(written).listings), ("any", 20));
    }

    #[test]
    fn the_price_check_is_full_until_simple_is_chosen() {
        assert_eq!(Settings::default().trade.view, "full");
        let mut old: Settings = serde_json::from_str(r#"{"trade":{"listings":20,"saleType":"any"}}"#).unwrap();
        assert_eq!((old.trade.view.as_str(), old.trade.listings), ("full", 20));
        apply_changes(&mut old, json!({"trade": {"view": "simple"}})).unwrap();
        let again: Settings = serde_json::from_str(&serde_json::to_string(&old).unwrap()).unwrap();
        assert_eq!((again.trade.view.as_str(), again.trade.listings, again.trade.sale_type.as_str()), ("simple", 20, "any"));
    }

    #[test]
    fn a_first_start_is_simple_and_new_and_stays_so_at_the_next_one() {
        let dir = folder("first-start");
        let path = dir.join("settings.json");
        let first = load_from(&path, Some(&dir.join("former.json")), false, "1.2.3");
        let seen = |s: &Settings| (s.trade.view.clone(), s.new_player, s.setup_done, s.setup_opened, s.last_seen_version.clone());
        assert_eq!(seen(&first), ("simple".into(), true, false, false, "1.2.3".into()));
        // Closed without a word: the second start has a log, and the same settings.
        assert_eq!(seen(&load_from(&path, None, true, "1.2.4")), seen(&first));
        let _ = fs::remove_dir_all(&dir);
    }

    #[test]
    fn anyone_with_a_trace_of_lazypoe2_keeps_the_full_view_and_is_not_new() {
        // What the folder holds, and the view expected: the one saved, or full when nothing says it.
        let cases: [(&str, &str, &str); 11] = [
            ("settings.json", "{}", "full"),
            ("settings.json", r#"{"language":"fr","trade":{"listings":20}}"#, "full"),
            ("settings.json", r#"{"trade":{"view":"full"}}"#, "full"),
            ("settings.json", r#"{"trade":{"view":"simple"}}"#, "simple"),
            ("settings.json", "", "full"),
            ("settings.json", "{ cut", "full"),
            ("settings.json.tmp", "{ cut", "full"),
            ("settings.backup.json", r#"{"language":"fr"}"#, "full"),
            ("settings.backup.json", "{ cut", "full"),
            ("settings.broken.json", "{ cut", "full"),
            ("saved.json", "{}", "full"),
        ];
        for (name, text, view) in cases {
            let dir = folder("known-player");
            fs::create_dir_all(&dir).unwrap();
            fs::write(dir.join(name), text).unwrap();
            let s = load_from(&dir.join("settings.json"), None, false, "1.2.3");
            assert_eq!((s.trade.view.as_str(), s.new_player, s.setup_done), (view, false, false), "{name}: {text}");
            let _ = fs::remove_dir_all(&dir);
        }
        // Only the log of an earlier start; only the app's former name, readable or not; a file that can't be asked about.
        let dir = folder("known-player");
        fs::create_dir_all(&dir).unwrap();
        let (path, former) = (dir.join("settings.json"), dir.join("former.json"));
        assert!(!load_from(&path, None, true, "1.2.3").new_player);
        assert_eq!(load_from(&path, None, true, "1.2.3").trade.view, "full");
        for text in ["{ cut", r#"{"language":"fr"}"#] {
            let _ = fs::remove_file(&path);
            fs::write(&former, text).unwrap();
            let s = load_from(&path, Some(&former), false, "1.2.3");
            assert_eq!((s.trade.view.as_str(), s.new_player), ("full", false), "{text}");
        }
        assert!(!is_first_start(Path::new("C:\\bad\0name\\settings.json"), None, false));
        let _ = fs::remove_dir_all(&dir);
    }

    #[test]
    fn the_first_setup_is_never_undone_and_no_window_makes_a_player_new() {
        let mut s = Settings::default();
        apply_changes(&mut s, json!({"setupDone": true, "setupOpened": true, "newPlayer": true})).unwrap();
        assert_eq!((s.setup_done, s.setup_opened, s.new_player), (true, true, false));
        apply_changes(&mut s, json!({"setupDone": false, "setupOpened": null, "language": "fr"})).unwrap();
        assert_eq!((s.setup_done, s.setup_opened, s.language.as_str()), (true, true, "fr"));
    }

    #[test]
    fn the_rarity_filter_moves_once_from_its_former_default() {
        let dir = folder("rarity");
        let path = dir.join("settings.json");
        let after = |old: &str| {
            fs::write(&path, old).unwrap();
            let filter = read_settings(&path).unwrap().trade.rarity_filter;
            assert!(fs::read_to_string(&path).unwrap().contains("\"rarityMigrated\": true"), "{old}");
            filter
        };
        fs::create_dir_all(&dir).unwrap();
        // The former default, or settings from before it: the new one. "item" could only be a choice.
        for (old, expected) in [
            (r#"{"trade":{"rarityFilter":"none","listings":20}}"#, "normal-magic"),
            (r#"{"trade":{"listings":20}}"#, "normal-magic"),
            (r#"{"trade":{"rarityFilter":"item","listings":20}}"#, "item"),
        ] {
            assert_eq!(after(old), expected, "{old}");
            assert_eq!(read_settings(&path).unwrap().trade.listings, 20);
        }
        // "none" chosen since, as Options saves it: it stays at every start.
        let state = SettingsState::default();
        state.update(|| read_settings(&path).unwrap(), |s| apply_changes(s, json!({"trade": {"rarityFilter": "none"}})), |s| write_settings(&path, s), |_| {}).unwrap();
        for _ in 0..2 {
            assert_eq!(read_settings(&path).unwrap().trade.rarity_filter, "none");
        }
        assert_eq!(Settings::default().trade.rarity_filter, "normal-magic");
        assert!(!Settings::default().migrate_rarity());
        let _ = fs::remove_dir_all(&dir);
    }

    /// The hooks read the settings at each key: never while waiting for the disk or the windows.
    #[test]
    fn settings_can_be_read_while_they_are_saved() {
        let state = SettingsState::default();
        let readable = || assert!(state.current.try_lock().is_ok());
        state.update(Settings::default, |_| { readable(); Ok(()) }, |_| { readable(); Ok(()) }, |_| readable()).unwrap();
    }
}

#[cfg(test)]
mod options_visibility_tests {
    use super::Settings;

    #[test]
    fn visibility_defaults_and_round_trip_preserve_features() {
        let mut settings: Settings = serde_json::from_str("{}").unwrap();
        assert!(settings.options_hidden.is_empty());
        let shortcuts = serde_json::to_value(&settings.shortcuts).unwrap();
        settings.options_hidden = ["shortcuts", "chat", "window", "overlay", "currencies", "prices", "trade", "profiles", "items", "maps", "experimental", "backup", "about"].iter().map(|id| (*id).into()).collect();
        let restored: Settings = serde_json::from_str(&serde_json::to_string(&settings).unwrap()).unwrap();
        assert_eq!(restored.options_hidden, settings.options_hidden);
        assert_eq!(serde_json::to_value(&restored.shortcuts).unwrap(), shortcuts);
        settings.options_hidden.clear();
        let restored: Settings = serde_json::from_str(&serde_json::to_string(&settings).unwrap()).unwrap();
        assert!(restored.options_hidden.is_empty());
    }
}

#[cfg(test)]
mod theme_tests {
    use super::Settings;
    #[test]
    fn migration_once_preserves_explicit_minimal_and_other_settings() {
        for old in ["original", "obsidian", "minimal", "future"] {
            let mut settings: Settings = serde_json::from_value(serde_json::json!({"theme":old,"notepad":["Keep"]})).unwrap();
            settings.migrate_theme();
            assert_eq!(settings.theme, "stained-slate");
            assert!(settings.theme_migrated && settings.glass_migrated && settings.slate_migrated);
            settings.theme = "minimal".into();
            let mut saved: Settings = serde_json::from_str(&serde_json::to_string(&settings).unwrap()).unwrap();
            saved.migrate_theme();
            assert_eq!(saved.theme, "minimal");
            assert_eq!(saved.notepad, vec!["Keep"]);
            // Kept like any other choice, Stained glass included.
            for theme in ["slate", "glass"] {
                saved.theme = theme.into();
                assert!(!saved.migrate_theme());
                assert_eq!(saved.theme, theme);
            }
            saved.theme = "invalid".into();
            saved.migrate_theme();
            assert_eq!(saved.theme, "stained-slate");
        }
    }
    #[test]
    fn the_former_defaults_become_stained_slate_once_and_every_choice_and_colour_stays() {
        let colours = serde_json::json!({"currentMods":"#ff00aa","possibleMods":"#112233","canRoll":"#445566","destructive":"#778899","priceBars":"#abcdef"});
        let old = |theme: &str| -> Settings { serde_json::from_value(serde_json::json!({"theme":theme,"themeMigrated":true,"textColors":colours})).unwrap() };
        // From before 0.3.39, where Amethyst was the default; and from 0.3.39 to 0.3.62, where Stained glass was.
        for (theme, glass_migrated) in [("amethyst", false), ("glass", false), ("glass", true)] {
            let mut settings = old(theme);
            settings.glass_migrated = glass_migrated;
            assert!(settings.migrate_theme());
            assert_eq!(settings.theme, "stained-slate");
            assert_eq!(serde_json::to_value(&settings).unwrap()["textColors"], colours);
            // Chosen again since: kept, at every start.
            settings.theme = theme.into();
            for _ in 0..2 {
                settings = serde_json::from_str(&serde_json::to_string(&settings).unwrap()).unwrap();
                assert!(!settings.migrate_theme());
                assert_eq!(settings.theme, theme);
            }
        }
        // The other themes of 0.3.62: only the marker is written.
        for theme in ["slate", "amethyst", "minimal", "stained-slate"] {
            let mut settings = old(theme);
            settings.glass_migrated = true;
            assert!(settings.migrate_theme());
            assert_eq!(settings.theme, theme);
            assert!(!settings.migrate_theme());
        }
        let mut minimal = old("minimal");
        assert!(minimal.migrate_theme());
        assert_eq!(minimal.theme, "minimal");
        assert!(!minimal.migrate_theme());
    }
    #[test]
    fn theme_defaults_and_round_trips_without_losing_other_settings() {
        // A new install: nothing to move.
        assert_eq!(Settings::default().theme, "stained-slate");
        assert!(!Settings::default().migrate_theme());
        let mut settings: Settings = serde_json::from_str("{}").unwrap();
        assert_eq!(settings.theme, "stained-slate");
        settings.theme = "minimal".into();
        settings.notepad = vec!["Retain my notes".into()];
        let restored: Settings = serde_json::from_str(&serde_json::to_string(&settings).unwrap()).unwrap();
        assert_eq!(restored.theme, "minimal");
        assert_eq!(restored.notepad, settings.notepad);
        // Future values remain readable; frontend normalization selects the default.
        let unknown: Settings = serde_json::from_str(r#"{"theme":"future"}"#).unwrap();
        assert_eq!(unknown.theme, "future");
    }
}

#[cfg(test)]
mod shortcut_tests {
    use super::*;

    #[test]
    fn advanced_views_start_without_a_key_and_old_settings_load_unchanged() {
        let path = std::env::temp_dir().join(format!("lazypoe2-craft-{}.json", std::process::id()));
        // A file saved before this shortcut existed.
        let mut old = serde_json::to_value(Settings { language: "fr".into(), notepad: vec!["Keep".into()], ..Default::default() }).unwrap();
        for set in ["shortcuts", "altShortcuts"] {
            for key in ["advancedCrafting", "advancedTrading"] {
                assert!(old[set].as_object_mut().unwrap().remove(key).is_some());
            }
        }
        fs::write(&path, old.to_string()).unwrap();
        let mut loaded = read_settings(&path).unwrap();
        assert!(!loaded.shortcuts.advanced_crafting.is_set() && !loaded.alt_shortcuts.advanced_crafting.is_set());
        assert!(!loaded.shortcuts.advanced_trading.is_set() && !loaded.alt_shortcuts.advanced_trading.is_set());
        assert_eq!((loaded.language.as_str(), loaded.shortcuts.mod_check.label.as_str(), loaded.notepad.len()), ("fr", "Alt + V", 1));
        apply_changes(&mut loaded, serde_json::json!({"shortcuts": {"advancedCrafting": bind("KeyG", 0x47, &["Alt"], "Alt + G"), "advancedTrading": bind("KeyJ", 0x4A, &["Alt"], "Alt + J")}})).unwrap();
        write_settings(&path, &loaded).unwrap();
        let again = read_settings(&path).unwrap();
        assert_eq!(again.shortcuts.advanced_trading.label, "Alt + J");
        assert_eq!((again.shortcuts.advanced_crafting.label.as_str(), again.shortcuts.mod_check.label.as_str()), ("Alt + G", "Alt + V"));
        std::fs::remove_file(path).unwrap();
    }
    fn bind(code: &str, vk: u32, modifiers: &[&str], label: &str) -> Binding {
        Binding::key(code, vk, modifiers, label)
    }
    /// The characters of an AZERTY keyboard's punctuation keys.
    fn azerty(vk: u32) -> Option<char> {
        match vk {
            0xBC => Some(','),
            0xDD => Some('^'),
            _ => None,
        }
    }
    fn migrate(main: &mut Shortcuts, alt: &mut Shortcuts) -> bool {
        migrate_shortcuts(main, alt, azerty)
    }
    fn value(main: &Shortcuts, alt: &Shortcuts) -> serde_json::Value {
        serde_json::json!([main, alt])
    }

    #[test]
    fn codes_and_keys_match_both_ways() {
        for vk in (0x30..=0x39).chain(0x41..=0x5A).chain(PUNCTUATION.map(|(vk, _)| vk)) {
            assert_eq!(typed_vk(&typed_code(vk).unwrap()), Some(vk));
        }
        for vk in [0, 0x01, 0x12, 0x1B, 0x61, 0x74, 229, 0xFFFF] {
            assert_eq!(typed_code(vk), None);
        }
    }

    #[test]
    fn defaults_qwerty_and_other_keys_stay_as_they_are() {
        let mut main = Shortcuts::default();
        let mut alt = Shortcuts {
            mod_check: bind("KeyD", 0x44, &["Alt"], "Alt + D"),
            mod_check_sticky: bind("Semicolon", 0xBA, &["Ctrl"], "Ctrl + ;"),
            trade_search: bind("MouseBack", 0x05, &["Ctrl"], "Ctrl + Mouse back"),
            trade_site: bind("Digit1", 0x31, &["Alt"], "Alt + 1"),
            // Numpad with Num Lock off, an unknown key, one typed through an input method: kept.
            compare: bind("Numpad1", 0x23, &[], "Num 1"),
            notepad: bind("LaunchApp1", 0xB6, &["Alt"], "Alt + LaunchApp1"),
            hideout: bind("KeyA", 229, &["Alt"], "Alt + A"),
            keep_open: bind("AltRight", 0x12, &[], "Alt"),
            ..Shortcuts::none()
        };
        let before = value(&main, &alt);
        assert!(!migrate(&mut main, &mut alt));
        assert_eq!(value(&main, &alt), before);
        alt.keep_open = bind("ShiftLeft", 160, &[], "Shift");
        main.keep_open = bind("MouseMiddle", 0x04, &[], "Middle click");
        assert!(!migrate(&mut main, &mut alt));
    }

    #[test]
    fn the_key_typed_wins_on_azerty_and_qwertz_once() {
        let mut main = Shortcuts {
            // AZERTY: A and Q swapped, M, a comma, an accent key, and the ! key.
            mod_check: bind("KeyQ", 0x41, &["Alt"], "Alt + Q"),
            trade_search: bind("KeyA", 0x51, &["Alt"], "Alt + A"),
            trade_site: bind("Semicolon", 0x4D, &["Ctrl", "Shift"], "Ctrl + Shift + M"),
            compare: bind("KeyM", 0xBC, &["Alt"], "Alt + M"),
            notepad: bind("BracketLeft", 0xDD, &["Alt"], "Alt + BracketLeft"),
            screen_read: bind("Slash", 0xDF, &["Alt"], "Alt + !"),
            // Held alone.
            keep_open: bind("KeyW", 0x5A, &[], "W"),
            ..Shortcuts::none()
        };
        // QWERTZ: Z, and the ö key.
        let mut alt = Shortcuts {
            mod_check: bind("KeyY", 0x5A, &["Alt"], "Alt + Y"),
            compare: bind("Semicolon", 0xC0, &["Alt"], "Alt + Ö"),
            ..Shortcuts::none()
        };
        assert!(migrate(&mut main, &mut alt));
        assert_eq!(main.mod_check, bind("KeyA", 0x41, &["Alt"], "Alt + A"));
        assert_eq!(main.trade_search, bind("KeyQ", 0x51, &["Alt"], "Alt + Q"));
        assert_eq!(main.trade_site, bind("KeyM", 0x4D, &["Ctrl", "Shift"], "Ctrl + Shift + M"));
        assert_eq!(main.compare, bind("Comma", 0xBC, &["Alt"], "Alt + ,"));
        assert_eq!(main.notepad, bind("BracketRight", 0xDD, &["Alt"], "Alt + ^"));
        assert_eq!(main.screen_read, bind("Oem8", 0xDF, &["Alt"], "Alt + !"));
        assert_eq!(main.keep_open, bind("KeyZ", 0x5A, &[], "Z"));
        assert_eq!(alt.mod_check, bind("KeyZ", 0x5A, &["Alt"], "Alt + Z"));
        assert_eq!(alt.compare, bind("Backquote", 0xC0, &["Alt"], "Alt + Ö"));
        let once = value(&main, &alt);
        assert!(!migrate(&mut main, &mut alt));
        assert_eq!(value(&main, &alt), once);
    }

    #[test]
    fn two_shortcuts_never_end_on_the_same_key() {
        let there = bind("KeyA", 0x41, &["Alt"], "Alt + A");
        let azerty_a = bind("KeyQ", 0x41, &["Alt"], "Alt + Q");
        // Already on Alt + A: stays, whatever its place in the list; the other keeps the Q it worked with.
        let (mut main, mut alt) = (Shortcuts { mod_check: azerty_a.clone(), ..Shortcuts::none() }, Shortcuts { compare: there.clone(), ..Shortcuts::none() });
        assert!(migrate(&mut main, &mut alt));
        assert_eq!((&main.mod_check, &alt.compare), (&bind("KeyQ", 0x51, &["Alt"], "Alt + Q"), &there));
        assert!(!migrate(&mut main, &mut alt));
        // Its old key is taken as well: removed rather than doubled.
        let mut main = Shortcuts { mod_check: azerty_a.clone(), trade_search: there.clone(), trade_site: bind("KeyA", 0x51, &["Alt"], "Alt + A"), ..Shortcuts::none() };
        let mut alt = Shortcuts::none();
        assert!(migrate(&mut main, &mut alt));
        assert!(!main.mod_check.is_set());
        assert_eq!((main.trade_search.vk, main.trade_site.vk), (0x41, 0x51));
        // Other modifiers, or the held key: not the same shortcut.
        let mut main = Shortcuts { mod_check: azerty_a, trade_search: bind("KeyA", 0x41, &["Ctrl"], "Ctrl + A"), keep_open: there, ..Shortcuts::none() };
        assert!(migrate(&mut main, &mut alt));
        assert_eq!(main.mod_check.label, "Alt + A");
    }

    #[test]
    fn migrated_shortcuts_are_saved_at_the_first_read() {
        let dir = std::env::temp_dir().join(format!("lazypoe2-keys-{}", std::process::id()));
        let path = dir.join("settings.json");
        let mut saved = Settings { language: "fr".into(), ..Default::default() };
        saved.shortcuts.mod_check = bind("KeyQ", 0x41, &["Alt"], "Alt + Q");
        write_settings(&path, &saved).unwrap();
        assert_eq!(read_settings(&path).unwrap().shortcuts.mod_check.label, "Alt + A");
        let on_disk: Settings = serde_json::from_str(&fs::read_to_string(&path).unwrap()).unwrap();
        assert_eq!((on_disk.shortcuts.mod_check.code.as_str(), on_disk.language.as_str()), ("KeyA", "fr"));
        let _ = fs::remove_dir_all(&dir);
    }
}

#[cfg(test)]
mod tooltip_marks_tests {
    use super::*;

    #[test]
    fn on_by_default_and_a_player_who_turned_it_off_keeps_it_off() {
        // The settings of a version before it.
        let old: Settings = serde_json::from_str(r#"{"screenRead":false,"language":"fr"}"#).unwrap();
        assert_eq!(old.tooltip_marks, TooltipMarks::default());
        assert!(old.tooltip_marks.enabled && !old.screen_read && old.language == "fr");
        assert_eq!(old.tooltip_marks.delay_ms, 50);
        assert_eq!((old.tooltip_marks.tier_labels, old.tooltip_marks.tiers.as_slice()), (true, &[1, 2][..]));
        // One value saved: the others keep their default.
        let off: Settings = serde_json::from_str(r#"{"tooltipMarks":{"enabled":false}}"#).unwrap();
        assert_eq!(off.tooltip_marks, TooltipMarks { enabled: false, ..Default::default() });
        // Still off once written and read back.
        let again: Settings = serde_json::from_str(&serde_json::to_string(&off).unwrap()).unwrap();
        assert!(!again.tooltip_marks.enabled);
    }
}
