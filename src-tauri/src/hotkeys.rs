//! Configurable shortcuts: keyboard keys (RegisterHotKey, via the global-shortcut
//! plugin) and mouse buttons (low-level mouse hook). The crafting shortcuts are only
//! active while the game (or the overlay) is in front, and keep their key from other apps
//! then: one press makes one action in the game (the item copy), never two.
//! "Open the LazyPoe2 window" acts nowhere in the game, so its key is only watched, never
//! reserved: it still reaches the game and other apps (Exiled Exchange's F5, a browser…).

use std::sync::atomic::{AtomicBool, AtomicU32, Ordering};
use std::sync::{Mutex, OnceLock};
use std::time::{Duration, Instant};

use tauri::{AppHandle, Emitter, Manager};
use tauri_plugin_global_shortcut::{GlobalShortcutExt, Shortcut};
use windows::Win32::Foundation::{LPARAM, LRESULT, WPARAM};
use windows::Win32::UI::Input::KeyboardAndMouse::{VK_CONTROL, VK_MENU, VK_SHIFT};
use windows::Win32::UI::WindowsAndMessaging::{
    CallNextHookEx, GetMessageW, KBDLLHOOKSTRUCT, LLKHF_INJECTED, LLMHF_INJECTED, MSG, MSLLHOOKSTRUCT, SetWindowsHookExW,
    WH_KEYBOARD_LL, WH_MOUSE_LL, WM_KEYDOWN, WM_KEYUP, WM_SYSKEYDOWN, WM_SYSKEYUP, WM_LBUTTONDOWN,
    WM_LBUTTONUP, WM_MBUTTONDOWN, WM_MBUTTONUP, WM_RBUTTONDOWN, WM_RBUTTONUP, WM_XBUTTONDOWN, WM_XBUTTONUP,
    WM_MOUSEHWHEEL, WM_MOUSEWHEEL,
};

use crate::{debug, overlay};
use crate::settings::{self, Binding, Settings};
use crate::win::{is_game_focused, is_key_down};

#[derive(Clone, Copy, Debug, PartialEq)]
pub enum Action {
    ModCheck,
    /// Mod check whose overlay stays open when the mouse moves away.
    ModCheckSticky,
    CloseOverlay,
    ShowWindow,
    Notepad,
    /// Mod check that opens Advanced Crafting in the overlay (a simulation: nothing is crafted).
    AdvancedCrafting,
    /// Mod check that opens Advanced Trading in the overlay, with or without an item.
    AdvancedTrading,
    /// Mod check that shows the price check in the overlay.
    TradeSearch,
    /// Mod check that opens the item's search on the trade site, in the browser.
    TradeSite,
    /// Chat command /hideout (opt-in: see chat_command.rs).
    Hideout,
    /// A chat command of the user's own, by its number: its text is read when it is sent.
    OwnCommand(u32),
    /// Reads the modifiers on screen (OCR); sends nothing to the game.
    ScreenRead,
    /// Mod check that opens the comparison with the user's saved gear.
    Compare,
}

/// Keyboard shortcuts currently registered, with their action.
#[derive(Default)]
pub struct Registered(Mutex<Vec<(Shortcut, Action)>>);

/// None: a mouse button, or a key the plugin doesn't know (the ! of an AZERTY keyboard, the < of
/// European ones…), handled by the keyboard hook.
fn to_shortcut(binding: &Binding) -> Option<Shortcut> {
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
    text.parse().ok()
}

/// Bindings that should be active right now, with their action.
fn active_bindings(app: &AppHandle) -> Vec<(Binding, Action)> {
    let game = is_game_focused();
    let in_game = game || overlay::is_focused(app);
    bindings_for(settings::current(app), game, in_game, in_game && overlay::is_visible(app))
}

