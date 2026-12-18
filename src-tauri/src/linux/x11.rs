//! X11 backend: Path of Exile 2 runs through Proton (Wine) as an X11 client (an XWayland window on a
//! Wayland desktop). LazyPoe2 runs on the same X server (its windows too: GDK_BACKEND=x11, see
//! mod.rs), so it can find the game window, see whether it has the focus, read the key state,
//! press the game's item copy (XTest) and notice a copy (XFixes), as on Windows. Read-only
//! queries, except `send_keys`; nothing touches the game process.
//!
//! Limits of XWayland: the cursor and key state are only seen while an X11 window (the game,
//! LazyPoe2) is under the cursor or in front, which is where LazyPoe2 needs them. A game run as a
//! native Wayland client (Proton with PROTON_ENABLE_WAYLAND=1) can't be seen here: that is the
//! KDE backend's job (kde.rs).

use std::sync::atomic::{AtomicBool, AtomicU64, Ordering};
use std::sync::{Mutex, OnceLock};
use std::time::{Duration, Instant};

use x11rb::connection::Connection;
use x11rb::protocol::Event;
use x11rb::protocol::randr::ConnectionExt as _;
use x11rb::protocol::xfixes::{ConnectionExt as _, SelectionEventMask};
use x11rb::protocol::xproto::{
    self, AtomEnum, ButtonIndex, ClientMessageEvent, ConnectionExt as _, CreateWindowAux, EventMask, GrabMode,
    ImageFormat, KeyButMask, ModMask, Window, WindowClass,
};
use x11rb::protocol::xtest::ConnectionExt as _;
use x11rb::rust_connection::RustConnection;

use super::{RECT as Bounds, Rect};

/// Window titles the game uses.
const GAME_TITLE: &str = "Path of Exile 2";
/// WM_CLASS of the game under Proton (Steam's app id, or the executable).
const GAME_CLASSES: [&str; 3] = ["steam_app_2694490", "pathofexile", "pathofexilesteam"];

struct Atoms {
    net_active_window: u32,
    net_client_list: u32,
    net_wm_name: u32,
    utf8_string: u32,
}

struct X {
    conn: RustConnection,
    root: Window,
    atoms: Atoms,
}

fn intern(conn: &RustConnection, name: &str) -> Option<u32> {
    Some(conn.intern_atom(false, name.as_bytes()).ok()?.reply().ok()?.atom)
}

fn connect() -> Option<(RustConnection, Window)> {
    match x11rb::connect(None) {
        Ok((conn, screen)) => {
            let root = conn.setup().roots[screen].root;
            Some((conn, root))
        }
        Err(e) => {
            crate::log::line(format!(
                "[x11] no X server (is XWayland running? DISPLAY={:?}): {e}",
                std::env::var("DISPLAY").ok()
            ));
            None
        }
    }
}

fn x() -> Option<&'static X> {
    static X: OnceLock<Option<X>> = OnceLock::new();
    X.get_or_init(|| {
        let (conn, root) = connect()?;
        let atoms = Atoms {
            net_active_window: intern(&conn, "_NET_ACTIVE_WINDOW")?,
            net_client_list: intern(&conn, "_NET_CLIENT_LIST")?,
            net_wm_name: intern(&conn, "_NET_WM_NAME")?,
            utf8_string: intern(&conn, "UTF8_STRING")?,
        };
        Some(X { conn, root, atoms })
    })
    .as_ref()
}

// ---- The game window ---------------------------------------------------------

fn property(x: &X, window: Window, name: u32, kind: u32) -> Option<Vec<u8>> {
    let reply = x.conn.get_property(false, window, name, kind, 0, 1024).ok()?.reply().ok()?;
    (reply.format != 0).then_some(reply.value)
}

fn title(x: &X, window: Window) -> Option<String> {
    let bytes = property(x, window, x.atoms.net_wm_name, x.atoms.utf8_string)
        .or_else(|| property(x, window, AtomEnum::WM_NAME.into(), AtomEnum::STRING.into()))?;
    Some(String::from_utf8_lossy(&bytes).into_owned())
}

