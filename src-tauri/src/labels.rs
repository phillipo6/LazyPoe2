//! Price labels drawn over the game, beside the lines a screen read found (the Runeshape
//! tome's runes…): a transparent window the mouse goes through, kept until those lines leave
//! the screen. Nothing is sent to the game.

use serde::{Deserialize, Serialize};
use tauri::{AppHandle, Emitter, Manager};

use crate::{ocr, win};

pub const LABELS: &str = "labels";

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
    /// The note of a list read again by itself: a green "OCR ON" dot shows it's running.
    #[serde(default)]
    pub live: bool,
    /// The most expensive line of the list: drawn in the chosen colour.
    #[serde(default)]
    pub best: bool,
}

/// The screen area to read again, in screen pixels.
#[derive(Clone, Copy, Debug, Deserialize, Serialize)]
pub struct Area {
    pub x: i32,
    pub y: i32,
    pub width: i32,
    pub height: i32,
}

#[derive(Clone, Serialize)]
struct LabelsEvent {
    /// Positions relative to the labels window (the game's client area).
    labels: Vec<Label>,
    /// The lines' area, for the window to check they're still there; screen pixels.
    watch: Option<Area>,
    /// The names read, to find them again.
    names: Vec<String>,
}

/// Shows the labels over the game window, the mouse going through them.
#[tauri::command]
pub fn show_labels(app: AppHandle, labels: Vec<Label>, watch: Area, names: Vec<String>) -> Result<(), String> {
    let window = app.get_webview_window(LABELS).ok_or("labels window missing")?;
    let game = win::game_client_rect().ok_or("no game window")?;
    let relative = labels.into_iter().map(|l| Label { x: l.x - game.left, y: l.y - game.top, ..l }).collect();
    let _ = app.emit_to(LABELS, "labels", LabelsEvent { labels: relative, watch: Some(watch), names });
    // Over the game's area, click-through (transparent to the mouse) and never activated: the
    // game keeps the focus and every click.
    win::show_click_through(&window, game)?;
    crate::debug::line("[labels] shown");
    Ok(())
}

#[tauri::command]
pub fn hide_labels(app: AppHandle) {
    if let Some(window) = app.get_webview_window(LABELS) {
        win::hide_window(&window);
        let _ = app.emit_to(LABELS, "labels", LabelsEvent { labels: Vec::new(), watch: None, names: Vec::new() });
        crate::debug::line("[labels] hidden");
    }
}

#[derive(Serialize)]
pub struct RegionRead {
    /// The game is in front: when it isn't, nothing is read.
    focused: bool,
    lines: Vec<ocr::Line>,
}

/// Cells across and down of an area's signature.
const GRID: i32 = 24;

/**
 * A cheap look at an area: the average brightness of each cell of a 24 × 24 grid (0-255),
 * to notice in a few milliseconds that it changed (the tome closed) without reading it.
 * Empty while the game isn't in front.
 */
#[tauri::command]
pub async fn region_signature(area: Area) -> Result<Vec<u8>, String> {
    tauri::async_runtime::spawn_blocking(move || {
        if !win::is_game_focused() {
            return Ok(Vec::new());
        }
        let rect = win::Rect { left: area.x, top: area.y, width: area.width, height: area.height };
        Ok(signature(&ocr::capture(rect)?))
    })
    .await
    .map_err(|e| e.to_string())?
}

fn signature(image: &ocr::Image) -> Vec<u8> {
    let (w, h) = (image.width.max(1), image.height.max(1));
    let mut sums = vec![0u64; (GRID * GRID) as usize];
    let mut counts = vec![0u64; (GRID * GRID) as usize];
    // Every second pixel each way: plenty for a cell's average.
    for y in (0..h).step_by(2) {
        let cy = (y * GRID / h) as usize;
        for x in (0..w).step_by(2) {
            let cx = (x * GRID / w) as usize;
            let i = ((y * w + x) * 4) as usize;
            let p = &image.pixels[i..i + 3];
            let light = (p[0] as u64 * 29 + p[1] as u64 * 150 + p[2] as u64 * 77) >> 8;
            sums[cy * GRID as usize + cx] += light;
            counts[cy * GRID as usize + cx] += 1;
        }
    }
    sums.iter().zip(&counts).map(|(s, c)| if *c > 0 { (s / c) as u8 } else { 0 }).collect()
}

/// Reads one area of the screen again (the labels' lines), only while the game is in front.
#[tauri::command]
pub async fn read_region(area: Area) -> Result<RegionRead, String> {
    tauri::async_runtime::spawn_blocking(move || {
        if !win::is_game_focused() {
            return Ok(RegionRead { focused: false, lines: Vec::new() });
        }
        let rect = win::Rect { left: area.x, top: area.y, width: area.width, height: area.height };
        let image = ocr::capture(rect)?;
        let lines = ocr::read_both(&image, "en", 2, (area.x, area.y))?;
        Ok(RegionRead { focused: true, lines })
    })
    .await
    .map_err(|e| e.to_string())?
}
