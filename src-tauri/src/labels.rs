//! Price labels drawn over the game, beside the lines a screen read found (the Runeshape
//! tome's runes…): a transparent window the mouse goes through, hidden as soon as the
//! player presses a key, clicks or scrolls (the page may have changed), after a while (`SHOWN_FOR`), or
//! when the game is no longer in front. The screen is never captured from here: one key press, one
//! capture (lib.rs). Nothing is sent to the game.
//!
//! A gem without a quote has a button, "See the price" (LabelsView.vue). The window stays click-through
//! and never takes the focus: the mouse hook (hotkeys.rs) keeps a left click made exactly on a button from
//! the game and tells the window of it (`press`). Everywhere else the game gets the mouse as before.

use serde::{Deserialize, Serialize};
use std::sync::Mutex;
use std::sync::atomic::{AtomicBool, AtomicU64, Ordering};
use std::time::{Duration, Instant};
static SESSION: AtomicU64 = AtomicU64::new(0);
pub fn begin_session() -> u64 { SESSION.fetch_add(1, Ordering::SeqCst) + 1 }
pub fn session_current(session: u64) -> bool { SESSION.load(Ordering::SeqCst) == session }
use tauri::{AppHandle, Emitter, Manager, PhysicalPosition, PhysicalSize, WebviewWindow};
use windows::Win32::Foundation::{HWND, POINT};
use windows::Win32::UI::WindowsAndMessaging::{
    GA_ROOT, GWL_EXSTYLE, GetAncestor, GetForegroundWindow, GetWindowLongPtrW, HWND_TOPMOST, SW_HIDE, SW_SHOWNOACTIVATE, SWP_NOACTIVATE, SWP_NOMOVE, SWP_NOSIZE,
    SetWindowLongPtrW, SetWindowPos, ShowWindow, WindowFromPoint, WS_EX_LAYERED, WS_EX_NOACTIVATE, WS_EX_TRANSPARENT,
};

use crate::win;

pub const LABELS: &str = "labels";

/// How long the labels stay: time to read a list, without staying long over another page.
const SHOWN_FOR: Duration = Duration::from_secs(10);
/// With buttons among them: time to choose one too.
const SHOWN_WITH_BUTTONS: Duration = Duration::from_secs(20);
/// While a search the player clicked for is under way: a search and its listings take 15 s each at most.
const SHOWN_WHILE_BUSY: Duration = Duration::from_secs(45);
static SHOWN: AtomicBool = AtomicBool::new(false);
/// When the labels on screen leave by themselves.
static UNTIL: Mutex<Option<Instant>> = Mutex::new(None);
/// A search is under way for one of them.
static BUSY: AtomicBool = AtomicBool::new(false);
/// The buttons on screen, in screen pixels.
static BUTTONS: Mutex<Vec<Button>> = Mutex::new(Vec::new());

fn stay(from: Instant, during: Duration) {
    *UNTIL.lock().unwrap_or_else(|e| e.into_inner()) = Some(from + during);
}

fn time_left() -> Duration {
    UNTIL.lock().unwrap_or_else(|e| e.into_inner()).map_or(Duration::ZERO, |until| until.saturating_duration_since(Instant::now()))
}

/// A button among the labels, as the window drew it.
#[derive(Clone, Debug, Deserialize)]
pub struct Button {
    id: String,
    x: i32,
    y: i32,
    width: i32,
    height: i32,
}

fn button_at(buttons: &[Button], x: i32, y: i32) -> Option<&Button> {
    buttons.iter().find(|b| x >= b.x && y >= b.y && x < b.x + b.width && y < b.y + b.height)
}

fn button_under(x: i32, y: i32) -> Option<String> {
    let id = button_at(&BUTTONS.lock().unwrap_or_else(|e| e.into_inner()), x, y)?.id.clone();
    // Another window over the game there (a pinned overlay…) keeps its own clicks. The labels' window,
    // click-through, isn't seen by WindowFromPoint.
    // SAFETY: plain Win32 calls on a point.
    let game = unsafe { GetAncestor(WindowFromPoint(POINT { x, y }), GA_ROOT) == GetForegroundWindow() };
    game.then_some(id)
}

