//! Overlay window behaviour, modelled on Exiled Exchange 2:
//! - shown over the game without taking keyboard focus;
//! - placed on the same side of the game window as the cursor, next to the game's side panel;
//! - hidden on a click outside it, when the cursor moves away from where the hotkey was
//!   pressed (unless the keep-open key is held or the cursor is over the overlay), with the
//!   close shortcut, or when the game loses focus.
//!
//! One overlay window is "current": it shows the checks. When it is pinned and the user wants
//! pinned overlays kept (Options → Overlay), the next check goes to another overlay window,
//! prepared hidden as soon as the overlay was pinned, which becomes the current one; the pinned
//! window stays on screen, on its own, until its close button (or unpin) closes it.

use std::collections::HashSet;
use std::sync::Mutex;
use std::sync::atomic::{AtomicBool, AtomicU64, Ordering};
use std::thread::sleep;
use std::time::Duration;

use tauri::{AppHandle, Emitter, Manager, WebviewUrl, WebviewWindow, WebviewWindowBuilder};

use crate::settings;
use crate::win::{self, RECT, Rect, cursor_pos, is_key_down, vk};

pub const OVERLAY_LABEL: &str = "overlay";
/// Cursor distance, in logical pixels, that hides the overlay (EE2: 2.5rem).
const CLOSE_DISTANCE: f64 = 40.0;
const WATCH_INTERVAL: Duration = Duration::from_millis(16);

/// Where the hotkey was pressed, captured before showing the overlay.
#[derive(Clone, Copy)]
pub struct Anchor {
    pub cursor: (i32, i32),
    pub game: Rect,
    /// Opened with the "stays open" mod check: moving the mouse away doesn't close it.
    pub sticky: bool,
    /// Opened with a price check shortcut (the panel when sticky, the trade site otherwise).
    pub trade: bool,
}

pub struct OverlayState {
    /// The overlay window that shows the checks.
    current: Mutex<String>,
    /// A hidden overlay window prepared for the next check, while the current one is pinned.
    spare: Mutex<Option<String>>,
    /// Overlay windows whose page is loaded (listening for checks).
    ready: Mutex<HashSet<String>>,
    next_id: AtomicU64,
    anchor: Mutex<Option<Anchor>>,
    /// Bumped on each show/hide; stops stale cursor watchers.
    generation: AtomicU64,
    /// Pinned by the user: stays open until closed with its close button.
    pinned: AtomicBool,
    visible: AtomicBool,
}

impl Default for OverlayState {
    fn default() -> Self {
        Self {
            current: Mutex::new(OVERLAY_LABEL.into()),
            spare: Mutex::new(None),
            ready: Mutex::new(HashSet::new()),
            next_id: AtomicU64::new(1),
            anchor: Mutex::new(None),
            generation: AtomicU64::new(0),
            pinned: AtomicBool::new(false),
            visible: AtomicBool::new(false),
        }
    }
}

pub fn current_label(app: &AppHandle) -> String {
    app.state::<OverlayState>().current.lock().unwrap().clone()
}

fn is_current(app: &AppHandle, window: &WebviewWindow) -> bool {
    window.label() == current_label(app)
}

/// Every overlay window: the current one and the pinned ones left on screen.
fn overlay_windows(app: &AppHandle) -> Vec<WebviewWindow> {
    app.webview_windows().into_iter().filter(|(label, _)| label.starts_with(OVERLAY_LABEL)).map(|(_, w)| w).collect()
}

/// The overlay window a new item goes to. The current one, unless it is pinned and the user
/// keeps pinned overlays: then the prepared window takes over and the pinned one is left as is.
pub fn target_for_new_item(app: &AppHandle) -> String {
    let state = app.state::<OverlayState>();
    let keep = settings::current(app).overlay.pinned_stays;
    if keep && state.pinned.load(Ordering::SeqCst) && state.visible.load(Ordering::SeqCst) {
        let spare = state.spare.lock().unwrap().clone();
        match spare {
            Some(spare) if state.ready.lock().unwrap().contains(&spare) => {
                let mut current = state.current.lock().unwrap();
                crate::debug::line(format!("[overlay] {} stays pinned; new checks go to {spare}", *current));
                *current = spare;
                *state.spare.lock().unwrap() = None;
                // The pinned window lives on by itself: no watcher, no longer "the overlay".
                state.generation.fetch_add(1, Ordering::SeqCst);
                state.pinned.store(false, Ordering::SeqCst);
                state.visible.store(false, Ordering::SeqCst);
            }
            _ => crate::debug::line("[overlay] pinned, but no other overlay window is ready yet: the pinned one is reused"),
        }
    }
    current_label(app)
}