fn is_game(x: &X, window: Window) -> bool {
    if title(x, window).is_some_and(|t| t.trim() == GAME_TITLE) {
        return true;
    }
    // WM_CLASS: "instance\0class\0".
    property(x, window, AtomEnum::WM_CLASS.into(), AtomEnum::STRING.into()).is_some_and(|class| {
        let class = String::from_utf8_lossy(&class).to_lowercase();
        class.split('\0').any(|part| GAME_CLASSES.iter().any(|g| part.trim_end_matches(".exe") == *g))
    })
}

fn children(x: &X, window: Window) -> Vec<Window> {
    x.conn.query_tree(window).ok().and_then(|c| c.reply().ok()).map(|r| r.children).unwrap_or_default()
}

fn parent(x: &X, window: Window) -> Option<Window> {
    let reply = x.conn.query_tree(window).ok()?.reply().ok()?;
    (reply.parent != 0 && reply.parent != reply.root).then_some(reply.parent)
}

fn search_game(x: &X) -> Option<Window> {
    // The window manager's list of client windows (KWin, Mutter, most X11 window managers)…
    if let Some(list) = property(x, x.root, x.atoms.net_client_list, AtomEnum::WINDOW.into()) {
        let found = list.as_chunks::<4>().0.iter().map(|&c| u32::from_ne_bytes(c)).find(|&w| is_game(x, w));
        if found.is_some() {
            return found;
        }
    }
    // …else the window tree: top-level windows and, under a reparenting manager, their children.
    for top in children(x, x.root) {
        if is_game(x, top) {
            return Some(top);
        }
        if let Some(inner) = children(x, top).into_iter().find(|&w| is_game(x, w)) {
            return Some(inner);
        }
    }
    None
}

/// Last game window found, and when the last search found nothing (searches are throttled).
static GAME: Mutex<(Option<Window>, Option<Instant>)> = Mutex::new((None, None));

/// The game's main window, by its title (or its Proton window class), as an integer.
pub fn find_game_window() -> Option<isize> {
    let x = x()?;
    let mut game = GAME.lock().unwrap_or_else(|e| e.into_inner());
    if let Some(window) = game.0
        && is_game(x, window)
    {
        return Some(window as isize);
    }
    if game.1.is_some_and(|at| at.elapsed() < Duration::from_millis(500)) {
        return None;
    }
    *game = match search_game(x) {
        Some(window) => (Some(window), None),
        None => (None, Some(Instant::now())),
    };
    game.0.map(|w| w as isize)
}

/// The window with the keyboard focus, as an integer (0: none, or a Wayland window).
pub fn foreground() -> isize {
    let Some(x) = x() else { return 0 };
    let focus = x.conn.get_input_focus().ok().and_then(|c| c.reply().ok()).map_or(0, |r| r.focus);
    // 0: None, 1: PointerRoot. Under XWayland, a native Wayland window in front leaves no X focus.
    if focus > 1 { focus as isize } else { 0 }
}

/// The window or one of its ancestors is `target` (the focus is often on a child window, or on
/// the window manager's frame around it).
fn related(x: &X, window: Window, target: Window) -> bool {
    let up = |mut w: Window, to: Window| {
        for _ in 0..8 {
            if w == to {
                return true;
            }
            match parent(x, w) {
                Some(p) => w = p,
                None => return false,
            }
        }
        false
    };
    up(window, target) || up(target, window)
}

/// True when the game window is in front.
pub fn is_game_focused() -> bool {
    let (Some(x), Some(game)) = (x(), find_game_window()) else { return false };
    let focus = foreground();
    focus != 0 && related(x, focus as Window, game as Window)
}

/// The game window's client area, on screen.
pub fn game_client_rect() -> Option<Rect> {
    let x = x()?;
    let game = find_game_window()? as Window;
    let geometry = x.conn.get_geometry(game).ok()?.reply().ok()?;
    let origin = x.conn.translate_coordinates(game, x.root, 0, 0).ok()?.reply().ok()?;
    Some(Rect {
        left: origin.dst_x as i32,
        top: origin.dst_y as i32,
        width: geometry.width as i32,
        height: geometry.height as i32,
    })
}

/// Asks the window manager to put this window in front.
pub fn focus_window(window: isize) {
    let Some(x) = x() else { return };
    // Source 2: a pager/tool acting for the user, which window managers don't refuse.
    let event = ClientMessageEvent::new(32, window as Window, x.atoms.net_active_window, [2, 0, 0, 0, 0]);
    let mask = EventMask::SUBSTRUCTURE_REDIRECT | EventMask::SUBSTRUCTURE_NOTIFY;
    let _ = x.conn.send_event(false, x.root, mask, event);
    let _ = x.conn.flush();
}

