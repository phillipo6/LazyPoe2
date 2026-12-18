//! "Copy diagnostic info": a report to paste into a bug report. Version, system, the game
//! window, settings and the end of the log; no donor name or code, nothing personal.

use tauri::AppHandle;

use crate::{log, settings, supporter, win};

/// Version, system, game window and settings: the head of both reports.
pub fn summary(app: &AppHandle) -> String {
    let s = settings::current(app);
    let shortcuts = &s.shortcuts;
    let game = match win::game_client_rect() {
        Some(r) => format!("found, client area {}x{}", r.width, r.height),
        None => "not running".into(),
    };
    [
        format!("LazyPoe2 {}", app.package_info().version),
        format!("System: {}", win::os_version()),
        #[cfg(target_os = "linux")]
        format!("Linux: {}", win::describe()),
        format!("Game window: {game}"),
        format!(
            "Shortcuts: mod check = {}, stays open = {}, screen read = {}, price check = {}, trade site = {}, compare = {}, keep open = {}, close = {}",
            shortcuts.mod_check.label,
            shortcuts.mod_check_sticky.label,
            shortcuts.screen_read.label,
            shortcuts.trade_search.label,
            shortcuts.trade_site.label,
            shortcuts.compare.label,
            shortcuts.keep_open.label,
            shortcuts.close_overlay.label
        ),
        format!(
            "Overlay: scale {:.2}, position {}",
            s.overlay.scale,
            if s.overlay.position.is_some() { "saved" } else { "default" }
        ),
        format!("Default currencies: {}", s.default_currencies.join(", ")),
        format!("Update check: {}", if s.check_updates { "daily" } else { "off" }),
        format!("Supporter: {}", if supporter::is_supporter(&s) { "yes" } else { "no" }),
        format!(
            "Shortcuts (codes): mod check = {}, stays open = {}, price check = {}, trade site = {}, keep open = {}, close = {}, show window = {}",
            shortcut_code(&shortcuts.mod_check),
            shortcut_code(&shortcuts.mod_check_sticky),
            shortcut_code(&shortcuts.trade_search),
            shortcut_code(&shortcuts.trade_site),
            shortcut_code(&shortcuts.keep_open),
            shortcut_code(&shortcuts.close_overlay),
            shortcut_code(&shortcuts.show_window)
        ),
        {
            let alt = &s.alt_shortcuts;
            let set: Vec<String> = [
                ("mod check", &alt.mod_check),
                ("stays open", &alt.mod_check_sticky),
                ("screen read", &alt.screen_read),
                ("price check", &alt.trade_search),
                ("trade site", &alt.trade_site),
                ("compare", &alt.compare),
                ("keep open", &alt.keep_open),
                ("close", &alt.close_overlay),
                ("show window", &alt.show_window),
                ("hideout", &alt.hideout),
            ]
            .iter()
            .filter(|(_, b)| b.is_set())
            .map(|(name, b)| format!("{name} = {}", shortcut_code(b)))
            .collect();
            format!("Alternate shortcuts: {}", if set.is_empty() { "none".into() } else { set.join(", ") })
        },
        format!(
            "Trade-site login (travel to hideout): {}",
            if crate::trade_session::get(app).is_some() { "saved (value never shown)" } else { "none" }
        ),
        format!(
            "Chat commands (against GGG's rules, opt-in): {}{}",
            if s.chat_commands { "ON" } else { "off" },
            if s.chat_commands { format!(", /hideout = {}", shortcut_code(&shortcuts.hideout)) } else { String::new() }
        ),
        format!("Language: {}", s.language),
    ]
    .join("\n")
}

fn shortcut_code(binding: &settings::Binding) -> String {
    if binding.is_set() {
        format!("{} ({}, vk {})", binding.label, binding.code, binding.vk)
    } else {
        "none".into()
    }
}

#[tauri::command]
pub fn diagnostic_info(app: AppHandle) -> String {
    [summary(&app), String::new(), "--- End of the log ---".into(), log::tail(60)].join("\n")
}

/// Opens the log file in the default text editor.
#[tauri::command]
pub fn open_log(app: AppHandle) -> Result<(), String> {
    use tauri_plugin_opener::OpenerExt;
    let path = log::path().ok_or("no log file")?;
    if !path.exists() {
        log::line("Log opened from the settings.");
    }
    app.opener().open_path(path.to_string_lossy(), None::<&str>).map_err(|e| e.to_string())
}
