//! The user's trade-site login (POESESSID), for "Travel to Hideout" from the overlay's price
//! check, as the trade site's own button does. Opt-in: the user pastes it in Options → Price check.
//!
//! - Stored encrypted with Windows (DPAPI, this Windows user only) — on Linux, in a file only
//!   this user can read (mode 600) —, in its own file, never in settings.json, never sent to the
//!   frontend (only "set or not"), never written to the logs or the diagnostic info.
//! - Sent only to www.pathofexile.com.

use std::path::{Path, PathBuf};
use std::sync::Mutex;

use tauri::{AppHandle, Manager};
#[cfg(windows)]
use windows::Win32::Foundation::{HLOCAL, LocalFree};
#[cfg(windows)]
use windows::Win32::Security::Cryptography::{CRYPT_INTEGER_BLOB, CRYPTPROTECT_UI_FORBIDDEN, CryptProtectData, CryptUnprotectData};

/// Loaded once, kept in memory while the app runs.
static SESSION: Mutex<Option<Option<String>>> = Mutex::new(None);

fn path(app: &AppHandle) -> Option<PathBuf> {
    app.path().app_config_dir().ok().map(|dir| dir.join("trade-login.bin"))
}

#[cfg(windows)]
fn protect(data: &[u8], encrypt: bool) -> Option<Vec<u8>> {
    let input = CRYPT_INTEGER_BLOB { cbData: data.len() as u32, pbData: data.as_ptr() as *mut u8 };
    let mut output = CRYPT_INTEGER_BLOB::default();
    // SAFETY: valid input blob; the output is allocated by Windows and freed below.
    unsafe {
        let ok = if encrypt {
            CryptProtectData(&input, None, None, None, None, CRYPTPROTECT_UI_FORBIDDEN, &mut output)
        } else {
            CryptUnprotectData(&input, None, None, None, None, CRYPTPROTECT_UI_FORBIDDEN, &mut output)
        };
        ok.ok()?;
        let bytes = std::slice::from_raw_parts(output.pbData, output.cbData as usize).to_vec();
        let _ = LocalFree(Some(HLOCAL(output.pbData as _)));
        Some(bytes)
    }
}

/// Linux: no per-user encryption service is sure to be there; the file itself is private (600).
#[cfg(not(windows))]
fn protect(data: &[u8], _encrypt: bool) -> Option<Vec<u8>> {
    Some(data.to_vec())
}

#[cfg(windows)]
fn write_private(file: &Path, bytes: &[u8]) -> std::io::Result<()> {
    std::fs::write(file, bytes)
}

#[cfg(unix)]
fn write_private(file: &Path, bytes: &[u8]) -> std::io::Result<()> {
    use std::io::Write;
    use std::os::unix::fs::{OpenOptionsExt, PermissionsExt};
    let mut f = std::fs::OpenOptions::new().write(true).create(true).truncate(true).mode(0o600).open(file)?;
    f.set_permissions(std::fs::Permissions::from_mode(0o600))?;
    f.write_all(bytes)
}

/// The POESESSID, if the user gave one.
pub fn get(app: &AppHandle) -> Option<String> {
    let mut session = SESSION.lock().unwrap_or_else(|e| e.into_inner());
    session
        .get_or_insert_with(|| {
            let bytes = std::fs::read(path(app)?).ok()?;
            String::from_utf8(protect(&bytes, false)?).ok()
        })
        .clone()
}

/// Writes `bytes` to a temporary file, then moves it over `file`: a write that fails leaves the
/// login saved before as it was.
fn replace_file(file: &Path, bytes: &[u8]) -> Result<(), String> {
    let tmp = file.with_extension("bin.tmp");
    let written = write_private(&tmp, bytes).and_then(|()| std::fs::rename(&tmp, file));
    if written.is_err() {
        let _ = std::fs::remove_file(&tmp);
    }
    written.map_err(|e| e.to_string())
}

fn remove_file_if_present(file: &Path) -> Result<(), String> {
    match std::fs::remove_file(file) {
        Ok(()) => Ok(()),
        Err(e) if e.kind() == std::io::ErrorKind::NotFound => Ok(()),
        Err(e) => Err(e.to_string()),
    }
}

pub(crate) fn store(app: &AppHandle, value: Option<String>) -> Result<(), String> {
    let file = path(app).ok_or("no settings folder")?;
    match &value {
        Some(id) => {
            let encrypted = protect(id.as_bytes(), true).ok_or("Windows could not encrypt it")?;
            if let Some(dir) = file.parent() {
                std::fs::create_dir_all(dir).map_err(|e| e.to_string())?;
            }
            replace_file(&file, &encrypted)?;
        }
        None => {
            remove_file_if_present(&file)?;
        }
    }
    *SESSION.lock().unwrap_or_else(|e| e.into_inner()) = Some(value);
    Ok(())
}

