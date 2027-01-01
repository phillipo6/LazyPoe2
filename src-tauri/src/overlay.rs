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
use std::time::{Duration, Instant};

use tauri::{AppHandle, Emitter, Manager, PhysicalPosition, PhysicalSize, WebviewUrl, WebviewWindow, WebviewWindowBuilder};
use windows::Win32::Foundation::{HWND, RECT};
use windows::Win32::UI::Input::KeyboardAndMouse::{VK_LBUTTON, VK_RBUTTON};
use windows::Win32::UI::WindowsAndMessaging::{
    GWL_EXSTYLE, GetWindowLongPtrW, HWND_TOPMOST, IsWindowVisible, SW_HIDE, SW_SHOWNOACTIVATE, SWP_NOACTIVATE, SWP_NOMOVE,
    SWP_NOSIZE, SWP_NOZORDER, SetWindowLongPtrW, SetWindowPos, ShowWindow, WS_EX_NOACTIVATE,
};

use crate::overlay_watch::{Area, Front, Reason, Sample, Watch, keep_place};
use crate::settings;
use crate::win::{self, Rect, cursor_pos, foreground, is_key_down};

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
    /// Advanced Trading or Advanced Crafting is shown: moving the mouse away doesn't close it,
    /// whatever shortcut opened the overlay.
    stays: AtomicBool,
    /// The overlay window pinned on a screen read (a unique's list of modifiers).
    list: Mutex<Option<String>>,
    /// Left edge of the overlay before it moved by itself for its prices to be in sight. None: it didn't.
    home: Mutex<Option<i32>>,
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
            stays: AtomicBool::new(false),
            list: Mutex::new(None),
            home: Mutex::new(None),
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

/// How long a prepared window may take to load its page before another one is made in its place: far more
/// than it ever took here, the first start of a slow computer included.
const SPARE_LOAD: Duration = Duration::from_secs(8);
/// How many windows are tried for one check.
const SPARE_TRIES: u32 = 2;

/// What a new check does when it comes.
#[derive(Debug, PartialEq)]
enum Turn {
    /// Nothing pinned to keep: the current window shows it.
    Current,
    /// This window is ready: it takes over, and the pinned one is left as it is.
    TakeOver(String),
    /// None is being prepared.
    Prepare,
    /// The one being prepared isn't ready yet.
    Wait,
}

impl OverlayState {
    fn turn(&self, keep: bool) -> Turn {
        if !keep || !self.pinned.load(Ordering::SeqCst) || !self.visible.load(Ordering::SeqCst) {
            return Turn::Current;
        }
        match self.spare.lock().unwrap().clone() {
            None => Turn::Prepare,
            Some(spare) if self.ready.lock().unwrap().contains(&spare) => Turn::TakeOver(spare),
            Some(_) => Turn::Wait,
        }
    }

    fn take_over(&self, spare: String) {
        *self.current.lock().unwrap() = spare;
        *self.spare.lock().unwrap() = None;
        // The pinned window lives on by itself: no watcher, no longer "the overlay".
        self.generation.fetch_add(1, Ordering::SeqCst);
        self.pinned.store(false, Ordering::SeqCst);
        self.visible.store(false, Ordering::SeqCst);
    }
}

/// The overlay window a new item goes to. The current one, unless it is pinned and the user keeps pinned
/// overlays: then the prepared window takes over and the pinned one is left as is. A window still loading is
/// waited for, one that never loads is made again: the pinned one is never used in its place. None: another
/// check came meanwhile, or no window could be made. Waits: never on the main thread.
pub fn target_for_new_item(app: &AppHandle) -> Option<String> {
    static LATEST: AtomicU64 = AtomicU64::new(0);
    static ONE_AT_A_TIME: Mutex<()> = Mutex::new(());
    let mine = LATEST.fetch_add(1, Ordering::SeqCst) + 1;
    let newest = || LATEST.load(Ordering::SeqCst) == mine;
    let _turn = ONE_AT_A_TIME.lock().unwrap_or_else(|e| e.into_inner());
    let state = app.state::<OverlayState>();
    let started = Instant::now();
    let (mut since, mut tries) = (Instant::now(), 1);
    while newest() {
        let keep = settings::current(app).overlay.pinned_stays;
        match state.turn(keep) {
            Turn::Current => return Some(current_label(app)),
            Turn::TakeOver(spare) => {
                let waited = started.elapsed().as_millis();
                crate::debug::line(format!("[overlay] {} stays pinned; new checks go to {spare} (waited {waited} ms)", current_label(app)));
                state.take_over(spare.clone());
                return Some(spare);
            }
            Turn::Prepare => prepare_spare(app),
            Turn::Wait if since.elapsed() < SPARE_LOAD => {}
            Turn::Wait => {
                crate::log::line(format!("Overlay: another window isn't loaded after {} s (try {tries}).", SPARE_LOAD.as_secs()));
                discard_spare(app);
                if tries == SPARE_TRIES {
                    return None;
                }
                (since, tries) = (Instant::now(), tries + 1);
            }
        }
        sleep(WATCH_INTERVAL);
    }
    None
}

fn discard_spare(app: &AppHandle) {
    let spare = app.state::<OverlayState>().spare.lock().unwrap().take();
    if let Some(window) = spare.and_then(|label| app.get_webview_window(&label)) {
        let _ = window.close();
    }
}

/// What this window was asked to show goes to another overlay window, as it is pinned and kept. False: it
/// isn't, this window shows it.
#[tauri::command]
pub async fn show_elsewhere(app: AppHandle, window: WebviewWindow, event: String, mut payload: serde_json::Map<String, serde_json::Value>) -> bool {
    if !["item-copy", "screen-read-here"].contains(&event.as_str()) || !is_current(&app, &window) {
        return false;
    }
    let asked = window.label().to_string();
    let wait = app.clone();
    match tauri::async_runtime::spawn_blocking(move || target_for_new_item(&wait)).await {
        Ok(Some(target)) if target == asked => false,
        Ok(Some(target)) => {
            payload.insert("window".into(), target.into());
            app.emit(&event, payload).is_ok()
        }
        _ => true, // Another check took its place, or no window could be made: the pinned one stays as it is.
    }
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
        let built = WebviewWindowBuilder::new(&app, &label, WebviewUrl::App("index.html?view=overlay".into()))
            .title("LazyPoe2 Overlay")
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
            Ok(_) => crate::debug::line(format!("[overlay] {label} prepared for the next check")),
            Err(e) => {
                crate::debug::line(format!("[overlay] could not prepare another overlay window: {e}"));
                let state = app.state::<OverlayState>();
                let mut spare = state.spare.lock().unwrap();
                if spare.as_deref() == Some(label.as_str()) {
                    *spare = None;
                }
            }
        }
    });
}

