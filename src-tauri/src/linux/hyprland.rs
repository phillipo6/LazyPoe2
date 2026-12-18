//! Linux, Hyprland backend: the helpers `win.rs` gives on Windows: the game window, the window in
//! front, the cursor, keys held, our windows' placement and the keys sent for the item copy.
//!
//! Everything goes through Hyprland's own socket (see `hypr.rs`): the compositor knows every
//! window, where the cursor is and which keys are held, like Windows does. Read-only queries,
//! except the one item copy per key press (Ctrl+C sent to the game window) and our own windows.
//! Positions are Hyprland's layout pixels (logical pixels), for the game and our windows alike.

use std::sync::Mutex;
use std::time::{Duration, Instant};

use tauri::{AppHandle, WebviewWindow};

use super::hypr::{self, lua, lua_str};
use super::{RECT, Rect, keys, layer};

/// Lua: `isgame(w)`, true for the game's window. Proton names it after the Steam app (2694490);
/// the standalone client under Wine keeps the game's title, on an XWayland window (a native
/// window with that title is something else: a file manager open on the game's folder…).
const IS_GAME: &str = r#"local function isgame(w) return w ~= nil and w.mapped and (w.class == "steam_app_2694490" or (w.xwayland and w.title == "Path of Exile 2")) end"#;

fn parse_handle(text: &str) -> Option<isize> {
    let hex = text.trim().strip_prefix("0x")?;
    usize::from_str_radix(hex, 16).ok().filter(|&h| h != 0).map(|h| h as isize)
}

fn selector(handle: isize) -> String {
    format!("\"address:0x{:x}\"", handle as usize)
}

/// Parses "a,b,c,d" into four numbers.
fn four(text: &str) -> Option<[i32; 4]> {
    let v: Vec<i32> = text.split(',').filter_map(|n| n.trim().parse::<f64>().ok().map(|f| f.floor() as i32)).collect();
    (v.len() == 4).then(|| [v[0], v[1], v[2], v[3]])
}

/// The game's window, by its Hyprland address.
pub fn find_game_window() -> Option<isize> {
    let code = format!(
        "{IS_GAME} for _, w in ipairs(hl.get_windows()) do if isgame(w) then return w.address end end return ''"
    );
    lua(&code).ok().and_then(|a| parse_handle(&a))
}

/// The window in front (its address; 0 when none).
pub fn foreground() -> isize {
    lua("local w = hl.get_active_window() return w and w.address or ''")
        .ok()
        .and_then(|a| parse_handle(&a))
        .unwrap_or(0)
}

/// True when the game window is in front.
pub fn is_game_focused() -> bool {
    lua(&format!("{IS_GAME} return isgame(hl.get_active_window()) and '1' or '0'")).is_ok_and(|a| a == "1")
}

/// The game window's area on screen.
pub fn game_client_rect() -> Option<Rect> {
    let code = format!(
        "{IS_GAME} for _, w in ipairs(hl.get_windows()) do if isgame(w) then \
         return w.at.x .. ',' .. w.at.y .. ',' .. w.size.x .. ',' .. w.size.y end end return ''"
    );
    let [left, top, width, height] = four(&lua(&code).ok()?)?;
    Some(Rect { left, top, width, height })
}

/// A window's rectangle on screen, by its address (empty if it's gone).
pub fn window_rect(handle: isize) -> RECT {
    if handle < 0 {
        return layer::rect_of_handle(handle)
            .map(|r| RECT { left: r.left, top: r.top, right: r.left + r.width, bottom: r.top + r.height })
            .unwrap_or_default();
    }
    let code = format!(
        "local w = hl.get_window({}) if not w then return '' end \
         return w.at.x .. ',' .. w.at.y .. ',' .. w.size.x .. ',' .. w.size.y",
        selector(handle)
    );
    match lua(&code).ok().as_deref().and_then(four) {
        Some([x, y, w, h]) => RECT { left: x, top: y, right: x + w, bottom: y + h },
        None => RECT::default(),
    }
}

