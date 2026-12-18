//! Copies the hovered item's text from Path of Exile 2.
//!
//! GGG compliance: one user key press triggers exactly one in-game action,
//! the game's own item copy (Ctrl+C, advanced text included), and the clipboard is read once:
//! "Reading from the screen or clipboard may only be performed once per manual key press."
//! We never read game memory or network traffic; the only data source is the clipboard.
//!
//! The copy is detected with the clipboard sequence number (Windows' own; on Linux, a count of
//! XFixes' clipboard owner changes, or of Klipper's new entries on KDE), which goes up whenever anything is copied: checking it
//! doesn't read the clipboard. Only once it changed is the
//! text read, a single time. Nothing is saved, cleared or put back: after a check the item's
//! text stays on the clipboard, as after the game's own Ctrl + C.

use std::thread::sleep;
use std::time::{Duration, Instant};

use crate::win::{clipboard_sequence, is_key_down, send_keys, sequence_reliable, vk};

const COPY_TIMEOUT: Duration = Duration::from_millis(1000);
/// How often the sequence number (not the clipboard) is checked.
const SEQUENCE_POLL: Duration = Duration::from_millis(10);
/// Once the number moved, how long it must hold still (the game done writing) before the one read.
const SETTLE: Duration = Duration::from_millis(60);
/// When copies of the same text don't move the sequence number: how long to wait for it.
const UNRELIABLE_TIMEOUT: Duration = Duration::from_millis(400);
/// Without a sequence number (Linux without XFixes or Klipper): the time given to the game to
/// copy, before the one read.
const BLIND_WAIT: Duration = Duration::from_millis(200);

/// Sends Ctrl+C to the game and returns the copied item text (one clipboard read).
pub fn copy_hovered_item(shortcut_keys: &[u16]) -> Result<String, String> {
    let before = clipboard_sequence();

    crate::hotkeys::forget_released_keys();
    release_held(shortcut_keys);
    send_copy();

    let started = Instant::now();
    if let Some(before) = before {
        let sequence = || clipboard_sequence().unwrap_or(before);
        let mut seen = sequence();
        // Klipper (Linux KDE) leaves out a copy of the text it already has: then the clipboard
        // is read anyway, once, after a shorter wait.
        let reliable = sequence_reliable();
        let timeout = if reliable { COPY_TIMEOUT } else { UNRELIABLE_TIMEOUT };
        while seen == before {
            if started.elapsed() > timeout {
                if !reliable {
                    break;
                }
                crate::log::line(format!("Mod check: the game copied nothing in {} ms.", COPY_TIMEOUT.as_millis()));
                return Err("No item text on the clipboard (is the cursor over an item?)".to_string());
            }
            sleep(SEQUENCE_POLL);
            seen = sequence();
        }
        // The game may write in several steps (a long unique): wait until the number holds still.
        let mut still = Instant::now();
        while still.elapsed() < SETTLE && started.elapsed() < COPY_TIMEOUT * 2 {
            sleep(SEQUENCE_POLL);
            let now = sequence();
            if now != seen {
                seen = now;
                still = Instant::now();
            }
        }
    } else {
        sleep(BLIND_WAIT);
    }

    // The one read of this key press.
    let text = arboard::Clipboard::new().and_then(|mut c| c.get_text()).map_err(|e| format!("The clipboard couldn't be read ({e})"))?;
    if text.starts_with("Item Class:") || text.starts_with("Classe d") {
        crate::log::line(format!("Mod check: copied in {} ms ({} lines).", started.elapsed().as_millis(), text.lines().count()));
        Ok(text)
    } else {
        // Only its size in the log: it may be anything the user had copied.
        Err(format!("The game copied something that isn't an item's text ({} characters)", text.chars().count()))
    }
}

/// Time between the injected key events. Sent all at once, the game (which reads the keyboard
/// once per frame) can miss the Alt release: it then believes Alt is still held and leaves the
/// item's detailed tooltip open and stuck. Same keys, same single copy, just spaced out.
pub(crate) const KEY_GAP: Duration = Duration::from_millis(25);

/// Releases the shortcut's own key if the user still holds it (key-up only, nothing pressed):
/// otherwise its key repeats reach the game once Alt joins the held keys (D moves the character).
fn release_held(keys: &[u16]) {
    for &key in keys {
        if is_key_down(key) {
            crate::hotkeys::released_by_copy(key);
            crate::hotkeys::swallow_repeats(key);
            send_keys(&[(key, true)]);
        }
    }
}

/// Presses Ctrl+C once, as Exiled Exchange 2 does: the game now puts the advanced text (modifier
/// headers, tiers, ranges) in its plain copy, and it answers Ctrl+C on items where it ignores
/// Ctrl+Alt+C (a Vaal unique such as Zerphi's Genesis). Alt and Shift still held from the user's
/// shortcut (Alt + V) are released first, else the game would get Ctrl+Alt+C again; a held Ctrl is
/// reused and left down.
fn send_copy() {
    let ctrl_held = is_key_down(vk::CONTROL);

    let mut inputs = Vec::new();
    for key in [vk::SHIFT, vk::MENU] {
        if is_key_down(key) {
            crate::hotkeys::released_by_copy(key);
            inputs.push((key, true));
        }
    }
    if !ctrl_held {
        inputs.push((vk::CONTROL, false));
    }
    inputs.push((vk::C, false));
    inputs.push((vk::C, true));
    if !ctrl_held {
        inputs.push((vk::CONTROL, true));
    }

    for (i, input) in inputs.iter().enumerate() {
        if i > 0 {
            sleep(KEY_GAP);
        }
        send_keys(std::slice::from_ref(input));
    }
}
