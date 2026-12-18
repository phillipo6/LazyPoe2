//! Linux side of the helpers `win.rs` gives on Windows: the game window, the window in front,
//! the cursor, keys held, our windows' placement and the keys sent for the item copy. One of
//! three backends, chosen when the app starts (`prepare`):
//!
//! - **Hyprland** (hyprland.rs): everything through Hyprland's own IPC socket (Lua in the
//!   compositor): windows, cursor, keys held, key bindings, keys sent to the game window.
//! - **KDE** (kde.rs): KDE Plasma on Wayland, for a game run as a native Wayland client (Proton
//!   with PROTON_ENABLE_WAYLAND=1, for HDR and the real resolution) or an XWayland one. A KWin
//!   script tells where the game is and what's in front, KWin holds the shortcuts while the game
//!   is in front, a virtual keyboard (uinput) presses the item copy, Klipper tells when the
//!   clipboard changed, Spectacle takes the screen-read captures.
//! - **X11** (x11.rs): any other desktop, the game an X11 client (Proton's default; an XWayland
//!   window on a Wayland desktop). LazyPoe2's windows go to the same X server, and everything goes
//!   through X11: window lookup, focus, key state, XTest for the item copy, XFixes for clipboard
//!   changes, key and button grabs.
//!
//! On Hyprland and KDE, the overlays are layer-shell surfaces (layer.rs): above a fullscreen game,
//! and clicked without taking its keyboard. Positions are the compositor's logical pixels there,
//! the X server's pixels in X11 mode.
//!
//! LAZYPOE2_BACKEND=hyprland, kde or x11 forces a backend.

pub mod evdev;
pub mod hypr;
pub mod hyprland;
pub mod kde;
pub mod keys;
pub mod layer;
pub mod ocr;
pub mod screenshot;
pub mod uinput;
pub mod x11;

use std::sync::{Mutex, OnceLock};

use tauri::{AppHandle, Manager, PhysicalPosition, PhysicalSize, WebviewWindow};

/// Virtual-key codes the shared code asks about (the settings keep Windows' codes).
pub mod vk {
    pub const LBUTTON: u16 = 0x01;
    pub const RBUTTON: u16 = 0x02;
    pub const SHIFT: u16 = 0x10;
    pub const CONTROL: u16 = 0x11;
    pub const MENU: u16 = 0x12;
    pub const RETURN: u16 = 0x0D;
    pub const C: u16 = 0x43;
    pub const V: u16 = 0x56;
}

/// A screen rectangle (the backend's pixels: see the module's notes).
#[derive(Clone, Copy, Debug)]
pub struct Rect {
    pub left: i32,
    pub top: i32,
    pub width: i32,
    pub height: i32,
}

/// A rectangle by its edges (right and bottom excluded), like Win32's RECT.
#[derive(Clone, Copy, Debug, Default, PartialEq)]
#[allow(clippy::upper_case_acronyms)]
pub struct RECT {
    pub left: i32,
    pub top: i32,
    pub right: i32,
    pub bottom: i32,
}

#[derive(Clone, Copy, Debug, PartialEq)]
pub enum Backend {
    Hyprland,
    Kde,
    X11,
}

static BACKEND: OnceLock<Backend> = OnceLock::new();

pub fn backend() -> Backend {
    *BACKEND.get().unwrap_or(&Backend::X11)
}

/// Chooses the backend and sets GTK up for it. At the very start of `run`, before GTK starts.
pub fn prepare() {
    let forced = std::env::var("LAZYPOE2_BACKEND").unwrap_or_default().to_lowercase();
    let wayland = std::env::var_os("WAYLAND_DISPLAY").is_some();
    let desktop = std::env::var("XDG_CURRENT_DESKTOP").unwrap_or_default().to_uppercase();
    let backend = match forced.as_str() {
        "x11" => Backend::X11,
        "kde" => Backend::Kde,
        "hyprland" => Backend::Hyprland,
        _ if std::env::var_os("HYPRLAND_INSTANCE_SIGNATURE").is_some() => Backend::Hyprland,
        _ if wayland && desktop.contains("KDE") && layer::installed() => Backend::Kde,
        _ => Backend::X11,
    };
    let _ = BACKEND.set(backend);
    let set = |key: &str, value: &str| {
        // SAFETY: at the very start of the program, before other threads run.
        unsafe { std::env::set_var(key, value) };
    };
    match backend {
        // On the game's X server, the overlay can be placed, kept above and shown without the focus.
        Backend::X11 => set("GDK_BACKEND", "x11"),
        // Layer-shell surfaces are a Wayland thing.
        Backend::Kde => set("GDK_BACKEND", "wayland"),
        Backend::Hyprland => {}
    }
    if backend == Backend::Kde {
        kde::block_quit_signals();
    }
}