pub fn cursor_pos() -> (i32, i32) {
    lua("local p = hl.get_cursor_pos() return math.floor(p.x) .. ',' .. math.floor(p.y)")
        .ok()
        .and_then(|t| {
            let (x, y) = t.split_once(',')?;
            Some((x.parse().ok()?, y.parse().ok()?))
        })
        .unwrap_or((0, 0))
}

/// Bounds of the screen the point is on.
pub fn monitor_rect(x: i32, y: i32) -> RECT {
    let code = format!(
        "local m = hl.get_monitor_at({{ x = {x}, y = {y} }}) or hl.get_monitor_at_cursor() if not m then return '' end \
         return m.x .. ',' .. m.y .. ',' .. math.floor(m.width / m.scale) .. ',' .. math.floor(m.height / m.scale)"
    );
    match lua(&code).ok().as_deref().and_then(four) {
        Some([x, y, w, h]) => RECT { left: x, top: y, right: x + w, bottom: y + h },
        None => RECT::default(),
    }
}

/// True while a key (Windows virtual-key code) or mouse button is held down. Hyprland tracks
/// the physical keys: a key released by the item copy still counts as held until really released.
pub fn is_key_down(vk: u16) -> bool {
    if let Some(button) = keys::button_for_vk(vk) {
        return lua(&format!("return (LAZYPOE2 and LAZYPOE2.down[{button}]) and '1' or '0'")).is_ok_and(|a| a == "1");
    }
    let codes = keys::keycodes_for_vk(vk);
    if codes.is_empty() {
        return false;
    }
    let test = codes.iter().map(|c| format!("hl.is_key_down({c})")).collect::<Vec<_>>().join(" or ");
    lua(&format!("return ({test}) and '1' or '0'")).is_ok_and(|a| a == "1")
}

// ---- Our own windows ------------------------------------------------------

/// The Hyprland address of one of our windows (found by its title, among this process' windows).
pub fn window_handle(window: &WebviewWindow) -> Option<isize> {
    let title = window.title().ok()?;
    let code = format!(
        "for _, w in ipairs(hl.get_windows()) do if w.pid == {} and w.title == {} then return w.address end end return ''",
        std::process::id(),
        lua_str(&title)
    );
    lua(&code).ok().and_then(|a| parse_handle(&a))
}

/// Waits (a little) for a window just shown to be known to Hyprland.
fn wait_for_handle(window: &WebviewWindow) -> Option<isize> {
    let start = Instant::now();
    loop {
        if let Some(handle) = window_handle(window) {
            return Some(handle);
        }
        if start.elapsed() > Duration::from_millis(500) {
            return None;
        }
        std::thread::sleep(Duration::from_millis(10));
    }
}

/// A window's place and size on screen.
pub fn window_bounds(window: &WebviewWindow) -> Option<Rect> {
    let r = window_rect(window_handle(window)?);
    (r.right > r.left).then_some(Rect { left: r.left, top: r.top, width: r.right - r.left, height: r.bottom - r.top })
}

fn place_handle(handle: isize, x: i32, y: i32, width: i32, height: i32) {
    // Resized first: a floating window grows around its centre, which would undo the move.
    let s = selector(handle);
    let code = format!(
        "hl.dispatch(hl.dsp.window.resize({{ x = {}, y = {}, window = {s} }})) \
         hl.dispatch(hl.dsp.window.move({{ x = {x}, y = {y}, window = {s} }})) return 'ok'",
        width.max(1),
        height.max(1)
    );
    if let Err(e) = lua(&code) {
        crate::debug::line(format!("[overlay] could not place the window: {e}"));
        return;
    }
    // The page may then commit another size (its minimum size): Hyprland keeps the window's
    // centre, which moves its corner. Put the corner back where it belongs.
    for _ in 0..4 {
        std::thread::sleep(Duration::from_millis(25));
        let r = window_rect(handle);
        if r == RECT::default() || (r.left, r.top) == (x, y) {
            return;
        }
        let _ = lua(&format!("hl.dispatch(hl.dsp.window.move({{ x = {x}, y = {y}, window = {s} }})) return 'ok'"));
    }
}

