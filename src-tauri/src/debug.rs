//! "Record a problem": a detailed log of what LazyPoe2 does (keys it reserves, shortcuts it
//! receives, the game window, item copies, the overlay, the craft shown…), written to its own
//! file while the user reproduces a problem, then copied as one report.
//!
//! Off by default and never kept on: it stops by itself after `MAX_DURATION` and at each start
//! (the state lives in memory only). It records LazyPoe2's own activity, never the keys typed.
//!
//! While it is on, a screenshot of the game that couldn't be recognised (alt_marks.rs) is kept beside the
//! report, never in it: `MOST_PICTURES` at most, deleted at the next recording, `PICTURES_KEPT` after the
//! end of this one, at the next start, or when the option that took them is turned off. Nothing is sent.

use std::fs::{self, OpenOptions};
use std::io::Write;
use std::path::{Path, PathBuf};
use std::sync::{Mutex, OnceLock};
use std::sync::atomic::{AtomicBool, AtomicU64, Ordering};
use std::time::{Duration, Instant};

use serde::Serialize;
use tauri::{AppHandle, Emitter, Manager};

use crate::log;

/// A recording stops by itself after this long.
const MAX_DURATION: Duration = Duration::from_secs(15 * 60);
/// Past this size, the recording stops (a stuck loop must not fill the disk).
const MAX_SIZE: u64 = 4 * 1024 * 1024;

static ON: AtomicBool = AtomicBool::new(false);
/// Bumped at each start, so an old auto-stop timer doesn't stop a newer recording.
static GENERATION: AtomicU64 = AtomicU64::new(0);
static STARTED: Mutex<Option<Instant>> = Mutex::new(None);
static WRITE: Mutex<()> = Mutex::new(());

const MOST_PICTURES: usize = 5;
/// How long the pictures stay once the recording is over.
const PICTURES_KEPT: Duration = Duration::from_secs(60 * 60);
/// Held while a picture is written or the folder deleted: none comes back after it.
static PICTURES: Mutex<()> = Mutex::new(());
static APP: OnceLock<AppHandle> = OnceLock::new();

/// True while a recording is on: callers skip building costly messages otherwise.
pub fn on() -> bool {
    ON.load(Ordering::Relaxed)
}

fn path() -> Option<PathBuf> {
    log::path().and_then(|p| p.parent()).map(|dir| dir.join("debug-report.txt"))
}

fn pictures_folder() -> Option<PathBuf> {
    path().map(|p| p.with_file_name("problem-pictures"))
}

/// At the start: no picture of an earlier run stays, nor those of the first beta of the Alt colours.
pub fn init(app: &AppHandle) {
    let _ = APP.set(app.clone());
    forget_pictures();
    if let Ok(dir) = app.path().app_local_data_dir() {
        let _ = fs::remove_dir_all(dir.join("alt-trial"));
    }
}

/// Tells the windows what changed.
fn tell() {
    if let Some(app) = APP.get() {
        let _ = app.emit("debug-changed", status());
    }
}

fn pictures(folder: &Path) -> Vec<PathBuf> {
    fs::read_dir(folder).into_iter().flatten().flatten().map(|f| f.path()).filter(|p| p.extension().is_some_and(|e| e == "png")).collect()
}

/// Keeps a picture with the recording under way; `wanted` is asked right before it is written.
pub fn keep_picture(name: &str, png: &[u8], wanted: impl Fn() -> bool) {
    let Some(folder) = pictures_folder() else { return };
    let saved = {
        let _guard = PICTURES.lock().unwrap_or_else(|e| e.into_inner());
        if !on() || !wanted() {
            return;
        }
        keep_file(&folder, name, png)
    };
    line(match saved {
        Ok(()) => format!("Picture kept on this computer, not in this report: problem-pictures\\{name}"),
        Err(e) => format!("Picture not kept: {e}"),
    });
    tell();
}

fn keep_file(folder: &Path, name: &str, png: &[u8]) -> std::io::Result<()> {
    fs::create_dir_all(folder)?;
    // Those without a tooltip go first (often no item at all), then by their name: the oldest.
    let mut kept = pictures(folder);
    kept.sort_by_key(|p| (!p.to_string_lossy().ends_with("no-tooltip.png"), p.clone()));
    let extra = (kept.len() + 1).saturating_sub(MOST_PICTURES);
    kept.iter().take(extra).for_each(|old| drop(fs::remove_file(old)));
    fs::write(folder.join(name), png)
}

