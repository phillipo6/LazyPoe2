//! Configurable shortcuts: keyboard keys (RegisterHotKey, via the global-shortcut
//! plugin) and mouse buttons (low-level mouse hook). On Linux, by backend (see linux/mod.rs):
//! Hyprland key bindings that send an event back to the app (mouse buttons too); X11 key grabs
//! through the same plugin and mouse button grabs; KDE: KWin's own shortcuts, and mouse buttons
//! watched in the input devices. The crafting shortcuts are only
//! active while the game (or the overlay) is in front, and keep their key from other apps
//! then: one press makes one action in the game (the item copy), never two.
//! "Open the LazyPoe2 window" acts nowhere in the game, so its key is only watched, never
//! reserved: it still reaches the game and other apps (Exiled Exchange's F5, a browser…).

#[cfg(windows)]
use std::sync::OnceLock;
use std::sync::Mutex;
use std::sync::atomic::{AtomicBool, AtomicU32, Ordering};
use std::time::Duration;

use tauri::{AppHandle, Manager};
use tauri_plugin_global_shortcut::{GlobalShortcutExt, Shortcut};
#[cfg(windows)]
use windows::Win32::Foundation::{LPARAM, LRESULT, WPARAM};
#[cfg(windows)]
use windows::Win32::UI::WindowsAndMessaging::{
    CallNextHookEx, GetMessageW, KBDLLHOOKSTRUCT, LLKHF_INJECTED, LLMHF_INJECTED, MSG, MSLLHOOKSTRUCT, SetWindowsHookExW,
    WH_KEYBOARD_LL, WH_MOUSE_LL, WM_KEYDOWN, WM_KEYUP, WM_SYSKEYDOWN, WM_SYSKEYUP, WM_LBUTTONDOWN,
    WM_LBUTTONUP, WM_MBUTTONDOWN, WM_MBUTTONUP, WM_RBUTTONDOWN, WM_RBUTTONUP, WM_XBUTTONDOWN, WM_XBUTTONUP,
};

use crate::{debug, overlay};
use crate::settings::{self, Binding};
#[cfg(target_os = "linux")]
use crate::win::Backend;
use crate::win::{is_game_focused, is_key_down, vk};

/// A registered shortcut: the plugin's on Windows; on Linux its text, in the backend's syntax
/// (Hyprland: "ALT+code:55"; X11: the plugin's, "ALT+KEYV").
#[cfg(windows)]
pub type Key = Shortcut;
#[cfg(target_os = "linux")]
pub type Key = String;

#[derive(Clone, Copy, Debug, PartialEq)]
pub enum Action {
    ModCheck,
    /// Mod check whose overlay stays open when the mouse moves away.
    ModCheckSticky,
    CloseOverlay,
    ShowWindow,
    /// Mod check that shows the price check in the overlay.
    TradeSearch,
    /// Mod check that opens the item's search on the trade site, in the browser.
    TradeSite,
    /// Chat command /hideout (opt-in, against GGG's one-action rule: see chat_command.rs).
    Hideout,
    /// Reads the modifiers on screen (OCR); sends nothing to the game.
    ScreenRead,
    /// Mod check that opens the comparison with the user's saved gear.
    Compare,
}

/// Keyboard shortcuts currently registered, with their action.
#[derive(Default)]
pub struct Registered(Mutex<Vec<(Key, Action)>>);

/// The binding in the global-shortcut plugin's syntax ("ALT+KEYV"); keys only.
fn plugin_text(binding: &Binding) -> Option<String> {
    if binding.is_mouse() || !binding.is_set() {
        return None;
    }
    let mut text = String::new();
    for modifier in ["Ctrl", "Alt", "Shift"] {
        if binding.has(modifier) {
            text.push_str(&modifier.to_uppercase());
            text.push('+');
        }
    }
    text.push_str(&binding.code.to_uppercase());
    text.parse::<Shortcut>().ok()?;
    Some(text)
}