/// An overlay window's page is loaded and listening for checks.
#[tauri::command]
pub fn overlay_ready(app: AppHandle, window: WebviewWindow) {
    app.state::<OverlayState>().ready.lock().unwrap().insert(window.label().to_string());
}

/// This overlay is pinned on a screen read, or no longer.
#[tauri::command]
pub fn keep_screen_list(app: AppHandle, window: WebviewWindow, on: bool) {
    let state = app.state::<OverlayState>();
    let mut list = state.list.lock().unwrap();
    if on {
        *list = Some(window.label().to_string());
    } else if list.as_deref() == Some(window.label()) {
        *list = None;
    }
}

#[derive(Clone, serde::Serialize)]
struct ScreenListEvent {
    window: String,
    lines: Vec<serde_json::Value>,
    unique: String,
}

/// A read of a unique's options goes to the overlay left pinned on its list, which keeps its place
/// and size. False when there is none: the current overlay shows it.
#[tauri::command]
pub fn update_screen_list(app: AppHandle, window: WebviewWindow, session: u64, lines: Vec<serde_json::Value>, unique: String) -> bool {
    if !crate::labels::session_current(session) {
        return false;
    }
    let Some(list) = app.state::<OverlayState>().list.lock().unwrap().clone() else { return false };
    if list == window.label() || !app.get_webview_window(&list).and_then(|w| overlay_hwnd(&w)).is_some_and(on_screen) {
        return false;
    }
    app.emit("screen-list", ScreenListEvent { window: list, lines, unique }).is_ok()
}

fn on_screen(hwnd: isize) -> bool {
    // SAFETY: only reads the window's state; a handle gone meanwhile gives false.
    unsafe { IsWindowVisible(HWND(hwnd as _)) }.as_bool()
}

/// Closes a pinned overlay left on screen (not the current one).
fn close_left_behind(app: &AppHandle, window: &WebviewWindow) {
    crate::log::line("Overlay closed: pinned window, by the user.");
    if let Some(hwnd) = overlay_hwnd(window) {
        give_keyboard_back(hwnd);
    }
    app.state::<OverlayState>().ready.lock().unwrap().remove(window.label());
    let _ = window.close();
}

pub fn is_visible(app: &AppHandle) -> bool {
    app.state::<OverlayState>().visible.load(Ordering::SeqCst)
}

/// True when an overlay window itself is in front (the user clicked into it).
pub fn is_focused(app: &AppHandle) -> bool {
    let fg = foreground();
    // Asked many times a second: the windows' handles come from the app's main thread, only needed
    // when one of its windows is in front.
    win::foreground_is_ours() && overlay_windows(app).iter().filter_map(overlay_hwnd).any(|hwnd| hwnd == fg)
}

/// Gives the keyboard back to the game, when this overlay has it: never takes the front from
/// another application, which the user may just have gone to.
fn give_keyboard_back(overlay: isize) {
    if ![overlay, 0].contains(&foreground()) {
        return;
    }
    if let Some(game) = win::find_game_window() {
        // SAFETY: the game's window handle; the overlay is in front, so Windows lets it pass the front on.
        let _ = unsafe { windows::Win32::UI::WindowsAndMessaging::SetForegroundWindow(game) };
    }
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
    if let Some(game) = win::find_game_window() {
        // SAFETY: the game's window handle; this app is in front (the user just clicked it).
        let _ = unsafe { windows::Win32::UI::WindowsAndMessaging::SetForegroundWindow(game) };
    }
    let _ = app.emit_to(current_label(app), "reopen-overlay", ());
}

pub fn set_anchor(app: &AppHandle, anchor: Anchor) {
    *app.state::<OverlayState>().anchor.lock().unwrap() = Some(anchor);
}

/// For something shown without a shortcut (alt_marks.rs): beside the mouse's side, until a click in the game. An
/// overlay already on screen stays where it is.
pub fn anchor_here(app: &AppHandle, game: Rect) {
    if !is_visible(app) {
        set_anchor(app, Anchor { cursor: cursor_pos(), game, sticky: true, trade: false });
    }
}

fn overlay_window(app: &AppHandle) -> Result<WebviewWindow, String> {
    app.get_webview_window(&current_label(app)).ok_or_else(|| "overlay window missing".into())
}

/**
 * Hides the overlays on screen for a screen capture (so their own text isn't read), without
 * changing their state: `show_after_capture` puts them back. Returns the ones hidden.
 */
pub struct HiddenCapture { windows: Vec<(String, isize)>, generation: u64 }
impl HiddenCapture { pub fn is_empty(&self) -> bool { self.windows.is_empty() } }

/// One of our overlays is on screen over this area.
pub fn covers(app: &AppHandle, area: win::Rect) -> bool {
    overlay_windows(app).iter().filter_map(overlay_hwnd).filter(|&hwnd| on_screen(hwnd)).any(|hwnd| {
        let r = win::window_rect(hwnd);
        r.left < area.left + area.width && r.right > area.left && r.top < area.top + area.height && r.bottom > area.top
    })
}

pub fn hide_for_capture(app: &AppHandle) -> HiddenCapture {
    let generation = app.state::<OverlayState>().generation.load(Ordering::SeqCst);
    let mut hidden = Vec::new();
    for (label, window) in app.webview_windows() {
        if !label.starts_with("overlay") && label != crate::labels::LABELS {
            continue;
        }
        let Some(hwnd) = overlay_hwnd(&window) else { continue };
        // SAFETY: a live window handle of this app.
        unsafe {
            if IsWindowVisible(HWND(hwnd as _)).as_bool() {
                let _ = ShowWindow(HWND(hwnd as _), SW_HIDE);
                hidden.push((label, hwnd));
            }
        }
    }
    HiddenCapture { windows: hidden, generation }
}

pub fn show_after_capture(app: &AppHandle, hidden: &HiddenCapture) {
    if win::find_game_window().is_none() { return; }
    // Closed, or shown again, meanwhile: only the pinned overlays left on screen come back.
    let same = app.state::<OverlayState>().generation.load(Ordering::SeqCst) == hidden.generation;
    let current = current_label(app);
    let live: HashSet<isize> = app.webview_windows().values().filter_map(overlay_hwnd).collect();
    for (label, hwnd) in &hidden.windows {
        let left_pinned = label.starts_with(OVERLAY_LABEL) && *label != current;
        if !live.contains(hwnd) || !(same || left_pinned) { continue; }
        // SAFETY: handles from `hide_for_capture`; shown again without taking the focus.
        let _ = unsafe { ShowWindow(HWND(*hwnd as _), SW_SHOWNOACTIVATE) };
    }
}

fn overlay_hwnd(window: &WebviewWindow) -> Option<isize> {
    window.hwnd().ok().map(|h| h.0 as isize)
}

fn mouse_button_down() -> bool {
    is_key_down(VK_LBUTTON) || is_key_down(VK_RBUTTON)
}

