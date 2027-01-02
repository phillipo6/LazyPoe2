//! Prices of the Ritual's rewards ("Favours" window), with the screen read key. Work in progress, OFF until the
//! user chooses it: GGG hasn't agreed to this use of its pictures, and the option says so before its Download button
//! (src/ritual/RitualSettings.vue). Until then no picture is asked, and the window isn't looked for.
//!
//! One capture for one key press, the one of the screen read (lib.rs). Nothing is sent to the game, nothing
//! drawn over it can be clicked. What is chosen here stays in a folder of its own, not in the settings.

mod pictures;
mod reader;

use std::collections::HashMap;
use std::path::{Path, PathBuf};
use std::sync::atomic::{AtomicBool, AtomicU64, Ordering};
use std::sync::{Arc, Mutex, MutexGuard};
use std::time::{Duration, Instant};

use serde::Serialize;
use serde_json::Value;
use tauri::{AppHandle, Emitter, Manager};

use crate::ocr::{Image, Line};
use crate::{labels, win};
use pictures::{Progress, Set, Stop};
use reader::{Picture, Reward};

fn lock<T>(of: &Mutex<T>) -> MutexGuard<'_, T> {
    of.lock().unwrap_or_else(|e| e.into_inner())
}

fn dir(app: &AppHandle) -> Result<PathBuf, String> {
    app.path().app_local_data_dir().map(|d| d.join("ritual-beta")).map_err(|e| e.to_string())
}

// ---------- The option and the download

/// The download in progress, or how the last one ended.
#[derive(Clone, Debug, Default, Serialize)]
struct Job {
    running: bool,
    /// The user asked for every picture again: the ones in use stay meanwhile.
    again: bool,
    progress: Progress,
    error: Option<String>,
    /// Seconds the server asked to wait, still to go.
    wait: Option<u64>,
}

static JOB: Mutex<Option<Job>> = Mutex::new(None);
/// Counts the downloads: one that isn't the last anymore stops.
static TURN: AtomicU64 = AtomicU64::new(0);
static WAIT_UNTIL: Mutex<Option<Instant>> = Mutex::new(None);
type Loaded = Arc<(Set, Vec<Picture>)>;
/// The pictures in use, read from the disk once.
static LOADED: Mutex<Option<Loaded>> = Mutex::new(None);

#[derive(Clone, Serialize)]
pub struct Status {
    on: bool,
    set: Option<Set>,
    job: Option<Job>,
    /// Stopped before its end: pictures already there, and how many it wants.
    unfinished: Option<(usize, usize)>,
    /// Where they are kept.
    folder: String,
}

/// Off until the user chose it: this file is written by `set_on` alone.
fn chosen(dir: &Path) -> bool {
    dir.join("on").exists()
}
fn is_on(app: &AppHandle) -> bool {
    dir(app).is_ok_and(|d| chosen(&d))
}

fn set_on(app: &AppHandle, on: bool) -> Result<(), String> {
    let dir = dir(app)?;
    if on {
        return std::fs::create_dir_all(&dir).and_then(|()| std::fs::write(dir.join("on"), b"")).map_err(|e| e.to_string());
    }
    match std::fs::remove_file(dir.join("on")) {
        Err(e) if e.kind() != std::io::ErrorKind::NotFound => Err(e.to_string()),
        _ => Ok(()),
    }
}

fn loaded(app: &AppHandle) -> Option<Loaded> {
    let mut kept = lock(&LOADED);
    if kept.is_none() {
        *kept = pictures::load(&dir(app).ok()?).map(Arc::new);
    }
    kept.clone()
}

fn waiting() -> Option<u64> {
    lock(&WAIT_UNTIL).map(|until| until.saturating_duration_since(Instant::now()).as_secs()).filter(|s| *s > 0)
}

fn status(app: &AppHandle) -> Status {
    let folder = dir(app).unwrap_or_default();
    let job = lock(&JOB).clone().map(|job| Job { wait: waiting(), ..job });
    let running = job.as_ref().is_some_and(|j| j.running);
    let unfinished = if running { None } else { pictures::unfinished(&folder) };
    let on = is_on(app);
    // Off: what is kept is only described, the pictures stay on the disk.
    let set = if on { loaded(app).map(|l| l.0.clone()) } else { pictures::about(&folder) };
    Status { on, set, job, unfinished, folder: folder.display().to_string() }
}

fn tell(app: &AppHandle) {
    let _ = app.emit("ritual-status", status(app));
}

#[tauri::command]
pub fn ritual_status(app: AppHandle) -> Status {
    status(&app)
}

