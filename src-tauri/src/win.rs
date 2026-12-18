//! Small Win32 helpers: game window lookup, cursor, keys and window rectangles, our windows'
//! showing and placement, and the keys sent for the item copy.
//! Read-only queries about windows and input state; nothing touches the game process.
//! The Linux build has the same functions in `linux/mod.rs` (Hyprland, KDE Wayland or X11).

use tauri::{PhysicalPosition, PhysicalSize, WebviewWindow};
pub use windows::Win32::Foundation::RECT;
use windows::Win32::Foundation::{HWND, POINT};
use windows::Win32::Graphics::Gdi::{
    ClientToScreen, GetMonitorInfoW, MONITOR_DEFAULTTONEAREST, MONITORINFO, MonitorFromPoint,
};
use windows::Win32::System::DataExchange::GetClipboardSequenceNumber;
use windows::Win32::UI::Input::KeyboardAndMouse::{
    GetAsyncKeyState, INPUT, INPUT_0, INPUT_KEYBOARD, KEYBD_EVENT_FLAGS, KEYBDINPUT, KEYEVENTF_KEYUP, SendInput, VIRTUAL_KEY,
};
use windows::Win32::UI::WindowsAndMessaging::{
    FindWindowW, GWL_EXSTYLE, GetClientRect, GetCursorPos, GetForegroundWindow, GetWindowLongPtrW, HWND_TOPMOST,
    IsWindowVisible, SW_HIDE, SW_SHOWNOACTIVATE, SWP_NOACTIVATE, SWP_NOMOVE, SWP_NOSIZE, SetForegroundWindow, SetWindowLongPtrW,
    SetWindowPos, ShowWindow, WS_EX_LAYERED, WS_EX_NOACTIVATE, WS_EX_TRANSPARENT,
};
use windows::core::w;

/// Virtual-key codes the shared code asks about.
pub mod vk {
    pub const LBUTTON: u16 = 0x01;
    pub const RBUTTON: u16 = 0x02;
    pub const SHIFT: u16 = 0x10;
    pub const CONTROL: u16 = 0x11;
    pub const MENU: u16 = 0x12;
    pub const RETURN: u16 = 0x0D;
    pub const C: u16 = 0x43;
    pub const V: u16 = 0x56;
}

/// A screen rectangle in physical pixels.
#[derive(Clone, Copy)]
pub struct Rect {
    pub left: i32,
    pub top: i32,
    pub width: i32,
    pub height: i32,
}

fn game_hwnd() -> Option<HWND> {
    // SAFETY: plain Win32 call with a static wide string.
    unsafe { FindWindowW(None, w!("Path of Exile 2")) }.ok()
}

/// The game's main window, found by its title (its handle, as an integer).
pub fn find_game_window() -> Option<isize> {
    game_hwnd().map(|h| h.0 as isize)
}

/// Handle of the window in front, as an integer (comparable, and Send).
pub fn foreground() -> isize {
    // SAFETY: plain Win32 call.
    unsafe { GetForegroundWindow() }.0 as isize
}

/// True when the game window is in front.
pub fn is_game_focused() -> bool {
    find_game_window().is_some_and(|game| game == foreground())
}

/// The game window's client area, on screen.
pub fn game_client_rect() -> Option<Rect> {
    let hwnd = game_hwnd()?;
    let mut rect = RECT::default();
    let mut origin = POINT::default();
    // SAFETY: valid window handle and out-pointers.
    unsafe {
        GetClientRect(hwnd, &mut rect).ok()?;
        ClientToScreen(hwnd, &mut origin).ok().ok()?;
    }
    Some(Rect { left: origin.x, top: origin.y, width: rect.right - rect.left, height: rect.bottom - rect.top })
}

pub fn cursor_pos() -> (i32, i32) {
    let mut p = POINT::default();
    // SAFETY: valid out-pointer.
    let _ = unsafe { GetCursorPos(&mut p) };
    (p.x, p.y)
}

/// Bounds of the screen the point is on.
pub fn monitor_rect(x: i32, y: i32) -> RECT {
    let mut info = MONITORINFO { cbSize: size_of::<MONITORINFO>() as u32, ..Default::default() };
    // SAFETY: plain Win32 calls; the struct size is set as required.
    unsafe {
        let monitor = MonitorFromPoint(POINT { x, y }, MONITOR_DEFAULTTONEAREST);
        let _ = GetMonitorInfoW(monitor, &mut info);
    }
    info.rcMonitor
}

/// True while a key or mouse button is held down.
pub fn is_key_down(vk: u16) -> bool {
    // SAFETY: plain Win32 call.
    (unsafe { GetAsyncKeyState(vk as i32) } as u16 & 0x8000) != 0
}

// ---- Our own windows ------------------------------------------------------