/// The bindings active with the game in front (`game`), or the overlay too (`in_game`). The first one
/// of a key wins: LazyPoe2's own shortcuts, then the user's chat commands in their order.
fn bindings_for(current: Settings, game: bool, in_game: bool, overlay_shown: bool) -> Vec<(Binding, Action)> {
    let mut active = Vec::new();
    // The main keys, then the alternate ones: both do the same.
    for shortcuts in [current.shortcuts, current.alt_shortcuts] {
        if in_game {
            active.push((shortcuts.mod_check, Action::ModCheck));
            active.push((shortcuts.mod_check_sticky, Action::ModCheckSticky));
            active.push((shortcuts.trade_search, Action::TradeSearch));
            active.push((shortcuts.trade_site, Action::TradeSite));
            active.push((shortcuts.compare, Action::Compare));
            active.push((shortcuts.advanced_crafting, Action::AdvancedCrafting));
            active.push((shortcuts.advanced_trading, Action::AdvancedTrading));
            if current.screen_read {
                active.push((shortcuts.screen_read, Action::ScreenRead));
            }
        }
        // Chat commands: only when turned on, and only to the game itself (the chat is there).
        if current.chat_commands && game {
            active.push((shortcuts.hideout, Action::Hideout));
        }
        if overlay_shown {
            active.push((shortcuts.close_overlay, Action::CloseOverlay));
        }
        // Works anywhere, not only in the game. A key is watched by `watch_show_window_key`
        // (never reserved); a mouse button goes through the mouse hook.
        active.push((shortcuts.notepad, Action::Notepad));
        if shortcuts.show_window.is_set() && shortcuts.show_window.is_mouse() {
            active.push((shortcuts.show_window, Action::ShowWindow));
        }
    }
    if game {
        for command in current.custom_commands {
            if command.enabled && crate::chat_command::checked(&command.text).is_some() {
                active.push((command.key, Action::OwnCommand(command.id)));
                active.push((command.alt_key, Action::OwnCommand(command.id)));
            }
        }
    }
    active.retain(|(binding, action)| {
        let chat = matches!(action, Action::Hideout | Action::OwnCommand(_));
        binding.is_set() && !(chat && crate::chat_command::presses_itself(binding))
    });
    active
}

pub fn run_action(app: &AppHandle, action: Action) {
    match action {
        Action::ModCheck => crate::on_mod_check(app, false, crate::Trade::No),
        Action::ModCheckSticky => crate::on_mod_check(app, true, crate::Trade::No),
        Action::TradeSearch => crate::on_mod_check(app, true, crate::Trade::Panel),
        Action::TradeSite => crate::on_mod_check(app, false, crate::Trade::Site),
        Action::Compare => crate::on_mod_check(app, true, crate::Trade::Compare),
        Action::AdvancedCrafting => crate::on_mod_check(app, true, crate::Trade::Craft),
        Action::AdvancedTrading => crate::on_mod_check(app, true, crate::Trade::Advanced),
        Action::ScreenRead => crate::on_screen_read(app),
        Action::Hideout => {
            debug::line("[chat] /hideout pressed");
            std::thread::spawn(|| {
                if let Err(e) = crate::chat_command::send("/hideout") {
                    debug::line(format!("[chat] /hideout failed: {e}"));
                }
            });
        }
        Action::OwnCommand(id) => {
            // Its number only, here and in what follows: the text can hold a player's name.
            debug::line(format!("[chat] own command #{id} pressed"));
            let app = app.clone();
            std::thread::spawn(move || {
                let current = settings::current(&app);
                let Some(text) = crate::chat_command::own(&current.custom_commands, id) else {
                    debug::line(format!("[chat] own command #{id}: deleted, turned off or can't be sent, nothing sent"));
                    return;
                };
                if let Err(e) = crate::chat_command::send(text) {
                    debug::line(format!("[chat] own command #{id} failed: {e}"));
                }
            });
        }
        Action::CloseOverlay => overlay::hide(app, "its close shortcut"),
        Action::Notepad => {
            crate::tray::show_main_window(app);
            let _ = app.emit_to("main", "open-notepad", ());
        }
        Action::ShowWindow => crate::tray::show_main_window(app),
    }
}

/// Called by the global-shortcut plugin when a registered key is pressed.
pub fn on_shortcut(app: &AppHandle, shortcut: &Shortcut) {
    let action = app.state::<Registered>().0.lock().unwrap().iter().find(|(s, _)| s == shortcut).map(|(_, a)| *a);
    debug::line(format!("[keys] shortcut received: {shortcut} -> {action:?}"));
    if let Some(action) = action {
        run_action(app, action);
    }
}