/// Turns the option on and downloads what is missing. Only from a button of the options, after what it says there.
/// `again`: the list and every picture, the ones in use staying until the new ones are all there.
#[tauri::command]
pub fn ritual_download(app: AppHandle, league: String, again: bool) -> Result<Status, String> {
    let folder = dir(&app)?;
    if waiting().is_none() && !lock(&JOB).as_ref().is_some_and(|j| j.running) {
        set_on(&app, true)?;
        if again {
            pictures::forget_unfinished(&folder);
        }
        let turn = TURN.fetch_add(1, Ordering::SeqCst) + 1;
        *lock(&JOB) = Some(Job { running: true, again, ..Job::default() });
        let app = app.clone();
        tauri::async_runtime::spawn(async move {
            let current = || TURN.load(Ordering::SeqCst) == turn;
            let start = Instant::now();
            let progress = |p: Progress| {
                if current() {
                    if let Some(job) = lock(&JOB).as_mut() {
                        job.progress = p;
                    }
                    tell(&app);
                }
            };
            let end = pictures::download(&folder, &league, || !current(), progress).await;
            if !current() {
                // Cancelled: what it had is dropped, once it doesn't write anymore.
                if !lock(&JOB).as_ref().is_some_and(|j| j.running) {
                    pictures::forget_unfinished(&folder);
                }
                return tell(&app);
            }
            match end {
                Ok(set) => {
                    crate::log::line(format!("Ritual pictures: {} ready in {} s.", set.count, start.elapsed().as_secs()));
                    *lock(&LOADED) = None;
                    *lock(&JOB) = None;
                }
                Err(stop) => {
                    let error = match stop {
                        Stop::Cancelled => None,
                        Stop::Wait(seconds) => {
                            *lock(&WAIT_UNTIL) = Some(Instant::now() + Duration::from_secs(seconds));
                            Some("The server asks to wait. Nothing more was asked.".to_string())
                        }
                        Stop::Failed(why) => Some(why),
                    };
                    crate::log::line("Ritual pictures: the download stopped.");
                    if let Some(job) = lock(&JOB).as_mut() {
                        job.running = false;
                        job.error = error;
                    }
                }
            }
            tell(&app);
        });
    }
    Ok(status(&app))
}

/// Stops the download and drops what it had. Without pictures already in use, the option goes off again.
#[tauri::command]
pub fn ritual_cancel(app: AppHandle) -> Result<Status, String> {
    TURN.fetch_add(1, Ordering::SeqCst);
    let was_running = lock(&JOB).take().is_some_and(|j| j.running);
    if !was_running {
        pictures::forget_unfinished(&dir(&app)?);
    }
    if loaded(&app).is_none() {
        set_on(&app, false)?;
    }
    tell(&app);
    let mut now = status(&app);
    // About to be dropped by the download itself.
    now.unfinished = None;
    Ok(now)
}

/// The option on again (its pictures are still there) or off, with or without its pictures.
#[tauri::command]
pub fn ritual_turn(app: AppHandle, on: bool, delete: bool) -> Result<Status, String> {
    if on && loaded(&app).is_none() {
        // Missing or damaged: they are asked for again.
        let _ = pictures::delete(&dir(&app)?);
        tell(&app);
        return Err("The pictures aren't there.".into());
    }
    set_on(&app, on)?;
    if !on {
        TURN.fetch_add(1, Ordering::SeqCst);
        *lock(&JOB) = None;
        *lock(&LOADED) = None;
        if delete {
            pictures::delete(&dir(&app)?)?;
        }
    }
    tell(&app);
    Ok(status(&app))
}

// ---------- The read

#[derive(Clone, Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Favours {
    /// "ready" or "missing" (its pictures).
    state: &'static str,
    /// Right side and top of the grid, and its cells, in screen pixels.
    right: i32,
    top: i32,
    bottom: i32,
    cell: i32,
    rewards: Vec<Reward>,
}

/// The Favours window in the image of a screen read, and its rewards. None: another screen, read as usual, or the
/// option is off: then the window isn't even looked for.
pub fn favours(app: &AppHandle, image: &Image, lines: &[Line], origin: (i32, i32)) -> Option<Favours> {
    if !is_on(app) {
        return None;
    }
    let start = Instant::now();
    let grid = reader::window(image, lines, origin)?;
    let set = loaded(app);
    let rewards = set.as_ref().map(|s| reader::rewards(image, &grid, &s.1, origin)).unwrap_or_default();
    crate::log::line(format!("Ritual: {} rewards, {} named, in {} ms.", rewards.len(), rewards.iter().filter(|r| r.name.is_some()).count(), start.elapsed().as_millis()));
    crate::debug::line(format!("[ritual] likeness and lead: {}", rewards.iter().map(|r| format!("{:.2}/{:.2}", r.score, r.lead)).collect::<Vec<_>>().join(" ")));
    Some(Favours {
        state: if set.is_none() { "missing" } else { "ready" },
        right: grid.right() + origin.0,
        top: grid.y as i32 + origin.1,
        bottom: grid.bottom() + origin.1,
        cell: grid.cell.round() as i32,
        rewards,
    })
}

