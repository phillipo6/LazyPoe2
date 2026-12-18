//! Screen reading on Linux: the capture by backend (Hyprland: grim; X11: the game window's own
//! pixels; KDE: Spectacle), the text with tesseract. Only on the user's key press; nothing is
//! sent to the game.

use std::io::Write;
use std::process::{Command, Stdio};

use super::{Backend, Rect, backend, kde, screenshot, x11};
use crate::ocr::{Image, Line, enlarge};

/// Copies this part of the screen (what the user sees: the game, under any overlay; X11: the
/// game window's own pixels, without the overlays).
pub fn capture(area: Rect) -> Result<Image, String> {
    if area.width <= 0 || area.height <= 0 {
        return Err("Nothing to capture.".into());
    }
    let pixels = match backend() {
        Backend::Hyprland => return grim(area),
        Backend::X11 => x11::capture_game(area)?,
        Backend::Kde => {
            screenshot::capture(area, kde::screen_at(area.left + area.width / 2, area.top + area.height / 2))?
        }
    };
    Ok(Image { width: area.width, height: area.height, pixels })
}

/// The next capture is taken anew (KDE reuses a screenshot for a moment).
pub fn forget_capture() {
    if backend() == Backend::Kde {
        screenshot::forget();
    }
}

/// Hyprland (wlroots screencopy): grim.
fn grim(area: Rect) -> Result<Image, String> {
    let geometry = format!("{},{} {}x{}", area.left, area.top, area.width, area.height);
    let output = Command::new("grim")
        .args(["-g", &geometry, "-s", "1", "-t", "ppm", "-"])
        .output()
        .map_err(|e| format!("Screen capture failed: grim couldn't run ({e}). Install grim"))?;
    if !output.status.success() {
        return Err(format!("Screen capture failed: {}", String::from_utf8_lossy(&output.stderr).trim()));
    }
    parse_ppm(&output.stdout).ok_or_else(|| "Screen capture failed: unreadable image.".into())
}

/// A binary PPM (P6, 8 bits) as BGRA pixels.
fn parse_ppm(bytes: &[u8]) -> Option<Image> {
    let mut fields = Vec::new();
    let mut i = 0;
    while fields.len() < 4 {
        while i < bytes.len() && bytes[i].is_ascii_whitespace() {
            i += 1;
        }
        if bytes.get(i) == Some(&b'#') {
            while i < bytes.len() && bytes[i] != b'\n' {
                i += 1;
            }
            continue;
        }
        let start = i;
        while i < bytes.len() && !bytes[i].is_ascii_whitespace() {
            i += 1;
        }
        if start == i {
            return None;
        }
        fields.push(std::str::from_utf8(&bytes[start..i]).ok()?.to_string());
    }
    i += 1; // The single whitespace before the pixels.
    if fields[0] != "P6" || fields[3] != "255" {
        return None;
    }
    let (width, height): (i32, i32) = (fields[1].parse().ok()?, fields[2].parse().ok()?);
    let rgb = bytes.get(i..i + (width * height * 3) as usize)?;
    let mut pixels = Vec::with_capacity((width * height * 4) as usize);
    for [r, g, b] in rgb.as_chunks::<3>().0 {
        pixels.extend_from_slice(&[*b, *g, *r, 255]);
    }
    Some(Image { width, height, pixels })
}

/// Grey levels for tesseract, dark text on a light ground (the game's text is light on dark).
fn to_pgm(image: &Image) -> Vec<u8> {
    let grey: Vec<u8> = image
        .pixels
        .as_chunks::<4>()
        .0
        .iter()
        .map(|p| ((p[0] as u32 * 29 + p[1] as u32 * 150 + p[2] as u32 * 77) >> 8) as u8)
        .collect();
    let mean = grey.iter().map(|&g| g as u64).sum::<u64>() / grey.len().max(1) as u64;
    let mut out = format!("P5\n{} {}\n255\n", image.width, image.height).into_bytes();
    if mean < 128 {
        out.extend(grey.iter().map(|g| 255 - g));
    } else {
        out.extend(grey);
    }
    out
}

fn tesseract_language(language: &str) -> &'static str {
    if language == "fr" {
        let installed = Command::new("tesseract")
            .arg("--list-langs")
            .output()
            .is_ok_and(|o| String::from_utf8_lossy(&o.stdout).lines().any(|l| l.trim() == "fra"));
        if installed {
            return "fra";
        }
    }
    "eng"
}