/// Starts what the backend needs once the app runs.
pub fn start(app: AppHandle) {
    crate::log::line(format!("[linux] {:?} backend", backend()));
    if backend() != Backend::X11 {
        if layer::available() {
            for label in [crate::overlay::OVERLAY_LABEL, crate::labels::LABELS] {
                if let Some(window) = app.get_webview_window(label) {
                    prepare_overlay_window(&window);
                }
            }
        } else {
            crate::log::line(
                "[overlay] gtk-layer-shell not found: the overlay is a normal window, and clicking it can take \
                 the focus from a fullscreen game (install gtk-layer-shell)",
            );
        }
    }
    match backend() {
        Backend::Hyprland => {
            x11::start_clipboard_watch();
            hyprland::start(app);
        }
        Backend::Kde => {
            kde::start(&app);
            uinput::init();
            evdev::init();
            kde::wait_for_quit_signal(app);
        }
        Backend::X11 => x11::start_clipboard_watch(),
    }
}

/// Quitting: what the backend set up outside the app (Hyprland bindings, KWin scripts and
/// shortcuts) goes with it.
pub fn on_exit() {
    match backend() {
        Backend::Hyprland => hyprland::on_exit(),
        Backend::Kde => kde::stop(),
        Backend::X11 => {}
    }
}

/// One line for the diagnostic info: the backend and what it found.
pub fn describe() -> String {
    match backend() {
        Backend::Hyprland => format!(
            "Hyprland backend ({}, layer-shell {})",
            hypr::lua("return tostring(hl.version())").map(|v| format!("Hyprland {v}")).unwrap_or_else(|e| e),
            if layer::available() { "found" } else { "NOT found" },
        ),
        Backend::Kde => format!(
            "KDE Wayland backend (KWin script {}, virtual keyboard {}, key state {}, Klipper {})",
            if kde::connected() { "running" } else { "NOT running" },
            if uinput::ready() { "ready" } else { "MISSING (no access to /dev/uinput?)" },
            if evdev::available() { "readable" } else { "not readable (not in the input group)" },
            if kde::clipboard_watched() { "found" } else { "not found" },
        ),
        Backend::X11 => "X11 backend (game through X11/XWayland)".into(),
    }
}

// ---- The game, the cursor, keys ---------------------------------------------

/// The game's window, as an integer (Hyprland: its address; X11: its window; KDE: its process).
pub fn find_game_window() -> Option<isize> {
    match backend() {
        Backend::Hyprland => hyprland::find_game_window(),
        Backend::Kde => kde::find_game_window(),
        Backend::X11 => x11::find_game_window(),
    }
}

/// True when the game window is in front.
pub fn is_game_focused() -> bool {
    match backend() {
        Backend::Hyprland => hyprland::is_game_focused(),
        Backend::Kde => kde::is_game_focused(),
        Backend::X11 => x11::is_game_focused(),
    }
}

/// The game window's area on screen.
pub fn game_client_rect() -> Option<Rect> {
    match backend() {
        Backend::Hyprland => hyprland::game_client_rect(),
        Backend::Kde => kde::game_client_rect(),
        Backend::X11 => x11::game_client_rect(),
    }
}

pub fn cursor_pos() -> (i32, i32) {
    match backend() {
        Backend::Hyprland => hyprland::cursor_pos(),
        Backend::Kde => kde::cursor_pos(),
        Backend::X11 => x11::cursor_pos(),
    }
}

/// Bounds of the screen the point is on.
pub fn monitor_rect(x: i32, y: i32) -> RECT {
    match backend() {
        Backend::Hyprland => hyprland::monitor_rect(x, y),
        Backend::Kde => kde::monitor_rect(x, y),
        Backend::X11 => x11::monitor_rect(x, y),
    }
}

/// True while a key (Windows virtual-key code) or mouse button is held down. KDE: only when the
/// input devices are readable (the user in the `input` group), else always false.
pub fn is_key_down(vk: u16) -> bool {
    match backend() {
        Backend::Hyprland => hyprland::is_key_down(vk),
        Backend::Kde => evdev::is_down(vk),
        Backend::X11 => x11::is_key_down(vk),
    }
}

/// The game in front again.
pub fn focus_game() {
    match backend() {
        Backend::Hyprland => hyprland::focus_game(),
        Backend::Kde => kde::focus_game(),
        Backend::X11 => {
            if let Some(game) = x11::find_game_window() {
                x11::focus_window(game);
            }
        }
    }
}

// ---- Keys sent to the game -------------------------------------------------

/// A number that goes up whenever anything is copied (the clipboard itself isn't read); None
/// when it can't be known (the item copy then waits a fixed time).
pub fn clipboard_sequence() -> Option<u64> {
    match backend() {
        // The game runs under XWayland on Hyprland: XFixes sees its copies.
        Backend::Hyprland | Backend::X11 => x11::clipboard_sequence(),
        Backend::Kde => kde::clipboard_sequence(),
    }
}