/// Prepares a hidden overlay window for the next check (when the current one gets pinned).
fn prepare_spare(app: &AppHandle) {
    let state = app.state::<OverlayState>();
    if state.spare.lock().unwrap().is_some() {
        return;
    }
    let label = format!("{OVERLAY_LABEL}-{}", state.next_id.fetch_add(1, Ordering::SeqCst));
    *state.spare.lock().unwrap() = Some(label.clone());
    let app = app.clone();
    // Not on the command's thread: building a window there can deadlock on Windows.
    std::thread::spawn(move || {
        let title = format!("LazyPoe2 Overlay {}", label.trim_start_matches(OVERLAY_LABEL).trim_start_matches('-'));
        let built = WebviewWindowBuilder::new(&app, &label, WebviewUrl::App("index.html?view=overlay".into()))
            .title(title)
            .inner_size(460.0, 600.0)
            .min_inner_size(280.0, 120.0)
            .visible(false)
            .transparent(true)
            .decorations(false)
            .always_on_top(true)
            .skip_taskbar(true)
            .focused(false)
            .resizable(true)
            .shadow(false)
            .build();
        match built {
            Ok(window) => {
                win::prepare_overlay_window(&window);
                crate::debug::line(format!("[overlay] {label} prepared for the next check"))
            }
            Err(e) => {
                crate::debug::line(format!("[overlay] could not prepare another overlay window: {e}"));
                *app.state::<OverlayState>().spare.lock().unwrap() = None;
            }
        }
    });
}

/// An overlay window's page is loaded and listening for checks.
#[tauri::command]
pub fn overlay_ready(app: AppHandle, window: WebviewWindow) {
    app.state::<OverlayState>().ready.lock().unwrap().insert(window.label().to_string());
}

/// Closes a pinned overlay left on screen (not the current one).
fn close_left_behind(app: &AppHandle, window: &WebviewWindow) {
    crate::debug::line(format!("[overlay] {} closed", window.label()));
    app.state::<OverlayState>().ready.lock().unwrap().remove(window.label());
    let _ = window.close();
}

pub fn is_visible(app: &AppHandle) -> bool {
    app.state::<OverlayState>().visible.load(Ordering::SeqCst)
}

/// True when an overlay window itself is in front (the user clicked into it).
pub fn is_focused(app: &AppHandle) -> bool {
    overlay_windows(app).iter().any(win::is_window_focused)
}

/// Shows the last item's overlay again (back from the options opened from it): the game is put
/// back in front, and the overlay stays until a click in the game, wherever the mouse goes.
pub fn reopen(app: &AppHandle) {
    let state = app.state::<OverlayState>();
    {
        let mut anchor = state.anchor.lock().unwrap();
        let Some(a) = anchor.as_mut() else { return };
        a.cursor = cursor_pos();
        a.sticky = true;
    }
    // This app is in front (the user just clicked it): it may give the focus to the game.
    win::focus_game();
    let _ = app.emit_to(current_label(app), "reopen-overlay", ());
}

pub fn set_anchor(app: &AppHandle, anchor: Anchor) {
    *app.state::<OverlayState>().anchor.lock().unwrap() = Some(anchor);
}

fn overlay_window(app: &AppHandle) -> Result<WebviewWindow, String> {
    app.get_webview_window(&current_label(app)).ok_or_else(|| "overlay window missing".into())
}

/**
 * Hides the overlays on screen for a screen capture (so their own text isn't read), without
 * changing their state: `show_after_capture` puts them back. Returns the ones hidden.
 */
pub fn hide_for_capture(app: &AppHandle) -> Vec<isize> {
    let mut hidden = Vec::new();
    for (label, window) in app.webview_windows() {
        if !label.starts_with("overlay") && label != crate::labels::LABELS {
            continue;
        }
        hidden.extend(win::hide_for_capture(&window));
    }
    hidden
}

pub fn show_after_capture(hidden: &[isize]) {
    win::show_after_capture(hidden);
}

