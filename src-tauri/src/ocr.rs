//! Screen reading: one capture of the game window, read with the OCR engine built into
//! Windows (Windows.Media.Ocr: offline, nothing to install). Only on the user's key press;
//! nothing is sent to the game.

use serde::Serialize;
use windows::core::{Interface, HSTRING};
use windows::Globalization::Language;
use windows::Graphics::Imaging::{BitmapAlphaMode, BitmapDecoder, BitmapEncoder, BitmapPixelFormat, SoftwareBitmap};
use windows::Media::Ocr::OcrEngine;
use windows::Storage::Streams::{DataReader, DataWriter, InMemoryRandomAccessStream};
use windows::Win32::Graphics::Gdi::{
    BitBlt, CreateCompatibleBitmap, CreateCompatibleDC, DeleteDC, DeleteObject, GetDC, GetDIBits, ReleaseDC, SelectObject,
    BITMAPINFO, BITMAPINFOHEADER, BI_RGB, CAPTUREBLT, DIB_RGB_COLORS, SRCCOPY,
};
use windows_future::IAsyncOperation;

use crate::win::Rect;

/// One line of text read, its box in screen pixels.
#[derive(Clone, Debug, Serialize)]
pub struct Line {
    pub text: String,
    pub x: i32,
    pub y: i32,
    pub width: i32,
    pub height: i32,
}

/// An image: BGRA pixels, top row first.
pub struct Image {
    pub width: i32,
    pub height: i32,
    pub pixels: Vec<u8>,
}

/// Copies this part of the screen (what the user sees: the game, under any overlay).
pub fn capture(area: Rect) -> Result<Image, String> {
    let (w, h) = (area.width, area.height);
    if w <= 0 || h <= 0 {
        return Err("Nothing to capture.".into());
    }
    let mut pixels = vec![0u8; (w * h * 4) as usize];
    // SAFETY: plain GDI calls; every handle made here is released before returning, and the
    // pixel buffer is exactly w × h × 4 bytes, as the 32-bit top-down DIB asks.
    unsafe {
        let screen = GetDC(None);
        let memory = CreateCompatibleDC(Some(screen));
        let bitmap = CreateCompatibleBitmap(screen, w, h);
        let old = SelectObject(memory, bitmap.into());
        let copied = BitBlt(memory, 0, 0, w, h, Some(screen), area.left, area.top, SRCCOPY | CAPTUREBLT);
        let mut info = BITMAPINFO {
            bmiHeader: BITMAPINFOHEADER {
                biSize: size_of::<BITMAPINFOHEADER>() as u32,
                biWidth: w,
                biHeight: -h,
                biPlanes: 1,
                biBitCount: 32,
                biCompression: BI_RGB.0,
                ..Default::default()
            },
            ..Default::default()
        };
        SelectObject(memory, old);
        let rows = GetDIBits(memory, bitmap, 0, h as u32, Some(pixels.as_mut_ptr().cast()), &mut info, DIB_RGB_COLORS);
        let _ = DeleteObject(bitmap.into());
        let _ = DeleteDC(memory);
        ReleaseDC(None, screen);
        copied.map_err(|e| format!("Screen capture failed: {e}"))?;
        if rows != h {
            return Err("Screen capture failed.".into());
        }
    }
    for alpha in pixels.iter_mut().skip(3).step_by(4) {
        *alpha = 255;
    }
    Ok(Image { width: w, height: h, pixels })
}

/// The game's languages Windows only reads with a text recognition of their own, with its script and its names.
const OWN_RECOGNITION: [(&str, &str, &[&str]); 3] =
    [("ru", "Cyrl", &["ru-RU", "ru"]), ("ko", "Kore", &["ko-KR", "ko"]), ("zh-Hant", "Hant", &["zh-Hant-TW", "zh-Hant-HK", "zh-Hant"])];

