//! Unexpected errors (a Rust panic, or an error in the interface): written to the log, then
//! shown in the main window with "Report the bug" and "Copy diagnostic info", like LazyScreen.
//! Nothing is sent anywhere: the user decides to report it.
//!
//! The error is also kept in crash.txt until it is shown, so one that closed the app is
//! shown at the next start, and one that happens in game waits until the window is opened
//! (popping a window over the game would take its focus).

use std::fs;
use std::path::PathBuf;
use std::sync::Mutex;
use std::time::{Duration, Instant};

use tauri::{AppHandle, Emitter, Manager};

use crate::log;

/// Same error again within this time: logged, but not shown again.
const REPEAT_DELAY: Duration = Duration::from_secs(30);
static LAST: Mutex<Option<(String, Instant)>> = Mutex::new(None);

fn pending_path(app: &AppHandle) -> Option<PathBuf> {
    app.path().app_log_dir().ok().map(|dir| dir.join("crash.txt"))
}

/// Logs the error and tells the main window (shown now if it is open, else when it opens).
pub fn report(app: &AppHandle, message: &str, details: &str) {
    // Shown and copied into a bug report: without the user's Windows name (as the log, see log.rs).
    let message = &crate::debug::anonymize(message);
    log::line(format!("[crash] {message}"));
    if !details.is_empty() {
        log::line(format!("[crash] {details}"));
    }
    {
        let mut last = LAST.lock().unwrap_or_else(|e| e.into_inner());
        if let Some((text, at)) = last.as_ref()
            && text == message
            && at.elapsed() < REPEAT_DELAY
        {
            return;
        }
        *last = Some((message.to_string(), Instant::now()));
    }
    if let Some(path) = pending_path(app) {
        let _ = fs::write(path, message);
    }
    let _ = app.emit_to("main", "app-crash", ());
}

/// Catches Rust panics (any thread): they are logged and reported instead of lost.
pub fn install(app: &AppHandle) {
    let app = app.clone();
    let default = std::panic::take_hook();
    std::panic::set_hook(Box::new(move |info| {
        let message = info
            .payload()
            .downcast_ref::<&str>()
            .map(|s| s.to_string())
            .or_else(|| info.payload().downcast_ref::<String>().cloned())
            .unwrap_or_else(|| "unknown error".into());
        let place = info.location().map(|l| format!(" ({}:{})", l.file(), l.line())).unwrap_or_default();
        let thread = std::thread::current().name().unwrap_or("unnamed").to_string();
        report(&app, &format!("{message}{place}"), &format!("in thread {thread}"));
        default(info);
    }));
}

/// An error caught by the interface (a window's script).
#[tauri::command]
pub fn report_crash(app: AppHandle, message: String, details: String) {
    let cut = |s: &str, n: usize| s.chars().take(n).collect::<String>();
    report(&app, &format!("[ui] {}", cut(&message, 300)), &cut(&details, 1500));
}

/// The error waiting to be shown, if any; it is then forgotten.
#[tauri::command]
pub fn take_pending_crash(app: AppHandle) -> Option<String> {
    let path = pending_path(&app)?;
    let text = fs::read_to_string(&path).ok()?;
    let _ = fs::remove_file(&path);
    Some(text)
}

