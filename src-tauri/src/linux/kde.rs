//! KDE backend: what LazyPoe2 learns from KWin, Plasma's compositor. Wayland keeps apps from seeing
//! other windows or the cursor; a KWin script (loaded through KWin's own scripting interface)
//! sends them to LazyPoe2 over the session bus: where the game window is, whether it is in
//! front, the cursor position and the screens. Only the game's place and process id are sent,
//! never another window's title.
//!
//! Shortcuts: a second script registers LazyPoe2's keys with KWin while they should be active
//! (the game in front…), and is unloaded otherwise: KWin then keeps them from the game, as
//! RegisterHotKey does on Windows, and other apps get them back.
//!
//! Clipboard changes: Klipper (Plasma's clipboard history) signals each new entry, without
//! LazyPoe2 reading the clipboard.

use std::path::PathBuf;
use std::sync::atomic::{AtomicBool, AtomicU64, Ordering};
use std::sync::{Mutex, OnceLock};
use std::time::Duration;

use serde::Deserialize;
use tauri::AppHandle;
use zbus::blocking::Connection;

use super::{RECT as Bounds, Rect};

const SERVICE: &str = "com.lazypoe2.app.Bridge";
const OBJECT: &str = "/Bridge";
const TRACKER: &str = "lazypoe2-tracker";
const SHORTCUTS: &str = "lazypoe2-shortcuts";
const FOCUS: &str = "lazypoe2-focus";

#[derive(Clone, Deserialize)]
struct Game {
    pid: i64,
    x: i32,
    y: i32,
    w: i32,
    h: i32,
}

#[derive(Clone, Copy, Deserialize)]
pub struct Screen {
    pub x: i32,
    pub y: i32,
    pub w: i32,
    pub h: i32,
}

#[derive(Clone, Default, Deserialize)]
#[serde(rename_all = "camelCase")]
struct Windows {
    game: Option<Game>,
    game_active: bool,
    screens: Vec<Screen>,
}

static STATE: Mutex<Option<Windows>> = Mutex::new(None);
static CURSOR: Mutex<(i32, i32)> = Mutex::new((0, 0));
static CONNECTED: AtomicBool = AtomicBool::new(false);
static CONNECTION: OnceLock<Connection> = OnceLock::new();
static APP: OnceLock<AppHandle> = OnceLock::new();

fn state() -> Windows {
    STATE.lock().unwrap_or_else(|e| e.into_inner()).clone().unwrap_or_default()
}

/// The service the KWin scripts call.
struct Bridge;

#[zbus::interface(name = "com.lazypoe2.app.Bridge")]
impl Bridge {
    /// The windows changed (JSON from the tracker script).
    fn windows(&self, json: &str) {
        match serde_json::from_str::<Windows>(json) {
            Ok(windows) => {
                if !CONNECTED.swap(true, Ordering::SeqCst) {
                    crate::log::line("[kde] KWin script connected");
                }
                *STATE.lock().unwrap_or_else(|e| e.into_inner()) = Some(windows);
            }
            Err(e) => crate::log::line(format!("[kde] unexpected window report: {e}")),
        }
    }

    /// The cursor moved: "x,y" in logical pixels.
    fn cursor(&self, position: &str) {
        let mut parts = position.split(',').map(|p| p.trim().parse::<f64>().unwrap_or(0.0) as i32);
        if let (Some(x), Some(y)) = (parts.next(), parts.next()) {
            *CURSOR.lock().unwrap_or_else(|e| e.into_inner()) = (x, y);
        }
    }

    /// A LazyPoe2 shortcut was pressed (its name, from `set_shortcuts`).
    fn shortcut(&self, name: &str) {
        if let Some(app) = APP.get() {
            let (app, name) = (app.clone(), name.to_string());
            std::thread::spawn(move || crate::hotkeys::on_kwin_shortcut(&app, &name));
        }
    }
}