// ---- Cursor and screens ------------------------------------------------------

fn pointer() -> Option<xproto::QueryPointerReply> {
    let x = x()?;
    x.conn.query_pointer(x.root).ok()?.reply().ok()
}

pub fn cursor_pos() -> (i32, i32) {
    pointer().map_or((0, 0), |p| (p.root_x as i32, p.root_y as i32))
}

/// Bounds of the screen the point is on.
pub fn monitor_rect(px: i32, py: i32) -> Bounds {
    let Some(x) = x() else { return Bounds::default() };
    let monitors = x
        .conn
        .randr_get_monitors(x.root, true)
        .ok()
        .and_then(|c| c.reply().ok())
        .map(|r| r.monitors)
        .unwrap_or_default();
    let bounds: Vec<Bounds> = monitors
        .iter()
        .map(|m| Bounds {
            left: m.x as i32,
            top: m.y as i32,
            right: m.x as i32 + m.width as i32,
            bottom: m.y as i32 + m.height as i32,
        })
        .collect();
    let inside = |b: &&Bounds| px >= b.left && px < b.right && py >= b.top && py < b.bottom;
    if let Some(b) = bounds.iter().find(inside).or(bounds.first()) {
        return *b;
    }
    x.conn
        .get_geometry(x.root)
        .ok()
        .and_then(|c| c.reply().ok())
        .map(|g| Bounds { left: 0, top: 0, right: g.width as i32, bottom: g.height as i32 })
        .unwrap_or_default()
}

// ---- Keys ----------------------------------------------------------------------

/// X keysyms of a Windows virtual-key code (what the bindings store), in order of preference.
fn keysyms(vk: u16) -> Vec<u32> {
    let one = |k: u32| vec![k];
    match vk {
        0x41..=0x5A => vec![vk as u32 + 0x20, vk as u32], // a…z, A…Z
        0x30..=0x39 => one(vk as u32),
        0x70..=0x87 => one(0xFFBE + (vk as u32 - 0x70)), // F1…F24
        0x60..=0x69 => one(0xFFB0 + (vk as u32 - 0x60)), // keypad 0…9
        0x10 => vec![0xFFE1, 0xFFE2],
        0xA0 => one(0xFFE1),
        0xA1 => one(0xFFE2),
        0x11 => vec![0xFFE3, 0xFFE4],
        0xA2 => one(0xFFE3),
        0xA3 => one(0xFFE4),
        0x12 => vec![0xFFE9, 0xFFEA, 0xFE03, 0xFFE7],
        0xA4 => one(0xFFE9),
        0xA5 => vec![0xFFEA, 0xFE03],
        0x08 => one(0xFF08),
        0x09 => one(0xFF09),
        0x0D => vec![0xFF0D, 0xFF8D],
        0x13 => one(0xFF13),
        0x14 => one(0xFFE5),
        0x1B => one(0xFF1B),
        0x20 => one(0x20),
        0x21 => one(0xFF55),
        0x22 => one(0xFF56),
        0x23 => one(0xFF57),
        0x24 => one(0xFF50),
        0x25 => one(0xFF51),
        0x26 => one(0xFF52),
        0x27 => one(0xFF53),
        0x28 => one(0xFF54),
        0x2C => one(0xFF61),
        0x2D => one(0xFF63),
        0x2E => one(0xFFFF),
        0x6A => one(0xFFAA),
        0x6B => one(0xFFAB),
        0x6D => one(0xFFAD),
        0x6E => one(0xFFAE),
        0x6F => one(0xFFAF),
        0x90 => one(0xFF7F),
        0x91 => one(0xFF14),
        0xBA => one(0x3B),
        0xBB => one(0x3D),
        0xBC => one(0x2C),
        0xBD => one(0x2D),
        0xBE => one(0x2E),
        0xBF => one(0x2F),
        0xC0 => one(0x60),
        0xDB => one(0x5B),
        0xDC => one(0x5C),
        0xDD => one(0x5D),
        0xDE => one(0x27),
        0xE2 => one(0x3C),
        _ => Vec::new(),
    }
}

