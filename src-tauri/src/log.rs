//! Log file (lazypoe2.log in the app's log folder): startup, errors and notable events,
//! so a bug report can include what happened. Nothing personal is written to it.

use std::fs::{self, OpenOptions};
use std::io::Write;
use std::path::{Path, PathBuf};
use std::sync::{Mutex, OnceLock};

use tauri::{AppHandle, Manager};
use windows::Win32::System::SystemInformation::GetLocalTime;

/// Past this size, the log is renamed to lazypoe2.old.log and a new one starts.
const MAX_SIZE: u64 = 512 * 1024;

static PATH: OnceLock<PathBuf> = OnceLock::new();
/// Whether a log was already there when this run opened it.
static EARLIER: OnceLock<bool> = OnceLock::new();
static WRITE: Mutex<()> = Mutex::new(());

fn rotate_if_needed(path: &Path, incoming_bytes: u64, max_size: u64) {
    if fs::metadata(path).is_ok_and(|m| m.len() > 0 && m.len().saturating_add(incoming_bytes) > max_size) {
        let old = path.with_file_name("lazypoe2.old.log");
        let _ = fs::rename(path, &old);
    }
}

fn append_line(path: &Path, entry: &str, max_size: u64) {
    rotate_if_needed(path, entry.len() as u64 + 1, max_size);
    if let Ok(mut file) = OpenOptions::new().create(true).append(true).open(path) {
        let _ = writeln!(file, "{entry}");
    }
}

pub fn init(app: &AppHandle) {
    if PATH.get().is_some() {
        return;
    }
    let Ok(dir) = app.path().app_log_dir() else { return };
    let _ = fs::create_dir_all(&dir);
    let path = dir.join("lazypoe2.log");
    // One that can't be looked at counts as there.
    let _ = EARLIER.set([&path, &path.with_file_name("lazypoe2.old.log")].iter().any(|p| !matches!(p.try_exists(), Ok(false))));
    {
        let _guard = WRITE.lock().unwrap_or_else(|e| e.into_inner());
        rotate_if_needed(&path, 0, MAX_SIZE);
    }
    let _ = PATH.set(path);
}

pub fn path() -> Option<&'static PathBuf> {
    PATH.get()
}

/// True when LazyPoe2 was already started on this computer before this run; also when it isn't known.
pub fn ran_before() -> bool {
    EARLIER.get().copied().unwrap_or(true)
}

fn timestamp() -> String {
    // SAFETY: plain Win32 call, no arguments.
    let t = unsafe { GetLocalTime() };
    format!("{:04}-{:02}-{:02} {:02}:{:02}:{:02}", t.wYear, t.wMonth, t.wDay, t.wHour, t.wMinute, t.wSecond)
}

/// The time as the start of a file's name, sorted by date.
pub fn file_time() -> String {
    // SAFETY: plain Win32 call, no arguments.
    let t = unsafe { GetLocalTime() };
    format!("{:04}{:02}{:02}-{:02}{:02}{:02}-{:03}", t.wYear, t.wMonth, t.wDay, t.wHour, t.wMinute, t.wSecond, t.wMilliseconds)
}

/// What is written: an error from Windows or from the updater can hold a path, so the user's Windows name.
fn entry(message: &str) -> String {
    format!("{} {}", timestamp(), crate::debug::anonymize(message))
}

/// Appends a line to the log (and to the console in development), rotating under lock past MAX_SIZE.
pub fn line(message: impl AsRef<str>) {
    let message = message.as_ref();
    #[cfg(debug_assertions)]
    eprintln!("{message}");
    let Some(path) = PATH.get() else { return };
    let entry = entry(message);
    let _guard = WRITE.lock().unwrap_or_else(|e| e.into_inner());
    append_line(path, &entry, MAX_SIZE);
}

/// The last `count` lines of the log.
pub fn tail(count: usize) -> String {
    let text = PATH.get().and_then(|p| fs::read_to_string(p).ok()).unwrap_or_default();
    let lines: Vec<&str> = text.lines().collect();
    lines[lines.len().saturating_sub(count)..].join("\n")
}

/// Lets the frontend log its own errors (an item it couldn't read, an update that failed…).
#[tauri::command]
pub fn log_message(message: String) {
    line(format!("[ui] {}", message.chars().take(500).collect::<String>()));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_path_in_an_error_never_shows_the_windows_name() {
        let profile = std::env::var("USERPROFILE").unwrap();
        let line = entry(&format!("[ui] Update install failed: can't write {profile}\\AppData\\Local\\Temp\\setup.exe"));
        assert!(line.ends_with(r"can't write %USERPROFILE%\AppData\Local\Temp\setup.exe"), "{line}");
    }

    #[test]
    fn runtime_log_rotates_and_stays_bounded() {
        let dir = std::env::temp_dir().join(format!("lazypoe2-log-test-{}", std::process::id()));
        let _ = fs::remove_dir_all(&dir);
        fs::create_dir_all(&dir).unwrap();
        let path = dir.join("lazypoe2.log");
        let old = dir.join("lazypoe2.old.log");
        let max_size = 64;

        append_line(&path, "2026-01-01 00:00:01 first line", max_size);
        append_line(&path, "2026-01-01 00:00:02 second line", max_size);
        assert!(!old.exists());
        assert!(fs::metadata(&path).unwrap().len() <= max_size);

        // Next line would exceed max_size -> rotates current log to lazypoe2.old.log.
        append_line(&path, "2026-01-01 00:00:03 third line triggers rotation", max_size);
        assert!(old.exists());
        assert!(fs::read_to_string(&old).unwrap().contains("first line"));
        let active = fs::read_to_string(&path).unwrap();
        assert!(active.contains("third line"));
        assert!(!active.contains("first line"));
        assert!(fs::metadata(&path).unwrap().len() <= max_size);

        // Subsequent rotation replaces lazypoe2.old.log and keeps active log bounded.
        append_line(&path, "2026-01-01 00:00:04 fourth line rotates again", max_size);
        assert!(fs::read_to_string(&old).unwrap().contains("third line"));
        assert!(fs::read_to_string(&path).unwrap().contains("fourth line"));
        assert!(fs::metadata(&path).unwrap().len() <= max_size);

        let _ = fs::remove_dir_all(&dir);
    }
}