/// Keeps the registered keyboard shortcuts in sync with focus and settings.
pub fn sync_keyboard_shortcuts(app: AppHandle) {
    let mut last_front = String::new();
    let mut attempts = Attempts::default();
    let mut outside_was_focused = false;
    let mut game_was_in_front = false;
    loop {
        overlay::dismiss_without_game(&app);
        let game = crate::win::find_game_window();
        crate::game_exit::tick(&app, game.is_some());
        let game_in_front = game.is_some_and(|g| g.0 as isize == crate::win::foreground());
        // For the first setup, which other windows don't close.
        if game_in_front && !game_was_in_front {
            let _ = app.emit_to("main", "game-in-front", ());
        }
        game_was_in_front = game_in_front;
        let outside_focused = !crate::win::foreground_is_ours();
        if outside_focused && !outside_was_focused {
            let _ = app.emit_to("main", "outside-focused", ());
        }
        outside_was_focused = outside_focused;
        if debug::on() {
            let front = front_window(&app);
            if front != last_front {
                debug::line(format!("[focus] in front: {front}"));
                last_front = front;
            }
        } else {
            last_front.clear();
        }
        let mut desired: Vec<(Shortcut, Action)> = Vec::new();
        for (binding, action) in active_bindings(&app) {
            if let Some(s) = to_shortcut(&binding)
                && !desired.iter().any(|(d, _)| *d == s)
            {
                desired.push((s, action));
            }
        }
        let state = app.state::<Registered>();
        if attempts.due(&desired, &state.0, Instant::now()) {
            let shortcuts = app.global_shortcut();
            reconcile(
                &state.0,
                &desired,
                |shortcut, action| {
                    let freed = shortcuts.unregister(shortcut).is_ok();
                    if freed {
                        debug::line(format!("[keys] freed {shortcut} ({action:?}): other apps get this key again"));
                    }
                    freed
                },
                |shortcut, action| match shortcuts.register(shortcut) {
                    Ok(()) => {
                        attempts.succeeded(shortcut);
                        debug::line(format!(
                            "[keys] reserved {shortcut} ({action:?}): other apps don't get this key while it is reserved ({})",
                            reserve_reason(&app, action)
                        ));
                        true
                    }
                    Err(e) => {
                        if attempts.first_failure(shortcut, e.to_string()) {
                            crate::log::line(format!("[hotkeys] cannot register {action:?}: {e}"));
                            debug::line(format!("[keys] CANNOT reserve {shortcut} ({action:?}): {e} (another app may hold this key)"));
                        }
                        false
                    }
                },
            );
        }
        std::thread::sleep(Duration::from_millis(100));
    }
}

// ---- Mouse buttons -------------------------------------------------------

static HOOK_APP: OnceLock<AppHandle> = OnceLock::new();
/// One pending physical release bit per captured mouse button.
static SWALLOW_UP: AtomicU32 = AtomicU32::new(0);

/// True while a mouse button bound to a shortcut is held. Windows doesn't see a swallowed
/// button as down, so the hook keeps track of it.
pub fn action_button_held() -> bool {
    SWALLOW_UP.load(Ordering::SeqCst) != 0
}

fn modifiers_match(binding: &Binding) -> bool {
    matches_modifiers(binding, is_key_down(VK_CONTROL), is_key_down(VK_MENU), is_key_down(VK_SHIFT))
}