/// The keyboard map (keycode → keysyms), read again every few seconds (a layout change).
struct KeyMap {
    min: u8,
    per_code: usize,
    syms: Vec<u32>,
    read: Instant,
}

static KEYMAP: Mutex<Option<KeyMap>> = Mutex::new(None);

/// Keycodes producing one of the virtual key's keysyms, preferred keysym first.
fn keycodes(vk: u16) -> Vec<u8> {
    let Some(x) = x() else { return Vec::new() };
    let mut map = KEYMAP.lock().unwrap_or_else(|e| e.into_inner());
    if map.as_ref().is_none_or(|m| m.read.elapsed() > Duration::from_secs(5)) {
        let setup = x.conn.setup();
        let (min, max) = (setup.min_keycode, setup.max_keycode);
        if let Some(reply) = x.conn.get_keyboard_mapping(min, max - min + 1).ok().and_then(|c| c.reply().ok()) {
            *map = Some(KeyMap {
                min,
                per_code: reply.keysyms_per_keycode.max(1) as usize,
                syms: reply.keysyms,
                read: Instant::now(),
            });
        }
    }
    let Some(map) = map.as_ref() else { return Vec::new() };
    let mut codes = Vec::new();
    for sym in keysyms(vk) {
        for (i, chunk) in map.syms.chunks(map.per_code).enumerate() {
            // Only the plain and shifted levels: a keysym reached through AltGr isn't that key.
            if chunk.iter().take(2).any(|&s| s == sym) {
                let code = map.min as usize + i;
                if let Ok(code) = u8::try_from(code)
                    && !codes.contains(&code)
                {
                    codes.push(code);
                }
            }
        }
    }
    codes
}

/// True while a key or mouse button (Windows virtual-key code) is held down.
pub fn is_key_down(vk: u16) -> bool {
    let button = match vk {
        0x01 => Some(KeyButMask::BUTTON1),
        0x02 => Some(KeyButMask::BUTTON3),
        0x04 => Some(KeyButMask::BUTTON2),
        // Back and forward (X buttons 8 and 9) aren't in the pointer state.
        0x05 | 0x06 => return false,
        _ => None,
    };
    if let Some(button) = button {
        return pointer().is_some_and(|p| p.mask.contains(button));
    }
    let Some(x) = x() else { return false };
    let codes = keycodes(vk);
    if codes.is_empty() {
        return false;
    }
    let Some(keys) = x.conn.query_keymap().ok().and_then(|c| c.reply().ok()).map(|r| r.keys) else { return false };
    codes.iter().any(|&code| keys[code as usize / 8] & (1 << (code % 8)) != 0)
}

/// Presses (`up` false) or releases keys, given as Windows virtual-key codes, with XTest: the
/// window in front gets them as from the keyboard. Returns how many were sent.
pub fn send_keys(events: &[(u16, bool)]) -> usize {
    let Some(x) = x() else { return 0 };
    wait_keyboard_free(x);
    let mut sent = 0;
    for &(vk, up) in events {
        let Some(&code) = keycodes(vk).first() else { continue };
        let kind = if up { xproto::KEY_RELEASE_EVENT } else { xproto::KEY_PRESS_EVENT };
        if x.conn.xtest_fake_input(kind, code, x11rb::CURRENT_TIME, x.root, 0, 0, 0).is_ok() {
            sent += 1;
        }
        let _ = x.conn.flush();
    }
    let _ = x.conn.get_input_focus().map(|c| c.reply());
    sent
}

/// A shortcut is an X key grab: while its key is held, X sends every key event, the faked ones
/// too, to the client that grabbed it (LazyPoe2's shortcut thread), not to the game. Waits for
/// that grab to end (the key released), up to a second: probing with a grab of our own, given
/// back at once, as X has no way to ask.
fn wait_keyboard_free(x: &X) {
    let deadline = std::time::Instant::now() + Duration::from_secs(1);
    loop {
        let status = x
            .conn
            .grab_keyboard(false, x.root, x11rb::CURRENT_TIME, GrabMode::ASYNC, GrabMode::ASYNC)
            .ok()
            .and_then(|c| c.reply().ok())
            .map(|r| r.status);
        match status {
            Some(xproto::GrabStatus::SUCCESS) => {
                let _ = x.conn.ungrab_keyboard(x11rb::CURRENT_TIME);
                let _ = x.conn.flush();
                return;
            }
            Some(xproto::GrabStatus::ALREADY_GRABBED | xproto::GrabStatus::FROZEN)
                if std::time::Instant::now() < deadline =>
            {
                std::thread::sleep(Duration::from_millis(5));
            }
            _ => return, // Not viewable or no answer: sent as is.
        }
    }
}