fn script_dir() -> PathBuf {
    let base = std::env::var_os("XDG_RUNTIME_DIR").map(PathBuf::from).unwrap_or_else(std::env::temp_dir);
    base.join("lazypoe2")
}

fn call<B: serde::Serialize + zbus::zvariant::DynamicType>(
    path: &str,
    interface: &str,
    method: &str,
    body: &B,
) -> Result<zbus::message::Message, String> {
    let conn = CONNECTION.get().ok_or("no session bus")?;
    conn.call_method(Some("org.kde.KWin"), path, Some(interface), method, body).map_err(|e| e.to_string())
}

fn unload(name: &str) {
    let _ = call("/Scripting", "org.kde.kwin.Scripting", "unloadScript", &(name,));
}

/// Loads and runs a KWin script (replacing one of the same name).
fn load(name: &str, source: &str) -> Result<(), String> {
    let dir = script_dir();
    std::fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
    let path = dir.join(format!("{name}.js"));
    std::fs::write(&path, source).map_err(|e| e.to_string())?;
    unload(name);
    let reply = call("/Scripting", "org.kde.kwin.Scripting", "loadScript", &(path.to_string_lossy().as_ref(), name))?;
    let id: i32 = reply.body().deserialize().map_err(|e| e.to_string())?;
    if id < 0 {
        return Err(format!("KWin refused the script {name}"));
    }
    // Not /Scripting/Script{id}.run: KWin reuses the number of a script just unloaded, whose
    // object may still answer at that path (the new script then never runs). start() runs every
    // script loaded and not running yet.
    call("/Scripting", "org.kde.kwin.Scripting", "start", &())?;
    Ok(())
}

/// What the scripts share: how to call LazyPoe2, and which window is the game.
const COMMON: &str = r#"
const SVC = "com.lazypoe2.app.Bridge", OBJ = "/Bridge", IFACE = "com.lazypoe2.app.Bridge";
function isGame(w) {
    if (!w) return false;
    const cls = ((w.resourceClass || "") + " " + (w.resourceName || "")).toLowerCase();
    return w.caption === "Path of Exile 2" || cls.indexOf("steam_app_2694490") >= 0 || cls.indexOf("pathofexile") >= 0;
}
function findGame() {
    const list = workspace.windowList();
    for (let i = 0; i < list.length; i++) if (isGame(list[i])) return list[i];
    return null;
}
"#;

const TRACKER_SOURCE: &str = r#"
let last = "";
function report() {
    const game = findGame();
    const active = workspace.activeWindow;
    const g = game ? game.clientGeometry : null;
    const s = {
        game: game ? { pid: game.pid, x: Math.round(g.x), y: Math.round(g.y), w: Math.round(g.width), h: Math.round(g.height) } : null,
        gameActive: !!(game && active === game),
        screens: workspace.screens.map(o => ({ x: Math.round(o.geometry.x), y: Math.round(o.geometry.y), w: Math.round(o.geometry.width), h: Math.round(o.geometry.height) })),
    };
    const json = JSON.stringify(s);
    if (json !== last) {
        last = json;
        callDBus(SVC, OBJ, IFACE, "Windows", json);
    }
}
function watch(w) {
    w.captionChanged.connect(report);
    w.frameGeometryChanged.connect(report);
}
workspace.windowList().forEach(watch);
workspace.windowAdded.connect(w => { watch(w); report(); });
workspace.windowRemoved.connect(report);
workspace.windowActivated.connect(report);
workspace.screensChanged.connect(report);
// The cursor: at most every 8 ms, but always on a screen's edge (the hot corner).
let sent = 0;
function cursor(always) {
    const p = workspace.cursorPos, now = Date.now();
    const edge = workspace.screens.some(o => p.x <= o.geometry.x + 2 || p.y <= o.geometry.y + 2 || p.x >= o.geometry.x + o.geometry.width - 3);
    if (!always && now - sent < 8 && !edge) return;
    sent = now;
    callDBus(SVC, OBJ, IFACE, "Cursor", Math.round(p.x) + "," + Math.round(p.y));
}
workspace.cursorPosChanged.connect(() => cursor(false));
report();
cursor(true); // Where it is now: known before the mouse first moves.
"#;