/// Where a window is on screen, by its edges (empty when it isn't).
fn bounds(window: &WebviewWindow) -> RECT {
    win::window_bounds(window)
        .map(|r| RECT { left: r.left, top: r.top, right: r.left + r.width, bottom: r.top + r.height })
        .unwrap_or_default()
}

fn mouse_button_down() -> bool {
    is_key_down(vk::LBUTTON) || is_key_down(vk::RBUTTON)
}

/// Height, in logical pixels, available to the overlay (the game window's height).
#[tauri::command]
pub fn overlay_max_height(app: AppHandle) -> Result<f64, String> {
    let window = overlay_window(&app)?;
    let anchor = app.state::<OverlayState>().anchor.lock().unwrap().ok_or("no anchor")?;
    let scale = win::geometry_scale(&window);
    Ok(anchor.game.height as f64 / scale)
}

/// Positions and shows the overlay, sized to its content (logical pixels).
#[tauri::command]
pub fn show_overlay(app: AppHandle, window: WebviewWindow, content_width: f64, content_height: f64) -> Result<(), String> {
    if !is_current(&app, &window) {
        return Ok(()); // A pinned overlay left on screen: it stays where the user put it.
    }
    let state = app.state::<OverlayState>();
    let anchor = state.anchor.lock().unwrap().ok_or("no anchor")?;
    let scale = win::geometry_scale(&window);
    let game = anchor.game;

    // The game's side panels (inventory/stash) are 370/600 of the game height wide.
    let panel = game.height * 370 / 600;
    let width = ((content_width * scale).round() as i32).min(game.width).max(1);
    let height = ((content_height * scale).ceil() as i32).min(game.height).max(1);
    let (x, y) = match settings::current(&app).overlay.position {
        // Where the user last put it, kept inside the game window.
        Some(p) => (
            (game.left + p.x).clamp(game.left, (game.left + game.width - width).max(game.left)),
            (game.top + p.y).clamp(game.top, (game.top + game.height - height).max(game.top)),
        ),
        // Default: same side as the cursor, next to the game's side panel.
        None if anchor.cursor.0 - game.left > game.width / 2 => (game.left + game.width - panel - width, game.top),
        None => (game.left + panel, game.top),
    };
    let (x, y) = beside_pinned(&app, &window, (x, y), width, height, game);

    crate::debug::line(format!(
        "[overlay] shown{}: {width}x{height} at {x},{y} (content {content_width:.0}x{content_height:.0}, display scale {scale}, position {})",
        if state.pinned.load(Ordering::SeqCst) { " (pinned, kept as is)" } else { "" },
        if settings::current(&app).overlay.position.is_some() { "saved by the user" } else { "default" }
    ));
    // A pinned overlay keeps the position and size the user gave it. Shown and raised without
    // activating: the game keeps the focus.
    let at = (!state.pinned.load(Ordering::SeqCst)).then_some((x, y, width, height));
    win::show_overlay_window(&window, at)?;

    state.visible.store(true, Ordering::SeqCst);
    let generation = state.generation.fetch_add(1, Ordering::SeqCst) + 1;
    let app = app.clone();
    std::thread::spawn(move || watch_cursor(app, generation, anchor, scale));
    Ok(())
}

/// The overlays left pinned on screen: the new one goes beside them rather than over them
/// (right of the one it would cover, or left of it when there's no room), inside the game.
fn beside_pinned(app: &AppHandle, window: &WebviewWindow, at: (i32, i32), width: i32, height: i32, game: Rect) -> (i32, i32) {
    let others: Vec<RECT> = overlay_windows(app)
        .iter()
        .filter(|w| w.label() != window.label() && win::is_window_visible(w))
        .map(bounds)
        .collect();
    let overlaps = |x: i32, y: i32, r: &RECT| x < r.right && x + width > r.left && y < r.bottom && y + height > r.top;
    let (mut x, y) = at;
    for _ in 0..others.len() {
        let Some(hit) = others.iter().find(|r| overlaps(x, y, r)) else { break };
        x = if hit.right + width <= game.left + game.width { hit.right } else { (hit.left - width).max(game.left) };
    }
    (x, y)
}