/// The recognition that reads the game in this language: its own, or the English one for Latin letters.
pub fn reader(language: &str) -> &'static str {
    OWN_RECOGNITION.iter().find(|(own, ..)| *own == language).map_or("en", |(own, ..)| own)
}

fn engine_for(tags: &[&str]) -> Option<OcrEngine> {
    tags.iter().find_map(|tag| {
        let lang = Language::CreateLanguage(&HSTRING::from(*tag)).ok()?;
        OcrEngine::IsLanguageSupported(&lang).unwrap_or(false).then(|| OcrEngine::TryCreateFromLanguage(&lang).ok())?
    })
}
fn writes(engine: &OcrEngine, script: &str) -> bool {
    engine.RecognizerLanguage().and_then(|l| l.Script()).is_ok_and(|s| s == script)
}

/// The OCR engine for the game's language ("en", "fr", "ru"…), else for the user's languages.
fn engine(language: &str) -> Result<OcrEngine, String> {
    // Another alphabet: no other engine can read it.
    if let Some((_, script, tags)) = OWN_RECOGNITION.iter().find(|(own, ..)| *own == language) {
        return engine_for(tags)
            .filter(|engine| writes(engine, script))
            .ok_or_else(|| "Windows has no text recognition for the game's language.".to_string());
    }
    if let Some(engine) = engine_for(if language == "fr" { &["fr-FR", "fr"] } else { &["en-US", "en-GB", "en"] }) {
        return Ok(engine);
    }
    // The user's own language, if it writes in Latin letters: a Russian or Chinese engine reads the game's
    // English as letters of its own alphabet, which no list can recognise.
    OcrEngine::TryCreateFromUserProfileLanguages()
        .ok()
        .filter(|engine| writes(engine, "Latn"))
        .ok_or_else(|| "Windows has no text recognition for your language: add English in Windows' language settings.".to_string())
}

/// Windows can read a game in this language on this computer. Looked at again until it can: a language may be
/// added while LazyPoe2 runs.
pub fn usable(language: &str) -> bool {
    static SEEN: std::sync::Mutex<Vec<&str>> = std::sync::Mutex::new(Vec::new());
    let reader = reader(language);
    let seen = || SEEN.lock().unwrap_or_else(|e| e.into_inner());
    if seen().contains(&reader) {
        return true;
    }
    let can = engine(reader).is_ok();
    if can {
        seen().push(reader);
    }
    can
}

/// Keeps Windows' text recognition loaded from now on.
pub fn keep_loaded() {
    static KEPT: std::sync::OnceLock<Option<OcrEngine>> = std::sync::OnceLock::new();
    KEPT.get_or_init(|| engine("en").ok());
}

/// The size an image is read at.
#[derive(Clone, Copy)]
pub enum Size {
    Same,
    /// This many times larger, each pixel a square.
    Sharp(u32),
    /// Twice as large, each pixel blended with the ones beside it.
    Soft,
}

/// Reads the text in the image. `scale`: the image is enlarged this many times first (small
/// game text reads better bigger); the boxes are in the original image's pixels, plus `origin`.
pub fn read(image: &Image, language: &str, scale: u32, origin: (i32, i32)) -> Result<Vec<Line>, String> {
    read_at(image, language, Size::Sharp(scale), origin)
}

