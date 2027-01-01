//! Notification-area (tray) icon. The app starts hidden: the main window only
//! appears (with its taskbar button) when opened from the tray, and closing it
//! hides it back to the tray.

use tauri::menu::{Menu, MenuItem};
use tauri::tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent};
use tauri::{App, AppHandle, Emitter, Manager, Window, WindowEvent};

const MAIN_LABEL: &str = "main";

pub fn show_main_window(app: &AppHandle) {
    if let Some(window) = app.get_webview_window(MAIN_LABEL) {
        let _ = window.unminimize();
        let _ = window.show();
        let _ = window.set_focus();
    }
}

/// The first setup or "What's new" opens the main window by itself: never while the game runs, whose place and
/// focus it would take. True when the window is there, opened now or already in use. Asked again once the game
/// is closed (the "game-closed" event, game_exit.rs); until then, what is waiting shows as soon as the player
/// opens the window.
#[tauri::command]
pub fn open_by_itself(app: AppHandle, setup: bool) -> bool {
    let Some(window) = app.get_webview_window(MAIN_LABEL) else { return false };
    if !window.is_visible().unwrap_or(false) {
        if crate::win::find_game_window().is_some() {
            return false;
        }
        show_main_window(&app);
    }
    if setup {
        // Once: a setup left unfinished doesn't open the window again.
        let _ = crate::settings::update(&app, |s| {
            s.setup_opened = true;
            Ok(())
        });
    }
    true
}

/// Gear button of the overlay: the main window, on its Options view. With a search: the options
/// searched for it (a line of the overlay pointing to its setting).
#[tauri::command]
pub fn open_options(app: AppHandle, search: Option<String>) {
    let payload = from_overlay(&app);
    show_main_window(&app);
    let _ = app.emit_to(MAIN_LABEL, "open-options", payload);
    if let Some(search) = search {
        let _ = app.emit_to(MAIN_LABEL, "options-search", search);
    }
}

/// "?" button of the overlay: the main window, on its Help view.
#[tauri::command]
pub fn open_help(app: AppHandle) {
    let payload = from_overlay(&app);
    show_main_window(&app);
    let _ = app.emit_to(MAIN_LABEL, "open-help", payload);
}

/// Opened from the overlay: "Back" in the main window goes back to it, and hides the main window
/// if it wasn't shown before.
fn from_overlay(app: &AppHandle) -> serde_json::Value {
    let was_visible = app.get_webview_window(MAIN_LABEL).and_then(|w| w.is_visible().ok()).unwrap_or(false);
    serde_json::json!({ "fromOverlay": true, "wasVisible": was_visible })
}

/// "Back" from options or help opened from the overlay: the overlay again, over the game.
#[tauri::command]
pub fn back_to_overlay(app: AppHandle, hide_main: bool) {
    if hide_main && let Some(window) = app.get_webview_window(MAIN_LABEL) {
        crate::note_overlay::lock_all(window.app_handle());
        let _ = window.hide();
    }
    crate::overlay::reopen(&app);
}

/// The main window's usual and smallest sizes (tauri.conf.json), in CSS pixels at Windows' normal text size.
const MIN_SIZE: (f64, f64) = (520.0, 360.0);

