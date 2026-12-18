//! The overlay as a layer-shell surface (the Wayland protocol bars and on-screen displays use):
//! drawn above every window, the fullscreen game included, and clicked without ever taking the
//! keyboard: the game keeps the focus, as WS_EX_NOACTIVATE does on Windows. A normal window
//! can't do that on Wayland (Hyprland, KWin): a click gives it the focus, and the fullscreen game loses it.
//!
//! Each overlay window is one transparent layer covering the game's monitor, mapped once and then
//! never moved, resized or unmapped: the page (Tauri's box holding the webview) is placed inside
//! it, with GTK margins, and only that part of the layer takes the mouse (its input region).
//! Moving, resizing or remapping the surface itself, as each check and drag did at first, left
//! WebKit no longer drawing the page after a while: an invisible overlay where only a hovered
//! button showed.
//!
//! Used by the Hyprland and KDE backends. gtk-layer-shell is loaded when the app starts (dlopen):
//! without it, the overlay stays a normal window (see mod.rs).

use std::collections::HashMap;
use std::ffi::{CString, c_char, c_int, c_void};
use std::sync::{Mutex, OnceLock, mpsc};

use gtk::glib::translate::ToGlibPtr;
use gtk::prelude::*;
use tauri::WebviewWindow;

use super::Rect;

const LAYER_OVERLAY: c_int = 3;
const EDGE_LEFT: c_int = 0;
const EDGE_RIGHT: c_int = 1;
const EDGE_TOP: c_int = 2;
const EDGE_BOTTOM: c_int = 3;
const KEYBOARD_NONE: c_int = 0;
const KEYBOARD_ON_DEMAND: c_int = 2;
/// Smallest page, as the overlay window's minimum size on Windows.
const MIN_SIZE: (i32, i32) = (280, 120);

type Win = *mut gtk::ffi::GtkWindow;

struct Api {
    is_supported: unsafe extern "C" fn() -> c_int,
    init_for_window: unsafe extern "C" fn(Win),
    set_layer: unsafe extern "C" fn(Win, c_int),
    set_anchor: unsafe extern "C" fn(Win, c_int, c_int),
    set_exclusive_zone: unsafe extern "C" fn(Win, c_int),
    set_keyboard_mode: unsafe extern "C" fn(Win, c_int),
    set_namespace: unsafe extern "C" fn(Win, *const c_char),
    set_monitor: unsafe extern "C" fn(Win, *mut gtk::gdk::ffi::GdkMonitor),
}

static API: OnceLock<Option<Api>> = OnceLock::new();

fn api() -> Option<&'static Api> {
    API.get_or_init(|| {
        // SAFETY: dlopen/dlsym with NUL-terminated names; each symbol is cast to the signature
        // gtk-layer-shell documents for it. The library stays loaded for the app's lifetime.
        unsafe {
            let lib = ["libgtk-layer-shell.so.0", "libgtk-layer-shell.so"]
                .iter()
                .map(|name| CString::new(*name).unwrap())
                .map(|name| libc::dlopen(name.as_ptr(), libc::RTLD_NOW | libc::RTLD_GLOBAL))
                .find(|h| !h.is_null())?;
            let sym = |name: &str| -> Option<*mut c_void> {
                let name = CString::new(name).unwrap();
                let p = libc::dlsym(lib, name.as_ptr());
                (!p.is_null()).then_some(p)
            };
            // Each symbol as the function type gtk-layer-shell gives it.
            macro_rules! load {
                ($name:literal, $t:ty) => {
                    std::mem::transmute::<*mut c_void, $t>(sym($name)?)
                };
            }
            Some(Api {
                is_supported: load!("gtk_layer_is_supported", unsafe extern "C" fn() -> c_int),
                init_for_window: load!("gtk_layer_init_for_window", unsafe extern "C" fn(Win)),
                set_layer: load!("gtk_layer_set_layer", unsafe extern "C" fn(Win, c_int)),
                set_anchor: load!("gtk_layer_set_anchor", unsafe extern "C" fn(Win, c_int, c_int)),
                set_exclusive_zone: load!("gtk_layer_set_exclusive_zone", unsafe extern "C" fn(Win, c_int)),
                set_keyboard_mode: load!("gtk_layer_set_keyboard_mode", unsafe extern "C" fn(Win, c_int)),
                set_namespace: load!("gtk_layer_set_namespace", unsafe extern "C" fn(Win, *const c_char)),
                set_monitor: load!("gtk_layer_set_monitor", unsafe extern "C" fn(Win, *mut gtk::gdk::ffi::GdkMonitor)),
            })
        }
    })
    .as_ref()
}

/// gtk-layer-shell is installed (safe to ask before GTK starts).
pub fn installed() -> bool {
    api().is_some()
}

/// gtk-layer-shell is installed and the compositor offers layer-shell (once GTK runs).
pub fn available() -> bool {
    // SAFETY: gtk-layer-shell's documented check, without arguments.
    api().is_some_and(|api| unsafe { (api.is_supported)() } != 0)
}