/// Screen pixels per CSS pixel of a page, as the page says it. Not the window's scale factor, which
/// is the display's alone: WebView2 also enlarges the page by Windows' text size (Accessibility,
/// 100 to 225 %), so a window sized with the display's scale would cut its content.
pub fn page_scale(page: f64, window: &WebviewWindow) -> Result<f64, String> {
    let display = window.scale_factor().map_err(|e| e.to_string())?;
    Ok(usable_scale(page, display))
}

fn usable_scale(page: f64, display: f64) -> f64 {
    if page.is_finite() && (0.25..=20.0).contains(&page) { page } else { display }
}

/// The window's size, in screen pixels, for this content: never larger than the game.
fn window_size(content: (f64, f64), scale: f64, game: Rect) -> (i32, i32) {
    let px = |css: f64, max: i32| ((css * scale - 0.01).ceil() as i32).min(max).max(1);
    (px(content.0, game.width), px(content.1, game.height))
}

/// Room for the overlay (the game window), in the page's CSS pixels.
#[derive(Debug, PartialEq, serde::Serialize)]
pub struct Room {
    width: f64,
    height: f64,
}

/// Next to the game's side panel (inventory or stash), on the cursor's side. An overlay too wide for
/// the place left (large text) covers part of that panel rather than going out of the game.
fn default_left(cursor: i32, width: i32, game: Rect) -> i32 {
    // The side panels are 370/600 of the game height wide.
    let panel = game.height * 370 / 600;
    let left = if cursor - game.left > game.width / 2 { game.width - panel - width } else { panel };
    game.left + left.min(game.width - width).max(0)
}

fn room(game: Rect, scale: f64) -> Room {
    Room { width: f64::from(game.width) / scale, height: f64::from(game.height) / scale }
}

#[tauri::command]
pub fn overlay_room(app: AppHandle, page_scale: f64) -> Result<Room, String> {
    let window = overlay_window(&app)?;
    let anchor = app.state::<OverlayState>().anchor.lock().unwrap().ok_or("no anchor")?;
    Ok(room(anchor.game, self::page_scale(page_scale, &window)?))
}

/// The two scales in the normal log, when they differ and only when they change: a report of an
/// overlay of the wrong size can then be explained.
fn log_scales(page: f64, display: f64) {
    static LAST: Mutex<Option<(f64, f64)>> = Mutex::new(None);
    let mut last = LAST.lock().unwrap();
    let differ = (page / display - 1.0).abs() > 0.01;
    if (differ || last.is_some()) && *last != Some((page, display)) {
        *last = Some((page, display));
        crate::log::line(format!("Overlay: page scale {page:.3}, display scale {display:.3} (x{:.2}, Windows' text size).", page / display));
    }
}

/// How the page asks for the overlay.
#[derive(Clone, Copy, Default, serde::Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct Shown {
    /// Only its content changed: the overlay on screen takes its new size, and is never opened by it.
    refit: bool,
    /// Where it is, as far as it fits, rather than at its usual place.
    in_place: bool,
    /// See `OverlayState::stays`.
    stays: bool,
    /// What it must not cover across the screen, left and right (the Well of Souls' options), when there is room beside.
    avoid: Option<(i32, i32)>,
    /// Its left edge stays where it is when `in_place` takes another width: the prices open and close at the right.
    hold: bool,
    /// Width of the price check with its prices beside, in CSS pixels, whether they came yet or not: it is placed for
    /// them to be in sight. None: any other view, back where the user had it.
    room: Option<f64>,
    /// Taller only downwards, as far as the game or a pinned overlay lets it: its top stays where it is.
    down: bool,
}

/// A display, in screen pixels.
#[derive(Clone, Copy)]
struct Display {
    area: Area,
    scale: f64,
}

fn displays(window: &WebviewWindow) -> Vec<Display> {
    let area = |m: &tauri::Monitor| {
        let (at, size) = (m.position(), m.size());
        Area { left: at.x, top: at.y, right: at.x + size.width as i32, bottom: at.y + size.height as i32 }
    };
    window.available_monitors().unwrap_or_default().iter().map(|m| Display { area: area(m), scale: m.scale_factor() }).collect()
}

/// The left and right ends of what a window at `now` may take across the screen: its display, and the ones after it
/// at the right that go on at its height. One with another scale doesn't count: Windows would change the window's
/// size once most of it is there.
fn across(now: Area, displays: &[Display]) -> Option<(i32, i32)> {
    let gap = |from: i32, to: i32, start: i32, end: i32| i64::from((start - to).max(from - end).max(0));
    let shared = |a: Area| i64::from((now.right.min(a.right) - now.left.max(a.left)).max(0)) * i64::from((now.bottom.min(a.bottom) - now.top.max(a.top)).max(0));
    // The display it is most on, else the nearest one.
    let on = displays.iter().max_by_key(|d| (shared(d.area), -gap(now.left, now.right, d.area.left, d.area.right) - gap(now.top, now.bottom, d.area.top, d.area.bottom)))?;
    let (top, bottom) = (now.top.max(on.area.top), now.bottom.min(on.area.bottom));
    let mut right = on.area.right;
    while let Some(next) = displays.iter().find(|d| d.area.left == right && d.area.right > right && d.area.top <= top && d.area.bottom >= bottom && d.scale == on.scale) {
        right = next.area.right;
    }
    Some((on.area.left, right))
}

/// Where the filters at `now` go for the prices to be in sight at their right, both `width` wide: where they are, or
/// just as far left as needed. Clear of the pinned overlays too, when moving across the screen is enough.
fn with_prices(now: Area, width: i32, displays: &[Display], others: &[Area]) -> i32 {
    let Some((start, end)) = across(now, displays) else { return now.left };
    let left = now.left.min((end - width).max(start));
    let free = |left: i32| !others.iter().any(|a| a.left < left + width && a.right > left && a.top < now.bottom && a.bottom > now.top);
    if free(left) {
        return left;
    }
    let beside = others.iter().flat_map(|a| [a.left - width, a.right]).filter(|&x| x >= start && x + width <= end && free(x));
    beside.min_by_key(|x| (x - now.left).abs()).unwrap_or(left)
}

/// Moved there, the overlay would leave the cursor out, and one that closes when the mouse moves away would close.
fn lets_go(anchor: Anchor, before: Area, after: Area) -> bool {
    let cursor = cursor_pos();
    !anchor.sticky && before.contains(cursor) && !after.contains(cursor)
}