/// Draws the prices (src/ritual/RitualLayer.vue) in the labels' window, which the mouse goes through; they leave as
/// every label does (labels.rs), and also stay away while the mouse is on a reward: the game writes about it there.
#[tauri::command]
pub fn show_ritual(app: AppHandle, session: u64, layer: Value, rewards: Vec<(i32, i32, i32, i32)>) -> Result<(), String> {
    let (window, game) = labels::place_window(&app, session)?;
    let _ = app.emit_to(labels::LABELS, "ritual", serde_json::json!({ "session": session, "left": game.left, "top": game.top, "layer": layer }));
    labels::open(&app, &window, session, true)?;
    std::thread::spawn(move || {
        let mut before = false;
        while labels::session_current(session) {
            let (x, y) = win::cursor_pos();
            let over = rewards.iter().any(|r| x >= r.0 && y >= r.1 && x < r.0 + r.2 && y < r.1 + r.3);
            if over != before {
                let _ = app.emit_to(labels::LABELS, "ritual-hover", over);
                before = over;
            }
            std::thread::sleep(Duration::from_millis(30));
        }
    });
    Ok(())
}

// ---------- The prices of uniques (the omens' are with the others, src/prices.ts)

/// One unique on one base: its value in the league's primary currency.
#[derive(Clone, Debug, Serialize, PartialEq)]
pub struct Quote {
    base: String,
    value: f64,
    listings: u64,
    corrupted: bool,
    /// A value of its modifiers can be twice another copy's.
    wide: bool,
}

#[derive(Clone, Debug, Serialize)]
pub struct Quotes {
    league: String,
    /// Milliseconds since 1970.
    at: u64,
    quotes: HashMap<String, Vec<Quote>>,
}

static QUOTES: Mutex<Option<Quotes>> = Mutex::new(None);
static ASKING: AtomicBool = AtomicBool::new(false);
static ASKED: Mutex<Option<Instant>> = Mutex::new(None);
const FRESH: u64 = 3_600_000;

/// "(5-30)% of…": the largest is at least twice the smallest.
fn is_wide(text: &str) -> bool {
    text.split('(').skip(1).filter_map(|part| part.split(')').next()).any(|range| {
        let Some(at) = range.char_indices().skip(1).find(|(_, c)| *c == '-').map(|(i, _)| i) else { return false };
        match (range[..at].trim().parse::<f64>(), range[at + 1..].trim().parse::<f64>()) {
            (Ok(a), Ok(b)) => a.abs().max(b.abs()) > 0.0 && a.abs().min(b.abs()) * 2.0 <= a.abs().max(b.abs()),
            _ => false,
        }
    })
}

fn quotes(overview: &Value, into: &mut HashMap<String, Vec<Quote>>) {
    for line in overview["lines"].as_array().into_iter().flatten() {
        let (Some(name), Some(value)) = (line["name"].as_str(), line["primaryValue"].as_f64().filter(|v| v.is_finite() && *v > 0.0)) else { continue };
        let wide = line["explicitModifiers"].as_array().into_iter().flatten().filter_map(|m| m["text"].as_str()).any(is_wide);
        into.entry(name.to_string()).or_default().push(Quote {
            base: line["baseType"].as_str().unwrap_or("").to_string(),
            value,
            listings: line["listingCount"].as_u64().unwrap_or(0),
            corrupted: line["corrupted"].as_bool().unwrap_or(false),
            wide,
        });
    }
}

/// poe.ninja's prices of uniques, asked at most once an hour, and only with the option on. Older ones are given at
/// once while they are asked again.
#[tauri::command]
pub async fn ritual_quotes(app: AppHandle, league: String) -> Result<Quotes, String> {
    if !is_on(&app) {
        return Err("off".into());
    }
    let kept = lock(&QUOTES).clone().filter(|q| q.league == league);
    let now = std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).map_or(0, |d| d.as_millis() as u64);
    if let Some(kept) = kept {
        if now.saturating_sub(kept.at) >= FRESH {
            tauri::async_runtime::spawn(ask_quotes(league));
        }
        return Ok(kept);
    }
    ask_quotes(league.clone()).await;
    lock(&QUOTES).clone().filter(|q| q.league == league).ok_or_else(|| "no prices".into())
}

async fn ask_quotes(league: String) {
    // One at a time, and not again right after a failure.
    let soon = lock(&ASKED).is_some_and(|at| at.elapsed() < Duration::from_secs(60)) && lock(&QUOTES).as_ref().is_none_or(|q| q.league == league);
    if soon || ASKING.swap(true, Ordering::SeqCst) {
        return;
    }
    *lock(&ASKED) = Some(Instant::now());
    let mut found = HashMap::new();
    let mut whole = true;
    for kind in pictures::UNIQUE_KINDS {
        match crate::prices::unique_overview(&league, kind).await {
            Ok(overview) => quotes(&overview, &mut found),
            Err(_) => whole = false,
        }
    }
    if whole && !found.is_empty() {
        let at = std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).map_or(0, |d| d.as_millis() as u64);
        *lock(&QUOTES) = Some(Quotes { league, at, quotes: found });
    }
    ASKING.store(false, Ordering::SeqCst);
}

#[cfg(test)]
mod tests;