/// Whether every copy moves `clipboard_sequence`. Klipper leaves out a copy of the same text as
/// before: then, when it didn't move, the clipboard is still read (once).
pub fn sequence_reliable() -> bool {
    backend() != Backend::Kde
}

/// Sends key presses (virtual-key code, true for a key release), in order, to the game (Hyprland)
/// or the window in front. Returns how many were sent.
pub fn send_keys(events: &[(u16, bool)]) -> usize {
    match backend() {
        Backend::Hyprland => hyprland::send_keys(events),
        Backend::Kde => uinput::send(events),
        Backend::X11 => x11::send_keys(events),
    }
}

// ---- Our own windows ------------------------------------------------------

/// A stand-in handle for one of our windows where the backend has none of its own.
fn label_handle(window: &WebviewWindow) -> isize {
    layer::handle(window.label())
}

/// True when this window of ours is in front: a layer overlay with the keyboard (a box to type
/// in), else the window with the focus.
pub fn is_window_focused(window: &WebviewWindow) -> bool {
    if layer::is_layer(window) {
        return keyboard_window().as_deref() == Some(window.label());
    }
    match backend() {
        Backend::Hyprland => hyprland::window_handle(window).is_some_and(|h| h == hyprland::foreground()),
        _ => window.is_focused().unwrap_or(false),
    }
}

/// Screen pixels per CSS pixel of our windows: 1 where positions are the compositor's logical
/// pixels (Hyprland, KDE), the window's scale on X11.
pub fn geometry_scale(window: &WebviewWindow) -> f64 {
    match backend() {
        Backend::X11 => window.scale_factor().unwrap_or(1.0),
        _ => 1.0,
    }
}

/// A window's place and size on screen.
pub fn window_bounds(window: &WebviewWindow) -> Option<Rect> {
    if layer::is_layer(window) {
        return layer::rect(window);
    }
    match backend() {
        Backend::Hyprland => hyprland::window_bounds(window),
        _ => {
            let pos = window.outer_position().ok()?;
            let size = window.outer_size().ok()?;
            Some(Rect { left: pos.x, top: pos.y, width: size.width as i32, height: size.height as i32 })
        }
    }
}

/// Our overlay windows become layer-shell surfaces (see layer.rs), on Hyprland and KDE when
/// gtk-layer-shell is installed: else they stay normal windows.
pub fn prepare_overlay_window(window: &WebviewWindow) {
    if backend() == Backend::X11 {
        return;
    }
    let click_through = window.label() == crate::labels::LABELS;
    if layer::make_layer(window, click_through) {
        crate::log::line(format!("[overlay] {} is a layer-shell surface", window.label()));
    }
}

/// X11: a window placed and shown above the game without taking the focus.
fn x11_show(window: &WebviewWindow, at: Option<(i32, i32, i32, i32)>) -> Result<(), String> {
    if let Some((x, y, width, height)) = at {
        window.set_size(PhysicalSize::new(width.max(1) as u32, height.max(1) as u32)).map_err(|e| e.to_string())?;
        window.set_position(PhysicalPosition::new(x, y)).map_err(|e| e.to_string())?;
    }
    let _ = window.set_focusable(false);
    let _ = window.set_always_on_top(true);
    window.show().map_err(|e| e.to_string())
}

/// Shows an overlay window over the game without taking the keyboard from it, at `at`
/// (x, y, width, height) when given, else where it is.
pub fn show_overlay_window(window: &WebviewWindow, at: Option<(i32, i32, i32, i32)>) -> Result<(), String> {
    if layer::is_layer(window) {
        return layer::show(window, at.map(|(left, top, width, height)| Rect { left, top, width, height }));
    }
    match backend() {
        Backend::Hyprland => hyprland::show_overlay_window(window, at),
        _ => x11_show(window, at),
    }
}

/// Shows a window over the game area that the mouse goes through (the price labels).
pub fn show_click_through(window: &WebviewWindow, area: Rect) -> Result<(), String> {
    let at = Some((area.left, area.top, area.width, area.height));
    if layer::is_layer(window) || backend() == Backend::Hyprland {
        // A layer made click-through (make_layer), or a Hyprland window rule (no_focus).
        return show_overlay_window(window, at);
    }
    x11_show(window, at)?;
    window.set_ignore_cursor_events(true).map_err(|e| e.to_string())
}

/// Moves one of our windows (its size kept).
pub fn move_window(window: &WebviewWindow, x: i32, y: i32) {
    if layer::is_layer(window) {
        layer::move_to(window, x, y);
        return;
    }
    match backend() {
        Backend::Hyprland => hyprland::move_window(window, x, y),
        _ => {
            let _ = window.set_position(PhysicalPosition::new(x, y));
        }
    }
}