/// The overlay was dropped: with its prices (`content_width` CSS pixels, both columns) past the edge of the screen, it
/// comes back just enough. Only its place changes; pinned, it is the only time it moves by itself.
#[tauri::command]
pub fn prices_in_sight(app: AppHandle, window: WebviewWindow, content_width: f64, page_scale: f64) -> Result<(), String> {
    let hwnd = overlay_hwnd(&window).ok_or("no overlay handle")?;
    let state = app.state::<OverlayState>();
    let anchor = state.anchor.lock().unwrap().ok_or("no anchor")?;
    let now = area_of(hwnd);
    let free = is_current(&app, &window) && !state.pinned.load(Ordering::SeqCst);
    let width = if free { window_size((content_width, 1.0), self::page_scale(page_scale, &window)?, anchor.game).0 } else { now.right - now.left };
    let filters = Area { right: now.left + width / 2, ..now };
    let left = with_prices(filters, width, &displays(&window), &[]);
    if left == now.left || (free && lets_go(anchor, now, Area { left, right: left + now.right - now.left, ..now })) {
        return Ok(());
    }
    if free {
        state.home.lock().unwrap().get_or_insert(now.left);
    }
    // SAFETY: valid window handle; neither activated, raised nor resized.
    unsafe { SetWindowPos(HWND(hwnd as _), None, left, now.top, 0, 0, SWP_NOACTIVATE | SWP_NOZORDER | SWP_NOSIZE) }.map_err(|e| e.to_string())
}

/// How low a window going down from `top`, between `left` and `right`, may end: the game's bottom, or the top of a
/// pinned overlay under it.
fn floor_under(now: Area, (left, right): (i32, i32), others: &[Area], game: Area) -> i32 {
    let under = others.iter().filter(|a| a.top >= now.bottom && a.left < right && a.right > left).map(|a| a.top);
    under.min().unwrap_or(game.bottom).min(game.bottom)
}

fn game_area(game: Rect) -> Area {
    Area { left: game.left, top: game.top, right: game.left + game.width, bottom: game.top + game.height }
}

/// Where a window this wide goes to leave this part of the game uncovered: the nearest side with room for it.
fn clear_of(left: i32, width: i32, (from, to): (i32, i32), game: Rect) -> i32 {
    if left + width <= from || left >= to {
        return left;
    }
    [from - width, to]
        .into_iter()
        .filter(|&x| x >= game.left && x + width <= game.left + game.width)
        .min_by_key(|x| (x - left).abs())
        .unwrap_or(left)
}

/// Positions and shows the overlay, sized to its content (CSS pixels, `page_scale` screen pixels each).
#[tauri::command]
pub fn show_overlay(app: AppHandle, window: WebviewWindow, content_width: f64, content_height: f64, page_scale: f64, ocr_session: Option<u64>, how: Option<Shown>) -> Result<(), String> {
    let how = how.unwrap_or_default();
    if ocr_session.is_some_and(|session| !crate::labels::session_current(session)) { return Ok(()); }
    if !is_current(&app, &window) {
        return Ok(()); // A pinned overlay left on screen: it stays where the user put it.
    }
    if win::find_game_window().is_none() {
        dismiss_without_game(&app);
        return Ok(());
    }
    let state = app.state::<OverlayState>();
    let already_shown = state.visible.load(Ordering::SeqCst);
    if how.refit && !already_shown {
        return Ok(()); // Closed while the page was measuring: it isn't opened again.
    }
    state.stays.store(how.stays, Ordering::SeqCst);
    let anchor = state.anchor.lock().unwrap().ok_or("no anchor")?;
    let scale = window.scale_factor().map_err(|e| e.to_string())?;
    let game = anchor.game;
    let before = area_of(overlay_hwnd(&window).unwrap_or_default());

    let page_scale = usable_scale(page_scale, scale);
    log_scales(page_scale, scale);
    let (width, height) = window_size((content_width, content_height), page_scale, game);
    let (x, y) = match settings::current(&app).overlay.position {
        // Where the user last put it, kept inside the game window.
        Some(p) => (
            (game.left + p.x).clamp(game.left, (game.left + game.width - width).max(game.left)),
            (game.top + p.y).clamp(game.top, (game.top + game.height - height).max(game.top)),
        ),
        // Default: same side as the cursor, next to the game's side panel.
        None => (default_left(anchor.cursor.0, width, game), game.top),
    };
    let x = how.avoid.map_or(x, |part| clear_of(x, width, part, game));
    let (x, y) = beside_pinned(&app, &window, (x, y), (width, height), how.avoid, game);
    let (mut height, in_place, pinned) = (height, how.in_place && already_shown, state.pinned.load(Ordering::SeqCst));
    let (x, y) = if !in_place {
        (x, y)
    } else if how.hold || (before.right - before.left - width).abs() <= 1 {
        (before.left, before.top)
    } else {
        // Another width: the usual place across the screen, the same height on it.
        (x, before.top)
    };
    let mut home = if in_place { *state.home.lock().unwrap() } else { None };
    let x = if let Some(both) = how.room {
        let both = window_size((both, 1.0), page_scale, game).0;
        let filters = Area { left: x, top: y, right: x + both / 2, bottom: if in_place { before.bottom } else { y + height } };
        // The same width: only its content changed, it stays as the user left it among the pinned ones.
        let others = if in_place && before.right - before.left == width { Vec::new() } else { other_overlays(&app, &window) };
        let left = with_prices(filters, both, &displays(&window), &others);
        if left == x || (in_place && lets_go(anchor, before, Area { left, right: left + width, ..before })) {
            x
        } else {
            home.get_or_insert(x);
            left
        }
    } else {
        home.take().unwrap_or(x)
    };
    if !pinned {
        *state.home.lock().unwrap() = home;
    }
    let (x, y) = if in_place {
        if how.down {
            let floor = floor_under(before, (x, x + width), &other_overlays(&app, &window), game_area(game));
            height = height.min((floor - before.top).max(1));
        }
        // With the prices, its place across the screen is decided: they may go on past the game, on the next display.
        let area = if how.room.is_some() { Area { left: x, right: x + width, ..game_area(game) } } else { game_area(game) };
        keep_place((x, y), (width, height), area)
    } else {
        (x, y)
    };

    crate::debug::line(format!(
        "[overlay] shown{}: {width}x{height} at {x},{y} (content {content_width:.0}x{content_height:.0}, page scale {page_scale:.3}, display scale {scale}, position {})",
        if state.pinned.load(Ordering::SeqCst) { " (pinned, kept as is)" } else { "" },
        if settings::current(&app).overlay.position.is_some() { "saved by the user" } else { "default" }
    ));
    // A pinned overlay keeps the position and size the user gave it.
    if !pinned && in_place && (how.hold || how.room.is_some()) {
        // Both at once: the filters don't go to their place in two steps.
        let hwnd = HWND(overlay_hwnd(&window).ok_or("no overlay handle")? as _);
        // SAFETY: valid window handle; neither activated nor raised.
        unsafe { SetWindowPos(hwnd, None, x, y, width, height, SWP_NOACTIVATE | SWP_NOZORDER) }.map_err(|e| e.to_string())?;
    } else if !pinned {
        window.set_size(PhysicalSize::new(width, height)).map_err(|e| e.to_string())?;
        window.set_position(PhysicalPosition::new(x, y)).map_err(|e| e.to_string())?;
    }
    if how.refit {
        return Ok(()); // On screen and watched already.
    }
    let hwnd = HWND(overlay_hwnd(&window).ok_or("no overlay handle")? as _);
    // SAFETY: valid window handle; show and raise without activating (the game keeps focus).
    // WS_EX_NOACTIVATE also keeps clicks on the overlay from activating it: the game stays in
    // front, so its "mute in background" option doesn't cut the sound.
    unsafe {
        let style = GetWindowLongPtrW(hwnd, GWL_EXSTYLE);
        if style & WS_EX_NOACTIVATE.0 as isize == 0 {
            SetWindowLongPtrW(hwnd, GWL_EXSTYLE, style | WS_EX_NOACTIVATE.0 as isize);
        }
        let _ = ShowWindow(hwnd, SW_SHOWNOACTIVATE);
        let _ = SetWindowPos(hwnd, Some(HWND_TOPMOST), 0, 0, 0, 0, SWP_NOMOVE | SWP_NOSIZE | SWP_NOACTIVATE);
    }

    state.visible.store(true, Ordering::SeqCst);
    let generation = state.generation.fetch_add(1, Ordering::SeqCst) + 1;
    let app = app.clone();
    std::thread::spawn(move || watch_cursor(app, generation, anchor, scale, already_shown.then_some(before)));
    Ok(())
}

