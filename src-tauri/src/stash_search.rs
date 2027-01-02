//! "Copy the text" of the stash search (StashSearch.vue): puts it on the clipboard, for the player to paste.
//! Here, not in the page: the overlay never takes the focus, and a page without it can't copy.
//! GGG compliance: nothing is typed, clicked or sent to the game, and the clipboard isn't read.

/// The game's search box takes no more characters (stash-search.ts).
const LIMIT: usize = 250;

fn is_search(text: &str) -> bool {
    !text.is_empty() && text.chars().count() <= LIMIT && !text.chars().any(char::is_control)
}

/// Only ever on the player's click.
#[tauri::command]
pub fn copy_stash_search(text: String) -> Result<(), String> {
    if !is_search(&text) {
        return Err("not a stash search".into());
    }
    let _guard = clipboard_win::Clipboard::new_attempts(10).map_err(|_| "Clipboard is busy".to_string())?;
    clipboard_win::raw::set_string(&text).map_err(|_| "Could not write to the clipboard".to_string())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn takes_only_a_text_the_search_box_does() {
        assert!(is_search(r#""!extra fire|temporal chains" "item rarity: \+([4-9]|\d\d)\d""#));
        assert!(is_search(&"a".repeat(LIMIT)));
        for refused in [String::new(), "a".repeat(LIMIT + 1), "/hideout\r".into(), "a\nb".into()] {
            assert!(!is_search(&refused));
        }
    }
}
