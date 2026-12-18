//! KDE backend: which keys and mouse buttons are held, read from the input devices (/dev/input),
//! as GetAsyncKeyState does on Windows. Only when the user may read them (member of the `input`
//! group); otherwise nothing is held, and what needs it is left out (keep-open key, the click
//! outside the overlay, mouse buttons as shortcuts). Only the state of keys bound to LazyPoe2
//! is asked, when needed: nothing typed is read or kept.

use std::fs::File;
use std::os::fd::AsRawFd;
use std::sync::Mutex;
use std::time::{Duration, Instant};

/// Linux input key code of a Windows virtual-key code (mouse buttons included).
pub fn code(vk: u16) -> Option<u16> {
    let letters =
        [30, 48, 46, 32, 18, 33, 34, 35, 23, 36, 37, 38, 50, 49, 24, 25, 16, 19, 31, 20, 22, 47, 17, 45, 21, 44];
    Some(match vk {
        0x41..=0x5A => letters[(vk - 0x41) as usize],
        0x31..=0x39 => vk - 0x31 + 2,
        0x30 => 11,
        0x70..=0x79 => vk - 0x70 + 59, // F1…F10
        0x7A => 87,
        0x7B => 88,
        0x7C..=0x87 => vk - 0x7C + 183, // F13…F24
        0x01 => 0x110,
        0x02 => 0x111,
        0x04 => 0x112,
        0x05 => 0x113,
        0x06 => 0x114,
        0x08 => 14,
        0x09 => 15,
        0x0D => 28,
        0x10 | 0xA0 => 42,
        0xA1 => 54,
        0x11 | 0xA2 => 29,
        0xA3 => 97,
        0x12 | 0xA4 => 56,
        0xA5 => 100,
        0x13 => 119,
        0x14 => 58,
        0x1B => 1,
        0x20 => 57,
        0x21 => 104,
        0x22 => 109,
        0x23 => 107,
        0x24 => 102,
        0x25 => 105,
        0x26 => 103,
        0x27 => 106,
        0x28 => 108,
        0x2C => 99,
        0x2D => 110,
        0x2E => 111,
        0x60 => 82,
        0x61 => 79,
        0x62 => 80,
        0x63 => 81,
        0x64 => 75,
        0x65 => 76,
        0x66 => 77,
        0x67 => 71,
        0x68 => 72,
        0x69 => 73,
        0x6A => 55,
        0x6B => 78,
        0x6D => 74,
        0x6E => 83,
        0x6F => 98,
        0x90 => 69,
        0x91 => 70,
        0xBA => 39,
        0xBB => 13,
        0xBC => 51,
        0xBD => 12,
        0xBE => 52,
        0xBF => 53,
        0xC0 => 41,
        0xDB => 26,
        0xDC => 43,
        0xDD => 27,
        0xDE => 40,
        0xE2 => 86,
        _ => return None,
    })
}

/// Right-hand Ctrl, Shift, Alt count for the plain ones.
fn codes(vk: u16) -> Vec<u16> {
    match vk {
        0x10 => vec![42, 54],
        0x11 => vec![29, 97],
        0x12 => vec![56, 100],
        _ => code(vk).into_iter().collect(),
    }
}

struct Devices {
    files: Vec<File>,
    scanned: Instant,
}

static DEVICES: Mutex<Option<Devices>> = Mutex::new(None);

/// The readable input devices, found again every few seconds (a keyboard plugged in).
fn with_devices<R>(f: impl FnOnce(&[File]) -> R) -> R {
    let mut devices = DEVICES.lock().unwrap_or_else(|e| e.into_inner());
    if devices.as_ref().is_none_or(|d| d.scanned.elapsed() > Duration::from_secs(5)) {
        let files = std::fs::read_dir("/dev/input")
            .map(|dir| {
                dir.flatten()
                    .filter(|e| e.file_name().to_string_lossy().starts_with("event"))
                    .filter_map(|e| File::open(e.path()).ok())
                    .collect()
            })
            .unwrap_or_default();
        *devices = Some(Devices { files, scanned: Instant::now() });
    }
    f(devices.as_ref().map(|d| d.files.as_slice()).unwrap_or_default())
}

pub fn init() {
    if !available() {
        crate::log::line(
            "[evdev] input devices not readable: add yourself to the input group for the keep-open key, clicks outside the overlay and mouse-button shortcuts",
        );
    }
}

pub fn available() -> bool {
    with_devices(|files| !files.is_empty())
}

/// EVIOCGKEY: the device's keys held now, one bit per key code.
fn held_keys(file: &File) -> Option<[u8; 96]> {
    let mut bits = [0u8; 96];
    let request = (2u64 << 30) | ((bits.len() as u64) << 16) | ((b'E' as u64) << 8) | 0x18;
    // SAFETY: EVIOCGKEY writes at most `bits.len()` bytes into the buffer.
    let result = unsafe { libc::ioctl(file.as_raw_fd(), request as _, bits.as_mut_ptr()) };
    (result >= 0).then_some(bits)
}

pub fn is_down(vk: u16) -> bool {
    let wanted = codes(vk);
    if wanted.is_empty() {
        return false;
    }
    with_devices(|files| {
        files
            .iter()
            .filter_map(held_keys)
            .any(|bits| wanted.iter().any(|&c| bits[c as usize / 8] & (1 << (c % 8)) != 0))
    })
}