/// A left click at this place of the screen, from the mouse hook: true when it was on a button, and
/// is then not for the game. The labels stay for its answer.
pub fn press(app: &AppHandle, x: i32, y: i32) -> bool {
    if !shown() || input_seen() {
        return false;
    }
    let Some(id) = button_under(x, y) else { return false };
    BUSY.store(true, Ordering::SeqCst);
    stay(Instant::now(), SHOWN_WHILE_BUSY);
    let app = app.clone();
    // Not from the hook itself: it must answer Windows at once.
    std::thread::spawn(move || app.emit_to(LABELS, "label-press", id));
    true
}

/// Where the labels' window drew its buttons, and whether one of them waits for its answer.
#[tauri::command]
pub fn label_buttons(session: u64, buttons: Vec<Button>, busy: bool) {
    let Some(game) = win::game_client_rect() else { return };
    let mut current = BUTTONS.lock().unwrap_or_else(|e| e.into_inner());
    if !session_current(session) {
        return;
    }
    *current = buttons.into_iter().map(|b| Button { x: b.x + game.left, y: b.y + game.top, ..b }).collect();
    drop(current);
    let was_busy = BUSY.swap(busy, Ordering::SeqCst);
    if busy {
        stay(Instant::now(), SHOWN_WHILE_BUSY);
    } else if was_busy {
        // The answer is there: time to read it, and to choose another.
        stay(Instant::now(), SHOWN_WITH_BUTTONS);
    }
}

/// The player pressed a key, clicked or scrolled since the last screen read began. Only that: not
/// which key, nor how many times.
static INPUT_SEEN: AtomicBool = AtomicBool::new(false);
/// When labels last left the screen.
static CLEARED: Mutex<Option<Instant>> = Mutex::new(None);

/// Called by the input hooks: a single atomic write, the hiding is done by the labels' own thread.
pub fn note_input() {
    INPUT_SEEN.store(true, Ordering::SeqCst);
}

pub fn input_seen() -> bool {
    INPUT_SEEN.load(Ordering::SeqCst)
}

/// A new screen read: the labels of the last one go first, and the input is watched from now on.
pub fn start_read(app: &AppHandle) -> u64 {
    if SHOWN.load(Ordering::SeqCst) {
        hide_labels(app.clone());
    }
    INPUT_SEEN.store(false, Ordering::SeqCst);
    begin_session()
}

/// Labels are on screen.
pub fn shown() -> bool {
    SHOWN.load(Ordering::SeqCst)
}

/// Labels left the screen so recently that a capture could still hold them.
pub fn just_cleared() -> bool {
    CLEARED.lock().unwrap_or_else(|e| e.into_inner()).is_some_and(|at| at.elapsed() < Duration::from_millis(60))
}

fn must_hide(left: Duration, game_focused: bool, input: bool) -> bool {
    input || left.is_zero() || !game_focused
}

/// The labels of a read may be shown: no newer read nor cancellation, and the page it read is untouched.
fn may_show(current: bool, game_focused: bool, input: bool) -> bool {
    current && !must_hide(SHOWN_FOR, game_focused, input)
}

/// One label: its text at the right of a line read, in screen pixels.
#[derive(Clone, Debug, Deserialize, Serialize)]
pub struct Label {
    pub x: i32,
    pub y: i32,
    pub height: i32,
    pub text: String,
    /// Greyed: a reward without a price ("no price").
    #[serde(default)]
    pub muted: bool,
    /// The most expensive line of the list: drawn in the chosen colour.
    #[serde(default)]
    pub best: bool,
    /// The width of the stash cell this price is written in, at its bottom; 0: beside a line.
    #[serde(default)]
    pub cell: i32,
    /// A gem without a quote: its price is searched when the player clicks on this label.
    #[serde(default)]
    pub gem: Option<Gem>,
    /// The currency's picture, after the price; empty: none.
    #[serde(default)]
    pub icon: String,
    /// Smaller, under the text; empty: none.
    #[serde(default)]
    pub detail: String,
}