pub fn window_handle(window: &WebviewWindow) -> Option<isize> {
    window.hwnd().ok().map(|h| h.0 as isize)
}

/// True when this window of ours is in front (the user clicked into it).
pub fn is_window_focused(window: &WebviewWindow) -> bool {
    window_handle(window).is_some_and(|h| h == foreground())
}

/// Physical pixels per logical pixel for this window.
pub fn geometry_scale(window: &WebviewWindow) -> f64 {
    window.scale_factor().unwrap_or(1.0)
}

/// A window's place and size on screen.
pub fn window_bounds(window: &WebviewWindow) -> Option<Rect> {
    let pos = window.outer_position().ok()?;
    let size = window.outer_size().ok()?;
    Some(Rect { left: pos.x, top: pos.y, width: size.width as i32, height: size.height as i32 })
}

fn set_ex_style(hwnd: HWND, add: isize, remove: isize) {
    // SAFETY: a live window handle of this app.
    unsafe {
        let style = GetWindowLongPtrW(hwnd, GWL_EXSTYLE);
        let wanted = (style | add) & !remove;
        if wanted != style {
            SetWindowLongPtrW(hwnd, GWL_EXSTYLE, wanted);
        }
    }
}

/// Linux turns overlay windows into layer-shell surfaces; Windows has nothing to do.
pub fn prepare_overlay_window(_window: &WebviewWindow) {}

/// Shows and raises without activating (the game keeps focus), at `at` (x, y, width, height)
/// when given. WS_EX_NOACTIVATE also keeps clicks on the overlay from activating it: the game
/// stays in front, so its "mute in background" option doesn't cut the sound.
pub fn show_overlay_window(window: &WebviewWindow, at: Option<(i32, i32, i32, i32)>) -> Result<(), String> {
    if let Some((x, y, width, height)) = at {
        window.set_size(PhysicalSize::new(width, height)).map_err(|e| e.to_string())?;
        window.set_position(PhysicalPosition::new(x, y)).map_err(|e| e.to_string())?;
    }
    let hwnd = HWND(window_handle(window).ok_or("no overlay handle")? as _);
    set_ex_style(hwnd, WS_EX_NOACTIVATE.0 as isize, 0);
    // SAFETY: valid window handle.
    unsafe {
        let _ = ShowWindow(hwnd, SW_SHOWNOACTIVATE);
        let _ = SetWindowPos(hwnd, Some(HWND_TOPMOST), 0, 0, 0, 0, SWP_NOMOVE | SWP_NOSIZE | SWP_NOACTIVATE);
    }
    Ok(())
}

/// Shows a window over `area`, click-through (transparent to the mouse) and never activated:
/// the game keeps the focus and every click.
pub fn show_click_through(window: &WebviewWindow, area: Rect) -> Result<(), String> {
    window.set_size(PhysicalSize::new(area.width, area.height)).map_err(|e| e.to_string())?;
    window.set_position(PhysicalPosition::new(area.left, area.top)).map_err(|e| e.to_string())?;
    let hwnd = HWND(window_handle(window).ok_or("no window handle")? as _);
    set_ex_style(hwnd, (WS_EX_NOACTIVATE.0 | WS_EX_TRANSPARENT.0 | WS_EX_LAYERED.0) as isize, 0);
    // SAFETY: valid window handle.
    unsafe {
        let _ = ShowWindow(hwnd, SW_SHOWNOACTIVATE);
        let _ = SetWindowPos(hwnd, Some(HWND_TOPMOST), 0, 0, 0, 0, SWP_NOMOVE | SWP_NOSIZE | SWP_NOACTIVATE);
    }
    Ok(())
}

/// Shown with ShowWindow (to avoid stealing focus), so Tauri doesn't know it is visible and its
/// hide() would be a no-op: hidden the same way.
pub fn hide_window(window: &WebviewWindow) {
    if let Some(hwnd) = window_handle(window) {
        // SAFETY: valid window handle.
        let _ = unsafe { ShowWindow(HWND(hwnd as _), SW_HIDE) };
    }
}

pub fn is_window_visible(window: &WebviewWindow) -> bool {
    // SAFETY: a live window handle of this app.
    window_handle(window).is_some_and(|hwnd| unsafe { IsWindowVisible(HWND(hwnd as _)) }.as_bool())
}

pub fn resize_window(window: &WebviewWindow, width: i32, height: i32) -> Result<(), String> {
    window.set_size(PhysicalSize::new(width, height)).map_err(|e| e.to_string())
}

/// Hides a window for a screen capture, without changing its state; `show_after_capture`
/// puts it back. Returns its handle if it was on screen.
pub fn hide_for_capture(window: &WebviewWindow) -> Option<isize> {
    if !is_window_visible(window) {
        return None;
    }
    hide_window(window);
    window_handle(window)
}

