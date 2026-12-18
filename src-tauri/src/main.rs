// No console window, in release and development builds alike. Run from `tauri dev`, the app
// still writes its logs to that terminal (it inherits its output).
#![windows_subsystem = "windows"]

fn main() {
    // Linux with NVIDIA's driver: WebKitGTK's DMA-BUF renderer ends the app with a Wayland
    // protocol error (71) as soon as a window is shown. From WebKitGTK 2.54, the renderer it
    // used to fall back to (WEBKIT_DISABLE_DMABUF_RENDERER) sends each frame in a new buffer
    // holding only what changed: in our transparent overlay, the rest is see-through, and only
    // a hovered line shows. The same renderer through shared memory draws whole frames.
    #[cfg(target_os = "linux")]
    if std::path::Path::new("/proc/driver/nvidia").exists()
        && std::env::var_os("WEBKIT_DISABLE_DMABUF_RENDERER").is_none()
        && std::env::var_os("WEBKIT_DMABUF_RENDERER_FORCE_SHM").is_none()
    {
        let var = if webkit_version().is_some_and(|v| v >= (2, 44)) {
            "WEBKIT_DMABUF_RENDERER_FORCE_SHM"
        } else {
            "WEBKIT_DISABLE_DMABUF_RENDERER"
        };
        // SAFETY: first thing in main, before any other thread exists.
        unsafe { std::env::set_var(var, "1") };
    }
    // Not WEBKIT_DISABLE_COMPOSITING_MODE: without compositing, a page that changes size (each
    // item checked) is only repainted where it changes, and the overlay turns invisible but for a
    // few icons or a hovered button.
    lazy_poe2_lib::run()
}

/// WebKitGTK's version (major, minor), asked of the library the app runs with.
#[cfg(target_os = "linux")]
fn webkit_version() -> Option<(u32, u32)> {
    // SAFETY: dlopen/dlsym with NUL-terminated names; both symbols are WebKitGTK's
    // `guint webkit_get_major_version(void)` and `webkit_get_minor_version`, callable before
    // GTK starts. The library stays loaded (the app links it anyway).
    unsafe {
        let lib = libc::dlopen(c"libwebkit2gtk-4.1.so.0".as_ptr(), libc::RTLD_NOW | libc::RTLD_GLOBAL);
        if lib.is_null() {
            return None;
        }
        let major = libc::dlsym(lib, c"webkit_get_major_version".as_ptr());
        let minor = libc::dlsym(lib, c"webkit_get_minor_version".as_ptr());
        if major.is_null() || minor.is_null() {
            return None;
        }
        let major: unsafe extern "C" fn() -> u32 = std::mem::transmute(major);
        let minor: unsafe extern "C" fn() -> u32 = std::mem::transmute(minor);
        Some((major(), minor()))
    }
}