/// The window's own placement rule: Hyprland opens it there, with no jump from the middle of the screen.
fn placement_rule(window: &WebviewWindow, at: Option<(i32, i32, i32, i32)>) {
    let Ok(title) = window.title() else { return };
    let name = lua_str(&format!("lazypoe2-place-{}", window.label()));
    let code = match at {
        Some((x, y, w, h)) => {
            // Rule positions are relative to the monitor the window opens on (the game's).
            let m = monitor_rect(x, y);
            format!(
                "hl.window_rule({{ name = {name}, match = {{ title = {} }}, move = {{ {}, {} }}, size = {{ {}, {} }} }}) return 'ok'",
                lua_str(&format!("^{}$", regex_escape(&title))),
                x - m.left,
                y - m.top,
                w.max(1),
                h.max(1)
            )
        }
        None => format!("hl.window_rule({{ name = {name}, enabled = false }}) return 'ok'"),
    };
    let _ = lua(&code);
}

fn regex_escape(text: &str) -> String {
    text.chars().fold(String::new(), |mut out, c| {
        if r"\^$.|?*+()[]{}".contains(c) {
            out.push('\\');
        }
        out.push(c);
        out
    })
}

/// Shows an overlay window over the game without taking the keyboard from it, at `at`
/// (x, y, width, height) when given, else where it is.
pub fn show_overlay_window(window: &WebviewWindow, at: Option<(i32, i32, i32, i32)>) -> Result<(), String> {
    let mapped = window.is_visible().unwrap_or(false) && window_handle(window).is_some();
    if !mapped {
        placement_rule(window, at);
        window.show().map_err(|e| e.to_string())?;
    }
    if let Some((x, y, w, h)) = at {
        match wait_for_handle(window) {
            Some(handle) => place_handle(handle, x, y, w, h),
            None => crate::debug::line("[overlay] Hyprland doesn't list the overlay window yet: left where it opened"),
        }
    }
    Ok(())
}

/// Moves one of our windows (its size kept).
pub fn move_window(window: &WebviewWindow, x: i32, y: i32) {
    if let Some(handle) = window_handle(window) {
        let _ = lua(&format!(
            "hl.dispatch(hl.dsp.window.move({{ x = {x}, y = {y}, window = {} }})) return 'ok'",
            selector(handle)
        ));
    }
}

/// New height (and width) for a window on screen, its top-left corner kept.
pub fn resize_window(window: &WebviewWindow, width: i32, height: i32) -> Result<(), String> {
    let handle = window_handle(window).ok_or("window not on screen")?;
    let r = window_rect(handle);
    place_handle(handle, r.left, r.top, width, height);
    Ok(())
}

/// Windows moved out of sight for a screen capture, with where they were.
static CAPTURE_HIDDEN: Mutex<Vec<(isize, RECT)>> = Mutex::new(Vec::new());

/// Moves the window out of the screen for a capture (it stays open, so nothing reflows).
pub fn hide_for_capture(window: &WebviewWindow) -> Option<isize> {
    let handle = window_handle(window)?;
    let r = window_rect(handle);
    CAPTURE_HIDDEN.lock().unwrap_or_else(|e| e.into_inner()).push((handle, r));
    place_handle(handle, -100_000, -100_000, r.right - r.left, r.bottom - r.top);
    Some(handle)
}

pub fn show_after_capture(hidden: &[isize]) {
    let mut saved = CAPTURE_HIDDEN.lock().unwrap_or_else(|e| e.into_inner());
    for handle in hidden {
        if let Some(i) = saved.iter().position(|(h, _)| h == handle) {
            let (_, r) = saved.remove(i);
            place_handle(*handle, r.left, r.top, r.right - r.left, r.bottom - r.top);
        }
    }
}

fn focus(handle: isize) {
    let _ = lua(&format!("hl.dispatch(hl.dsp.focus({{ window = {} }})) return 'ok'", selector(handle)));
}

/// The game in front again.
pub fn focus_game() {
    if let Some(game) = find_game_window() {
        focus(game);
    }
}

/// A box to type in got the focus in the overlay (on) or lost it (off): a normal window
/// (without gtk-layer-shell) is given the focus, or the game gets it back.
pub fn set_keyboard(window: &WebviewWindow, on: bool) -> Result<(), String> {
    if on {
        focus(window_handle(window).ok_or("overlay not on screen")?);
    } else {
        focus_game();
    }
    Ok(())
}

