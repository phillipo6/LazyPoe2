//! KDE backend: a virtual keyboard (/dev/uinput) that presses the game's item copy (Ctrl + C) and,
//! when turned on, the chat command keys: Wayland has no XTest or SendInput. The compositor
//! sends its keys to the window in front, the game, like any keyboard's.

use std::fs::{File, OpenOptions};
use std::io::Write;
use std::os::fd::AsRawFd;
use std::os::unix::fs::OpenOptionsExt;
use std::sync::{Mutex, OnceLock};
use std::time::Duration;

const EV_SYN: u16 = 0;
const EV_KEY: u16 = 1;
const UI_SET_EVBIT: u64 = 0x4004_5564;
const UI_SET_KEYBIT: u64 = 0x4004_5565;
const UI_DEV_SETUP: u64 = 0x405c_5503;
const UI_DEV_CREATE: u64 = 0x5501;

#[repr(C)]
struct Setup {
    bustype: u16,
    vendor: u16,
    product: u16,
    version: u16,
    name: [u8; 80],
    ff_effects_max: u32,
}

static DEVICE: OnceLock<Option<Mutex<File>>> = OnceLock::new();

fn create() -> Result<File, String> {
    let file = OpenOptions::new()
        .write(true)
        .custom_flags(libc::O_NONBLOCK)
        .open("/dev/uinput")
        .map_err(|e| format!("/dev/uinput can't be opened ({e})"))?;
    let fd = file.as_raw_fd();
    let mut name = [0u8; 80];
    name[..17].copy_from_slice(b"LazyPoe2 keyboard");
    let setup = Setup { bustype: 0x06, vendor: 0x4c50, product: 0x0002, version: 1, name, ff_effects_max: 0 };
    // SAFETY: uinput ioctls on our own open file, with the arguments the kernel documents.
    unsafe {
        if libc::ioctl(fd, UI_SET_EVBIT as _, EV_KEY as libc::c_int) < 0 {
            return Err("uinput: no key events".into());
        }
        // Every key a binding or the copy may use.
        for vk in 0u16..=0xFE {
            if let Some(code) = super::evdev::code(vk).filter(|&c| c < 0x100) {
                libc::ioctl(fd, UI_SET_KEYBIT as _, code as libc::c_int);
            }
        }
        if libc::ioctl(fd, UI_DEV_SETUP as _, &setup) < 0 || libc::ioctl(fd, UI_DEV_CREATE as _) < 0 {
            return Err("uinput: the virtual keyboard couldn't be made".into());
        }
    }
    Ok(file)
}

/// Makes the virtual keyboard now: the compositor takes a moment to see a new device.
pub fn init() {
    DEVICE.get_or_init(|| match create() {
        Ok(file) => Some(Mutex::new(file)),
        Err(e) => {
            crate::log::line(format!("[uinput] {e}: the item copy can't be pressed"));
            None
        }
    });
}

pub fn ready() -> bool {
    DEVICE.get().is_some_and(|d| d.is_some())
}

fn event(kind: u16, code: u16, value: i32) -> [u8; 24] {
    let mut bytes = [0u8; 24]; // struct input_event: timeval (16), type, code, value
    bytes[16..18].copy_from_slice(&kind.to_ne_bytes());
    bytes[18..20].copy_from_slice(&code.to_ne_bytes());
    bytes[20..24].copy_from_slice(&value.to_ne_bytes());
    bytes
}

/// Presses (`up` false) or releases keys (virtual-key codes), in order. Returns how many were sent.
pub fn send(events: &[(u16, bool)]) -> usize {
    init();
    let Some(Some(device)) = DEVICE.get() else { return 0 };
    let mut file = device.lock().unwrap_or_else(|e| e.into_inner());
    let mut sent = 0;
    for &(vk, up) in events {
        let Some(code) = super::evdev::code(vk) else { continue };
        let mut bytes = Vec::with_capacity(48);
        bytes.extend_from_slice(&event(EV_KEY, code, if up { 0 } else { 1 }));
        bytes.extend_from_slice(&event(EV_SYN, 0, 0));
        if file.write_all(&bytes).is_ok() {
            sent += 1;
        }
        // One report each, a little apart, so none is merged.
        std::thread::sleep(Duration::from_millis(2));
    }
    sent
}