#[cfg(windows)]
fn to_shortcut(binding: &Binding) -> Option<Key> {
    plugin_text(binding)?.parse().ok()
}

#[cfg(windows)]
fn key_is(key: &Key, shortcut: &Shortcut) -> bool {
    key == shortcut
}

#[cfg(target_os = "linux")]
fn key_is(key: &Key, shortcut: &Shortcut) -> bool {
    key.parse::<Shortcut>().is_ok_and(|k| k == *shortcut)
}

/// Linux: the binding in the backend's syntax. KDE: none here (see `sync_kwin_shortcuts`).
#[cfg(target_os = "linux")]
fn to_shortcut(binding: &Binding) -> Option<Key> {
    match crate::win::backend() {
        Backend::Hyprland => hypr_key(binding),
        Backend::X11 => plugin_text(binding),
        Backend::Kde => None,
    }
}

/// Hyprland's syntax, without spaces ("ALT+code:55"; mouse buttons too).
#[cfg(target_os = "linux")]
fn hypr_key(binding: &Binding) -> Option<Key> {
    if !binding.is_set() {
        return None;
    }
    let mut text = String::new();
    for (modifier, name) in [("Ctrl", "CTRL"), ("Alt", "ALT"), ("Shift", "SHIFT")] {
        if binding.has(modifier) {
            text.push_str(name);
            text.push('+');
        }
    }
    text.push_str(&crate::win::keys::bind_key(&binding.code)?);
    Some(text)
}

#[cfg(windows)]
fn register(app: &AppHandle, key: &Key) -> Result<(), String> {
    app.global_shortcut().register(*key).map_err(|e| e.to_string())
}

#[cfg(windows)]
fn unregister(app: &AppHandle, key: &Key) {
    let _ = app.global_shortcut().unregister(*key);
}

#[cfg(target_os = "linux")]
fn register(app: &AppHandle, key: &Key) -> Result<(), String> {
    match crate::win::backend() {
        Backend::Hyprland => crate::win::hyprland::bind(key),
        Backend::X11 => {
            let shortcut: Shortcut = key.parse().map_err(|e| format!("{e:?}"))?;
            app.global_shortcut().register(shortcut).map_err(|e| e.to_string())
        }
        Backend::Kde => Ok(()),
    }
}

#[cfg(target_os = "linux")]
fn unregister(app: &AppHandle, key: &Key) {
    match crate::win::backend() {
        Backend::Hyprland => crate::win::hyprland::unbind(key),
        Backend::X11 => {
            if let Ok(shortcut) = key.parse::<Shortcut>() {
                let _ = app.global_shortcut().unregister(shortcut);
            }
        }
        Backend::Kde => {}
    }
}

/// Bindings that should be active right now, with their action.
fn active_bindings(app: &AppHandle) -> Vec<(Binding, Action)> {
    let current = settings::current(app);
    let in_game = is_game_focused() || overlay::is_focused(app);
    let mut active = Vec::new();
    // The main keys, then the alternate ones: both do the same.
    for shortcuts in [current.shortcuts, current.alt_shortcuts] {
        if in_game {
            active.push((shortcuts.mod_check, Action::ModCheck));
            active.push((shortcuts.mod_check_sticky, Action::ModCheckSticky));
            active.push((shortcuts.trade_search, Action::TradeSearch));
            active.push((shortcuts.trade_site, Action::TradeSite));
            active.push((shortcuts.compare, Action::Compare));
            if current.screen_read {
                active.push((shortcuts.screen_read, Action::ScreenRead));
            }
        }
        // Chat commands: only when turned on, and only to the game itself (the chat is there).
        if current.chat_commands && is_game_focused() {
            active.push((shortcuts.hideout, Action::Hideout));
        }
        if in_game && overlay::is_visible(app) {
            active.push((shortcuts.close_overlay, Action::CloseOverlay));
        }
        // Works anywhere, not only in the game. A key is watched by `watch_show_window_key`
        // (never reserved); a mouse button goes through the mouse hook (Linux: a binding).
        if shortcuts.show_window.is_set() && shortcuts.show_window.is_mouse() {
            active.push((shortcuts.show_window, Action::ShowWindow));
        }
    }
    active.retain(|(binding, _)| binding.is_set());
    active
}