// ---- Keys sent to the game -------------------------------------------------

/// Modifiers held by the keys sent so far (Hyprland sends them with each key).
static SENT_MODS: Mutex<Vec<&'static str>> = Mutex::new(Vec::new());

fn modifier_name(vk: u16) -> Option<&'static str> {
    match vk {
        0x10 | 0xA0 | 0xA1 => Some("SHIFT"),
        0x11 | 0xA2 | 0xA3 => Some("CTRL"),
        0x12 | 0xA4 | 0xA5 => Some("ALT"),
        _ => None,
    }
}

/// Sends key presses (virtual-key code, true for a key release) to the game window, in order.
/// Returns how many were sent.
pub fn send_keys(events: &[(u16, bool)]) -> usize {
    let Some(game) = find_game_window() else {
        crate::debug::line("[keys] no game window to send keys to");
        return 0;
    };
    let mut sent = 0;
    let mut mods = SENT_MODS.lock().unwrap_or_else(|e| e.into_inner());
    for &(vk, up) in events {
        let Some(code) = keys::keycodes_for_vk(vk).first().copied() else { continue };
        if let Some(m) = modifier_name(vk) {
            mods.retain(|x| *x != m);
            if !up {
                mods.push(m);
            }
        }
        let code = format!(
            "hl.dispatch(hl.dsp.send_key_state({{ mods = {}, key = 'code:{code}', state = '{}', window = {} }})) return 'ok'",
            lua_str(&mods.join(" ")),
            if up { "up" } else { "down" },
            selector(game)
        );
        match lua(&code) {
            Ok(_) => sent += 1,
            Err(e) => crate::debug::line(format!("[keys] could not send a key: {e}")),
        }
    }
    sent
}

// ---- Setup -----------------------------------------------------------------

/// Window rules for our windows, and the mouse button tracking `is_key_down` reads. Set again
/// after each Hyprland config reload (a reload forgets what was set at run time).
fn install() {
    let code = r#"
        LAZYPOE2 = { down = {} }
        for _, b in ipairs({ 272, 273, 274, 275, 276 }) do
          hl.bind("mouse:" .. b, function() LAZYPOE2.down[b] = true end, { non_consuming = true, ignore_mods = true, transparent = true })
          hl.bind("mouse:" .. b, function() LAZYPOE2.down[b] = false end, { non_consuming = true, ignore_mods = true, transparent = true, release = true })
        end
        hl.window_rule({ name = "lazypoe2-overlays", match = { title = "^LazyPoe2 (Overlay|Labels)" },
          float = true, pin = true, no_initial_focus = true, no_follow_mouse = true, border_size = 0, rounding = 0,
          no_shadow = true, no_blur = true, no_anim = true, no_dim = true, decorate = false })
        hl.window_rule({ name = "lazypoe2-labels", match = { title = "^LazyPoe2 Labels$" }, no_focus = true })
        hl.window_rule({ name = "lazypoe2-main", match = { title = "^LazyPoe2$" }, float = true, center = true })
        return 'ok'
    "#;
    match lua(code) {
        Ok(_) => crate::log::line("[hyprland] window rules and mouse tracking set"),
        Err(e) => crate::log::line(format!("[hyprland] setup failed (Hyprland 0.55 or later is needed): {e}")),
    }
}