/// One layer window: where its page is on screen, the monitor the layer covers (its top-left
/// corner, to place the page in it), whether the page shows, and whether the layer was mapped.
#[derive(Clone, Copy)]
struct Layer {
    page: Rect,
    monitor: Option<(i32, i32)>,
    shown: bool,
    mapped: bool,
    click_through: bool,
}

static LAYERS: Mutex<Option<HashMap<String, Layer>>> = Mutex::new(None);

fn with_layers<T>(f: impl FnOnce(&mut HashMap<String, Layer>) -> T) -> T {
    f(LAYERS.lock().unwrap_or_else(|e| e.into_inner()).get_or_insert_with(HashMap::new))
}

/// A layer window has no Hyprland window address: a stand-in handle of its own (negative, so
/// never a real address), stable for its label.
pub fn handle(label: &str) -> isize {
    let hash = label.bytes().fold(1469598103934665603u64, |h, b| (h ^ b as u64).wrapping_mul(1099511628211));
    -((hash >> 2) as isize) - 1
}

pub fn is_layer(window: &WebviewWindow) -> bool {
    with_layers(|l| l.contains_key(window.label()))
}

pub fn rect_of_handle(handle_: isize) -> Option<Rect> {
    with_layers(|l| l.iter().find(|(label, _)| handle(label) == handle_).map(|(_, layer)| layer.page))
}

/// Where the page is on screen.
pub fn rect(window: &WebviewWindow) -> Option<Rect> {
    with_layers(|l| l.get(window.label()).map(|layer| layer.page))
}

pub fn is_shown(window: &WebviewWindow) -> bool {
    with_layers(|l| l.get(window.label()).is_some_and(|layer| layer.shown))
}

/// Runs `f` on GTK's thread (now, if this is it) and returns its result.
fn on_main<T: Send + 'static>(window: &WebviewWindow, f: impl FnOnce() -> T + Send + 'static) -> Option<T> {
    if gtk::is_initialized_main_thread() {
        return Some(f());
    }
    let (send, receive) = mpsc::channel();
    window
        .run_on_main_thread(move || {
            let _ = send.send(f());
        })
        .ok()?;
    receive.recv().ok()
}

fn gtk_ptr(window: &gtk::ApplicationWindow) -> Win {
    let w: &gtk::Window = window.upcast_ref();
    w.to_glib_none().0
}

/// Turns one of our windows into an overlay layer surface (before it's ever shown). The price
/// labels (`click_through`) let every click through to the game.
pub fn make_layer(window: &WebviewWindow, click_through: bool) -> bool {
    if !available() {
        return false;
    }
    let Some(api) = api() else { return false };
    let target = window.clone();
    let done = on_main(window, move || {
        let Ok(gtk_window) = target.gtk_window() else { return false };
        // Layer shell has to be set up on a window not yet realized.
        gtk_window.hide();
        if gtk_window.is_realized() {
            gtk_window.unrealize();
        }
        let w = gtk_ptr(&gtk_window);
        let namespace = CString::new("lazypoe2").unwrap();
        // SAFETY: a live GtkWindow of this app, on GTK's thread; gtk-layer-shell's documented calls.
        unsafe {
            (api.init_for_window)(w);
            (api.set_layer)(w, LAYER_OVERLAY);
            (api.set_namespace)(w, namespace.as_ptr());
            (api.set_keyboard_mode)(w, KEYBOARD_NONE);
            for edge in [EDGE_LEFT, EDGE_RIGHT, EDGE_TOP, EDGE_BOTTOM] {
                (api.set_anchor)(w, edge, 1);
            }
            // The whole monitor, over the bar too.
            (api.set_exclusive_zone)(w, -1);
        }
        // The page in a corner of the layer, at its own size (placed later).
        if let Some(page) = gtk_window.child() {
            page.set_halign(gtk::Align::Start);
            page.set_valign(gtk::Align::Start);
        }
        set_input(&gtk_window, None);
        true
    })
    .unwrap_or(false);
    if done {
        let page = Rect { left: 0, top: 0, width: MIN_SIZE.0, height: MIN_SIZE.1 };
        with_layers(|l| {
            l.insert(
                window.label().to_string(),
                Layer { page, monitor: None, shown: false, mapped: false, click_through },
            )
        });
    }
    done
}

/// The part of the layer that takes the mouse (none: every click goes through).
fn set_input(gtk_window: &gtk::ApplicationWindow, area: Option<(i32, i32, i32, i32)>) {
    let region = match area {
        Some((x, y, w, h)) => gtk::cairo::Region::create_rectangle(&gtk::cairo::RectangleInt::new(x, y, w, h)),
        None => gtk::cairo::Region::create(),
    };
    gtk_window.input_shape_combine_region(Some(&region));
}