/// The overlays left pinned on screen: the new one goes beside them rather than over them. `avoid`: see `Shown`.
fn beside_pinned(app: &AppHandle, window: &WebviewWindow, at: (i32, i32), size: (i32, i32), avoid: Option<(i32, i32)>, game: Rect) -> (i32, i32) {
    free_place(at, size, &other_overlays(app, window), avoid, game_area(game))
}

/// Where the overlays left pinned on screen are.
fn other_overlays(app: &AppHandle, window: &WebviewWindow) -> Vec<Area> {
    overlay_windows(app).iter().filter(|w| w.label() != window.label()).filter_map(overlay_hwnd).filter(|&hwnd| on_screen(hwnd)).map(area_of).collect()
}

/// The nearest place to `at`, inside the game, that covers these windows the least: at the same height when it
/// can be, else above or under them.
fn free_place(at: (i32, i32), (width, height): (i32, i32), others: &[Area], avoid: Option<(i32, i32)>, game: Area) -> (i32, i32) {
    let covered = |(x, y): (i32, i32), a: &Area| {
        i64::from(((x + width).min(a.right) - x.max(a.left)).max(0)) * i64::from(((y + height).min(a.bottom) - y.max(a.top)).max(0))
    };
    if others.iter().all(|a| covered(at, a) == 0) {
        return at;
    }
    let mut taken = others.to_vec();
    taken.extend(avoid.map(|(left, right)| Area { left, right, ..game }));
    let mut lefts = vec![at.0, game.left, game.right - width];
    let mut tops = vec![at.1, game.top, game.bottom - height];
    for a in &taken {
        lefts.extend([a.right, a.left - width]);
        tops.extend([a.bottom, a.top - height]);
    }
    lefts.retain(|&x| x >= game.left && x + width <= game.right);
    tops.retain(|&y| y >= game.top && y + height <= game.bottom);
    lefts
        .iter()
        .flat_map(|&x| tops.iter().map(move |&y| (x, y)))
        // Of two as good, the one on the right.
        .min_by_key(|&(x, y)| (taken.iter().map(|a| covered((x, y), a)).sum::<i64>(), (y - at.1).abs(), (x - at.0).abs(), -x))
        .unwrap_or(at)
}

/// The mouse, in screen pixels, for a window its page moves or resizes by hand.
#[tauri::command]
pub fn cursor_at() -> (i32, i32) {
    cursor_pos()
}

/// The user moved the overlay: saves its position (relative to the game window) for next time.
#[tauri::command]
pub fn remember_overlay_position(app: AppHandle, window: WebviewWindow) -> Result<(), String> {
    if !is_current(&app, &window) {
        return Ok(()); // A pinned overlay left on screen: its place is its own.
    }
    let game = win::game_client_rect().ok_or("game window not found")?;
    let pos = window.outer_position().map_err(|e| e.to_string())?;
    *app.state::<OverlayState>().home.lock().unwrap() = None;
    settings::update(&app, |s| {
        s.overlay.position = Some(settings::Offset { x: pos.x - game.left, y: pos.y - game.top });
        Ok(())
    })?;
    Ok(())
}

/// A box to type in got the focus in the overlay (on: true): the overlay takes the keyboard,
/// so what the user types goes to it, not to the game. Left (on: false): the game gets the
/// keyboard back and the overlay goes back to never taking it.
#[tauri::command]
pub fn overlay_keyboard(window: WebviewWindow, on: bool) -> Result<(), String> {
    use windows::Win32::UI::WindowsAndMessaging::SetForegroundWindow;
    let raw = overlay_hwnd(&window).ok_or("no overlay handle")?;
    let hwnd = HWND(raw as _);
    // SAFETY: a live window handle of this app.
    unsafe {
        let style = GetWindowLongPtrW(hwnd, GWL_EXSTYLE);
        if on {
            if !IsWindowVisible(hwnd).as_bool() {
                return Ok(()); // Closed meanwhile.
            }
            SetWindowLongPtrW(hwnd, GWL_EXSTYLE, style & !(WS_EX_NOACTIVATE.0 as isize));
            // The user just clicked the overlay: Windows lets it come to the front.
            let _ = SetForegroundWindow(hwnd);
        } else {
            SetWindowLongPtrW(hwnd, GWL_EXSTYLE, style | WS_EX_NOACTIVATE.0 as isize);
            give_keyboard_back(raw);
        }
    }
    Ok(())
}

/// Pinned overlay whose content changed (a currency ticked…): its height follows the content
/// (CSS pixels), as far as the bottom of the game window. Position and width are kept.
#[tauri::command]
pub fn fit_overlay_height(app: AppHandle, window: WebviewWindow, content_height: f64, page_scale: f64, stays: Option<bool>) -> Result<(), String> {
    if is_current(&app, &window) {
        app.state::<OverlayState>().stays.store(stays.unwrap_or_default(), Ordering::SeqCst);
    }
    let scale = self::page_scale(page_scale, &window)?;
    let pos = window.outer_position().map_err(|e| e.to_string())?;
    let size = window.outer_size().map_err(|e| e.to_string())?;
    let room = win::game_client_rect().map_or(i32::MAX, |game| game.top + game.height - pos.y).max(1);
    let height = ((content_height * scale).ceil() as i32).clamp(1, room) as u32;
    if height != size.height {
        window.set_size(PhysicalSize::new(size.width, height)).map_err(|e| e.to_string())?;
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
        hide(&app, "a button of the window");
    } else {
        close_left_behind(&app, &window);
    }
}

