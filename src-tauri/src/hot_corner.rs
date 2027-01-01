//! Hot corner: keeping the mouse in the top-left or top-right corner of a screen opens the
//! main window. Only reads the cursor position, like any desktop utility.

use std::thread::sleep;
use std::time::{Duration, Instant};

use tauri::AppHandle;

use crate::{settings, tray, win};

/// How close to the corner the cursor must be, in pixels.
const MARGIN: i32 = 2;

fn in_corner(corner: &str) -> bool {
    let (x, y) = win::cursor_pos();
    let screen = win::monitor_rect(x, y);
    let top = y <= screen.top + MARGIN;
    match corner {
        "topRight" => top && x >= screen.right - 1 - MARGIN,
        _ => top && x <= screen.left + MARGIN,
    }
}

pub fn start(app: AppHandle) {
    std::thread::spawn(move || {
        let mut entered: Option<Instant> = None;
        let mut fired = false;
        loop {
            sleep(Duration::from_millis(50));
            let hot = settings::read(&app, |s| s.hot_corner.clone());
            let allowed = hot.enabled && (hot.in_game || !win::is_game_focused());
            if !allowed || !in_corner(&hot.corner) {
                entered = None;
                fired = false;
                continue;
            }
            let since = *entered.get_or_insert_with(Instant::now);
            // Opens once per visit to the corner.
            if !fired && since.elapsed() >= Duration::from_millis(hot.delay_ms as u64) {
                fired = true;
                tray::show_main_window(&app);
            }
        }
    });
}