// ---- Clipboard changes -------------------------------------------------------

static CLIPBOARD_CHANGES: AtomicU64 = AtomicU64::new(0);
static CLIPBOARD_WATCHED: AtomicBool = AtomicBool::new(false);

/// Starts counting clipboard changes (XFixes tells each new owner of the clipboard, without
/// reading it): the Linux side of Windows' clipboard sequence number.
pub fn start_clipboard_watch() {
    static STARTED: OnceLock<()> = OnceLock::new();
    if STARTED.set(()).is_err() {
        return;
    }
    std::thread::spawn(|| {
        let Some((conn, root)) = connect() else { return };
        let Some(clipboard) = intern(&conn, "CLIPBOARD") else { return };
        if conn.xfixes_query_version(5, 0).ok().and_then(|c| c.reply().ok()).is_none() {
            crate::log::line("[x11] no XFixes: the item copy waits a fixed time instead");
            return;
        }
        let Ok(window) = conn.generate_id() else { return };
        let made =
            conn.create_window(0, window, root, 0, 0, 1, 1, 0, WindowClass::INPUT_ONLY, 0, &CreateWindowAux::new());
        let mask = SelectionEventMask::SET_SELECTION_OWNER
            | SelectionEventMask::SELECTION_WINDOW_DESTROY
            | SelectionEventMask::SELECTION_CLIENT_CLOSE;
        if made.is_err()
            || conn.xfixes_select_selection_input(window, clipboard, mask).is_err()
            || conn.flush().is_err()
        {
            return;
        }
        CLIPBOARD_WATCHED.store(true, Ordering::SeqCst);
        while let Ok(event) = conn.wait_for_event() {
            if let Event::XfixesSelectionNotify(_) = event {
                CLIPBOARD_CHANGES.fetch_add(1, Ordering::SeqCst);
            }
        }
        CLIPBOARD_WATCHED.store(false, Ordering::SeqCst);
    });
}

/// A number that goes up whenever anything is copied; None when it can't be known.
pub fn clipboard_sequence() -> Option<u64> {
    start_clipboard_watch();
    CLIPBOARD_WATCHED.load(Ordering::SeqCst).then(|| CLIPBOARD_CHANGES.load(Ordering::SeqCst))
}

// ---- Mouse buttons bound to shortcuts ------------------------------------------

/// X button number of a binding's mouse button.
pub fn mouse_button(code: &str) -> Option<u8> {
    Some(match code {
        "MouseLeft" => 1,
        "MouseMiddle" => 2,
        "MouseRight" => 3,
        "MouseBack" => 8,
        "MouseForward" => 9,
        _ => return None,
    })
}

/// X modifier mask of "Ctrl", "Alt", "Shift".
pub fn modifier_mask(ctrl: bool, alt: bool, shift: bool) -> u16 {
    (if shift { 1 } else { 0 }) | (if ctrl { 4 } else { 0 }) | (if alt { 8 } else { 0 })
}