/// Reads the text in the image. `scale`: the image is enlarged this many times first (small
/// game text reads better bigger); the boxes are in the original image's pixels, plus `origin`.
pub fn read(image: &Image, language: &str, scale: u32, origin: (i32, i32)) -> Result<Vec<Line>, String> {
    // Tesseract reads game text well at screen size: only small areas are enlarged (a whole
    // 1440p screen twice as big takes seconds).
    let scale = if image.width.max(image.height) * scale.max(1) as i32 > 4000 { 1 } else { scale.max(1) as i32 };
    let big = if scale > 1 {
        enlarge(image, scale)
    } else {
        Image { width: image.width, height: image.height, pixels: image.pixels.clone() }
    };
    let mut child = Command::new("tesseract")
        .args(["stdin", "stdout", "-l", tesseract_language(language), "--psm", "11", "tsv"])
        .stdin(Stdio::piped())
        .stdout(Stdio::piped())
        .stderr(Stdio::null())
        .spawn()
        .map_err(|e| format!("Text recognition failed: tesseract couldn't run ({e}). Install tesseract and its English data (tesseract-data-eng on Arch, tesseract-ocr-eng on Debian/Ubuntu)"))?;
    let pgm = to_pgm(&big);
    let mut stdin = child.stdin.take().ok_or("Text recognition failed.")?;
    let writer = std::thread::spawn(move || stdin.write_all(&pgm));
    let output = child.wait_with_output().map_err(|e| format!("Text recognition failed: {e}"))?;
    let _ = writer.join();
    if !output.status.success() {
        return Err("Text recognition failed.".into());
    }
    Ok(parse_tsv(&String::from_utf8_lossy(&output.stdout), scale, origin))
}

/// Tesseract's TSV: one row per word; words of the same block, paragraph and line make a line.
fn parse_tsv(tsv: &str, scale: i32, origin: (i32, i32)) -> Vec<Line> {
    struct Building {
        key: (u32, u32, u32),
        words: Vec<String>,
        x0: i32,
        y0: i32,
        x1: i32,
        y1: i32,
    }
    let mut lines: Vec<Building> = Vec::new();
    for row in tsv.lines().skip(1) {
        let f: Vec<&str> = row.split('\t').collect();
        if f.len() < 12 || f[0] != "5" {
            continue;
        }
        let text = f[11].trim();
        let conf: f32 = f[10].parse().unwrap_or(-1.0);
        if text.is_empty() || conf < 0.0 {
            continue;
        }
        let n = |i: usize| f[i].parse::<i32>().unwrap_or(0);
        let key = (n(2) as u32, n(3) as u32, n(4) as u32);
        let (x, y, w, h) = (n(6), n(7), n(8), n(9));
        match lines.last_mut().filter(|l| l.key == key) {
            Some(line) => {
                line.words.push(text.to_string());
                line.x0 = line.x0.min(x);
                line.y0 = line.y0.min(y);
                line.x1 = line.x1.max(x + w);
                line.y1 = line.y1.max(y + h);
            }
            None => lines.push(Building { key, words: vec![text.to_string()], x0: x, y0: y, x1: x + w, y1: y + h }),
        }
    }
    lines
        .into_iter()
        .map(|l| Line {
            text: l.words.join(" "),
            x: origin.0 + l.x0 / scale,
            y: origin.1 + l.y0 / scale,
            width: (l.x1 - l.x0) / scale,
            height: (l.y1 - l.y0) / scale,
        })
        .collect()
}

/// An image file (PPM) as BGRA pixels: for tests on saved screenshots.
#[allow(dead_code)]
pub fn load(bytes: &[u8]) -> Result<Image, String> {
    parse_ppm(bytes).ok_or_else(|| "only binary PPM images can be loaded on Linux (grim -t ppm)".into())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn reads_ppm() {
        let mut ppm = b"P6\n# c\n2 1\n255\n".to_vec();
        ppm.extend_from_slice(&[255, 0, 0, 0, 0, 255]);
        let image = parse_ppm(&ppm).unwrap();
        assert_eq!((image.width, image.height), (2, 1));
        assert_eq!(image.pixels, vec![0, 0, 255, 255, 255, 0, 0, 255]);
    }

    #[test]
    fn groups_words_into_lines() {
        let tsv = "level\tpage_num\tblock_num\tpar_num\tline_num\tword_num\tleft\ttop\twidth\theight\tconf\ttext\n\
                   5\t1\t1\t1\t1\t1\t10\t20\t30\t10\t90\tHello\n\
                   5\t1\t1\t1\t1\t2\t50\t22\t40\t10\t90\tworld\n\
                   5\t1\t2\t1\t1\t1\t10\t60\t30\t10\t90\tNext\n";
        let lines = parse_tsv(tsv, 2, (100, 200));
        assert_eq!(lines.len(), 2);
        assert_eq!(lines[0].text, "Hello world");
        assert_eq!((lines[0].x, lines[0].y, lines[0].width, lines[0].height), (105, 210, 40, 6));
        assert_eq!(lines[1].text, "Next");
    }
}