pub fn read_at(image: &Image, language: &str, size: Size, origin: (i32, i32)) -> Result<Vec<Line>, String> {
    let max = OcrEngine::MaxImageDimension().unwrap_or(4096) as i32;
    let most = (max / image.width.max(image.height).max(1)).max(1);
    let (scale, larger) = match size {
        Size::Soft if most >= 2 => (2, Some(soften(image))),
        Size::Sharp(scale) if scale > 1 && most > 1 => {
            let scale = (scale as i32).min(most);
            (scale, Some(enlarge(image, scale)))
        }
        _ => (1, None),
    };
    let bitmap = to_bitmap(larger.as_ref().unwrap_or(image)).map_err(|e| format!("Text recognition failed: {e}"))?;
    let result = engine(language)?
        .RecognizeAsync(&bitmap)
        .and_then(|op| op.join())
        .map_err(|e| format!("Text recognition failed: {e}"))?;
    let mut lines = Vec::new();
    for line in result.Lines().map_err(|e| e.to_string())? {
        let text = line.Text().map(|t| t.to_string_lossy()).unwrap_or_default();
        let (mut x0, mut y0, mut x1, mut y1) = (f32::MAX, f32::MAX, f32::MIN, f32::MIN);
        for word in line.Words().map_err(|e| e.to_string())? {
            if let Ok(r) = word.BoundingRect() {
                x0 = x0.min(r.X);
                y0 = y0.min(r.Y);
                x1 = x1.max(r.X + r.Width);
                y1 = y1.max(r.Y + r.Height);
            }
        }
        if text.trim().is_empty() || x0 > x1 {
            continue;
        }
        let s = scale as f32;
        lines.push(Line {
            text,
            x: origin.0 + (x0 / s) as i32,
            y: origin.1 + (y0 / s) as i32,
            width: ((x1 - x0) / s) as i32,
            height: ((y1 - y0) / s) as i32,
        });
    }
    Ok(lines)
}

/// Reads the image enlarged, then as it is, and keeps both reads' lines: Windows OCR sometimes
/// leaves out a whole line at one scale that it reads at the other (a rune of the Runeshape
/// tome). A line of the second read that overlaps one of the first is left out, unless it is the
/// same words with the number the first one lost ("3% increased Attack Speed": a lone digit).
pub fn read_both(image: &Image, language: &str, scale: u32, origin: (i32, i32)) -> Result<Vec<Line>, String> {
    let mut lines = read(image, language, scale, origin)?;
    if scale > 1 {
        let more = read(image, language, 1, origin).unwrap_or_default();
        for line in &mut lines {
            if let Some(whole) = more.iter().find(|m| overlap(line, m) && only_lacks_a_number(&line.text, &m.text)) {
                *line = whole.clone();
            }
        }
        let extra: Vec<Line> = more.into_iter().filter(|m| !lines.iter().any(|l| overlap(l, m))).collect();
        lines.extend(extra);
        lines.sort_by_key(|l| (l.y, l.x));
    }
    Ok(lines)
}

/// The same letters in both, and digits in `whole` only.
fn only_lacks_a_number(text: &str, whole: &str) -> bool {
    let has_digit = |s: &str| s.chars().any(|c| c.is_ascii_digit());
    let letters = |s: &str| s.chars().filter(|c| c.is_alphabetic()).flat_map(char::to_lowercase).collect::<String>();
    !has_digit(text) && has_digit(whole) && !letters(text).is_empty() && letters(text) == letters(whole)
}

/// The two lines share a good part of their height and some of their width.
fn overlap(a: &Line, b: &Line) -> bool {
    let shared_h = (a.y + a.height).min(b.y + b.height) - a.y.max(b.y);
    let shared_w = (a.x + a.width).min(b.x + b.width) - a.x.max(b.x);
    shared_h * 2 > a.height.min(b.height) && shared_w > 0
}

/// Each pixel becomes a `scale` × `scale` square.
fn enlarge(image: &Image, scale: i32) -> Image {
    let (w, h) = (image.width * scale, image.height * scale);
    let mut pixels = vec![0u8; (w * h * 4) as usize];
    for y in 0..h {
        let src_row = ((y / scale) * image.width * 4) as usize;
        let dst_row = (y * w * 4) as usize;
        for x in 0..w {
            let s = src_row + ((x / scale) * 4) as usize;
            let d = dst_row + (x * 4) as usize;
            pixels[d..d + 4].copy_from_slice(&image.pixels[s..s + 4]);
        }
    }
    Image { width: w, height: h, pixels }
}