pub fn run_action(app: &AppHandle, action: Action) {
    match action {
        Action::ModCheck => crate::on_mod_check(app, false, crate::Trade::No),
        Action::ModCheckSticky => crate::on_mod_check(app, true, crate::Trade::No),
        Action::TradeSearch => crate::on_mod_check(app, true, crate::Trade::Panel),
        Action::TradeSite => crate::on_mod_check(app, false, crate::Trade::Site),
        Action::Compare => crate::on_mod_check(app, true, crate::Trade::Compare),
        Action::ScreenRead => crate::on_screen_read(app),
        Action::Hideout => {
            debug::line("[chat] /hideout pressed");
            std::thread::spawn(|| {
                if let Err(e) = crate::chat_command::send("/hideout") {
                    debug::line(format!("[chat] /hideout failed: {e}"));
                }
            });
        }
        Action::CloseOverlay => overlay::hide(app),
        Action::ShowWindow => crate::tray::show_main_window(app),
    }
}

/// Called by the global-shortcut plugin when a registered key is pressed (Windows, Linux X11).
pub fn on_shortcut(app: &AppHandle, shortcut: &Shortcut) {
    let action =
        app.state::<Registered>().0.lock().unwrap().iter().find(|(k, _)| key_is(k, shortcut)).map(|(_, a)| *a);
    debug::line(format!("[keys] shortcut received: {shortcut} -> {action:?}"));
    if let Some(action) = action {
        run_action(app, action);
    }
}

/// Linux: an event from one of our Hyprland bindings, "down>>ALT+code:55" or "up>>mouse:275".
#[cfg(target_os = "linux")]
pub fn on_hypr_event(app: &AppHandle, event: &str) {
    let Some((state, key)) = event.split_once(">>") else { return };
    let is_mouse = key.contains("mouse:");
    if state == "up" {
        if is_mouse {
            MOUSE_HELD.store(false, Ordering::SeqCst);
        }
        return;
    }
    let action = app.state::<Registered>().0.lock().unwrap().iter().find(|(k, _)| k == key).map(|(_, a)| *a);
    debug::line(format!("[keys] shortcut received: {key} -> {action:?}"));
    if let Some(action) = action {
        if is_mouse {
            MOUSE_HELD.store(true, Ordering::SeqCst);
        }
        let app = app.clone();
        std::thread::spawn(move || run_action(&app, action));
    }
}

/// Linux: a mouse button bound to a shortcut is held (between its two events).
#[cfg(target_os = "linux")]
static MOUSE_HELD: AtomicBool = AtomicBool::new(false);

/// Linux: Hyprland reloaded its config, which drops bindings made at run time: they're made
/// again by `sync_keyboard_shortcuts` on its next round.
#[cfg(target_os = "linux")]
pub fn forget_registered(app: &AppHandle) {
    let state = app.state::<Registered>();
    let mut registered = state.0.lock().unwrap();
    for (key, _) in registered.iter() {
        unregister(app, key);
    }
    registered.clear();
}