/// The gem a label can ask the trade site about.
#[derive(Clone, Debug, Deserialize, Serialize)]
pub struct Gem {
    pub name: String,
    /// None: the reward doesn't say it.
    pub level: Option<u32>,
    pub league: String,
}

/// The panel the labels are written in, past the edge of the game's window: one line for each label.
#[derive(Clone, Debug, Deserialize, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Column {
    /// Its left side, in screen pixels.
    pub x: i32,
    /// Where it must end when the game has no room there: before the lines it is about.
    pub left: i32,
    /// Something is in the way past the window: it goes before it.
    #[serde(default)]
    pub before: bool,
    /// From one line to the next.
    pub row: i32,
    /// The height of its letters; 0: from the space between two lines.
    #[serde(default)]
    pub size: i32,
    /// What it says above the lines. The tag is beside the title, or the note when `tag_below`; empty: none.
    pub title: String,
    pub tag: String,
    #[serde(default)]
    pub tag_below: bool,
    pub note: String,
}

#[derive(Clone, Serialize)]
struct LabelsEvent {
    session: u64,
    /// Positions relative to the labels window (the game's client area).
    labels: Vec<Label>,
    /// The names read, to find them again.
    names: Vec<String>,
    /// None: each label beside its own line.
    column: Option<Column>,
}

fn hwnd(window: &WebviewWindow) -> Option<HWND> {
    window.hwnd().ok().map(|h| HWND(h.0 as _))
}

/// Shows the labels over the game window, the mouse going through them.
#[tauri::command]
pub fn show_labels(app: AppHandle, labels: Vec<Label>, names: Vec<String>, column: Option<Column>, session: u64) -> Result<(), String> {
    let (window, game) = place_window(&app, session)?;
    let with_buttons = labels.iter().any(|l| l.gem.is_some());
    let relative = labels.into_iter().map(|l| Label { x: l.x - game.left, y: l.y - game.top, ..l }).collect();
    let column = column.map(|c| Column { x: c.x - game.left, left: c.left - game.left, ..c });
    let _ = app.emit_to(LABELS, "labels", LabelsEvent { session, labels: relative, names, column });
    open(&app, &window, session, with_buttons)
}

/// The labels' window over the game's, for a read whose page is untouched.
pub fn place_window(app: &AppHandle, session: u64) -> Result<(WebviewWindow, win::Rect), String> {
    if !may_show(session_current(session), win::is_game_focused(), input_seen()) { return Err("expired screen read".into()); }
    let window = app.get_webview_window(LABELS).ok_or("labels window missing")?;
    let game = win::game_client_rect().ok_or("no game window")?;
    window.set_size(PhysicalSize::new(game.width, game.height)).map_err(|e| e.to_string())?;
    window.set_position(PhysicalPosition::new(game.left, game.top)).map_err(|e| e.to_string())?;
    Ok((window, game))
}

/// Shows it, and hides it when it must be.
pub fn open(app: &AppHandle, window: &WebviewWindow, session: u64, with_buttons: bool) -> Result<(), String> {
    let hwnd = hwnd(window).ok_or("no labels window handle")?;
    // SAFETY: a live window handle of this app. Click-through (transparent to the mouse) and
    // never activated: the game keeps the focus and every click.
    unsafe {
        let style = GetWindowLongPtrW(hwnd, GWL_EXSTYLE);
        let wanted = (WS_EX_NOACTIVATE.0 | WS_EX_TRANSPARENT.0 | WS_EX_LAYERED.0) as isize;
        if style & wanted != wanted {
            SetWindowLongPtrW(hwnd, GWL_EXSTYLE, style | wanted);
        }
        let _ = ShowWindow(hwnd, SW_SHOWNOACTIVATE);
        let _ = SetWindowPos(hwnd, Some(HWND_TOPMOST), 0, 0, 0, 0, SWP_NOMOVE | SWP_NOSIZE | SWP_NOACTIVATE);
    }
    stay(Instant::now(), if with_buttons { SHOWN_WITH_BUTTONS } else { SHOWN_FOR });
    SHOWN.store(true, Ordering::SeqCst);
    // Cancelled meanwhile: nothing would hide them later.
    if !session_current(session) {
        hide_labels(app.clone());
        return Err("expired screen read".into());
    }
    let app = app.clone();
    std::thread::spawn(move || {
        let mut hovered = None;
        while session_current(session) {
            if must_hide(time_left(), win::is_game_focused(), input_seen()) {
                // Unless a new read began just now: it isn't cancelled.
                if end_session(session) {
                    clear(&app);
                }
                return;
            }
            if with_buttons {
                let (x, y) = win::cursor_pos();
                let under = button_under(x, y);
                if under != hovered {
                    let _ = app.emit_to(LABELS, "label-hover", &under);
                    hovered = under;
                }
            }
            std::thread::sleep(Duration::from_millis(15));
        }
    });
    crate::debug::line("[labels] shown");
    Ok(())
}