/// Windows' text size enlarges the main window's page, not the window: the window takes the same
/// enlargement, as far as the screen allows, so that as much of the page stays in view.
#[tauri::command]
pub fn fit_main_window(window: tauri::WebviewWindow, page_scale: f64) -> Result<(), String> {
    use tauri::{LogicalSize, PhysicalPosition};
    static LAST: std::sync::Mutex<f64> = std::sync::Mutex::new(1.0);
    let text = |e: tauri::Error| e.to_string();
    let display = window.scale_factor().map_err(text)?;
    // Windows' text size only enlarges: less is a page that hasn't followed its display yet.
    let enlarged = (crate::overlay::page_scale(page_scale, &window)? / display).max(1.0);
    let mut last = LAST.lock().unwrap();
    if (enlarged - *last).abs() < 0.01 {
        return Ok(());
    }
    let growth = enlarged / *last;
    *last = enlarged;
    let Some(monitor) = window.current_monitor().map_err(text)?.or(window.primary_monitor().map_err(text)?) else { return Ok(()) };
    let area = monitor.work_area();
    let room = area.size.to_logical::<f64>(display);
    let min = enlarged_size(MIN_SIZE, enlarged, (room.width, room.height));
    window.set_min_size(Some(LogicalSize::new(min.0, min.1))).map_err(text)?;
    if window.is_maximized().map_err(text)? {
        return Ok(());
    }
    let now = window.inner_size().map_err(text)?.to_logical::<f64>(display);
    let size = enlarged_size((now.width, now.height), growth, (room.width, room.height));
    let size = LogicalSize::new(size.0.max(min.0), size.1.max(min.1));
    window.set_size(size).map_err(text)?;
    // Larger, it must not go past the edges of the screen.
    let (at, size) = (window.outer_position().map_err(text)?, size.to_physical::<i32>(display));
    let (left, top) = (area.position.x, area.position.y);
    let x = at.x.min(left + area.size.width as i32 - size.width).max(left);
    let y = at.y.min(top + area.size.height as i32 - size.height).max(top);
    if (x, y) != (at.x, at.y) {
        window.set_position(PhysicalPosition::new(x, y)).map_err(text)?;
    }
    Ok(())
}

fn enlarged_size(size: (f64, f64), by: f64, room: (f64, f64)) -> (f64, f64) {
    ((size.0 * by).min(room.0), (size.1 * by).min(room.1))
}

pub fn create(app: &App) -> tauri::Result<()> {
    let open = MenuItem::with_id(app, "open", "Open LazyPoe2", true, None::<&str>)?;
    let quit = MenuItem::with_id(app, "quit", "Quit", true, None::<&str>)?;
    let menu = Menu::with_items(app, &[&open, &quit])?;

    let mut tray = TrayIconBuilder::with_id("main")
        .tooltip("LazyPoe2")
        .menu(&menu)
        .show_menu_on_left_click(false)
        .on_menu_event(|app, event| match event.id.as_ref() {
            "open" => show_main_window(app),
            "quit" => app.exit(0),
            _ => {}
        })
        .on_tray_icon_event(|tray, event| {
            if let TrayIconEvent::Click { button: MouseButton::Left, button_state: MouseButtonState::Up, .. } = event {
                show_main_window(tray.app_handle());
            }
        });
    if let Some(icon) = app.default_window_icon() {
        tray = tray.icon(icon.clone());
    }
    tray.build(app)?;
    Ok(())
}

/// Closing the main window hides it to the tray instead of quitting.
pub fn on_window_event(window: &Window, event: &WindowEvent) {
    if window.label() == MAIN_LABEL
        && match event {
            // Clicking a screen note can move the focus to it: the menu is still in use then.
            WindowEvent::Focused(false) => !crate::note_overlay::note_in_front(window.app_handle()),
            WindowEvent::CloseRequested { .. } | WindowEvent::Destroyed => true,
            _ => false,
        }
    {
        crate::note_overlay::lock_all(window.app_handle());
    }
    if let WindowEvent::CloseRequested { api, .. } = event
        && window.label() == MAIN_LABEL
    {
        api.prevent_close();
        crate::labels::hide_labels(window.app_handle().clone());
        crate::note_overlay::lock_all(window.app_handle());
        let _ = window.hide();
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn the_main_window_grows_with_the_text_and_stays_on_the_screen() {
        let screen = (1920.0, 1040.0);
        assert_eq!(enlarged_size((800.0, 600.0), 1.0, screen), (800.0, 600.0));
        assert_eq!(enlarged_size((800.0, 600.0), 1.25, screen), (1000.0, 750.0));
        assert_eq!(enlarged_size((800.0, 600.0), 2.25, screen), (1800.0, 1040.0));
        // A small screen: its smallest size never asks for more than the screen.
        assert_eq!(enlarged_size(MIN_SIZE, 2.25, (853.0, 440.0)), (853.0, 440.0));
    }
}
