//! Hyprland's IPC: its request socket (`repl <lua>` runs a line of Lua in the compositor and
//! returns the result; well under a millisecond) and its event socket (one line per event, the
//! custom events of our key bindings among them). Needs Hyprland 0.55 or later (Lua config).

use std::io::{BufRead, BufReader, Read, Write};
use std::os::unix::net::UnixStream;
use std::path::PathBuf;
use std::time::Duration;

fn socket_dir() -> Result<PathBuf, String> {
    let runtime = std::env::var_os("XDG_RUNTIME_DIR").ok_or("XDG_RUNTIME_DIR is not set")?;
    let instance = std::env::var_os("HYPRLAND_INSTANCE_SIGNATURE")
        .ok_or("Hyprland isn't running (HYPRLAND_INSTANCE_SIGNATURE is not set)")?;
    Ok(PathBuf::from(runtime).join("hypr").join(instance))
}

/// Sends one request to Hyprland and returns its whole answer.
pub fn request(command: &str) -> Result<String, String> {
    let mut stream =
        UnixStream::connect(socket_dir()?.join(".socket.sock")).map_err(|e| format!("Hyprland socket: {e}"))?;
    let _ = stream.set_read_timeout(Some(Duration::from_secs(2)));
    stream.write_all(command.as_bytes()).map_err(|e| format!("Hyprland socket: {e}"))?;
    let mut answer = String::new();
    stream.read_to_string(&mut answer).map_err(|e| format!("Hyprland socket: {e}"))?;
    Ok(answer)
}

/// Runs Lua in Hyprland and returns what it returned, as text.
pub fn lua(code: &str) -> Result<String, String> {
    // One line: the request is a single command.
    let code =
        code.lines().map(str::trim).filter(|l| !l.is_empty() && !l.starts_with("--")).collect::<Vec<_>>().join(" ");
    let answer = request(&format!("repl {code}"))?;
    if let Some(error) = answer.strip_prefix("error:") {
        return Err(format!("Hyprland: {}", error.trim()));
    }
    // What Hyprland answers when the Lua returned an empty string.
    if answer.trim() == "unknown request" {
        return Ok(String::new());
    }
    Ok(answer.trim().to_string())
}

/// A Lua string literal holding `text`.
pub fn lua_str(text: &str) -> String {
    let mut out = String::with_capacity(text.len() + 2);
    out.push('"');
    for c in text.chars() {
        match c {
            '\\' => out.push_str("\\\\"),
            '"' => out.push_str("\\\""),
            '\n' => out.push_str("\\n"),
            '\r' => out.push_str("\\r"),
            c if (c as u32) < 0x20 => out.push_str(&format!("\\{}", c as u32)),
            c => out.push(c),
        }
    }
    out.push('"');
    out
}

/// Calls `on_event(name, data)` for each Hyprland event, for as long as the app runs
/// (reconnecting if Hyprland restarts its socket). Blocks: run it on its own thread.
pub fn listen(mut on_event: impl FnMut(&str, &str)) {
    loop {
        match socket_dir().and_then(|dir| UnixStream::connect(dir.join(".socket2.sock")).map_err(|e| e.to_string())) {
            Ok(stream) => {
                on_event("connected", "");
                for line in BufReader::new(stream).lines() {
                    let Ok(line) = line else { break };
                    if let Some((name, data)) = line.split_once(">>") {
                        on_event(name, data);
                    }
                }
            }
            Err(e) => crate::log::line(format!("[hyprland] event socket: {e}")),
        }
        std::thread::sleep(Duration::from_secs(2));
    }
}

#[cfg(test)]
mod tests {
    use super::lua_str;

    #[test]
    fn quotes_lua_strings() {
        assert_eq!(lua_str(r#"a "b" \c"#), r#""a \"b\" \\c""#);
        assert_eq!(lua_str("x\ny"), r#""x\ny""#);
    }
}