/// Keeps the registered keyboard shortcuts in sync with focus and settings.
pub fn sync_keyboard_shortcuts(app: AppHandle) {
    let mut last_front = String::new();
    loop {
        if debug::on() {
            let front = front_window(&app);
            if front != last_front {
                debug::line(format!("[focus] in front: {front}"));
                last_front = front;
            }
        } else {
            last_front.clear();
        }
        #[cfg(target_os = "linux")]
        if crate::win::backend() == Backend::Kde {
            sync_kwin_shortcuts(&app);
            std::thread::sleep(Duration::from_millis(100));
            continue;
        }
        let mut desired: Vec<(Key, Action)> = Vec::new();
        for (binding, action) in active_bindings(&app) {
            if let Some(s) = to_shortcut(&binding)
                && !desired.iter().any(|(d, _)| *d == s)
            {
                desired.push((s, action));
            }
        }
        let state = app.state::<Registered>();
        let mut registered = state.0.lock().unwrap();
        if *registered != desired {
            for (shortcut, action) in registered.iter() {
                unregister(&app, shortcut);
                if !desired.iter().any(|(s, _)| s == shortcut) {
                    debug::line(format!("[keys] freed {shortcut} ({action:?}): other apps get this key again"));
                }
            }
            for (shortcut, action) in &desired {
                match register(&app, shortcut) {
                    Err(e) => {
                        crate::log::line(format!("[hotkeys] cannot register {action:?}: {e}"));
                        debug::line(format!("[keys] CANNOT reserve {shortcut} ({action:?}): {e} (another app may hold this key)"));
                    }
                    Ok(()) if !registered.iter().any(|(s, _)| s == shortcut) => debug::line(format!(
                        "[keys] reserved {shortcut} ({action:?}): other apps don't get this key while it is reserved ({})",
                        reserve_reason(&app, *action)
                    )),
                    Ok(()) => {}
                }
            }
            *registered = desired;
        }
        drop(registered);
        std::thread::sleep(Duration::from_millis(100));
    }
}

// ---- KDE mode: shortcuts held by KWin --------------------------------------

/// The shortcuts given to KWin, by name.
#[cfg(target_os = "linux")]
static KWIN_ACTIONS: Mutex<Vec<(String, Action)>> = Mutex::new(Vec::new());

/// Qt's name for a binding's keys ("Alt+V", "Ctrl+Shift+F5"); None for a lone modifier.
#[cfg(target_os = "linux")]
fn qt_sequence(binding: &Binding) -> Option<String> {
    let code = binding.code.as_str();
    let key = if let Some(letter) = code.strip_prefix("Key") {
        letter.to_string()
    } else if let Some(digit) = code.strip_prefix("Digit") {
        digit.to_string()
    } else if let Some(n) =
        code.strip_prefix("Numpad").filter(|n| n.len() == 1 && n.chars().all(|c| c.is_ascii_digit()))
    {
        format!("Num+{n}")
    } else if code.starts_with('F') && code[1..].parse::<u8>().is_ok() {
        code.to_string()
    } else {
        match code {
            "Escape" => "Esc",
            "Space" => "Space",
            "Tab" => "Tab",
            "Backspace" => "Backspace",
            "Enter" => "Return",
            "NumpadEnter" => "Num+Enter",
            "Delete" => "Del",
            "Insert" => "Ins",
            "Home" => "Home",
            "End" => "End",
            "PageUp" => "PgUp",
            "PageDown" => "PgDown",
            "ArrowLeft" => "Left",
            "ArrowRight" => "Right",
            "ArrowUp" => "Up",
            "ArrowDown" => "Down",
            "Pause" => "Pause",
            "PrintScreen" => "Print",
            "ScrollLock" => "ScrollLock",
            "Backquote" => "`",
            "Minus" => "-",
            "Equal" => "=",
            "BracketLeft" => "[",
            "BracketRight" => "]",
            "Backslash" => "\\",
            "Semicolon" => ";",
            "Quote" => "'",
            "Comma" => ",",
            "Period" => ".",
            "Slash" => "/",
            "NumpadAdd" => "Num++",
            "NumpadSubtract" => "Num+-",
            "NumpadMultiply" => "Num+*",
            "NumpadDivide" => "Num+/",
            _ => return None,
        }
        .to_string()
    };
    let mut text = String::new();
    for (modifier, qt) in [("Ctrl", "Ctrl+"), ("Alt", "Alt+"), ("Shift", "Shift+")] {
        if binding.has(modifier) {
            text.push_str(qt);
        }
    }
    Some(text + &key)
}