/// Closes the overlay. Why goes to the normal log, so that a report of an overlay that went away can
/// be explained: never what it showed.
pub fn hide(app: &AppHandle, reason: &str) {
    crate::labels::hide_labels(app.clone());
    let state = app.state::<OverlayState>();
    if is_visible(app) {
        let view = if state.stays.load(Ordering::SeqCst) { " (Advanced Trading or Crafting)" } else { "" };
        crate::log::line(format!("Overlay closed{view}: {reason}."));
        crate::debug::line(format!("[overlay] closed: {reason}"));
    }
    state.generation.fetch_add(1, Ordering::SeqCst);
    state.pinned.store(false, Ordering::SeqCst);
    state.visible.store(false, Ordering::SeqCst);
    let label = current_label(app);
    let _ = app.emit("overlay-hidden", &label);
    let Some(window) = app.get_webview_window(&label) else { return };
    // Shown with ShowWindow (to avoid stealing focus), so Tauri doesn't know it is
    // visible and its hide() would be a no-op: hide it the same way.
    if let Some(hwnd) = overlay_hwnd(&window) {
        // Closed while typing: Windows would pick the next window to put in front by itself.
        if foreground() == hwnd {
            give_keyboard_back(hwnd);
        }
        // SAFETY: valid window handle.
        let _ = unsafe { ShowWindow(HWND(hwnd as _), SW_HIDE) };
    }
}

fn area_of(hwnd: isize) -> Area {
    let RECT { left, top, right, bottom } = win::window_rect(hwnd);
    Area { left, top, right, bottom }
}

/// A window that goes with the overlay: another overlay, a note, the labels, or a drop-down list
/// (WebView2 opens it as a window of its own). Not the main window: going there is leaving the overlay.
fn goes_with_overlay(app: &AppHandle, hwnd: isize) -> bool {
    let root = win::root_owner(hwnd);
    let main = app.get_webview_window("main").and_then(|w| overlay_hwnd(&w));
    root != 0 && Some(root) != main && win::is_of_this_app(root)
}

/// Closes the overlay when it should (see `Watch`). One watcher at a time, from the overlay's
/// opening until it closes or is opened for something else. `before`: its place, if already shown.
fn watch_cursor(app: AppHandle, generation: u64, anchor: Anchor, scale: f64, before: Option<Area>) {
    let Some(window) = app.get_webview_window(&current_label(&app)) else { return };
    let overlay = overlay_hwnd(&window).unwrap_or_default();
    let game = win::find_game_window().map(|h| h.0 as isize).unwrap_or_default();
    let current = settings::current(&app);
    // Main and alternate keys alike.
    let sets = [&current.shortcuts, &current.alt_shortcuts];
    let keep_open: Vec<u16> =
        sets.iter().filter(|s| s.keep_open.is_set()).map(|s| s.keep_open.vk as u16).collect();
    // Holding the shortcut that opened the overlay keeps it open too (a mouse button bound to
    // a key, for instance): a mouse button is swallowed by the hook, so the hook tracks it.
    let openers: Vec<&crate::settings::Binding> = sets
        .iter()
        .flat_map(|shortcuts| {
            if anchor.trade {
                vec![if anchor.sticky { &shortcuts.trade_search } else { &shortcuts.trade_site }]
            } else if anchor.sticky {
                // The compare, Advanced Crafting and Advanced Trading keys open a sticky overlay too: any may be held.
                vec![&shortcuts.mod_check_sticky, &shortcuts.compare, &shortcuts.advanced_crafting, &shortcuts.advanced_trading]
            } else {
                vec![&shortcuts.mod_check]
            }
        })
        .filter(|b| b.is_set())
        .collect();
    let opener_held = || {
        openers.iter().any(|b| if b.is_mouse() { crate::hotkeys::action_button_held() } else { crate::hotkeys::key_held(b.vk as u16) })
    };
    let state = app.state::<OverlayState>();
    let is_current = || state.generation.load(Ordering::SeqCst) == generation;
    let started = Instant::now();
    let mut watch = Watch::new(
        if before.is_some() { cursor_pos() } else { anchor.cursor },
        before.unwrap_or_else(|| area_of(overlay)),
        before.is_some(),
        mouse_button_down(),
        CLOSE_DISTANCE * scale,
        scale,
    );

    let (reason, front) = loop {
        sleep(WATCH_INTERVAL);
        if !is_current() {
            return;
        }
        if win::find_game_window().is_none() {
            dismiss_without_game(&app);
            return;
        }
        let cursor = cursor_pos();
        let area = area_of(overlay); // Live: the user may have moved or resized it.
        let fg = foreground();
        let sample = Sample {
            now: started.elapsed(),
            front: match fg {
                0 => Front::Nothing,
                _ if fg == game => Front::Game,
                _ if fg == overlay || goes_with_overlay(&app, fg) => Front::Ours,
                _ => Front::Other,
            },
            cursor,
            area,
            over_ours: !area.contains(cursor) && goes_with_overlay(&app, win::window_at(cursor)),
            down: mouse_button_down(),
            // Released by the copy (Alt, the shortcut's key) but still held: counted as held.
            held: keep_open.iter().any(|&k| crate::hotkeys::key_held(k)) || opener_held() || crate::mod_check_repeating(),
            stays: anchor.sticky || state.stays.load(Ordering::SeqCst),
        };
        if state.pinned.load(Ordering::SeqCst) {
            watch.pinned(sample); // Only the close button closes it.
            continue;
        }
        if let Some(reason) = watch.step(sample) {
            break (reason, main_in_front(&app, fg));
        }
    };
    let detail = if reason == Reason::LeftGame && front { "the LazyPoe2 window came in front" } else { reason.text() };
    let resized = match watch.since_resize(started.elapsed()) {
        Some(ago) if ago < Duration::from_secs(5) => format!(", {} ms after a resize", ago.as_millis()),
        _ => String::new(),
    };
    if is_current() {
        hide(&app, &format!("{detail}{resized}"));
    }
}

fn main_in_front(app: &AppHandle, front: isize) -> bool {
    app.get_webview_window("main").and_then(|w| overlay_hwnd(&w)) == Some(front)
}