/// Starts the bridge: the service on the session bus, then the tracker script in KWin.
pub fn start(app: &AppHandle) {
    let _ = APP.set(app.clone());
    let built = zbus::blocking::connection::Builder::session()
        .and_then(|b| b.name(SERVICE))
        .and_then(|b| b.serve_at(OBJECT, Bridge))
        .and_then(|b| b.build());
    match built {
        Ok(conn) => {
            let _ = CONNECTION.set(conn);
        }
        Err(e) => {
            crate::log::line(format!("[kde] can't offer the bridge on the session bus: {e}"));
            return;
        }
    }
    // Leftovers of a run that didn't end cleanly.
    unload(SHORTCUTS);
    unload(FOCUS);
    let tracker = format!("{COMMON}{TRACKER_SOURCE}");
    if let Err(e) = load(TRACKER, &tracker) {
        crate::log::line(format!("[kde] KWin script not loaded: {e}"));
    }
    // Its first report can go to a LazyPoe2 just closed, still on the bus a moment: unanswered,
    // the script is loaded again (it reports what it sees when it starts).
    std::thread::spawn(move || {
        for _ in 0..5 {
            std::thread::sleep(Duration::from_secs(2));
            if CONNECTED.load(Ordering::SeqCst) {
                return;
            }
            let _ = load(TRACKER, &tracker);
        }
        crate::log::line("[kde] the KWin script doesn't answer");
    });
    std::thread::spawn(watch_klipper);
}

pub fn stop() {
    unload(SHORTCUTS);
    unload(FOCUS);
    unload(TRACKER);
}

pub fn connected() -> bool {
    CONNECTED.load(Ordering::SeqCst)
}

pub fn find_game_window() -> Option<isize> {
    state().game.map(|g| g.pid as isize)
}

pub fn is_game_focused() -> bool {
    let s = state();
    s.game.is_some() && s.game_active
}

pub fn game_client_rect() -> Option<Rect> {
    state().game.map(|g| Rect { left: g.x, top: g.y, width: g.w, height: g.h })
}

pub fn cursor_pos() -> (i32, i32) {
    *CURSOR.lock().unwrap_or_else(|e| e.into_inner())
}

fn bounds(s: &Screen) -> Bounds {
    Bounds { left: s.x, top: s.y, right: s.x + s.w, bottom: s.y + s.h }
}

/// The screen with this point on it.
pub fn screen_at(x: i32, y: i32) -> Option<Bounds> {
    let screens = state().screens;
    screens.iter().map(bounds).find(|b| x >= b.left && x < b.right && y >= b.top && y < b.bottom)
}

pub fn monitor_rect(x: i32, y: i32) -> Bounds {
    screen_at(x, y).or_else(|| state().screens.first().map(bounds)).unwrap_or_default()
}

/// Puts the game in front again (a one-off KWin script).
pub fn focus_game() {
    let source = format!("{COMMON}\nconst g = findGame();\nif (g) workspace.activeWindow = g;\n");
    if let Err(e) = load(FOCUS, &source) {
        crate::debug::line(format!("[kde] couldn't put the game in front: {e}"));
        return;
    }
    std::thread::spawn(|| {
        std::thread::sleep(Duration::from_millis(500));
        unload(FOCUS);
    });
}

static SHORTCUTS_NOW: Mutex<Vec<(String, String)>> = Mutex::new(Vec::new());