/// KDE mode: gives KWin the keyboard shortcuts that should be active now (it keeps them from
/// the game and other apps while held), and takes back the others.
#[cfg(target_os = "linux")]
fn sync_kwin_shortcuts(app: &AppHandle) {
    let mut desired: Vec<(String, String, Action)> = Vec::new();
    for (binding, action) in active_bindings(app) {
        if binding.is_mouse() {
            continue;
        }
        let Some(keys) = qt_sequence(&binding) else { continue };
        if desired.iter().any(|(_, k, _)| *k == keys) {
            continue;
        }
        desired.push((format!("{action:?} {keys}"), keys, action));
    }
    let mut actions = KWIN_ACTIONS.lock().unwrap();
    let names: Vec<(String, Action)> = desired.iter().map(|(n, _, a)| (n.clone(), *a)).collect();
    if *actions != names {
        let list = desired.iter().map(|(_, k, a)| format!("{k} ({a:?})")).collect::<Vec<_>>().join(", ");
        debug::line(format!("[keys] held by KWin now: {}", if list.is_empty() { "none".into() } else { list }));
        crate::win::kde::set_shortcuts(&desired.iter().map(|(n, k, _)| (n.clone(), k.clone())).collect::<Vec<_>>());
        *actions = names;
    }
}

/// KDE mode: KWin says a LazyPoe2 shortcut was pressed.
#[cfg(target_os = "linux")]
pub fn on_kwin_shortcut(app: &AppHandle, name: &str) {
    let action = KWIN_ACTIONS.lock().unwrap().iter().find(|(n, _)| n == name).map(|(_, a)| *a);
    debug::line(format!("[keys] KWin shortcut received: {name} -> {action:?}"));
    if let Some(action) = action {
        run_action(app, action);
    }
}

// ---- Mouse buttons -------------------------------------------------------

#[cfg(windows)]
static HOOK_APP: OnceLock<AppHandle> = OnceLock::new();
/// Button-up message to swallow after a swallowed button-down (0 = none). Linux X11 and KDE:
/// the button bound to a shortcut held now (0 = none).
static SWALLOW_UP: AtomicU32 = AtomicU32::new(0);

/// True while a mouse button bound to a shortcut is held. Windows doesn't see a swallowed
/// button as down, so the hook keeps track of it.
#[cfg(windows)]
pub fn action_button_held() -> bool {
    SWALLOW_UP.load(Ordering::SeqCst) != 0
}

#[cfg(target_os = "linux")]
pub fn action_button_held() -> bool {
    MOUSE_HELD.load(Ordering::SeqCst) || SWALLOW_UP.load(Ordering::SeqCst) != 0
}

fn modifiers_match(binding: &Binding) -> bool {
    binding.has("Ctrl") == is_key_down(vk::CONTROL)
        && binding.has("Alt") == is_key_down(vk::MENU)
        && binding.has("Shift") == is_key_down(vk::SHIFT)
}

#[cfg(windows)]
unsafe extern "system" fn mouse_proc(code: i32, wparam: WPARAM, lparam: LPARAM) -> LRESULT {
    if code >= 0
        && let Some(app) = HOOK_APP.get()
    {
        // SAFETY: for WH_MOUSE_LL, lparam points to an MSLLHOOKSTRUCT.
        let info = unsafe { &*(lparam.0 as *const MSLLHOOKSTRUCT) };
        let msg = wparam.0 as u32;
        let x_button = || if (info.mouseData >> 16) & 0xFFFF == 1 { "MouseBack" } else { "MouseForward" };
        let (button, up_msg) = match msg {
            WM_LBUTTONDOWN => (Some("MouseLeft"), WM_LBUTTONUP),
            WM_RBUTTONDOWN => (Some("MouseRight"), WM_RBUTTONUP),
            WM_MBUTTONDOWN => (Some("MouseMiddle"), WM_MBUTTONUP),
            WM_XBUTTONDOWN => (Some(x_button()), WM_XBUTTONUP),
            _ => (None, 0),
        };
        let injected = info.flags & LLMHF_INJECTED != 0;
        if !injected {
            if let Some(button) = button {
                let action = active_bindings(app)
                    .into_iter()
                    .find(|(b, _)| b.code == button && modifiers_match(b))
                    .map(|(_, a)| a);
                if let Some(action) = action {
                    debug::line(format!("[keys] mouse button {button} -> {action:?} (the click is kept from other apps)"));
                    SWALLOW_UP.store(up_msg, Ordering::SeqCst);
                    let app = app.clone();
                    std::thread::spawn(move || run_action(&app, action));
                    return LRESULT(1);
                }
            } else if msg != 0 && SWALLOW_UP.load(Ordering::SeqCst) == msg {
                SWALLOW_UP.store(0, Ordering::SeqCst);
                return LRESULT(1);
            }
        }
    }
    // SAFETY: forwarding the hook call unchanged.
    unsafe { CallNextHookEx(None, code, wparam, lparam) }
}