/// Applies a layer's state to its GTK window (on GTK's thread): the monitor it covers, the
/// page's place and size in it, shown or not, and where it takes the mouse.
fn apply(window: &WebviewWindow, layer: Layer, monitor_changed: bool) {
    let Some(api) = api() else { return };
    let target = window.clone();
    on_main(window, move || {
        let Ok(gtk_window) = target.gtk_window() else { return };
        let origin = layer.monitor.unwrap_or((0, 0));
        if monitor_changed {
            let display = gtk::gdk::Display::default();
            if let Some(monitor) = display.as_ref().and_then(|d| d.monitor_at_point(origin.0, origin.1)) {
                // SAFETY: as in make_layer; the monitor pointer is borrowed for the call.
                unsafe { (api.set_monitor)(gtk_ptr(&gtk_window), monitor.to_glib_none().0) };
            }
        }
        let (x, y) = (layer.page.left - origin.0, layer.page.top - origin.1);
        if let Some(page) = gtk_window.child() {
            page.set_margin_start(x.max(0));
            page.set_margin_top(y.max(0));
            page.set_size_request(layer.page.width, layer.page.height);
        }
        let input =
            (layer.shown && !layer.click_through).then_some((x.max(0), y.max(0), layer.page.width, layer.page.height));
        set_input(&gtk_window, input);
        if !layer.mapped {
            // show_all, as Tauri's own show: the box and the webview inside are hidden until then.
            gtk_window.show_all();
        }
        // A hidden page is unmapped, not just see-through: see-through, it still took the mouse
        // and drew the button under it.
        if let Some(page) = gtk_window.child() {
            page.set_child_visible(layer.shown);
        }
        // The whole layer drawn again (a page moved or shown again).
        gtk_window.queue_draw();
    });
}

/// The monitor with this point (x, y, width, height).
fn monitor_at(window: &WebviewWindow, x: i32, y: i32) -> Option<(i32, i32, i32, i32)> {
    on_main(window, move || {
        let display = gtk::gdk::Display::default()?;
        let g = display.monitor_at_point(x, y)?.geometry();
        Some((g.x(), g.y(), g.width(), g.height()))
    })
    .flatten()
}

/// Updates a layer window: `change` edits its state, then it's applied.
fn update(window: &WebviewWindow, change: impl FnOnce(&mut Layer)) {
    let Some(mut layer) = with_layers(|l| l.get(window.label()).copied()) else { return };
    let before = layer;
    change(&mut layer);
    layer.page.width = layer.page.width.max(MIN_SIZE.0);
    layer.page.height = layer.page.height.max(MIN_SIZE.1);
    // The layer covers the monitor the page is on (it moves only if the page changes monitor),
    // and the page stays inside it.
    let centre = (layer.page.left + layer.page.width / 2, layer.page.top + layer.page.height / 2);
    let bounds = monitor_at(window, centre.0, centre.1);
    if let Some((mx, my, mw, mh)) = bounds {
        layer.page.left = layer.page.left.clamp(mx, (mx + mw - layer.page.width).max(mx));
        layer.page.top = layer.page.top.clamp(my, (my + mh - layer.page.height).max(my));
    }
    let monitor = bounds.map(|(x, y, _, _)| (x, y)).or(layer.monitor);
    let monitor_changed = monitor != before.monitor;
    layer.monitor = monitor;
    with_layers(|l| l.insert(window.label().to_string(), Layer { mapped: true, ..layer }));
    apply(window, layer, monitor_changed);
}

/// Shows a layer window's page, at `at` if given (else where it last was).
pub fn show(window: &WebviewWindow, at: Option<Rect>) -> Result<(), String> {
    update(window, |layer| {
        if let Some(at) = at {
            layer.page = at;
        }
        layer.shown = true;
    });
    Ok(())
}

/// Hides a layer window's page: the layer stays, empty, and every click goes through it.
pub fn hide(window: &WebviewWindow) {
    if is_shown(window) {
        update(window, |layer| layer.shown = false);
    }
}

/// Places a layer window's page: its corner and its size.
pub fn place(window: &WebviewWindow, at: Rect) {
    update(window, |layer| layer.page = at);
}

/// Moves a layer window's page (dragged), its size kept.
pub fn move_to(window: &WebviewWindow, x: i32, y: i32) {
    update(window, |layer| {
        layer.page.left = x;
        layer.page.top = y;
    });
}

/// Makes WebKit draw the whole page again: one pixel wider for a moment, then back.
pub fn nudge(window: &WebviewWindow) {
    let Some(layer) = with_layers(|l| l.get(window.label()).copied()) else { return };
    let target = window.clone();
    on_main(window, move || {
        let Ok(gtk_window) = target.gtk_window() else { return };
        if let Some(page) = gtk_window.child() {
            page.set_size_request(layer.page.width + 1, layer.page.height);
            let page = page.clone();
            gtk::glib::timeout_add_local_once(std::time::Duration::from_millis(60), move || {
                page.set_size_request(layer.page.width, layer.page.height);
            });
        }
    });
}

/// The overlay takes the keyboard (a box to type in) or never does.
pub fn set_keyboard(window: &WebviewWindow, on: bool) {
    let Some(api) = api() else { return };
    let target = window.clone();
    on_main(window, move || {
        let Ok(gtk_window) = target.gtk_window() else { return };
        // SAFETY: as in make_layer.
        unsafe { (api.set_keyboard_mode)(gtk_ptr(&gtk_window), if on { KEYBOARD_ON_DEMAND } else { KEYBOARD_NONE }) };
        if on {
            gtk_window.present();
        }
    });
}
