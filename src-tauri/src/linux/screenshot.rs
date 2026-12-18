//! KDE backend: the screen capture for screen reading, by Spectacle (Plasma's screenshot tool,
//! which KWin lets take one): the screen under the cursor, without a window or notification.
//! The part asked for is cut out and brought to KWin's logical pixels, like every position in
//! this backend.

use std::process::Command;
use std::sync::Mutex;
use std::sync::atomic::{AtomicU64, Ordering};
use std::time::{Duration, Instant};

use super::{RECT as Bounds, Rect};

/// The last screenshot (width, height, RGBA, its screen), reused for a moment: the price labels
/// look at their area several times a second, and a screenshot takes Spectacle a few hundred ms.
type Shot = (u32, u32, Vec<u8>, Bounds, Instant);
static LAST: Mutex<Option<Shot>> = Mutex::new(None);
const REUSE: Duration = Duration::from_millis(2000);

/// The next capture is a new screenshot (a key press: LazyPoe2's overlays were just hidden).
pub fn forget() {
    *LAST.lock().unwrap_or_else(|e| e.into_inner()) = None;
}

/// BGRA pixels of `area` (logical pixels), `area`'s size. `screen`: the screen it is on.
pub fn capture(area: Rect, screen: Option<Bounds>) -> Result<Vec<u8>, String> {
    let screen = screen.ok_or("The game isn't on a screen LazyPoe2 knows.")?;
    let mut last = LAST.lock().unwrap_or_else(|e| e.into_inner());
    if let Some((width, height, rgba, shot_screen, at)) = last.as_ref()
        && at.elapsed() < REUSE
        && *shot_screen == screen
    {
        return Ok(cut(area, screen, *width, *height, rgba));
    }
    let (cx, cy) = super::kde::cursor_pos();
    if cx < screen.left || cx >= screen.right || cy < screen.top || cy >= screen.bottom {
        return Err("Keep the mouse over the game for the screen read.".into());
    }
    static NEXT: AtomicU64 = AtomicU64::new(0);
    let file = std::env::temp_dir().join(format!(
        "lazypoe2-shot-{}-{}.png",
        std::process::id(),
        NEXT.fetch_add(1, Ordering::SeqCst)
    ));
    let status = Command::new("spectacle")
        .args(["--background", "--nonotify", "--current", "--output"])
        .arg(&file)
        .status()
        .map_err(|_| "Screen reading needs Spectacle (KDE's screenshot tool).".to_string())?;
    let bytes = std::fs::read(&file);
    let _ = std::fs::remove_file(&file);
    let bytes = bytes.map_err(|_| format!("Spectacle took no screenshot ({status})."))?;
    let (width, height, rgba) = decode(&bytes)?;
    let out = cut(area, screen, width, height, &rgba);
    *last = Some((width, height, rgba, screen, Instant::now()));
    Ok(out)
}

/// `area` (logical pixels) out of a screenshot of `screen`, as BGRA.
fn cut(area: Rect, screen: Bounds, width: u32, height: u32, rgba: &[u8]) -> Vec<u8> {
    // Screenshot pixels per logical pixel (1.5 on a 150 % screen).
    let fx = width as f64 / (screen.right - screen.left).max(1) as f64;
    let fy = height as f64 / (screen.bottom - screen.top).max(1) as f64;
    let mut out = vec![0u8; (area.width.max(0) * area.height.max(0) * 4) as usize];
    for ty in 0..area.height {
        let sy = (((area.top + ty - screen.top) as f64 + 0.5) * fy) as i64;
        for tx in 0..area.width {
            let sx = (((area.left + tx - screen.left) as f64 + 0.5) * fx) as i64;
            let d = ((ty * area.width + tx) * 4) as usize;
            if sx >= 0 && sy >= 0 && (sx as u32) < width && (sy as u32) < height {
                let s = ((sy as usize * width as usize) + sx as usize) * 4;
                out[d] = rgba[s + 2];
                out[d + 1] = rgba[s + 1];
                out[d + 2] = rgba[s];
            }
            out[d + 3] = 255;
        }
    }
    out
}

/// A PNG as RGBA pixels.
fn decode(bytes: &[u8]) -> Result<(u32, u32, Vec<u8>), String> {
    let mut decoder = png::Decoder::new(std::io::Cursor::new(bytes));
    decoder.set_transformations(png::Transformations::normalize_to_color8());
    let mut reader = decoder.read_info().map_err(|e| format!("Unreadable screenshot ({e})"))?;
    let mut buffer = vec![0u8; reader.output_buffer_size().ok_or("Screenshot too large")?];
    let info = reader.next_frame(&mut buffer).map_err(|e| format!("Unreadable screenshot ({e})"))?;
    let (w, h) = (info.width, info.height);
    let pixels = (w * h) as usize;
    let rgba = match info.color_type {
        png::ColorType::Rgba => buffer[..pixels * 4].to_vec(),
        png::ColorType::Rgb => {
            buffer[..pixels * 3].as_chunks::<3>().0.iter().flat_map(|&[r, g, b]| [r, g, b, 255]).collect()
        }
        png::ColorType::Grayscale => buffer[..pixels].iter().flat_map(|&g| [g, g, g, 255]).collect(),
        png::ColorType::GrayscaleAlpha => {
            buffer[..pixels * 2].as_chunks::<2>().0.iter().flat_map(|&[g, _]| [g, g, g, 255]).collect()
        }
        other => return Err(format!("Unexpected screenshot format ({other:?})")),
    };
    Ok((w, h, rgba))
}