/// "Open the LazyPoe2 window" on a keyboard key: the key state is read every few milliseconds,
/// like any app checking whether a key is held, so the key keeps working everywhere else.
/// One press opens the window once (holding the key doesn't repeat it).
pub fn watch_show_window_key(app: AppHandle) {
    let mut bindings: Vec<Binding> = Vec::new();
    let mut refreshed = std::time::Instant::now() - Duration::from_secs(1);
    let mut was_down = false;
    loop {
        std::thread::sleep(Duration::from_millis(20));
        // The settings are read twice a second, not at each poll.
        if refreshed.elapsed() >= Duration::from_millis(500) {
            let current = settings::current(&app);
            bindings = [current.shortcuts.show_window, current.alt_shortcuts.show_window]
                .into_iter()
                .filter(|b| b.is_set() && !b.is_mouse())
                .collect();
            refreshed = std::time::Instant::now();
        }
        // Down: one of the keys (main or alternate) with its modifiers.
        let pressed = bindings.iter().find(|b| is_key_down(b.vk as u16) && modifiers_match(b));
        let down = pressed.is_some();
        if let Some(b) = pressed.filter(|_| !was_down) {
            debug::line(format!("[keys] {} seen: opening the LazyPoe2 window (the key still reaches other apps)", b.label));
            let app = app.clone();
            std::thread::spawn(move || run_action(&app, Action::ShowWindow));
        }
        was_down = down;
    }
}

/// Why a shortcut is reserved now (for the problem recording).
fn reserve_reason(app: &AppHandle, action: Action) -> &'static str {
    match action {
        Action::ShowWindow => "a mouse button, always",
        Action::CloseOverlay => "the overlay is shown and the game is in front",
        Action::Hideout => "chat commands are turned on and the game is in front",
        _ if overlay::is_focused(app) => "the overlay is in front",
        _ => "the game is in front",
    }
}

/// Which kind of window is in front: never its title (it could be anything personal).
fn front_window(app: &AppHandle) -> String {
    if crate::win::is_game_focused() {
        let size = crate::win::game_client_rect().map(|r| format!(", client area {}x{}", r.width, r.height)).unwrap_or_default();
        return format!("the game{size}");
    }
    if overlay::is_focused(app) {
        return "the LazyPoe2 overlay".into();
    }
    if let Some(main) = app.get_webview_window("main")
        && crate::win::is_window_focused(&main)
    {
        return "the LazyPoe2 window".into();
    }
    let game = if crate::win::find_game_window().is_some() { "running" } else { "not found" };
    format!("another window (game window {game})")
}

/// Writes the shortcuts reserved right now, and the mouse bindings, to the problem recording.
pub fn log_registered(app: &AppHandle) {
    let registered = app.state::<Registered>().0.lock().unwrap().clone();
    let list = registered.iter().map(|(s, a)| format!("{s} ({a:?})")).collect::<Vec<_>>().join(", ");
    debug::line(format!("[keys] reserved now: {}", if list.is_empty() { "none".into() } else { list }));
}