pub fn show_after_capture(hidden: &[isize]) {
    for &hwnd in hidden {
        // SAFETY: handles from `hide_for_capture`; shown again without taking the focus.
        let _ = unsafe { ShowWindow(HWND(hwnd as _), SW_SHOWNOACTIVATE) };
    }
}

/// The game in front again.
pub fn focus_game() {
    if let Some(game) = game_hwnd() {
        // SAFETY: the game's window handle.
        let _ = unsafe { SetForegroundWindow(game) };
    }
}

/// A box to type in got the focus in the overlay (on: true): the overlay takes the keyboard.
/// Left (on: false): the game gets the keyboard back and the overlay goes back to never taking it.
pub fn set_keyboard(window: &WebviewWindow, on: bool) -> Result<(), String> {
    let hwnd = HWND(window_handle(window).ok_or("no overlay handle")? as _);
    if on {
        set_ex_style(hwnd, 0, WS_EX_NOACTIVATE.0 as isize);
        // The user just clicked the overlay: Windows lets it come to the front.
        // SAFETY: a live window handle of this app.
        let _ = unsafe { SetForegroundWindow(hwnd) };
    } else {
        set_ex_style(hwnd, WS_EX_NOACTIVATE.0 as isize, 0);
        focus_game();
    }
    Ok(())
}

// ---- Keys sent to the game -------------------------------------------------

/// Goes up whenever anything is copied: checking it doesn't read the clipboard.
pub fn clipboard_sequence() -> Option<u64> {
    // SAFETY: plain Windows call, no arguments.
    Some(unsafe { GetClipboardSequenceNumber() } as u64)
}

/// Every copy moves the sequence number.
pub fn sequence_reliable() -> bool {
    true
}

fn key(vk: u16, up: bool) -> INPUT {
    INPUT {
        r#type: INPUT_KEYBOARD,
        Anonymous: INPUT_0 {
            ki: KEYBDINPUT {
                wVk: VIRTUAL_KEY(vk),
                wScan: 0,
                dwFlags: if up { KEYEVENTF_KEYUP } else { KEYBD_EVENT_FLAGS(0) },
                time: 0,
                dwExtraInfo: 0,
            },
        },
    }
}

/// Sends key presses (virtual-key code, true for a key release) in one SendInput call: kept in
/// order, with no other input in between. Returns how many were sent.
pub fn send_keys(events: &[(u16, bool)]) -> usize {
    let inputs: Vec<INPUT> = events.iter().map(|&(vk, up)| key(vk, up)).collect();
    // SAFETY: fully initialised keyboard events.
    unsafe { SendInput(&inputs, std::mem::size_of::<INPUT>() as i32) as usize }
}

// ---- System ----------------------------------------------------------------

/// A string value under HKLM\SOFTWARE\Microsoft\Windows NT\CurrentVersion.
fn windows_value(name: &str) -> Option<String> {
    use windows::Win32::System::Registry::{HKEY_LOCAL_MACHINE, RRF_RT_REG_SZ, RegGetValueW};
    use windows::core::HSTRING;
    let mut buffer = [0u16; 128];
    let mut size = (buffer.len() * 2) as u32;
    // SAFETY: the buffer and its size in bytes are passed together.
    let result = unsafe {
        RegGetValueW(
            HKEY_LOCAL_MACHINE,
            w!(r"SOFTWARE\Microsoft\Windows NT\CurrentVersion"),
            &HSTRING::from(name),
            RRF_RT_REG_SZ,
            None,
            Some(buffer.as_mut_ptr().cast()),
            Some(&mut size),
        )
    };
    if result.is_err() {
        return None;
    }
    let len = buffer.iter().position(|&c| c == 0).unwrap_or(buffer.len());
    Some(String::from_utf16_lossy(&buffer[..len]))
}

pub fn os_version() -> String {
    let product = windows_value("ProductName").unwrap_or_else(|| "Windows".into());
    let display = windows_value("DisplayVersion").unwrap_or_default();
    let build = windows_value("CurrentBuildNumber").unwrap_or_default();
    // Windows 11 still reports "Windows 10" as its product name; the build number tells them apart.
    let product = if build.parse::<u32>().is_ok_and(|b| b >= 22000) {
        product.replace("Windows 10", "Windows 11")
    } else {
        product
    };
    format!("{product} {display} (build {build})")
}

/// Local date and time, "YYYY-MM-DD HH:MM:SS".
pub fn local_time() -> String {
    use windows::Win32::System::SystemInformation::GetLocalTime;
    // SAFETY: plain Win32 call, no arguments.
    let t = unsafe { GetLocalTime() };
    format!("{:04}-{:02}-{:02} {:02}:{:02}:{:02}", t.wYear, t.wMonth, t.wDay, t.wHour, t.wMinute, t.wSecond)
}