/// Starts the Hyprland side: window rules, mouse tracking and the event listener.
pub fn start(app: AppHandle) {
    install();
    std::thread::spawn(move || {
        hypr::listen(|name, data| match name {
            "custom" => {
                // Testing (LAZYPOE2_TEST=1 only): a scripted drag of the overlay, the mouse
                // button faked in LAZYPOE2.down and the cursor moved with hl.dsp.cursor.move.
                if let Some(test) =
                    data.strip_prefix("lazypoe2>>test>>").filter(|_| std::env::var_os("LAZYPOE2_TEST").is_some())
                {
                    use tauri::Manager;
                    if let Some(w) = app.get_webview_window(&crate::overlay::current_label(&app)) {
                        match test {
                            "drag" => drop(crate::overlay::overlay_drag(app.clone(), w)),
                            "pin" => crate::overlay::set_overlay_pinned(app.clone(), w, true),
                            "nudge" => layer::nudge(&w),
                            // A small part of the page repainted, as a hovered line is.
                            "poke" => {
                                let _ = w.eval("(() => { const e = document.querySelectorAll('button')[1]; if (e) e.style.outline = e.style.outline ? '' : '2px solid red'; })()");
                            }
                            // The current overlay's page on screen ("x y w h", or "hidden"), written
                            // to the file LAZYPOE2_TEST names.
                            "where" => {
                                let text = match super::window_bounds(&w).filter(|_| super::is_window_visible(&w)) {
                                    Some(r) => format!("{} {} {} {}", r.left, r.top, r.width, r.height),
                                    None => "hidden".into(),
                                };
                                if let Some(path) = std::env::var_os("LAZYPOE2_TEST") {
                                    let _ = std::fs::write(path, text);
                                }
                            }
                            "resize" => {
                                std::thread::spawn(move || {
                                    if let Some(r) = super::window_bounds(&w) {
                                        for i in 0..12 {
                                            let _ = super::resize_window(
                                                &w,
                                                r.width,
                                                if i % 2 == 0 { r.height + 250 } else { r.height },
                                            );
                                            std::thread::sleep(Duration::from_millis(40));
                                        }
                                    }
                                });
                            }
                            _ => {}
                        }
                    }
                } else if let Some(rest) = data.strip_prefix("lazypoe2>>") {
                    crate::hotkeys::on_hypr_event(&app, rest);
                }
            }
            "configreloaded" => {
                crate::log::line("[hyprland] config reloaded: rules and shortcuts set again");
                install();
                crate::hotkeys::forget_registered(&app);
            }
            "activewindowv2" => on_focus_change(&app, data),
            _ => {}
        });
    });
}

/// An overlay clicked takes the focus in Hyprland: the game gets it back (as WS_EX_NOACTIVATE
/// does on Windows), unless the overlay asked for the keyboard (a box to type in).
fn on_focus_change(app: &AppHandle, address: &str) {
    use tauri::Manager;
    let Some(focused) = parse_handle(&format!("0x{address}")) else { return };
    for (label, window) in app.webview_windows() {
        if !label.starts_with(crate::overlay::OVERLAY_LABEL)
            || super::keyboard_window().as_deref() == Some(label.as_str())
        {
            continue;
        }
        if window_handle(&window) == Some(focused) {
            std::thread::spawn(|| {
                // After the click itself has reached the overlay.
                std::thread::sleep(Duration::from_millis(30));
                focus_game();
            });
            return;
        }
    }
}

/// Our key bindings, registered while the game is in front.
static BOUND: Mutex<Vec<String>> = Mutex::new(Vec::new());

/// Binds a key (Hyprland syntax, "ALT+code:55") to a custom event back to us. Mouse buttons
/// also get a release event, to know they're held.
pub fn bind(key: &str) -> Result<(), String> {
    let mut code =
        format!("hl.bind({k}, hl.dsp.event({e})) ", k = lua_str(key), e = lua_str(&format!("lazypoe2>>down>>{key}")));
    if key.contains("mouse:") {
        code.push_str(&format!(
            "hl.bind({k}, hl.dsp.event({e}), {{ release = true }}) ",
            k = lua_str(key),
            e = lua_str(&format!("lazypoe2>>up>>{key}"))
        ));
    }
    code.push_str("return 'ok'");
    lua(&code)?;
    BOUND.lock().unwrap_or_else(|e| e.into_inner()).push(key.to_string());
    Ok(())
}

/// Removes our binding of this key. Our keys are written without spaces ("ALT+code:55"), so a
/// binding of the user's own ("ALT + V") is never the one removed.
pub fn unbind(key: &str) {
    let _ = lua(&format!("hl.unbind({}) return 'ok'", lua_str(key)));
    BOUND.lock().unwrap_or_else(|e| e.into_inner()).retain(|k| k != key);
}

/// Quitting: our keys go back to the game and other apps.
pub fn on_exit() {
    let keys: Vec<String> = BOUND.lock().unwrap_or_else(|e| e.into_inner()).clone();
    for key in keys {
        unbind(&key);
    }
}