/// Grabs the wanted mouse buttons (button, modifiers) on the whole X screen: a grabbed click goes
/// to LazyPoe2 only, never to the game, as the mouse hook does on Windows. `wanted` is asked again
/// every 100 ms; `pressed`/`released` get the button and its modifiers. Runs forever.
pub fn run_button_grabs(wanted: impl Fn() -> Vec<(u8, u16)>, pressed: impl Fn(u8, u16), released: impl Fn(u8)) {
    let Some((conn, root)) = connect() else { return };
    // Caps Lock and Num Lock count as modifiers in X: grab with each of them on too.
    const LOCKS: [u16; 4] = [0, 2, 16, 18];
    let mut grabbed: Vec<(u8, u16)> = Vec::new();
    let mut synced = Instant::now() - Duration::from_secs(1);
    loop {
        if synced.elapsed() >= Duration::from_millis(100) {
            synced = Instant::now();
            let mut desired = wanted();
            desired.dedup();
            if desired != grabbed {
                for &(button, mods) in &grabbed {
                    for lock in LOCKS {
                        let _ = conn.ungrab_button(ButtonIndex::from(button), root, ModMask::from(mods | lock));
                    }
                }
                for &(button, mods) in &desired {
                    for lock in LOCKS {
                        let _ = conn.grab_button(
                            false,
                            root,
                            EventMask::BUTTON_PRESS | EventMask::BUTTON_RELEASE,
                            GrabMode::ASYNC,
                            GrabMode::ASYNC,
                            x11rb::NONE,
                            x11rb::NONE,
                            ButtonIndex::from(button),
                            ModMask::from(mods | lock),
                        );
                    }
                }
                let _ = conn.flush();
                grabbed = desired;
            }
        }
        match conn.poll_for_event() {
            Ok(Some(Event::ButtonPress(e))) => pressed(e.detail, u16::from(e.state) & 0x0D),
            Ok(Some(Event::ButtonRelease(e))) => released(e.detail),
            Ok(Some(_)) => {}
            Ok(None) => std::thread::sleep(Duration::from_millis(5)),
            Err(_) => return,
        }
    }
}

// ---- Screen capture -------------------------------------------------------------

/// The game window's pixels in this screen area, as BGRA (top row first). The game's own
/// window is read, so nothing over it (LazyPoe2's overlays) is in the picture.
pub fn capture_game(area: Rect) -> Result<Vec<u8>, String> {
    let x = x().ok_or("No X server.")?;
    let game = find_game_window().ok_or("The game window isn't found.")? as Window;
    let origin = x
        .conn
        .translate_coordinates(game, x.root, 0, 0)
        .ok()
        .and_then(|c| c.reply().ok())
        .ok_or("The game window is gone.")?;
    let (gx, gy) = (area.left - origin.dst_x as i32, area.top - origin.dst_y as i32);
    capture_drawable(x, game, gx, gy, area.width, area.height)
        .or_else(|_| capture_drawable(x, x.root, area.left, area.top, area.width, area.height))
}

fn capture_drawable(x: &X, drawable: Window, left: i32, top: i32, width: i32, height: i32) -> Result<Vec<u8>, String> {
    let reply = x
        .conn
        .get_image(ImageFormat::Z_PIXMAP, drawable, left as i16, top as i16, width as u16, height as u16, !0)
        .map_err(|e| e.to_string())?
        .reply()
        .map_err(|e| format!("Screen capture failed ({e:?})"))?;
    let pixels = width as usize * height as usize;
    if reply.data.len() < pixels * 4 {
        return Err(format!("Screen capture: unexpected format (depth {})", reply.depth));
    }
    // 24/32-bit TrueColor, 4 bytes a pixel: B, G, R, unused on a little-endian machine.
    let mut data = reply.data;
    data.truncate(pixels * 4);
    for alpha in data.iter_mut().skip(3).step_by(4) {
        *alpha = 255;
    }
    Ok(data)
}

#[cfg(test)]
mod tests {
    /// What LazyPoe2 sees of this desktop: `cargo test x11_probe -- --ignored --nocapture`.
    #[test]
    #[ignore]
    fn x11_probe() {
        println!("game window: {:?}", super::find_game_window());
        println!("game area: {:?}", super::game_client_rect().map(|r| (r.left, r.top, r.width, r.height)));
        println!("game in front: {}", super::is_game_focused());
        println!("focus: {:#x}", super::foreground());
        println!("cursor: {:?}", super::cursor_pos());
        let m = super::monitor_rect(0, 0);
        println!("monitor at 0,0: {},{} → {},{}", m.left, m.top, m.right, m.bottom);
        for (name, vk) in [("V", 0x56), ("C", 0x43), ("Ctrl", 0x11), ("Alt", 0x12), ("F5", 0x74), ("Escape", 0x1B)] {
            println!("{name}: keycodes {:?}, down {}", super::keycodes(vk), super::is_key_down(vk));
        }
        super::start_clipboard_watch();
        std::thread::sleep(std::time::Duration::from_millis(300));
        println!("clipboard sequence: {:?}", super::clipboard_sequence());
    }
}