/// Saves the overlay's current position (relative to the game window) for next time.
#[tauri::command]
pub fn remember_overlay_position(app: AppHandle, window: WebviewWindow) -> Result<(), String> {
    if !is_current(&app, &window) {
        return Ok(()); // A pinned overlay left on screen: its place is its own.
    }
    let game = win::game_client_rect().ok_or("game window not found")?;
    let pos = win::window_bounds(&window).ok_or("overlay not on screen")?;
    let mut current = settings::current(&app);
    current.overlay.position = Some(settings::Offset { x: pos.left - game.left, y: pos.top - game.top });
    settings::persist(&app, current)
}

/// Linux: the user pressed the mouse on the overlay to move it. Wayland doesn't let a page move
/// its own window, so the overlay follows the cursor from here until the button is released;
/// then its place is kept, as after a drag on Windows (done in the page there).
#[tauri::command]
pub fn overlay_drag(app: AppHandle, window: WebviewWindow) -> Result<(), String> {
    #[cfg(windows)]
    {
        let _ = (app, window);
        Err("the page moves the overlay itself on Windows".into())
    }
    #[cfg(target_os = "linux")]
    {
        // One drag at a time (a second press while one runs would make two fight over the overlay).
        static DRAGGING: AtomicBool = AtomicBool::new(false);
        let start = win::window_bounds(&window).ok_or("overlay not on screen")?;
        if DRAGGING.swap(true, Ordering::SeqCst) {
            return Ok(());
        }
        let from = cursor_pos();
        std::thread::spawn(move || {
            let mut last = from;
            let mut moved = false;
            while is_key_down(vk::LBUTTON) {
                sleep(Duration::from_millis(8));
                let now = cursor_pos();
                if now != last {
                    last = now;
                    moved = true;
                    win::move_window(&window, start.left + now.0 - from.0, start.top + now.1 - from.1);
                }
            }
            DRAGGING.store(false, Ordering::SeqCst);
            if moved {
                let _ = remember_overlay_position(app, window);
            }
        });
        Ok(())
    }
}

/// A box to type in got the focus in the overlay (on: true): the overlay takes the keyboard,
/// so what the user types goes to it, not to the game. Left (on: false): the game gets the
/// keyboard back and the overlay goes back to never taking it.
#[tauri::command]
pub fn overlay_keyboard(window: WebviewWindow, on: bool) -> Result<(), String> {
    win::set_keyboard(&window, on)
}

/// Pinned overlay whose content changed (a currency ticked…): its height follows the content
/// (logical pixels), as far as the bottom of the game window. Position and width are kept.
#[tauri::command]
pub fn fit_overlay_height(window: WebviewWindow, content_height: f64) -> Result<(), String> {
    let scale = win::geometry_scale(&window);
    let bounds = win::window_bounds(&window).ok_or("overlay not on screen")?;
    let room = win::game_client_rect().map_or(i32::MAX, |game| game.top + game.height - bounds.top).max(1);
    let height = ((content_height * scale).ceil() as i32).clamp(1, room);
    if height != bounds.height {
        win::resize_window(&window, bounds.width, height)?;
    }
    Ok(())
}

#[tauri::command]
pub fn set_overlay_pinned(app: AppHandle, window: WebviewWindow, pinned: bool) {
    if !is_current(&app, &window) {
        // A pinned overlay left on screen has nothing to come back to: unpinned, it goes.
        if !pinned {
            close_left_behind(&app, &window);
        }
        return;
    }
    app.state::<OverlayState>().pinned.store(pinned, Ordering::SeqCst);
    if pinned && settings::current(&app).overlay.pinned_stays {
        prepare_spare(&app);
    }
}

#[tauri::command]
pub fn hide_overlay(app: AppHandle, window: WebviewWindow) {
    if is_current(&app, &window) {
        hide(&app);
    } else {
        close_left_behind(&app, &window);
    }
}

pub fn hide(app: &AppHandle) {
    if is_visible(app) {
        crate::debug::line("[overlay] hidden");
    }
    let state = app.state::<OverlayState>();
    state.generation.fetch_add(1, Ordering::SeqCst);
    state.pinned.store(false, Ordering::SeqCst);
    state.visible.store(false, Ordering::SeqCst);
    let label = current_label(app);
    let _ = app.emit("overlay-hidden", &label);
    let Some(window) = app.get_webview_window(&label) else { return };
    win::hide_window(&window);
}