/// Keys LazyPoe2 released for the item copy (Alt, the shortcut's key) while the user still held
/// them: Windows then thinks them up, so they count as held until the keyboard really releases
/// them. Only kept while the keyboard hook runs (it sees that release).
/// Linux: Hyprland reports the physical keys, so no hook is needed (it stays off).
static RELEASED_BY_COPY: [AtomicBool; 256] = [const { AtomicBool::new(false) }; 256];
static KEYBOARD_HOOK: AtomicBool = AtomicBool::new(false);
/// Shortcut keys still held after their action: their key repeats are kept from the game until
/// they're released (Ctrl let go first, the repeats of D would move the character).
static SWALLOW_REPEATS: [AtomicBool; 256] = [const { AtomicBool::new(false) }; 256];

/// Ctrl, Alt, Shift: the keyboard says which side (0xA0–0xA5), the bindings say neither.
#[cfg(windows)]
fn either_side(vk: u32) -> u32 {
    match vk {
        0xA0 | 0xA1 => 0x10,
        0xA2 | 0xA3 => 0x11,
        0xA4 | 0xA5 => 0x12,
        _ => vk,
    }
}

#[cfg(windows)]
unsafe extern "system" fn keyboard_proc(code: i32, wparam: WPARAM, lparam: LPARAM) -> LRESULT {
    if code >= 0 && matches!(wparam.0 as u32, WM_KEYDOWN | WM_SYSKEYDOWN) {
        // SAFETY: for WH_KEYBOARD_LL, lparam points to a KBDLLHOOKSTRUCT.
        let info = unsafe { &*(lparam.0 as *const KBDLLHOOKSTRUCT) };
        if info.flags.0 & LLKHF_INJECTED.0 == 0 && SWALLOW_REPEATS[(info.vkCode & 0xFF) as usize].load(Ordering::SeqCst) {
            // A repeat of a shortcut key still held: kept from the game (nothing is sent).
            return LRESULT(1);
        }
    }
    if code >= 0 && matches!(wparam.0 as u32, WM_KEYUP | WM_SYSKEYUP) {
        // SAFETY: for WH_KEYBOARD_LL, lparam points to a KBDLLHOOKSTRUCT.
        let info = unsafe { &*(lparam.0 as *const KBDLLHOOKSTRUCT) };
        if info.flags.0 & LLKHF_INJECTED.0 == 0 {
            RELEASED_BY_COPY[(either_side(info.vkCode) & 0xFF) as usize].store(false, Ordering::SeqCst);
            SWALLOW_REPEATS[(info.vkCode & 0xFF) as usize].store(false, Ordering::SeqCst);
        }
    }
    // SAFETY: passes the event on unchanged (only watched, never kept from other apps).
    unsafe { CallNextHookEx(None, code, wparam, lparam) }
}

/// A new copy: forget the keys released by the last one.
pub fn forget_released_keys() {
    RELEASED_BY_COPY.iter().for_each(|k| k.store(false, Ordering::SeqCst));
}

/// The user still holds this shortcut key: its repeats go nowhere until they release it.
pub fn swallow_repeats(vk: u16) {
    if KEYBOARD_HOOK.load(Ordering::SeqCst) {
        SWALLOW_REPEATS[(vk & 0xFF) as usize].store(true, Ordering::SeqCst);
    }
}

/// The item copy released this key while the user held it.
pub fn released_by_copy(vk: u16) {
    if KEYBOARD_HOOK.load(Ordering::SeqCst) {
        RELEASED_BY_COPY[(vk & 0xFF) as usize].store(true, Ordering::SeqCst);
    }
}

/// Whether the user holds this key down (Ctrl, Alt, Shift: either side), released by the copy or not.
pub fn key_held(vk: u16) -> bool {
    is_key_down(vk) || RELEASED_BY_COPY[(vk & 0xFF) as usize].load(Ordering::SeqCst)
}