/// Twice as large: each new pixel is 9/16 the one it is in, 3/16 each of the two beside it, 1/16 the one between them.
fn soften(image: &Image) -> Image {
    let (w, h) = (image.width as usize, image.height as usize);
    let mut pixels = vec![0u8; w * h * 16];
    // The pixel it is in, and its neighbour on the side of this half; the edges go on.
    let sides = |n: usize, last: usize| (n / 2, if n % 2 == 1 { (n / 2 + 1).min(last) } else { (n / 2).saturating_sub(1) });
    let columns: Vec<_> = (0..w * 2).map(|x| sides(x, w - 1)).collect();
    for (y, row) in pixels.chunks_exact_mut((w * 8).max(1)).enumerate() {
        let (near, far) = sides(y, h - 1);
        let (near, far) = (&image.pixels[near * w * 4..][..w * 4], &image.pixels[far * w * 4..][..w * 4]);
        for (to, &(x, beside)) in row.as_chunks_mut::<4>().0.iter_mut().zip(&columns) {
            for (c, to) in to.iter_mut().enumerate() {
                let at = |row: &[u8]| u32::from(row[x * 4 + c]) * 3 + u32::from(row[beside * 4 + c]);
                *to = ((at(near) * 3 + at(far) + 8) / 16) as u8;
            }
        }
    }
    Image { width: image.width * 2, height: image.height * 2, pixels }
}

fn to_bitmap(image: &Image) -> windows::core::Result<SoftwareBitmap> {
    let writer = DataWriter::new()?;
    writer.WriteBytes(&image.pixels)?;
    let buffer = writer.DetachBuffer()?;
    SoftwareBitmap::CreateCopyFromBuffer(&buffer, BitmapPixelFormat::Bgra8, image.width, image.height)
}

/// The image as a PNG file.
pub fn to_png(image: &Image) -> windows::core::Result<Vec<u8>> {
    encode(image, BitmapAlphaMode::Ignore)
}

fn encode(image: &Image, alpha: BitmapAlphaMode) -> windows::core::Result<Vec<u8>> {
    let stream = InMemoryRandomAccessStream::new()?;
    let encoder = BitmapEncoder::CreateAsync(BitmapEncoder::PngEncoderId()?, &stream)?.join()?;
    encoder.SetPixelData(BitmapPixelFormat::Bgra8, alpha, image.width as u32, image.height as u32, 96.0, 96.0, &image.pixels)?;
    encoder.FlushAsync()?.join()?;
    let mut png = vec![0u8; stream.Size()? as usize];
    let reader = DataReader::CreateDataReader(&stream.GetInputStreamAt(0)?)?;
    reader.LoadAsync(png.len() as u32)?.cast::<IAsyncOperation<u32>>()?.join()?;
    reader.ReadBytes(&mut png)?;
    Ok(png)
}

/// An image file (PNG, JPEG, WebP…) as BGRA pixels: for tests on saved screenshots.
#[allow(dead_code)]
pub fn load(bytes: &[u8]) -> windows::core::Result<Image> {
    decode(bytes, BitmapAlphaMode::Ignore)
}

#[allow(dead_code)]
fn decode(bytes: &[u8], alpha: BitmapAlphaMode) -> windows::core::Result<Image> {
    let stream = InMemoryRandomAccessStream::new()?;
    let writer = DataWriter::CreateDataWriter(&stream)?;
    writer.WriteBytes(bytes)?;
    writer.StoreAsync()?.cast::<IAsyncOperation<u32>>()?.join()?;
    writer.DetachStream()?;
    stream.Seek(0)?;
    let decoder = BitmapDecoder::CreateAsync(&stream)?.join()?;
    let bitmap = decoder.GetSoftwareBitmapConvertedAsync(BitmapPixelFormat::Bgra8, alpha)?.join()?;
    let (width, height) = (bitmap.PixelWidth()?, bitmap.PixelHeight()?);
    let mut pixels = vec![0u8; (width * height * 4) as usize];
    let buffer = windows::Storage::Streams::Buffer::Create(pixels.len() as u32)?;
    bitmap.CopyToBuffer(&buffer)?;
    let reader = DataReader::FromBuffer(&buffer)?;
    reader.ReadBytes(&mut pixels)?;
    Ok(Image { width, height, pixels })
}