#[tauri::command]
pub fn hide_labels(app: AppHandle) {
    begin_session();
    clear(&app);
}

/// Ends this session; false when it isn't the current one anymore.
fn end_session(session: u64) -> bool {
    SESSION.compare_exchange(session, session + 1, Ordering::SeqCst, Ordering::SeqCst).is_ok()
}

/// Takes the labels off the screen.
fn clear(app: &AppHandle) {
    let was_shown = SHOWN.swap(false, Ordering::SeqCst);
    BUTTONS.lock().unwrap_or_else(|e| e.into_inner()).clear();
    BUSY.store(false, Ordering::SeqCst);
    let _ = app.emit("ocr-cancelled", ());
    if let Some(window) = app.get_webview_window(LABELS) {
        if let Some(hwnd) = hwnd(&window) {
            // SAFETY: a live window handle of this app.
            let _ = unsafe { ShowWindow(hwnd, SW_HIDE) };
        }
        if was_shown {
            *CLEARED.lock().unwrap_or_else(|e| e.into_inner()) = Some(Instant::now());
        }
        let _ = app.emit_to(LABELS, "labels", LabelsEvent { session: 0, labels: Vec::new(), names: Vec::new(), column: None });
        crate::debug::line("[labels] hidden");
    }
}

#[cfg(test)]
mod lifecycle_tests {
    use super::*;
    #[test]
    fn labels_go_after_the_delay_or_when_the_game_is_left() {
        assert!(!must_hide(SHOWN_FOR, true, false));
        assert!(!must_hide(Duration::from_millis(1), true, false));
        assert!(must_hide(Duration::ZERO, true, false));
        assert!(must_hide(SHOWN_FOR, false, false));
        assert!(must_hide(SHOWN_FOR, true, true));
    }
    /// The game keeps every click that isn't exactly on a button.
    #[test]
    fn only_a_button_takes_the_click() {
        let button = |id: &str, y| Button { id: id.into(), x: 100, y, width: 80, height: 20 };
        let buttons = [button("a", 200), button("b", 260)];
        let at = |x, y| button_at(&buttons, x, y).map(|b| b.id.as_str());
        assert_eq!((at(100, 200), at(179, 219), at(140, 270)), (Some("a"), Some("a"), Some("b")));
        for (x, y) in [(99, 210), (180, 210), (140, 199), (140, 220), (140, 240)] {
            assert_eq!(at(x, y), None);
        }
        assert!(button_at(&[], 140, 210).is_none());
    }
    #[test]
    fn labels_of_a_page_touched_during_its_read_never_show() {
        assert!(may_show(true, true, false));
        assert!(!may_show(true, true, true));
        assert!(!may_show(false, true, false));
        assert!(!may_show(true, false, false));
    }
    /// GGG's rule, one key press for one action: nothing here may look at the screen again.
    #[test]
    fn labels_never_capture_the_screen() {
        let code = include_str!("labels.rs").split("#[cfg(test)]").next().unwrap();
        assert!(!code.contains("capture("));
    }
    #[test]
    fn a_closed_session_cannot_publish_late_results() {
        let old = begin_session();
        let new = begin_session();
        assert!(!session_current(old));
        // The old labels' own thread, late, doesn't cancel the new read.
        assert!(!end_session(old));
        assert!(session_current(new));
        assert!(end_session(new));
        assert!(!session_current(new));
    }
}