pub fn hide_window(window: &WebviewWindow) {
    if layer::is_layer(window) {
        layer::hide(window);
    } else {
        let _ = window.hide();
    }
}

pub fn is_window_visible(window: &WebviewWindow) -> bool {
    if layer::is_layer(window) {
        return layer::is_shown(window);
    }
    window.is_visible().unwrap_or(false)
}

/// New height (and width) for a window on screen, its top-left corner kept.
pub fn resize_window(window: &WebviewWindow, width: i32, height: i32) -> Result<(), String> {
    if let Some(r) = layer::rect(window).filter(|_| layer::is_layer(window)) {
        layer::place(window, Rect { width, height, ..r });
        return Ok(());
    }
    match backend() {
        Backend::Hyprland => hyprland::resize_window(window, width, height),
        _ => window.set_size(PhysicalSize::new(width.max(1) as u32, height.max(1) as u32)).map_err(|e| e.to_string()),
    }
}

/// Windows hidden for a screen capture (shown again as they were), by their handle.
static CAPTURE_HIDDEN: Mutex<Vec<(isize, WebviewWindow)>> = Mutex::new(Vec::new());

/// Hides a window for a screen capture, without changing its state; `show_after_capture` puts
/// it back. Returns its handle if it was on screen.
pub fn hide_for_capture(window: &WebviewWindow) -> Option<isize> {
    if !is_window_visible(window) {
        return None;
    }
    if !layer::is_layer(window) && backend() == Backend::Hyprland {
        // Moved out of sight: it stays open, so nothing reflows.
        return hyprland::hide_for_capture(window);
    }
    let handle = label_handle(window);
    hide_window(window);
    CAPTURE_HIDDEN.lock().unwrap_or_else(|e| e.into_inner()).push((handle, window.clone()));
    Some(handle)
}

pub fn show_after_capture(hidden: &[isize]) {
    let windows = std::mem::take(&mut *CAPTURE_HIDDEN.lock().unwrap_or_else(|e| e.into_inner()));
    for (handle, window) in windows {
        if !hidden.contains(&handle) {
            continue;
        }
        if layer::is_layer(&window) {
            let _ = layer::show(&window, None);
        } else {
            let _ = window.show();
        }
    }
    if backend() == Backend::Hyprland {
        hyprland::show_after_capture(hidden);
    }
}

/// The overlay that has the keyboard for a box to type in (else the overlay never keeps it).
static KEYBOARD_WINDOW: Mutex<Option<String>> = Mutex::new(None);

pub fn keyboard_window() -> Option<String> {
    KEYBOARD_WINDOW.lock().unwrap_or_else(|e| e.into_inner()).clone()
}

/// A box to type in got the focus in the overlay (on) or lost it (off).
pub fn set_keyboard(window: &WebviewWindow, on: bool) -> Result<(), String> {
    KEYBOARD_WINDOW.lock().unwrap_or_else(|e| e.into_inner()).clone_from(&on.then(|| window.label().to_string()));
    if layer::is_layer(window) {
        layer::set_keyboard(window, on);
    } else {
        match backend() {
            Backend::Hyprland => return hyprland::set_keyboard(window, on),
            _ if on => {
                window.set_focusable(true).map_err(|e| e.to_string())?;
                window.set_focus().map_err(|e| e.to_string())?;
            }
            _ => {
                let _ = window.set_focusable(false);
            }
        }
    }
    if !on {
        focus_game();
    }
    Ok(())
}

// ---- System ----------------------------------------------------------------

/// The distribution (os-release), the session and the desktop, for the diagnostic info.
pub fn os_version() -> String {
    let os = std::fs::read_to_string("/etc/os-release")
        .ok()
        .and_then(|t| t.lines().find_map(|l| l.strip_prefix("PRETTY_NAME=").map(|v| v.trim_matches('"').to_string())))
        .unwrap_or_else(|| "Linux".into());
    let var = |k: &str| std::env::var(k).unwrap_or_else(|_| "?".into());
    format!("{os} ({} session, {} desktop)", var("XDG_SESSION_TYPE"), var("XDG_CURRENT_DESKTOP"))
}

/// Local date and time, "YYYY-MM-DD HH:MM:SS".
pub fn local_time() -> String {
    // SAFETY: localtime_r fills the struct we own; time(NULL) has no pointer to write.
    unsafe {
        let now = libc::time(std::ptr::null_mut());
        let mut t: libc::tm = std::mem::zeroed();
        libc::localtime_r(&now, &mut t);
        format!(
            "{:04}-{:02}-{:02} {:02}:{:02}:{:02}",
            t.tm_year + 1900,
            t.tm_mon + 1,
            t.tm_mday,
            t.tm_hour,
            t.tm_min,
            t.tm_sec
        )
    }
}