/// Called independently of cursor watchers: pinned windows left behind have no watcher.
pub fn dismiss_without_game(app: &AppHandle) {
    let state = app.state::<OverlayState>();
    let was_visible = is_visible(app);
    if !invalidate_missing_game(&state, win::find_game_window().is_some()) { return; }
    if was_visible {
        crate::log::line("Overlay closed: the game's window is gone.");
    }
    hide(app, "the game's window is gone");
    let (current, spare) = (current_label(app), state.spare.lock().unwrap().clone());
    for window in overlay_windows(app) {
        if let Some(hwnd) = overlay_hwnd(&window) {
            // SAFETY: live app-owned window; never activates another application.
            let _ = unsafe { ShowWindow(HWND(hwnd as _), SW_HIDE) };
        }
        // Left pinned: nothing would ever show it again.
        if window.label() != current && Some(window.label()) != spare.as_deref() {
            state.ready.lock().unwrap().remove(window.label());
            let _ = window.close();
        }
    }
    let _ = app.emit("overlay-hidden", Option::<String>::None);
    crate::labels::hide_labels(app.clone());
}
fn invalidate_missing_game(state: &OverlayState, game_exists: bool) -> bool {
    if game_exists || state.anchor.lock().unwrap().take().is_none() {
        return false;
    }
    state.generation.fetch_add(1, Ordering::SeqCst);
    state.visible.store(false, Ordering::SeqCst);
    state.pinned.store(false, Ordering::SeqCst);
    true
}

#[cfg(test)]
mod scale_tests {
    use super::*;

    const GAME: Rect = Rect { left: 0, top: 0, width: 3840, height: 2160 };
    /// Display scales (125, 150, 200, 225 %…) with Windows' text sizes.
    const DISPLAYS: [f64; 5] = [1.0, 1.25, 1.5, 2.0, 2.25];
    const TEXTS: [f64; 6] = [1.0, 1.25, 1.33, 1.5, 2.0, 2.25];

    #[test]
    fn the_window_holds_its_whole_content_at_any_text_size() {
        for display in DISPLAYS {
            for text in TEXTS {
                let page = usable_scale(display * text, display);
                let room = room(GAME, page);
                for zoom in [0.55, 0.985, 1.0, 1.7] {
                    // As the page asks for it: no wider nor taller than the room it was told.
                    let content = ((520.0 * zoom_in(520.0, zoom, &room)), 900.0_f64.min(room.height));
                    let (width, height) = window_size(content, page, GAME);
                    assert!(f64::from(width) / page >= content.0 - 0.02, "{display} {text} {zoom}: {width}");
                    assert!(f64::from(height) / page >= content.1 - 0.02, "{display} {text} {zoom}: {height}");
                    assert!(width <= GAME.width && height <= GAME.height);
                    // And no wider than needed.
                    assert!(f64::from(width) <= content.0 * page + 1.0);
                }
            }
        }
    }
    fn zoom_in(content: f64, zoom: f64, room: &Room) -> f64 {
        zoom.min(room.width / content)
    }

    #[test]
    fn the_reported_case_is_no_longer_cut() {
        // 4K at 150 %, text size 125 %: 780 pixels were given to a page that needs 975.
        assert_eq!(window_size((520.0, 800.0), 1.5 * 1.25, GAME), (975, 1500));
        assert_eq!(room(GAME, 1.875), Room { width: 2048.0, height: 1152.0 });
    }

    #[test]
    fn it_opens_inside_the_game_however_wide() {
        for game in [GAME, Rect { left: -1920, top: 0, width: 1920, height: 1080 }] {
            for width in [520, 780, 975, 1755, game.width] {
                for cursor in [game.left + 100, game.left + game.width - 100] {
                    let left = default_left(cursor, width, game);
                    assert!(left >= game.left && left + width <= game.left + game.width, "{width}: {left}");
                }
            }
        }
        // Beside the panels, as before, when there is room.
        assert_eq!(default_left(3000, 975, GAME), 3840 - 1332 - 975);
        assert_eq!(default_left(100, 975, GAME), 1332);
    }

    #[test]
    fn it_leaves_the_options_of_the_well_uncovered() {
        let game = Rect { left: 0, top: 0, width: 2560, height: 1440 };
        let well = (870, 1690);
        // Over them: the nearest side with room.
        assert_eq!(clear_of(888, 780, well, game), 90);
        assert_eq!(clear_of(1300, 780, well, game), 1690);
        // Already beside them: it stays.
        assert_eq!(clear_of(40, 780, well, game), 40);
        assert_eq!(clear_of(1700, 780, well, game), 1700);
        // Room on one side only, then on none: the user moves it.
        assert_eq!(clear_of(600, 780, (500, 1300), game), 1300);
        assert_eq!(clear_of(600, 1200, well, game), 600);
        // A game on the display at the left.
        assert_eq!(clear_of(-1500, 600, (-1300, -700), Rect { left: -1920, top: 0, width: 1920, height: 1080 }), -1900);
    }

    #[test]
    fn a_scale_the_page_cannot_have_is_ignored() {
        for wrong in [f64::NAN, f64::INFINITY, 0.0, -1.0, 1000.0] {
            assert_eq!(usable_scale(wrong, 1.5), 1.5);
        }
        assert_eq!(usable_scale(1.875, 1.5), 1.875);
    }
}

#[cfg(test)]
mod pinned_tests {
    use super::*;

    fn pinned() -> OverlayState {
        let state = OverlayState::default();
        state.visible.store(true, Ordering::SeqCst);
        state.pinned.store(true, Ordering::SeqCst);
        state
    }

    /// The bug: a key pressed before the other window was loaded took the pinned one.
    #[test]
    fn a_pinned_overlay_is_never_taken_for_another_window_still_loading() {
        let state = pinned();
        assert_eq!(state.turn(true), Turn::Prepare);
        *state.spare.lock().unwrap() = Some("overlay-1".into());
        assert_eq!(state.turn(true), Turn::Wait);
        state.ready.lock().unwrap().insert("overlay-1".into());
        assert_eq!(state.turn(true), Turn::TakeOver("overlay-1".into()));
        state.take_over("overlay-1".into());
        assert_eq!((state.current.lock().unwrap().as_str(), state.turn(true)), ("overlay-1", Turn::Current));
        // Pinned in its turn: another one again.
        state.visible.store(true, Ordering::SeqCst);
        state.pinned.store(true, Ordering::SeqCst);
        assert_eq!(state.turn(true), Turn::Prepare);
    }

    #[test]
    fn the_same_window_is_used_when_nothing_is_kept() {
        // Options: "replace the pinned item".
        assert_eq!(pinned().turn(false), Turn::Current);
        let closed = pinned();
        closed.visible.store(false, Ordering::SeqCst);
        assert_eq!(closed.turn(true), Turn::Current);
        assert_eq!(OverlayState::default().turn(true), Turn::Current);
    }

    const GAME: Area = Area { left: 0, top: 0, right: 2560, bottom: 1440 };
    fn window((x, y): (i32, i32), (w, h): (i32, i32)) -> Area {
        Area { left: x, top: y, right: x + w, bottom: y + h }
    }