/// Installs the low-level mouse and keyboard hooks on their own thread (they need a message loop).
#[cfg(windows)]
pub fn start_mouse_hook(app: AppHandle) {
    let _ = HOOK_APP.set(app);
    std::thread::spawn(|| {
        // SAFETY: installs global low-level hooks; the message loop below keeps them alive.
        unsafe {
            match SetWindowsHookExW(WH_KEYBOARD_LL, Some(keyboard_proc), None, 0) {
                Ok(_) => KEYBOARD_HOOK.store(true, Ordering::SeqCst),
                Err(e) => crate::log::line(format!("[hotkeys] keyboard hook failed: {e}")),
            }
            if let Err(e) = SetWindowsHookExW(WH_MOUSE_LL, Some(mouse_proc), None, 0) {
                crate::log::line(format!("[hotkeys] mouse hook failed: {e}"));
                return;
            }
            let mut msg = MSG::default();
            while GetMessageW(&mut msg, None, 0, 0).as_bool() {}
        }
    });
}

/// Linux X11: the mouse buttons bound to an active shortcut are grabbed on the X screen while they
/// are active (the game in front…): a grabbed click goes to LazyPoe2 only, as with the hook on
/// Windows. Keys released by the item copy aren't tracked (no keyboard hook).
#[cfg(target_os = "linux")]
pub fn start_mouse_hook(app: AppHandle) {
    use crate::win::x11::{modifier_mask, mouse_button, run_button_grabs};
    match crate::win::backend() {
        // Hyprland: mouse buttons are bindings like the keys.
        Backend::Hyprland => return,
        Backend::Kde => {
            std::thread::spawn(move || poll_mouse_buttons(app));
            return;
        }
        Backend::X11 => {}
    }
    std::thread::spawn(move || {
        let mask = |b: &Binding| modifier_mask(b.has("Ctrl"), b.has("Alt"), b.has("Shift"));
        let wanted = || {
            active_bindings(&app)
                .iter()
                .filter(|(b, _)| b.is_mouse())
                .filter_map(|(b, _)| Some((mouse_button(&b.code)?, mask(b))))
                .collect::<Vec<_>>()
        };
        let pressed = |button: u8, mods: u16| {
            let action = active_bindings(&app)
                .into_iter()
                .find(|(b, _)| b.is_mouse() && mouse_button(&b.code) == Some(button) && mask(b) == mods)
                .map(|(_, a)| a);
            if let Some(action) = action {
                debug::line(format!("[keys] mouse button {button} -> {action:?} (the click is kept from other apps)"));
                SWALLOW_UP.store(button as u32, Ordering::SeqCst);
                let app = app.clone();
                std::thread::spawn(move || run_action(&app, action));
            }
        };
        let released = |button: u8| {
            if SWALLOW_UP.load(Ordering::SeqCst) == button as u32 {
                SWALLOW_UP.store(0, Ordering::SeqCst);
            }
        };
        run_button_grabs(wanted, pressed, released);
    });
}

/// KDE mode: mouse buttons bound to shortcuts, watched in the input devices' state (when the user
/// may read them). Wayland lets no app take a click from another: the game gets it too.
#[cfg(target_os = "linux")]
fn poll_mouse_buttons(app: AppHandle) {
    let mut was_down: Vec<String> = Vec::new();
    loop {
        std::thread::sleep(Duration::from_millis(10));
        let mouse: Vec<(Binding, Action)> = active_bindings(&app).into_iter().filter(|(b, _)| b.is_mouse()).collect();
        let mut down_now = Vec::new();
        for (binding, action) in &mouse {
            if is_key_down(binding.vk as u16) && modifiers_match(binding) {
                down_now.push(binding.code.clone());
                if !was_down.contains(&binding.code) {
                    debug::line(format!("[keys] mouse button {} -> {action:?}", binding.code));
                    SWALLOW_UP.store(binding.vk, Ordering::SeqCst);
                    let (app, action) = (app.clone(), *action);
                    std::thread::spawn(move || run_action(&app, action));
                }
            }
        }
        if down_now.is_empty() {
            SWALLOW_UP.store(0, Ordering::SeqCst);
        }
        was_down = down_now;
    }
}