fn watch_cursor(app: AppHandle, generation: u64, anchor: Anchor, scale: f64) {
    let Some(window) = app.get_webview_window(&current_label(&app)) else { return };
    let threshold = CLOSE_DISTANCE * scale;
    let current = settings::current(&app);
    // Main and alternate keys alike.
    let sets = [&current.shortcuts, &current.alt_shortcuts];
    let keep_open: Vec<u16> =
        sets.iter().filter(|s| s.keep_open.is_set()).map(|s| s.keep_open.vk as u16).collect();
    // Holding the shortcut that opened the overlay keeps it open too (a mouse button bound to
    // a key, for instance): a mouse button is swallowed by the hook, so the hook tracks it.
    let openers: Vec<&crate::settings::Binding> = sets
        .iter()
        .map(|shortcuts| {
            if anchor.trade {
                if anchor.sticky { &shortcuts.trade_search } else { &shortcuts.trade_site }
            } else if anchor.sticky {
                // The compare key opens a sticky overlay too: either may be held.
                if shortcuts.compare.is_set() && !shortcuts.mod_check_sticky.is_set() { &shortcuts.compare } else { &shortcuts.mod_check_sticky }
            } else {
                &shortcuts.mod_check
            }
        })
        .filter(|b| b.is_set())
        .collect();
    let opener_held = || {
        openers.iter().any(|b| if b.is_mouse() { crate::hotkeys::action_button_held() } else { crate::hotkeys::key_held(b.vk as u16) })
    };
    let state = app.state::<OverlayState>();
    let is_current = || state.generation.load(Ordering::SeqCst) == generation;
    // Ignore a button already down when the overlay appears.
    let mut was_down = mouse_button_down();
    let mut origin = anchor.cursor;
    // A drag that began on the overlay (moving or resizing it) keeps it open until released,
    // even when the cursor goes past its edges.
    let mut drag_from_inside = false;
    // The overlay's place and size: when the app refits it (a currency picked, a list shorter),
    // the cursor may end up outside it without having moved.
    let mut last_rect = bounds(&window);
    let reason;

    loop {
        sleep(WATCH_INTERVAL);
        if !is_current() {
            return;
        }
        if state.pinned.load(Ordering::SeqCst) {
            // Pinned: only the close button hides it. Once unpinned, measure
            // the "moved away" distance from where the cursor is then.
            origin = cursor_pos();
            was_down = mouse_button_down();
            continue;
        }
        // The overlay itself in front: a box to type in has the keyboard.
        let overlay_front = win::is_window_focused(&window);
        if !overlay_front && !win::is_game_focused() {
            reason = "focus left the game"; // Alt-Tab or another window took focus.
            break;
        }
        let (cx, cy) = cursor_pos();
        let rect = bounds(&window); // Live: the user may have moved or resized it.
        let inside = cx >= rect.left && cx < rect.right && cy >= rect.top && cy < rect.bottom;
        if rect != last_rect {
            // Refitted under the cursor: "moved away" counts from here, not from the hotkey.
            last_rect = rect;
            origin = (cx, cy);
        }
        let down = mouse_button_down();
        let clicked = down && !was_down;
        was_down = down;
        if clicked && !inside {
            reason = "click outside";
            break;
        }
        if clicked {
            drag_from_inside = true;
        }
        if !down {
            drag_from_inside = false;
        }
        if drag_from_inside {
            // Moved away from the item meanwhile: measure the distance from where the drag ended.
            origin = (cx, cy);
            continue;
        }
        // Released by the copy (Alt, the shortcut's key) but still held: counted as held.
        let held = keep_open.iter().any(|&k| crate::hotkeys::key_held(k)) || opener_held() || crate::mod_check_repeating();
        if overlay_front || inside || anchor.sticky || held {
            continue; // Interacting with the overlay, opened to stay, or a keep-open key held.
        }
        let distance = (((cx - origin.0).pow(2) + (cy - origin.1).pow(2)) as f64).sqrt();
        if distance > threshold {
            reason = "cursor moved away";
            break;
        }
    }
    // Development only (cfg! rather than #[cfg], so release builds don't warn about `reason`).
    if cfg!(debug_assertions) {
        eprintln!("[overlay] hidden: {reason}");
    }
    crate::debug::line(format!("[overlay] closing: {reason}"));
    // Linux port, still new: why the overlay closed, in the log too.
    #[cfg(target_os = "linux")]
    crate::log::line(format!("[overlay] closed: {reason}"));
    if is_current() {
        hide(&app);
    }
}
