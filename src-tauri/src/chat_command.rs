//! Chat commands (Options → Chat commands): one key types a chat command (/hideout) in the game
//! and sends it, like Exiled Exchange does.
//!
//! NOT compliant with GGG's rule "one key press = one action in the game": it presses Enter,
//! pastes the command and presses Enter again. Off by default; the user turns it on, after a
//! warning, at their own risk. The rest of LazyPoe2 keeps to the rule.

use std::thread::sleep;
use std::time::Duration;

use crate::win::{is_key_down, send_keys, vk};

/// Time for the game to read the pasted text before the clipboard gets the user's text back.
const PASTE_DELAY: Duration = Duration::from_millis(150);

/// Types `command` in the game's chat and sends it. The user's clipboard text is restored afterwards.
pub fn send(command: &str) -> Result<(), String> {
    // Kept for the app's life: on Linux, what a clipboard object put on the clipboard is gone
    // when it is dropped (unless a clipboard manager took it).
    static CLIPBOARD: std::sync::Mutex<Option<arboard::Clipboard>> = std::sync::Mutex::new(None);
    let mut guard = CLIPBOARD.lock().unwrap_or_else(|e| e.into_inner());
    if guard.is_none() {
        *guard = Some(arboard::Clipboard::new().map_err(|e| e.to_string())?);
    }
    let clipboard = guard.as_mut().ok_or("no clipboard")?;
    let previous = clipboard.get_text().ok();
    clipboard.set_text(command.to_string()).map_err(|e| e.to_string())?;

    let mut inputs = Vec::new();
    // Modifiers still held from the user's shortcut would change the keys (Alt + Enter: full screen).
    for key in [vk::CONTROL, vk::MENU, vk::SHIFT] {
        if is_key_down(key) {
            inputs.push((key, true));
        }
    }
    inputs.extend([
        (vk::RETURN, false),
        (vk::RETURN, true),
        (vk::CONTROL, false),
        (vk::V, false),
        (vk::V, true),
        (vk::CONTROL, true),
        (vk::RETURN, false),
        (vk::RETURN, true),
    ]);
    // All at once, like Exiled Exchange: the game reads them in the same frame or so, and the
    // chat opens and closes before it is drawn. One SendInput call keeps them in order, with no
    // other input in between.
    let sent = send_keys(&inputs);
    if sent != inputs.len() {
        return Err(format!("{sent} of {} key events sent", inputs.len()));
    }

    sleep(PASTE_DELAY);
    if let Some(previous) = previous {
        let _ = clipboard.set_text(previous);
    }
    Ok(())
}