/// A picture with its transparency, its colours as they are in the file.
#[cfg(debug_assertions)]
pub fn load_clear(bytes: &[u8]) -> windows::core::Result<Image> {
    decode(bytes, BitmapAlphaMode::Straight)
}

/// As a PNG file, with its transparency: `load_clear` gives the same pixels back.
#[cfg(debug_assertions)]
pub fn to_clear_png(image: &Image) -> windows::core::Result<Vec<u8>> {
    encode(image, BitmapAlphaMode::Straight)
}

#[cfg(test)]
mod tests {
    #[test]
    fn enlarged_softly_a_pixel_is_blended_with_the_ones_beside_it() {
        let grey = |v: &[u8]| v.iter().flat_map(|&v| [v, v, v, 255]).collect::<Vec<u8>>();
        let big = super::soften(&super::Image { width: 2, height: 2, pixels: grey(&[0, 160, 0, 160]) });
        assert_eq!((big.width, big.height), (4, 4));
        assert_eq!(big.pixels, grey(&[0, 40, 120, 160].repeat(4)));
        let one = super::soften(&super::Image { width: 1, height: 1, pixels: grey(&[7]) });
        assert_eq!(one.pixels, grey(&[7; 4]));
    }

    #[test]
    fn a_number_lost_by_one_read_is_taken_from_the_other() {
        use super::only_lacks_a_number as lacks;
        assert!(lacks("INCREASED ATTACK SPEED", "3% INCREASED ATTACK SPEED"));
        assert!(!lacks("3% INCREASED ATTACK SPEED", "2% INCREASED ATTACK SPEED"));
        assert!(!lacks("INCREASED ATTACK SPEED", "3% INCREASED CAST SPEED"));
        assert!(!lacks("INCREASED ATTACK SPEED", "INCREASED ATTACK SPEED"));
        assert!(!lacks("---", "3%"));
    }

    #[test]
    fn each_alphabet_has_its_own_recognition_and_no_other_is_taken_for_it() {
        assert_eq!(["en", "fr", "es", "ru", "ko", "zh-Hant"].map(super::reader), ["en", "en", "en", "ru", "ko", "zh-Hant"]);
        // Whatever this computer has: the right script, or nothing.
        for (language, script, _) in super::OWN_RECOGNITION {
            match super::engine(language) {
                Ok(engine) => assert!(super::writes(&engine, script) && super::usable(language)),
                Err(_) => assert!(!super::usable(language)),
            }
        }
    }

    /// Reads a saved screenshot: `OCR_IMAGE=path cargo test ocr -- --ignored --nocapture`.
    /// `OCR_LANGUAGE`: "en" (default), "fr", "ru"… `OCR_OUT`: a JSON file for the lines.
    #[test]
    #[ignore]
    fn reads_a_screenshot() {
        let path = std::env::var("OCR_IMAGE").expect("OCR_IMAGE");
        let scale: u32 = std::env::var("OCR_SCALE").ok().and_then(|s| s.parse().ok()).unwrap_or(2);
        let image = super::load(&std::fs::read(path).unwrap()).unwrap();
        let start = std::time::Instant::now();
        let language = std::env::var("OCR_LANGUAGE").unwrap_or_else(|_| "en".into());
        let lines = super::read_both(&image, &language, scale, (0, 0)).unwrap();
        if let Ok(out) = std::env::var("OCR_OUT") {
            std::fs::write(out, serde_json::to_string(&lines).unwrap()).unwrap();
        }
        println!("{}x{}, scale {scale}, {} ms", image.width, image.height, start.elapsed().as_millis());
        for l in lines {
            println!("{:>5},{:<5} {}", l.x, l.y, l.text);
        }
    }
}
