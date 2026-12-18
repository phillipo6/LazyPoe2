//! Key names: the settings keep each key as the browser saw it (`KeyboardEvent.code`, layout
//! independent) and as a Windows virtual-key code. Hyprland wants XKB keycodes (evdev + 8), the
//! same physical keys whatever the layout.

/// (KeyboardEvent.code, Windows virtual-key code, XKB keycode).
const KEYS: &[(&str, u16, u32)] = &[
    ("Escape", 0x1B, 9),
    ("Digit1", 0x31, 10),
    ("Digit2", 0x32, 11),
    ("Digit3", 0x33, 12),
    ("Digit4", 0x34, 13),
    ("Digit5", 0x35, 14),
    ("Digit6", 0x36, 15),
    ("Digit7", 0x37, 16),
    ("Digit8", 0x38, 17),
    ("Digit9", 0x39, 18),
    ("Digit0", 0x30, 19),
    ("Minus", 0xBD, 20),
    ("Equal", 0xBB, 21),
    ("Backspace", 0x08, 22),
    ("Tab", 0x09, 23),
    ("KeyQ", 0x51, 24),
    ("KeyW", 0x57, 25),
    ("KeyE", 0x45, 26),
    ("KeyR", 0x52, 27),
    ("KeyT", 0x54, 28),
    ("KeyY", 0x59, 29),
    ("KeyU", 0x55, 30),
    ("KeyI", 0x49, 31),
    ("KeyO", 0x4F, 32),
    ("KeyP", 0x50, 33),
    ("BracketLeft", 0xDB, 34),
    ("BracketRight", 0xDD, 35),
    ("Enter", 0x0D, 36),
    ("ControlLeft", 0xA2, 37),
    ("KeyA", 0x41, 38),
    ("KeyS", 0x53, 39),
    ("KeyD", 0x44, 40),
    ("KeyF", 0x46, 41),
    ("KeyG", 0x47, 42),
    ("KeyH", 0x48, 43),
    ("KeyJ", 0x4A, 44),
    ("KeyK", 0x4B, 45),
    ("KeyL", 0x4C, 46),
    ("Semicolon", 0xBA, 47),
    ("Quote", 0xDE, 48),
    ("Backquote", 0xC0, 49),
    ("ShiftLeft", 0xA0, 50),
    ("Backslash", 0xDC, 51),
    ("KeyZ", 0x5A, 52),
    ("KeyX", 0x58, 53),
    ("KeyC", 0x43, 54),
    ("KeyV", 0x56, 55),
    ("KeyB", 0x42, 56),
    ("KeyN", 0x4E, 57),
    ("KeyM", 0x4D, 58),
    ("Comma", 0xBC, 59),
    ("Period", 0xBE, 60),
    ("Slash", 0xBF, 61),
    ("ShiftRight", 0xA1, 62),
    ("NumpadMultiply", 0x6A, 63),
    ("AltLeft", 0xA4, 64),
    ("Space", 0x20, 65),
    ("CapsLock", 0x14, 66),
    ("F1", 0x70, 67),
    ("F2", 0x71, 68),
    ("F3", 0x72, 69),
    ("F4", 0x73, 70),
    ("F5", 0x74, 71),
    ("F6", 0x75, 72),
    ("F7", 0x76, 73),
    ("F8", 0x77, 74),
    ("F9", 0x78, 75),
    ("F10", 0x79, 76),
    ("NumLock", 0x90, 77),
    ("ScrollLock", 0x91, 78),
    ("Numpad7", 0x67, 79),
    ("Numpad8", 0x68, 80),
    ("Numpad9", 0x69, 81),
    ("NumpadSubtract", 0x6D, 82),
    ("Numpad4", 0x64, 83),
    ("Numpad5", 0x65, 84),
    ("Numpad6", 0x66, 85),
    ("NumpadAdd", 0x6B, 86),
    ("Numpad1", 0x61, 87),
    ("Numpad2", 0x62, 88),
    ("Numpad3", 0x63, 89),
    ("Numpad0", 0x60, 90),
    ("NumpadDecimal", 0x6E, 91),
    ("IntlBackslash", 0xE2, 94),
    ("F11", 0x7A, 95),
    ("F12", 0x7B, 96),
    ("NumpadEnter", 0x0D, 104),
    ("ControlRight", 0xA3, 105),
    ("NumpadDivide", 0x6F, 106),
    ("PrintScreen", 0x2C, 107),
    ("AltRight", 0xA5, 108),
    ("Home", 0x24, 110),
    ("ArrowUp", 0x26, 111),
    ("PageUp", 0x21, 112),
    ("ArrowLeft", 0x25, 113),
    ("ArrowRight", 0x27, 114),
    ("End", 0x23, 115),
    ("ArrowDown", 0x28, 116),
    ("PageDown", 0x22, 117),
    ("Insert", 0x2D, 118),
    ("Delete", 0x2E, 119),
    ("Pause", 0x13, 127),
    ("MetaLeft", 0x5B, 133),
    ("MetaRight", 0x5C, 134),
    ("ContextMenu", 0x5D, 135),
    ("F13", 0x7C, 191),
    ("F14", 0x7D, 192),
    ("F15", 0x7E, 193),
    ("F16", 0x7F, 194),
    ("F17", 0x80, 195),
    ("F18", 0x81, 196),
    ("F19", 0x82, 197),
    ("F20", 0x83, 198),
    ("F21", 0x84, 199),
    ("F22", 0x85, 200),
    ("F23", 0x86, 201),
    ("F24", 0x87, 202),
];

/// Mouse buttons: (KeyboardEvent-like code, Windows virtual-key code, Linux button code).
pub const MOUSE: &[(&str, u16, u32)] = &[
    ("MouseLeft", 0x01, 272),
    ("MouseRight", 0x02, 273),
    ("MouseMiddle", 0x04, 274),
    ("MouseBack", 0x05, 275),
    ("MouseForward", 0x06, 276),
];

/// The XKB keycodes of a virtual-key code. Shift, Ctrl and Alt without a side: both keys.
pub fn keycodes_for_vk(vk: u16) -> Vec<u32> {
    match vk {
        0x10 => vec![50, 62],
        0x11 => vec![37, 105],
        0x12 => vec![64, 108],
        _ => KEYS.iter().filter(|(_, v, _)| *v == vk).map(|(_, _, k)| *k).take(1).collect(),
    }
}

/// The Linux button code of a mouse virtual-key code (left = 272…).
pub fn button_for_vk(vk: u16) -> Option<u32> {
    MOUSE.iter().find(|(_, v, _)| *v == vk).map(|(_, _, b)| *b)
}

/// The key of a binding in Hyprland's bind syntax: `code:55`, `mouse:275`.
pub fn bind_key(code: &str) -> Option<String> {
    if let Some((_, _, button)) = MOUSE.iter().find(|(c, _, _)| *c == code) {
        return Some(format!("mouse:{button}"));
    }
    KEYS.iter().find(|(c, _, _)| *c == code).map(|(_, _, k)| format!("code:{k}"))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn maps_keys() {
        assert_eq!(bind_key("KeyV").as_deref(), Some("code:55"));
        assert_eq!(bind_key("MouseBack").as_deref(), Some("mouse:275"));
        assert_eq!(keycodes_for_vk(0x12), vec![64, 108]);
        assert_eq!(keycodes_for_vk(0x43), vec![54]);
        assert_eq!(button_for_vk(0x02), Some(273));
        assert!(bind_key("Nope").is_none());
    }
}
