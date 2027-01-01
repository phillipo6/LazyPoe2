//! Lines added to LazyPoe2's own log (lazypoe2.log), marked [linux], so its diagnostic info has
//! them too. Lines written before that log is there wait until it is.

use std::io::Write;
use std::path::PathBuf;
use std::sync::{Mutex, OnceLock};
use std::time::{Duration, Instant};

use tauri::{AppHandle, Manager};

static PATH: OnceLock<PathBuf> = OnceLock::new();
static WAITING: Mutex<Vec<String>> = Mutex::new(Vec::new());
/// How long upstream's log is waited for.
const LIMIT: Duration = Duration::from_secs(30);

/// Upstream takes a log that is there when it starts for a sign that LazyPoe2 was used before, and
/// then shows no first setup: a new one is left for upstream to make, just after this.
pub fn init(app: &AppHandle) {
    let Ok(dir) = app.path().app_log_dir() else { return };
    let path = dir.join("lazypoe2.log");
    if path.exists() {
        return open(path);
    }
    std::thread::spawn(move || {
        let start = Instant::now();
        while !path.exists() && start.elapsed() < LIMIT {
            std::thread::sleep(Duration::from_millis(50));
        }
        let _ = std::fs::create_dir_all(&dir);
        open(path);
    });
}

/// From here on, lines are written at once.
fn open(path: PathBuf) {
    let mut waiting = WAITING.lock().unwrap_or_else(|e| e.into_inner());
    let _ = PATH.set(path);
    for entry in waiting.drain(..) {
        append(&entry);
    }
}

fn append(entry: &str) {
    let Some(path) = PATH.get() else { return };
    // One write, on a file opened for appending: never mixed with a line of upstream's log.
    if let Ok(mut file) = std::fs::OpenOptions::new().create(true).append(true).open(path) {
        let _ = file.write_all(format!("{entry}\n").as_bytes());
    }
}

pub fn line(message: impl AsRef<str>) {
    let t = crate::system::local_time();
    let entry = format!(
        "{:04}-{:02}-{:02} {:02}:{:02}:{:02} [linux] {}",
        t.year,
        t.month,
        t.day,
        t.hour,
        t.minute,
        t.second,
        message.as_ref()
    );
    if cfg!(debug_assertions) {
        eprintln!("{entry}");
    }
    let mut waiting = WAITING.lock().unwrap_or_else(|e| e.into_inner());
    if PATH.get().is_some() {
        drop(waiting);
        append(&entry);
    } else {
        waiting.push(entry);
    }
}