    #[test]
    fn the_new_overlay_goes_beside_the_pinned_ones() {
        let (at, size) = ((290, 39), (666, 900));
        assert_eq!(free_place(at, size, &[], None, GAME), at);
        // Not in the way: it stays where the user put it.
        assert_eq!(free_place(at, size, &[window((1500, 39), size)], None, GAME), at);
        let mut open = vec![window(at, size)];
        for x in [956, 1622] {
            let place = free_place(at, size, &open, None, GAME);
            assert_eq!(place, (x, 39));
            open.push(window(place, size));
        }
        // No room at its right, room at its left.
        assert_eq!(free_place((1800, 0), size, &[window((1800, 0), size)], None, GAME), (1134, 0));
        // The options of the Well of Souls stay in sight too.
        assert_eq!(free_place(at, size, &[window(at, size)], Some((956, 1690)), GAME), (1690, 39));
    }

    #[test]
    fn without_room_beside_it_covers_as_little_as_it_can() {
        let game = Area { right: 1920, bottom: 1080, ..GAME };
        // Wide windows: under it rather than over it.
        assert_eq!(free_place((290, 39), (1100, 500), &[window((290, 39), (1100, 500))], None, game), (290, 539));
        // No free place at all: the least covered one, inside the game. It used to go to the left side, over most of it.
        let pinned = window((600, 0), (900, 1080));
        let place = free_place((600, 0), (900, 1080), &[pinned], None, game);
        assert_eq!(place, (0, 0));
        let pinned = window((290, 0), (900, 1080));
        assert_eq!(free_place((290, 0), (900, 1080), &[pinned], None, game), (1020, 0));
        // Larger than the game: where it was asked.
        assert_eq!(free_place((0, 0), (1920, 2000), &[pinned], None, game), (0, 0));
    }
}

#[cfg(test)]
mod prices_tests {
    use super::*;

    fn screen(left: i32, top: i32, width: i32, height: i32) -> Display {
        Display { area: Area { left, top, right: left + width, bottom: top + height }, scale: 1.0 }
    }
    fn at(left: i32, width: i32) -> Area {
        Area { left, top: 40, right: left + width, bottom: 900 }
    }

    #[test]
    fn the_prices_are_at_the_right_and_the_window_comes_back_just_enough() {
        for (w, h, width) in [(1920, 1080, 520), (2560, 1440, 780), (3840, 2160, 1040), (5120, 2160, 1040)] {
            let one = [screen(0, 0, w, h)];
            let left = |x: i32| with_prices(at(x, width), 2 * width, &one, &[]);
            assert_eq!(left(0), 0);
            // Just enough room, then one pixel short, against the edge, and dropped past it.
            assert_eq!(left(w - 2 * width), w - 2 * width);
            assert_eq!(left(w - 2 * width + 1), w - 2 * width);
            assert_eq!(left(w - width), w - 2 * width);
            assert_eq!(left(w - 30), w - 2 * width);
            // Past the left edge, by the user: as they left it.
            assert_eq!(left(-60), -60);
        }
    }

    #[test]
    fn they_go_on_past_the_edge_only_on_a_display_that_continues_there() {
        let main = screen(0, 0, 1920, 1080);
        let left = |next: Display| with_prices(at(1300, 520), 1040, &[next, main], &[]);
        assert_eq!(left(screen(1920, 0, 2560, 1440)), 1300);
        // Not at this height, at the left, another scale, or apart.
        assert_eq!(left(screen(1920, 500, 1920, 1080)), 880);
        assert_eq!(left(screen(1920, -300, 1920, 1080)), 880);
        assert_eq!(left(screen(-1920, 0, 1920, 1080)), 880);
        assert_eq!(left(Display { scale: 1.5, ..screen(1920, 0, 3840, 2160) }), 880);
        assert_eq!(left(screen(2000, 0, 1920, 1080)), 880);
        // A game on the display at the left goes on over the main one; dropped on the main one, its own edge counts.
        let both = [main, screen(-1920, 0, 1920, 1080)];
        assert_eq!(with_prices(at(-600, 520), 1040, &both, &[]), -600);
        assert_eq!(with_prices(at(1500, 520), 1040, &both, &[]), 880);
        // Taller than the display: only the part on it counts.
        assert_eq!(with_prices(Area { bottom: 1300, ..at(-600, 520) }, 1040, &both, &[]), -600);
        assert_eq!(with_prices(at(1300, 520), 1040, &[], &[]), 1300);
    }

    #[test]
    fn they_leave_a_pinned_overlay_uncovered_when_moving_across_is_enough() {
        let one = [screen(0, 0, 2560, 1440)];
        let left = |x: i32, others: &[Area]| with_prices(at(x, 520), 1040, &one, others);
        assert_eq!(left(900, &[at(1500, 520)]), 460);
        assert_eq!(left(900, &[at(1940, 520)]), 900);
        assert_eq!(left(300, &[at(100, 520)]), 620);
        // No such place: at the right all the same.
        assert_eq!(left(900, &[at(1500, 520), at(300, 520)]), 900);
        assert_eq!(left(2040, &[at(1000, 600)]), 1520);
        // One far under isn't covered; the window stops growing above it.
        let under = Area { left: 1500, top: 950, right: 2000, bottom: 1400 };
        assert_eq!(left(900, &[under]), 900);
        let game = one[0].area;
        assert_eq!(floor_under(at(900, 520), (900, 1940), &[under], game), 950);
        assert_eq!(floor_under(at(900, 520), (900, 1420), &[under], game), 1440);
    }

    #[test]
    fn the_page_asks_with_the_names_it_is_given() {
        let how: Shown = serde_json::from_str(r#"{"inPlace":true,"hold":true,"down":true,"room":1040}"#).unwrap();
        assert_eq!((how.in_place, how.hold, how.down, how.room), (true, true, true, Some(1040.0)));
        let how: Shown = serde_json::from_str(r#"{"inPlace":true}"#).unwrap();
        assert_eq!((how.hold, how.room), (false, None));
    }
}

#[cfg(test)]
mod lifecycle_tests {
    use super::*;

    #[test]
    fn game_exit_invalidates_visible_hidden_and_pinned_sessions() {
        for visible in [false, true] {
            for pinned in [false, true] {
                let state = OverlayState::default();
                *state.anchor.lock().unwrap() = Some(Anchor {
                    cursor: (-1600, 40),
                    game: Rect { left: -1920, top: -200, width: 1920, height: 1080 },
                    sticky: pinned, trade: false,
                });
                state.visible.store(visible, Ordering::SeqCst);
                state.pinned.store(pinned, Ordering::SeqCst);
                assert!(!invalidate_missing_game(&state, true));
                assert!(state.anchor.lock().unwrap().is_some());
                let generation = state.generation.load(Ordering::SeqCst);
                assert!(invalidate_missing_game(&state, false));
                assert!(state.anchor.lock().unwrap().is_none());
                assert!(!state.visible.load(Ordering::SeqCst));
                assert!(!state.pinned.load(Ordering::SeqCst));
                assert_ne!(state.generation.load(Ordering::SeqCst), generation);
                assert!(!invalidate_missing_game(&state, false));
            }
        }
    }
}