/// Deletes the pictures kept, if any.
pub fn forget_pictures() {
    let Some(folder) = pictures_folder().filter(|f| f.exists()) else { return };
    {
        let _guard = PICTURES.lock().unwrap_or_else(|e| e.into_inner());
        let _ = fs::remove_dir_all(folder);
    }
    tell();
}

/// The recording is over: its pictures go in a while, unless a new one started (which deleted them).
fn forget_pictures_later() {
    let generation = GENERATION.load(Ordering::SeqCst);
    std::thread::spawn(move || {
        std::thread::sleep(PICTURES_KEPT);
        if GENERATION.load(Ordering::SeqCst) == generation {
            forget_pictures();
        }
    });
}

/// Replaces the user's profile folder in paths, so the report doesn't carry their Windows name.
pub fn anonymize(text: &str) -> String {
    match std::env::var("USERPROFILE") {
        Ok(profile) if !profile.is_empty() => text.replace(&profile, "%USERPROFILE%"),
        _ => text.to_string(),
    }
}

/// Appends a line to the recording, when one is on.
pub fn line(message: impl AsRef<str>) {
    if !on() {
        return;
    }
    let Some(path) = path() else { return };
    let elapsed = STARTED.lock().unwrap_or_else(|e| e.into_inner()).map(|s| s.elapsed()).unwrap_or_default();
    let _guard = WRITE.lock().unwrap_or_else(|e| e.into_inner());
    if fs::metadata(&path).is_ok_and(|m| m.len() > MAX_SIZE) {
        ON.store(false, Ordering::Relaxed);
        log::line("Problem recording stopped: the report is full.");
        forget_pictures_later();
        tell();
        return;
    }
    if let Ok(mut file) = OpenOptions::new().create(true).append(true).open(&path) {
        let ms = elapsed.as_millis();
        let _ = writeln!(file, "[{:>4}.{:03}] {}", ms / 1000, ms % 1000, anonymize(message.as_ref()));
    }
}

#[derive(Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct DebugStatus {
    recording: bool,
    /// Seconds left before it stops by itself.
    seconds_left: u64,
    /// Lines in the report file (0 when there is none).
    lines: usize,
    /// Pictures kept beside the report.
    pictures: usize,
}

fn status() -> DebugStatus {
    let left = STARTED
        .lock()
        .unwrap_or_else(|e| e.into_inner())
        .filter(|_| on())
        .map(|s| MAX_DURATION.saturating_sub(s.elapsed()).as_secs())
        .unwrap_or(0);
    let lines = path().and_then(|p| fs::read_to_string(p).ok()).map(|t| t.lines().count()).unwrap_or(0);
    let pictures = pictures_folder().map_or(0, |f| pictures(&f).len());
    DebugStatus { recording: on(), seconds_left: left, lines, pictures }
}

fn set(app: &AppHandle, recording: bool, reason: &str) {
    if recording {
        let generation = GENERATION.fetch_add(1, Ordering::SeqCst) + 1;
        if let Some(path) = path() {
            let _ = fs::write(&path, ""); // A new recording starts from an empty report.
        }
        forget_pictures();
        *STARTED.lock().unwrap_or_else(|e| e.into_inner()) = Some(Instant::now());
        ON.store(true, Ordering::Relaxed);
        line(format!("Recording started ({reason})."));
        line(crate::diagnostics::summary(app));
        crate::hotkeys::log_registered(app);
        log::line("Problem recording started.");
        let app = app.clone();
        std::thread::spawn(move || {
            std::thread::sleep(MAX_DURATION);
            if GENERATION.load(Ordering::SeqCst) == generation && on() {
                set(&app, false, "15 minutes passed");
            }
        });
    } else if on() {
        line(format!("Recording stopped ({reason})."));
        ON.store(false, Ordering::Relaxed);
        log::line("Problem recording stopped.");
        forget_pictures_later();
    }
    let _ = app.emit("debug-changed", status());
}