/// The shortcuts KWin holds for LazyPoe2 (name, Qt key sequence such as "Alt+V"); none: the
/// shortcut script is unloaded and the keys are free again.
pub fn set_shortcuts(shortcuts: &[(String, String)]) {
    let mut now = SHORTCUTS_NOW.lock().unwrap_or_else(|e| e.into_inner());
    if now.as_slice() == shortcuts {
        return;
    }
    *now = shortcuts.to_vec();
    if shortcuts.is_empty() {
        unload(SHORTCUTS);
        return;
    }
    let mut source = String::from(COMMON);
    for (name, keys) in shortcuts {
        // The key sequence is part of the action's name: KWin remembers an action's keys, so a
        // changed key must be a new action.
        let action = serde_json::to_string(&format!("LazyPoe2 {name}")).unwrap_or_default();
        let name = serde_json::to_string(name).unwrap_or_default();
        let keys = serde_json::to_string(keys).unwrap_or_default();
        source.push_str(&format!(
            "registerShortcut({action}, {action}, {keys}, function () {{ callDBus(SVC, OBJ, IFACE, \"Shortcut\", {name}); }});\n"
        ));
    }
    if let Err(e) = load(SHORTCUTS, &source) {
        crate::log::line(format!("[kde] shortcuts not given to KWin: {e}"));
    }
}

static CLIPBOARD_CHANGES: AtomicU64 = AtomicU64::new(0);
static CLIPBOARD_WATCHED: AtomicBool = AtomicBool::new(false);

fn watch_klipper() {
    let Some(conn) = CONNECTION.get() else { return };
    let klipper = conn
        .call_method(
            Some("org.freedesktop.DBus"),
            "/org/freedesktop/DBus",
            Some("org.freedesktop.DBus"),
            "NameHasOwner",
            &("org.kde.klipper",),
        )
        .ok()
        .and_then(|m| m.body().deserialize::<bool>().ok())
        .unwrap_or(false);
    if !klipper {
        crate::log::line("[kde] Klipper isn't running: the item copy waits a fixed time instead");
        return;
    }
    let rule = zbus::MatchRule::builder()
        .msg_type(zbus::message::Type::Signal)
        .interface("org.kde.klipper.klipper")
        .and_then(|b| b.member("clipboardHistoryUpdated"))
        .map(|b| b.build());
    let Ok(rule) = rule else { return };
    let Ok(messages) = zbus::blocking::MessageIterator::for_match_rule(rule, conn, None) else {
        crate::log::line("[kde] Klipper not watched: the item copy waits a fixed time instead");
        return;
    };
    CLIPBOARD_WATCHED.store(true, Ordering::SeqCst);
    for message in messages {
        if message.is_ok() {
            CLIPBOARD_CHANGES.fetch_add(1, Ordering::SeqCst);
        }
    }
    CLIPBOARD_WATCHED.store(false, Ordering::SeqCst);
}

pub fn clipboard_watched() -> bool {
    CLIPBOARD_WATCHED.load(Ordering::SeqCst)
}

pub fn clipboard_sequence() -> Option<u64> {
    clipboard_watched().then(|| CLIPBOARD_CHANGES.load(Ordering::SeqCst))
}

/// SIGTERM (logout, `kill`) and SIGINT.
fn quit_signals() -> libc::sigset_t {
    // SAFETY: a zeroed signal set, initialised by sigemptyset before use.
    unsafe {
        let mut set: libc::sigset_t = std::mem::zeroed();
        libc::sigemptyset(&mut set);
        libc::sigaddset(&mut set, libc::SIGTERM);
        libc::sigaddset(&mut set, libc::SIGINT);
        set
    }
}

/// The quit signals are kept for one thread (every thread made later inherits this mask), so the
/// app can quit cleanly: KWin then gives LazyPoe2's keys back.
pub fn block_quit_signals() {
    let set = quit_signals();
    // SAFETY: an initialised signal set; the old mask isn't asked for.
    unsafe { libc::pthread_sigmask(libc::SIG_BLOCK, &set, std::ptr::null_mut()) };
}

pub fn wait_for_quit_signal(app: AppHandle) {
    std::thread::spawn(move || {
        let set = quit_signals();
        let mut signal = 0;
        // SAFETY: sigwait reads an initialised set and writes the signal number.
        unsafe { libc::sigwait(&set, &mut signal) };
        crate::log::line(format!("[linux] signal {signal}: quitting"));
        stop();
        app.exit(0);
    });
}