unsafe extern "system" fn mouse_proc(code: i32, wparam: WPARAM, lparam: LPARAM) -> LRESULT {
    if code >= 0
        && let Some(app) = HOOK_APP.get()
    {
        // SAFETY: for WH_MOUSE_LL, lparam points to an MSLLHOOKSTRUCT.
        let info = unsafe { &*(lparam.0 as *const MSLLHOOKSTRUCT) };
        let msg = wparam.0 as u32;
        let x_button = || if (info.mouseData >> 16) & 0xFFFF == 1 { "MouseBack" } else { "MouseForward" };
        let button = match msg {
            WM_LBUTTONDOWN => Some("MouseLeft"),
            WM_RBUTTONDOWN => Some("MouseRight"),
            WM_MBUTTONDOWN => Some("MouseMiddle"),
            WM_XBUTTONDOWN => Some(x_button()),
            _ => None,
        };
        let injected = info.flags & LLMHF_INJECTED != 0;
        // On a button among the price labels: for it alone, not for the game nor a shortcut.
        if !injected && msg == WM_LBUTTONDOWN && crate::labels::press(app, info.pt.x, info.pt.y) {
            SWALLOW_UP.fetch_or(mouse_bit("MouseLeft"), Ordering::SeqCst);
            return LRESULT(1);
        }
        if !injected && (button.is_some() || matches!(msg, WM_MOUSEWHEEL | WM_MOUSEHWHEEL)) {
            crate::alt_marks::cancel(crate::alt_marks::End::Mouse);
        }
        if !injected && matches!(msg, WM_MOUSEWHEEL | WM_MOUSEHWHEEL) {
            crate::labels::note_input();
        }
        if !injected {
            if let Some(button) = button {
                let action = active_bindings(app)
                    .into_iter()
                    .find(|(b, _)| b.code == button && modifiers_match(b))
                    .map(|(_, a)| a);
                if action != Some(Action::ScreenRead) {
                    crate::labels::note_input();
                }
                if let Some(action) = action {
                    debug::line(format!("[keys] mouse button {button} -> {action:?} (the click is kept from other apps)"));
                    SWALLOW_UP.fetch_or(mouse_bit(button), Ordering::SeqCst);
                    let app = app.clone();
                    std::thread::spawn(move || run_action(&app, action));
                    return LRESULT(1);
                }
            } else {
                let button = match msg {
                    WM_LBUTTONUP => "MouseLeft", WM_RBUTTONUP => "MouseRight",
                    WM_MBUTTONUP => "MouseMiddle", WM_XBUTTONUP => x_button(), _ => "",
                };
                let bit = mouse_bit(button);
                if SWALLOW_UP.fetch_and(!bit, Ordering::SeqCst) & bit != 0 {
                    return LRESULT(1);
                }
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
    let mut refreshed = Instant::now() - Duration::from_secs(1);
    let mut was_down = false;
    loop {
        std::thread::sleep(Duration::from_millis(20));
        // The settings are read twice a second, not at each poll.
        if refreshed.elapsed() >= Duration::from_millis(500) {
            bindings = settings::read(&app, |s| [s.shortcuts.show_window.clone(), s.alt_shortcuts.show_window.clone()])
                .into_iter()
                .filter(|b| b.is_set() && !b.is_mouse())
                .collect();
            refreshed = Instant::now();
        }
        // Down: one of the keys (main or alternate) with its modifiers.
        let pressed = bindings.iter().find(|b| {
            is_key_down(windows::Win32::UI::Input::KeyboardAndMouse::VIRTUAL_KEY(b.vk as u16)) && modifiers_match(b)
        });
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
        Action::Notepad => "the notepad shortcut is configured",
        Action::ShowWindow => "a mouse button, always",
        Action::CloseOverlay => "the overlay is shown and the game is in front",
        Action::Hideout => "chat commands are turned on and the game is in front",
        Action::OwnCommand(_) => "a chat command of the user's own is turned on and the game is in front",
        _ if overlay::is_focused(app) => "the overlay is in front",
        _ => "the game is in front",
    }
}

/// Which kind of window is in front: never its title (it could be anything personal).
fn front_window(app: &AppHandle) -> String {
    let fg = crate::win::foreground();
    if crate::win::find_game_window().is_some_and(|g| g.0 as isize == fg) {
        let size = crate::win::game_client_rect().map(|r| format!(", client area {}x{}", r.width, r.height)).unwrap_or_default();
        return format!("the game{size}");
    }
    if overlay::is_focused(app) {
        return "the LazyPoe2 overlay".into();
    }
    if let Some(main) = app.get_webview_window("main")
        && main.hwnd().is_ok_and(|h| h.0 as isize == fg)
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
static RELEASED_BY_COPY: [AtomicBool; 256] = [const { AtomicBool::new(false) }; 256];
static KEYBOARD_HOOK: AtomicBool = AtomicBool::new(false);
/// Shortcut keys still held after their action: their key repeats are kept from the game until
/// they're released (Ctrl let go first, the repeats of D would move the character).
static SWALLOW_REPEATS: [AtomicBool; 256] = [const { AtomicBool::new(false) }; 256];

const LEFT_ALT: u32 = 0xA4;

/// Ctrl, Alt, Shift: the keyboard says which side (0xA0–0xA5), the bindings say neither.
fn either_side(vk: u32) -> u32 {
    match vk {
        0xA0 | 0xA1 => 0x10,
        0xA2 | 0xA3 => 0x11,
        0xA4 | 0xA5 => 0x12,
        _ => vk,
    }
}

/// A key the player pressed that may close or change the page under the price labels: any but Ctrl,
/// Alt, Shift and Windows, the repeats of a shortcut key still held, and the screen read's own key.
fn touches_page(vk: u32, held_shortcut: bool, screen_read: bool) -> bool {
    !matches!(either_side(vk), 0x10..=0x12 | 0x5B | 0x5C) && !held_shortcut && !screen_read
}

/// Whether this key, pressed while Alt is held, takes away the colours on the game's tooltip and ends its
/// read. Print Screen doesn't: it takes a picture of them. Unless it is a shortcut of the user's here.
fn ends_colours(vk: u32, shortcut: bool) -> bool {
    const PRINT_SCREEN: u32 = 0x2C;
    vk != PRINT_SCREEN || shortcut
}

unsafe extern "system" fn keyboard_proc(code: i32, wparam: WPARAM, lparam: LPARAM) -> LRESULT {
    if code >= 0 && matches!(wparam.0 as u32, WM_KEYDOWN | WM_SYSKEYDOWN) {
        // SAFETY: for WH_KEYBOARD_LL, lparam points to a KBDLLHOOKSTRUCT.
        let info = unsafe { &*(lparam.0 as *const KBDLLHOOKSTRUCT) };
        if info.flags.0 & LLKHF_INJECTED.0 == 0 {
            // Watched only: the event goes on to the game and Windows as it is.
            match (info.vkCode, HOOK_APP.get()) {
                (LEFT_ALT, Some(app)) => crate::alt_marks::alt_down(app),
                (vk, _) => {
                    if ends_colours(vk, false) {
                        crate::alt_marks::cancel(crate::alt_marks::End::Key);
                    }
                }
            }
            let slot = &SWALLOW_REPEATS[(info.vkCode & 0xFF) as usize];
            if let Some(app) = HOOK_APP.get() {
                let pressed: Vec<_> = active_bindings(app)
                    .into_iter()
                    .filter(|(binding, _)| binding.vk == info.vkCode && !binding.is_mouse() && modifiers_match(binding))
                    .map(|(binding, action)| (to_shortcut(&binding), action))
                    .collect();
                if info.vkCode != LEFT_ALT && ends_colours(info.vkCode, !pressed.is_empty()) {
                    crate::alt_marks::cancel(crate::alt_marks::End::Key);
                }
                if touches_page(info.vkCode, slot.load(Ordering::SeqCst), pressed.iter().any(|(_, action)| *action == Action::ScreenRead)) {
                    crate::labels::note_input();
                }
                let matched = pressed.iter().any(|(shortcut, _)| {
                    shortcut.is_some_and(|shortcut| app.state::<Registered>().0.lock().unwrap().iter().any(|(s, _)| *s == shortcut))
                });
                // A key the plugin can't register: acts from here and is kept from the game, as a mouse button.
                let hooked = pressed.iter().find(|(shortcut, _)| shortcut.is_none()).map(|(_, action)| *action);
                if let Some(action) = hooked.filter(|_| !matched && arm_press(slot, true)) {
                    debug::line(format!("[keys] key {:#x} -> {action:?} (kept from other apps)", info.vkCode));
                    let app = app.clone();
                    std::thread::spawn(move || run_action(&app, action));
                    return LRESULT(1);
                }
                // The first down still reaches RegisterHotKey. Only subsequent physical
                // downs are swallowed, independently of modifier release and copy timing.
                if arm_press(slot, matched) {
                    return unsafe { CallNextHookEx(None, code, wparam, lparam) };
                }
            }
        }
        if info.flags.0 & LLKHF_INJECTED.0 == 0 && SWALLOW_REPEATS[(info.vkCode & 0xFF) as usize].load(Ordering::SeqCst) {
            // A repeat of a shortcut key still held: kept from the game (nothing is sent).
            return LRESULT(1);
        }
    }
    if code >= 0 && matches!(wparam.0 as u32, WM_KEYUP | WM_SYSKEYUP) {
        // SAFETY: for WH_KEYBOARD_LL, lparam points to a KBDLLHOOKSTRUCT.
        let info = unsafe { &*(lparam.0 as *const KBDLLHOOKSTRUCT) };
        if info.flags.0 & LLKHF_INJECTED.0 == 0 {
            if info.vkCode == LEFT_ALT {
                crate::alt_marks::alt_up();
            }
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

/// The item copy released this key while the user held it.
pub fn released_by_copy(vk: u16) {
    if KEYBOARD_HOOK.load(Ordering::SeqCst) {
        RELEASED_BY_COPY[(vk & 0xFF) as usize].store(true, Ordering::SeqCst);
    }
}

/// Whether the user holds this key down (Ctrl, Alt, Shift: either side), released by the copy or not.
pub fn key_held(vk: u16) -> bool {
    is_key_down(windows::Win32::UI::Input::KeyboardAndMouse::VIRTUAL_KEY(vk))
        || RELEASED_BY_COPY[(vk & 0xFF) as usize].load(Ordering::SeqCst)
}

/// Installs the low-level mouse and keyboard hooks on their own thread (they need a message loop).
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

fn mouse_bit(button: &str) -> u32 {
    match button {
        "MouseLeft" => 1, "MouseRight" => 2, "MouseMiddle" => 4,
        "MouseBack" => 8, "MouseForward" => 16, _ => 0,
    }
}

/// Arming happens only in the physical down hook, never in a delayed action worker.
fn arm_press(slot: &AtomicBool, matched: bool) -> bool {
    matched && !slot.swap(true, Ordering::SeqCst)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn physical_press_owns_repeats_until_release() {
        for vk in [0x44, 0x56, 0x70] {
            let keys: [AtomicBool; 256] = [const { AtomicBool::new(false) }; 256];
            let key = &keys[vk];
            assert!(arm_press(key, true)); // Ctrl/Alt/Shift + configured key
            assert!(!arm_press(key, false)); // modifier released first
            assert!(key.load(Ordering::SeqCst)); // repeat remains swallowed
            key.store(false, Ordering::SeqCst); // physical up, even after focus changes
            assert!(!arm_press(key, false)); // ordinary next press must pass
            assert!(!key.load(Ordering::SeqCst));
            assert!(arm_press(key, true)); // rapid second shortcut press
            assert!(!arm_press(key, true)); // held repeat never starts another action
        }
    }

    #[test]
    fn independent_primary_and_alternate_keys() {
        let primary = AtomicBool::new(false);
        let alternate = AtomicBool::new(false);
        assert!(arm_press(&primary, true));
        assert!(arm_press(&alternate, true));
        primary.store(false, Ordering::SeqCst);
        assert!(alternate.load(Ordering::SeqCst));
        assert!(!arm_press(&primary, false));
    }

    #[test]
    fn mouse_releases_are_independent_including_x_buttons() {
        let pending = AtomicU32::new(0);
        for button in ["MouseLeft", "MouseRight", "MouseMiddle", "MouseBack", "MouseForward"] {
            pending.fetch_or(mouse_bit(button), Ordering::SeqCst);
        }
        for button in ["MouseForward", "MouseLeft", "MouseBack", "MouseMiddle", "MouseRight"] {
            let bit = mouse_bit(button);
            assert_ne!(pending.fetch_and(!bit, Ordering::SeqCst) & bit, 0);
            assert_eq!(pending.fetch_and(!bit, Ordering::SeqCst) & bit, 0);
        }
        assert_eq!(pending.load(Ordering::SeqCst), 0);
        assert_eq!(mouse_bit("ordinary"), 0);
    }
}

/// How long before Windows is asked again for a key it refused (another app holds it).
const RETRY: Duration = Duration::from_secs(5);

/// When the reservations were last tried, and the refusals already written to the log.
struct Attempts<K, A> {
    last: Option<(Instant, Vec<(K, A)>)>,
    failures: Vec<(K, String)>,
}

impl<K, A> Default for Attempts<K, A> {
    fn default() -> Self {
        Self { last: None, failures: Vec::new() }
    }
}

impl<K: Copy + PartialEq, A: Copy + PartialEq> Attempts<K, A> {
    /// True when the wanted shortcuts changed, or when some are still refused and it's time to try again.
    fn due(&mut self, desired: &[(K, A)], registered: &Mutex<Vec<(K, A)>>, now: Instant) -> bool {
        let due = match &self.last {
            Some((_, wanted)) if wanted != desired => true,
            Some((at, _)) if now.duration_since(*at) < RETRY => false,
            _ => {
                let registered = registered.lock().unwrap();
                registered.len() != desired.len() || desired.iter().any(|d| !registered.contains(d))
            }
        };
        if due {
            self.last = Some((now, desired.to_vec()));
        }
        due
    }

    /// True the first time this key is refused for this reason (until it works again).
    fn first_failure(&mut self, key: K, error: String) -> bool {
        if self.failures.iter().any(|(k, e)| *k == key && *e == error) {
            return false;
        }
        self.failures.retain(|(k, _)| *k != key);
        self.failures.push((key, error));
        true
    }

    fn succeeded(&mut self, key: K) {
        self.failures.retain(|(k, _)| *k != key);
    }
}

/// Keep unchanged reservations and retain only successful registrations. The lock is never held
/// during a registration (it waits for the main thread, and the keyboard hook needs the lock).
/// Only the sync thread changes the list. A key is listed before it is asked for, so the hook
/// catches its repeats from the very first press; it is taken off the list if refused.
fn reconcile<K: Copy + PartialEq, A: Copy>(
    registered: &Mutex<Vec<(K, A)>>, desired: &[(K, A)],
    mut unregister: impl FnMut(K, A) -> bool, mut register: impl FnMut(K, A) -> bool,
) {
    let before = registered.lock().unwrap().clone();
    for (key, action) in before {
        if !desired.iter().any(|(k, _)| *k == key) && unregister(key, action) {
            registered.lock().unwrap().retain(|(k, _)| *k != key);
        }
    }
    for &(key, action) in desired {
        {
            let mut list = registered.lock().unwrap();
            if let Some((_, old_action)) = list.iter_mut().find(|(k, _)| *k == key) {
                *old_action = action;
                continue;
            }
            list.push((key, action));
        }
        if !register(key, action) {
            registered.lock().unwrap().retain(|(k, _)| *k != key);
        }
    }
}

#[cfg(test)]
mod registration_tests {
    use super::*;

    #[test]
    fn changing_alternative_keeps_primary_reserved_and_retries_failures() {
        let registered = Mutex::new(vec![(1, 10), (2, 20)]);
        let mut freed = Vec::new();
        let mut added = Vec::new();
        reconcile(&registered, &[(1, 11), (3, 30)],
            |key, _| { freed.push(key); true },
            |key, _| {
                // Not locked meanwhile, and already known to the keyboard hook.
                assert!(registered.try_lock().unwrap().contains(&(3, 30)));
                added.push(key);
                false
            });
        assert_eq!(freed, vec![2]); // primary must never have a capture gap
        assert_eq!(added, vec![3]);
        assert_eq!(*registered.lock().unwrap(), vec![(1, 11)]); // failed registration is not active
        reconcile(&registered, &[(1, 11), (3, 30)], |_, _| panic!("unchanged key freed"), |_, _| true);
        assert_eq!(*registered.lock().unwrap(), vec![(1, 11), (3, 30)]);
        reconcile(&registered, &[], |_, _| true, |_, _| panic!("registered outside focus"));
        assert!(registered.lock().unwrap().is_empty());
    }

    #[test]
    fn a_refused_key_is_retried_slowly_and_logged_once() {
        let registered = Mutex::new(Vec::new());
        let mut attempts = Attempts::default();
        let start = Instant::now();
        let (mut tries, mut logged) = (0, 0);
        // One minute of the sync loop (every 100 ms) with a key another app holds.
        for tick in 0..600 {
            if attempts.due(&[(1, 10)], &registered, start + Duration::from_millis(100 * tick)) {
                reconcile(&registered, &[(1, 10)], |_, _| true, |key, _| {
                    tries += 1;
                    logged += usize::from(attempts.first_failure(key, "held".into()));
                    false
                });
            }
        }
        assert_eq!((tries, logged), (12, 1));
        // Another reason is logged; after a success, the same one is too.
        assert!(attempts.first_failure(1, "other".into()));
        attempts.succeeded(1);
        assert!(attempts.first_failure(1, "other".into()));
        // A change in the wanted shortcuts doesn't wait, nor does it repeat once all are reserved.
        let now = start + Duration::from_secs(60);
        assert!(attempts.due(&[(2, 20)], &registered, now));
        registered.lock().unwrap().push((2, 20));
        assert!(!attempts.due(&[(2, 20)], &registered, now + RETRY * 2));
    }
}

fn matches_modifiers(binding: &Binding, ctrl: bool, alt: bool, shift: bool) -> bool {
    binding.has("Ctrl") == ctrl && binding.has("Alt") == alt && binding.has("Shift") == shift
}

#[cfg(test)]
mod own_command_tests {
    use super::*;
    use crate::settings::ChatCommand;

    fn key(code: &str, vk: u32) -> Binding {
        Binding { code: code.into(), vk, modifiers: Vec::new(), label: code.into() }
    }
    fn command(id: u32, text: &str, key: Binding, alt_key: Binding) -> ChatCommand {
        ChatCommand { id, text: text.into(), enabled: true, key, alt_key }
    }
    /// The commands' bindings, the game in front.
    fn own(custom_commands: Vec<ChatCommand>) -> Vec<(String, u32)> {
        let all = bindings_for(Settings { custom_commands, ..Default::default() }, true, true, false);
        all.into_iter().filter_map(|(b, a)| if let Action::OwnCommand(id) = a { Some((b.code, id)) } else { None }).collect()
    }

    #[test]
    fn main_alternate_mouse_and_layout_keys_all_act() {
        // The ! of an AZERTY keyboard goes through the keyboard hook, a button through the mouse one.
        let list = vec![command(1, "/kills", key("F7", 0x76), key("MouseBack", 5)), command(2, "thanks", key("Oem8", 0xDF), Binding::none())];
        assert_eq!(own(list), [("F7".to_string(), 1), ("MouseBack".to_string(), 1), ("Oem8".to_string(), 2)]);
        assert!(to_shortcut(&key("F7", 0x76)).is_some() && to_shortcut(&key("Oem8", 0xDF)).is_none());
    }

    #[test]
    fn off_incomplete_or_refused_commands_leave_their_key_to_the_game() {
        let mut off = command(1, "/kills", key("F7", 0x76), Binding::none());
        off.enabled = false;
        let list = vec![off, command(2, "/ kills", key("F8", 0x77), Binding::none()), command(3, "/a\n/b", key("F9", 0x78), Binding::none()),
            command(4, "", key("F10", 0x79), Binding::none()), command(5, "/exit", Binding::none(), Binding::none()), command(6, "/exit", key("Enter", 0x0D), Binding::none())];
        assert!(own(list).is_empty());
    }

    #[test]
    fn only_with_the_game_itself_in_front() {
        let settings = Settings { custom_commands: vec![command(1, "/kills", key("F7", 0x76), Binding::none())], ..Default::default() };
        for (game, in_game) in [(false, false), (false, true)] {
            assert!(bindings_for(settings.clone(), game, in_game, in_game).iter().all(|(_, a)| !matches!(a, Action::OwnCommand(_))));
        }
    }

    /// One key, one action: LazyPoe2's own shortcut, else the first command.
    #[test]
    fn a_key_used_twice_does_one_thing() {
        let f5 = || key("F5", 0x74);
        let custom_commands = vec![command(1, "/kills", f5(), key("F7", 0x76)), command(2, "/exit", key("F7", 0x76), Binding::none())];
        let first = |settings: Settings, code: &str| bindings_for(settings, true, true, false).into_iter().find(|(b, _)| b.code == code).map(|(_, a)| a);
        let on = Settings { chat_commands: true, custom_commands, ..Default::default() };
        assert_eq!(first(on.clone(), "F5"), Some(Action::Hideout));
        assert_eq!(first(on.clone(), "F7"), Some(Action::OwnCommand(1)));
        assert_eq!(first(Settings { chat_commands: false, ..on }, "F5"), Some(Action::OwnCommand(1)));
    }

    #[test]
    fn a_held_key_sends_once() {
        let slot = AtomicBool::new(false);
        let matched = own(vec![command(1, "/kills", key("Oem8", 0xDF), Binding::none())]).len() == 1;
        let presses = (0..50).filter(|_| arm_press(&slot, matched)).count();
        assert_eq!(presses, 1);
    }
}

#[cfg(test)]
mod sequence_tests {
    use super::*;
    #[test]
    fn configured_combinations_and_ordinary_input() {
        for (code, vk) in [("KeyD", 0x44), ("KeyV", 0x56), ("F7", 0x76)] {
            for modifiers in [vec!["Ctrl"], vec!["Alt"], vec!["Ctrl", "Shift"], vec!["Alt", "Shift"], vec![]] {
                let binding = Binding { code: code.into(), vk, modifiers: modifiers.iter().map(|m| (*m).into()).collect(), label: String::new() };
                assert!(to_shortcut(&binding).is_some());
                let (ctrl, alt, shift) = (binding.has("Ctrl"), binding.has("Alt"), binding.has("Shift"));
                let key = AtomicBool::new(false);
                assert!(arm_press(&key, matches_modifiers(&binding, ctrl, alt, shift)));
                assert!(!arm_press(&key, matches_modifiers(&binding, false, false, false)));
                assert!(key.load(Ordering::SeqCst));
                key.store(false, Ordering::SeqCst);
                // Outside active focus / for an unrelated key, no match may arm capture.
                assert!(!arm_press(&key, false));
                assert!(!key.load(Ordering::SeqCst));
                assert!(!matches_modifiers(&binding, !ctrl, alt, shift));
                assert!(!matches_modifiers(&binding, ctrl, !alt, shift));
            }
        }
    }
    #[test]
    fn only_the_players_other_keys_touch_the_page() {
        // Escape, Tab, I, F5, a digit, Caps Lock.
        for vk in [0x1B, 0x09, 0x49, 0x74, 0x31, 0x14] {
            assert!(touches_page(vk, false, false));
        }
        // Ctrl, Alt and Shift (either side), Windows.
        for vk in (0x10..=0x12).chain(0xA0..=0xA5).chain([0x5B, 0x5C]) {
            assert!(!touches_page(vk, false, false));
        }
        assert!(!touches_page(0x42, false, true)); // the screen read's own press…
        assert!(!touches_page(0x42, true, false)); // …and its repeats, Alt released first
    }
    /// The user takes a picture of the colours, Alt still held.
    #[test]
    fn print_screen_alone_leaves_the_colours_on_the_tooltip() {
        assert!(!ends_colours(0x2C, false));
        assert!(ends_colours(0x2C, true)); // a shortcut of LazyPoe2
        // Escape, Tab, V, F5, Shift, Ctrl, Insert, a Windows key.
        for vk in [0x1B, 0x09, 0x56, 0x74, 0xA0, 0xA2, 0x2D, 0x5B] {
            assert!(ends_colours(vk, false));
        }
    }
    /// The key reserved is the key typed (`vk`), which the hook and the held-key checks compare.
    #[test]
    fn the_reserved_key_is_the_one_typed() {
        use tauri_plugin_global_shortcut::Code;
        let binding = |code: &str, vk| Binding { code: code.into(), vk, modifiers: vec!["Alt".into()], label: String::new() };
        assert_eq!(to_shortcut(&binding("KeyA", 0x41)).unwrap().key, Code::KeyA);
        assert_eq!(to_shortcut(&binding("Semicolon", 0xBA)).unwrap().key, Code::Semicolon);
        // Unknown to the plugin: left to the keyboard hook.
        assert!(to_shortcut(&binding("Oem8", 0xDF)).is_none());
        assert!(to_shortcut(&binding("IntlBackslash", 0xE2)).is_none());
    }
    #[test]
    fn delayed_worker_cannot_rearm_a_released_key() {
        let key = AtomicBool::new(false);
        assert!(arm_press(&key, true));
        key.store(false, Ordering::SeqCst); // very fast release before worker starts
        // Copy no longer writes the capture flag. Its late execution cannot swallow
        // the next ordinary press, unlike the former unconditional worker store.
        assert!(!arm_press(&key, false));
        assert!(!key.load(Ordering::SeqCst));
        assert!(arm_press(&key, true)); // next physical shortcut, without a time debounce
    }
}