#[tauri::command]
pub fn debug_status() -> DebugStatus {
    status()
}

#[tauri::command]
pub fn debug_record(app: AppHandle, recording: bool) -> DebugStatus {
    set(&app, recording, if recording { "started by the user" } else { "stopped by the user" });
    status()
}

/// Lines from the frontend (what the overlay understood and showed).
#[tauri::command]
pub fn debug_line(message: String) {
    line(format!("[ui] {}", message.chars().take(20_000).collect::<String>()));
}

/// The whole report, to paste in a bug report: system summary, then the recording.
#[tauri::command]
pub fn debug_report(app: AppHandle) -> String {
    let recording = path().and_then(|p| fs::read_to_string(p).ok()).unwrap_or_default();
    let recording = if recording.trim().is_empty() { "(nothing recorded)".to_string() } else { recording };
    anonymize(&format!(
        "{}\n\n--- Problem recording ---\n{}",
        crate::diagnostics::summary(&app),
        recording.trim_end()
    ))
}

/// Opens the report file in the default text editor.
#[tauri::command]
pub fn open_debug_report(app: AppHandle) -> Result<(), String> {
    use tauri_plugin_opener::OpenerExt;
    let path = path().ok_or("no log folder")?;
    if !path.exists() {
        let _ = fs::write(&path, "");
    }
    app.opener().open_path(path.to_string_lossy(), None::<&str>).map_err(|e| e.to_string())
}

/// Opens the folder of the pictures kept.
#[tauri::command]
pub fn open_debug_pictures(app: AppHandle) -> Result<(), String> {
    use tauri_plugin_opener::OpenerExt;
    let folder = pictures_folder().filter(|f| f.exists()).ok_or("no picture is kept any more")?;
    app.opener().open_path(folder.to_string_lossy(), None::<&str>).map_err(|e| e.to_string())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn keeps_the_last_five_pictures_only() {
        let folder = std::env::temp_dir().join(format!("lazypoe2-pictures-{}", std::process::id()));
        let _ = fs::remove_dir_all(&folder);
        for n in 1..=8 {
            keep_file(&folder, &format!("2026-{n}.png"), b"png").unwrap();
        }
        let names = || {
            let mut names: Vec<_> = pictures(&folder).iter().map(|p| p.file_name().unwrap().to_string_lossy().into_owned()).collect();
            names.sort();
            names
        };
        assert_eq!(names(), ["2026-4.png", "2026-5.png", "2026-6.png", "2026-7.png", "2026-8.png"]);
        // Those without a tooltip don't push the others out one after the other.
        for n in 91..=94 {
            keep_file(&folder, &format!("2026-{n}-no-tooltip.png"), b"png").unwrap();
        }
        let left = names();
        let _ = fs::remove_dir_all(&folder);
        assert_eq!(left, ["2026-5.png", "2026-6.png", "2026-7.png", "2026-8.png", "2026-94-no-tooltip.png"]);
        assert!(pictures(&folder).is_empty());
    }

    /// Every way a recording starts or ends takes care of the pictures.
    #[test]
    fn pictures_never_outlive_their_recording_by_much() {
        let code = include_str!("debug.rs").replace('\r', "");
        let code = code.split("#[cfg(test)]").next().unwrap();
        let body = |name: &str| code.split(name).nth(1).unwrap().split("\n}\n").next().unwrap().to_string();
        assert_eq!(code.matches("ON.store(false").count(), code.matches("        forget_pictures_later();").count());
        assert!(body("fn set(").split("ON.store(true").next().unwrap().contains("forget_pictures();"));
        assert!(body("pub fn init(").contains("forget_pictures();"));
        assert!(body("pub fn debug_report(").contains("path()") && !body("pub fn debug_report(").contains("picture"));
    }

    #[test]
    fn anonymize_replaces_the_profile_folder() {
        let Ok(profile) = std::env::var("USERPROFILE") else { return };
        let text = format!(r"{profile}\AppData\Roaming\com.lazypoe2.app\settings.json");
        assert_eq!(anonymize(&text), r"%USERPROFILE%\AppData\Roaming\com.lazypoe2.app\settings.json");
    }
}