/// Whether a login is saved (the value itself never leaves the backend).
#[tauri::command]
pub fn trade_login_status(app: AppHandle) -> bool {
    get(&app).is_some()
}

/// Saves the POESESSID the user pasted; returns their account name when the site gives it.
#[tauri::command]
pub async fn trade_login_set(app: AppHandle, id: String) -> Result<Option<String>, String> {
    let id = id.trim().trim_start_matches("POESESSID=").to_string();
    if id.len() < 16 || !id.chars().all(|c| c.is_ascii_hexdigit()) {
        return Err("This doesn't look like a POESESSID (32 letters and digits).".into());
    }
    store(&app, Some(id))?;
    crate::debug::line("[trade] login saved (value not logged)");
    Ok(crate::trade::account_name(&app).await)
}

#[tauri::command]
pub fn trade_login_clear(app: AppHandle) -> Result<(), String> {
    store(&app, None)?;
    crate::debug::line("[trade] login removed");
    Ok(())
}

#[cfg(test)]
mod tests {
    #[cfg(windows)]
    use super::protect;
    use super::{remove_file_if_present, replace_file};

    #[cfg(windows)]
    #[test]
    fn encrypts_for_this_windows_user_only() {
        let secret = b"0123456789abcdef0123456789abcdef";
        let encrypted = protect(secret, true).expect("encrypt");
        assert!(!encrypted.windows(secret.len()).any(|w| w == secret));
        assert_eq!(protect(&encrypted, false).expect("decrypt"), secret);
    }

    /// The write fails (injected: a folder where its temporary file goes): the saved login is untouched.
    #[test]
    fn a_failed_write_leaves_the_saved_login_as_it_was() {
        let dir = std::env::temp_dir().join(format!("lazypoe2-trade-login-write-test-{}", std::process::id()));
        std::fs::create_dir_all(&dir).unwrap();
        let file = dir.join("trade-login.bin");
        std::fs::write(&file, b"synthetic old").unwrap();
        let blocker = file.with_extension("bin.tmp");
        std::fs::create_dir_all(&blocker).unwrap();
        assert!(replace_file(&file, b"synthetic new").is_err());
        assert_eq!(std::fs::read(&file).unwrap(), b"synthetic old");

        std::fs::remove_dir_all(&blocker).unwrap();
        assert!(replace_file(&file, b"synthetic new").is_ok());
        assert_eq!(std::fs::read(&file).unwrap(), b"synthetic new");
        assert!(!blocker.exists());
        let _ = std::fs::remove_dir_all(&dir);
    }

    /// Linux: the login isn't encrypted, so only this user may read its file, replaced or new.
    #[cfg(unix)]
    #[test]
    fn the_saved_login_is_private() {
        use std::os::unix::fs::PermissionsExt;
        let dir = std::env::temp_dir().join(format!("lazypoe2-trade-login-mode-test-{}", std::process::id()));
        std::fs::create_dir_all(&dir).unwrap();
        let file = dir.join("trade-login.bin");
        std::fs::write(&file, b"synthetic old").unwrap();
        std::fs::set_permissions(&file, std::fs::Permissions::from_mode(0o644)).unwrap();
        replace_file(&file, b"synthetic new").unwrap();
        assert_eq!(std::fs::metadata(&file).unwrap().permissions().mode() & 0o777, 0o600);
        let _ = std::fs::remove_dir_all(&dir);
    }

    #[test]
    fn remove_file_treats_not_found_as_ok_and_propagates_other_errors() {
        let dir = std::env::temp_dir().join(format!("lazypoe2-trade-session-test-{}", std::process::id()));
        std::fs::create_dir_all(&dir).unwrap();
        let file = dir.join("trade-login.bin");

        // Missing file is already cleared.
        assert!(remove_file_if_present(&file).is_ok());

        // Existing file is removed.
        std::fs::write(&file, b"secret").unwrap();
        assert!(remove_file_if_present(&file).is_ok());
        assert!(!file.exists());

        // Removing a directory fails with a non-NotFound error and must be propagated.
        let blocker = dir.join("blocker");
        std::fs::create_dir_all(&blocker).unwrap();
        assert!(remove_file_if_present(&blocker).is_err());

        let _ = std::fs::remove_dir_all(&dir);
    }
}
