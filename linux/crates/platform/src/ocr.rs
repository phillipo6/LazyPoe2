//! Reading text in an image with PaddleOCR's small models (PP-OCRv6, made for text in scenes, as a
//! game's is): one finds the lines of text, the other reads each. They run on the processor, in
//! this program; `linux/models.sh` brings them, and they are built into it.

use std::sync::{Arc, Mutex, OnceLock};

use rten::{Model, RunOptions, ThreadPool};
use rten_tensor::prelude::*;
use rten_tensor::{NdTensor, NdTensorView};

static FINDER: &[u8] = include_bytes!("../models/PP-OCRv6_det_small.onnx");
static READER: &[u8] = include_bytes!("../models/PP-OCRv6_rec_small.onnx");

/// The game needs the processor too.
const THREADS: usize = 4;
/// A pixel belongs to text, and a whole line is one, from these probabilities.
const TEXT_PIXEL: f32 = 0.3;
const TEXT_LINE: f32 = 0.5;
/// A line read less surely than this is no text.
const SURE: f32 = 0.5;
/// The finder marks the middle of the letters: how much its boxes grow, from the models' settings.
const GROW: f32 = 1.6;
/// The images the finder takes have sides that are multiples of this.
const STEP: usize = 32;
/// Small screens are enlarged for the finder to this height, big ones brought down to this width.
const MIN_HEIGHT: f32 = 1440.0;
const MAX_WIDTH: f32 = 3840.0;
/// The height of the lines the reader takes, and how many it reads at once.
const LINE_HEIGHT: usize = 48;
const BATCH: usize = 8;
/// The pixels of an image that may stay in memory once read: a tooltip, not a screen.
const SMALL: usize = 1_500_000;

/// A line of text and its box, in the image's pixels.
#[derive(Clone, Debug, PartialEq)]
pub struct Line {
    pub text: String,
    pub x: i32,
    pub y: i32,
    pub width: i32,
    pub height: i32,
}

struct Models {
    finder: Model,
    reader: Model,
    /// The reader's classes that can be in the game's text, with their character: it also knows
    /// Chinese and emojis, which are only ever misreadings here.
    letters: Vec<(usize, char)>,
    options: RunOptions,
}

fn models() -> Result<&'static Models, String> {
    static MODELS: OnceLock<Result<Models, String>> = OnceLock::new();
    MODELS.get_or_init(load_models).as_ref().map_err(Clone::clone)
}

fn load_models() -> Result<Models, String> {
    let load = |bytes| Model::load_static_slice(bytes).map_err(|e| format!("the text recognition didn't load ({e})"));
    let (finder, reader) = (load(FINDER)?, load(READER)?);
    let table = reader.metadata().get("character").ok_or("the text recognition has no list of characters")?;
    // Class 0 is "no character"; the space comes after the table's last one.
    let table: Vec<&str> = table.trim_end_matches('\n').split('\n').collect();
    let mut letters = vec![(table.len() + 1, ' ')];
    for (i, entry) in table.iter().enumerate() {
        if let Ok(c) = entry.parse::<char>()
            && in_game(c)
        {
            letters.push((i + 1, c));
        }
    }
    let mut options = RunOptions::default();
    options.thread_pool = Some(Arc::new(ThreadPool::with_num_threads(THREADS)));
    Ok(Models { finder, reader, letters, options })
}

/// English, French and Spanish text.
fn in_game(c: char) -> bool {
    c.is_ascii_graphic() || ('À'..='ÿ').contains(&c) || "œŒ’–—¿¡".contains(c)
}

/// An image read, with its width and its lines.
type Known = (i32, Vec<u8>, Vec<Line>);

/// The lines of text in a BGRA image, from top to bottom. The last two images' are kept: the screen
/// read asks for the same one twice, a tooltip's for two images, one of them three times.
pub fn read(bgra: &[u8], width: i32, height: i32) -> Result<Vec<Line>, String> {
    static LAST: Mutex<Vec<Known>> = Mutex::new(Vec::new());
    let (w, h) = (width.max(0) as usize, height.max(0) as usize);
    if w == 0 || h == 0 || bgra.len() != w * h * 4 {
        return Err("the image isn't the size it says".into());
    }
    let mut last = LAST.lock().unwrap_or_else(|e| e.into_inner());
    if let Some(i) = last.iter().position(|(known, pixels, _)| *known == width && pixels == bgra) {
        // A whole screen is a lot of memory, and isn't asked for a third time.
        return Ok(if w * h > SMALL { last.remove(i).2 } else { last[i].2.clone() });
    }
    let lines = read_lines(&Image { pixels: bgra, width: w, height: h }, models()?)?;
    last.retain(|(_, pixels, _)| pixels.len() <= SMALL * 4);
    if last.len() >= 2 {
        last.remove(0);
    }
    last.push((width, bgra.to_vec(), lines.clone()));
    Ok(lines)
}

struct Image<'a> {
    pixels: &'a [u8],
    width: usize,
    height: usize,
}

/// A part of an image: left, top, right and bottom.
#[derive(Clone, Copy, Debug, PartialEq)]
struct Box {
    x0: f32,
    y0: f32,
    x1: f32,
    y1: f32,
}

impl Image<'_> {
    /// Writes `part`, brought to `width` × `height`, into `out`: one plane per colour (blue, green,
    /// red) of `stride` wide rows, values from -1 to 1. Each pixel is the average of those it
    /// covers, or lies between its neighbours when the part is enlarged.
    fn sample(&self, part: Box, width: usize, height: usize, stride: usize, out: &mut [f32]) {
        let columns = weights(part.x0, part.x1, width, self.width);
        let rows = weights(part.y0, part.y1, height, self.height);
        let plane = out.len() / 3;
        // Row by row of the image first: a row is used by several of the result's.
        let mut across: Vec<Option<Vec<[f32; 3]>>> = vec![None; self.height];
        for (y, (top, row_weights)) in rows.iter().enumerate() {
            let mut sum = vec![[0f32; 3]; width];
            for (i, weight) in row_weights.iter().enumerate() {
                let row = across[top + i].get_or_insert_with(|| self.row(top + i, &columns));
                for (s, r) in sum.iter_mut().zip(row.iter()) {
                    (0..3).for_each(|c| s[c] += r[c] * weight);
                }
            }
            across[..*top].iter_mut().rev().take_while(|r| r.is_some()).for_each(|r| *r = None);
            for (x, s) in sum.iter().enumerate() {
                (0..3).for_each(|c| out[c * plane + y * stride + x] = s[c] / 127.5 - 1.0);
            }
        }
    }

    fn row(&self, y: usize, columns: &[(usize, Vec<f32>)]) -> Vec<[f32; 3]> {
        let row = &self.pixels[y * self.width * 4..(y + 1) * self.width * 4];
        let pixel = |(left, weights): &(usize, Vec<f32>)| {
            let mut sum = [0f32; 3];
            for (p, weight) in row[left * 4..].chunks_exact(4).zip(weights) {
                (0..3).for_each(|c| sum[c] += p[c] as f32 * weight);
            }
            sum
        };
        columns.iter().map(pixel).collect()
    }
}

/// For each of `count` pixels spread over `from`..`to`: the first pixel of the image it is made
/// of, and how much that one and the next ones count.
fn weights(from: f32, to: f32, count: usize, size: usize) -> Vec<(usize, Vec<f32>)> {
    let step = (to - from) / count as f32;
    let reach = step.max(1.0);
    (0..count)
        .map(|i| {
            let centre = from + (i as f32 + 0.5) * step;
            let first = ((centre - reach).floor().max(0.0) as usize).min(size - 1);
            let last = ((centre + reach).ceil().max(0.0) as usize).min(size - 1);
            let mut parts: Vec<f32> =
                (first..=last).map(|p| (1.0 - (p as f32 + 0.5 - centre).abs() / reach).max(0.0)).collect();
            let sum: f32 = parts.iter().sum();
            if sum > 0.0 {
                parts.iter_mut().for_each(|p| *p /= sum);
            } else {
                parts[0] = 1.0;
            }
            (first, parts)
        })
        .collect()
}

fn read_lines(image: &Image, models: &Models) -> Result<Vec<Line>, String> {
    let failed = |e: &dyn std::fmt::Display| format!("the text recognition failed ({e})");
    let (w, h) = (image.width as f32, image.height as f32);
    // By a whole part of a screen too (the labels' second read): enlarged as the screen would be.
    let scale = (MIN_HEIGHT / h).clamp(1.0, 2.0).min(MAX_WIDTH / w);
    let side = |size: f32| ((size * scale / STEP as f32).round() as usize).max(1) * STEP;
    let (map_w, map_h) = (side(w), side(h));
    let mut input = NdTensor::<f32, 4>::zeros([1, 3, map_h, map_w]);
    let whole = Box { x0: 0.0, y0: 0.0, x1: w, y1: h };
    image.sample(whole, map_w, map_h, map_w, input.data_mut().ok_or("no image")?);
    let map = models.finder.run_one(input.view().into(), Some(models.options.clone())).map_err(|e| failed(&e))?;
    let map: NdTensor<f32, 4> = map.try_into().map_err(|e| failed(&e))?;
    let mut boxes = find(&map.to_vec(), map_w, map_h);
    let (fx, fy) = (w / map_w as f32, h / map_h as f32);
    for b in &mut boxes {
        *b = Box { x0: (b.x0 * fx).max(0.0), y0: (b.y0 * fy).max(0.0), x1: (b.x1 * fx).min(w), y1: (b.y1 * fy).min(h) };
    }

    // Lines of like widths together: each batch is as wide as its widest.
    let width_of = |b: &Box| (((b.x1 - b.x0) / (b.y1 - b.y0) * LINE_HEIGHT as f32).ceil() as usize).clamp(8, 3200);
    boxes.retain(|b| b.x1 - b.x0 > 3.0 && b.y1 - b.y0 > 3.0);
    boxes.sort_by_key(width_of);
    let mut lines = Vec::new();
    for batch in boxes.chunks(BATCH) {
        let widest = batch.iter().map(width_of).max().unwrap_or(0).next_multiple_of(8);
        let mut input = NdTensor::<f32, 4>::zeros([batch.len(), 3, LINE_HEIGHT, widest]);
        let data = input.data_mut().ok_or("no image")?;
        for (b, out) in batch.iter().zip(data.chunks_exact_mut(3 * LINE_HEIGHT * widest)) {
            image.sample(*b, width_of(b), LINE_HEIGHT, widest, out);
        }
        let read = models.reader.run_one(input.view().into(), Some(models.options.clone())).map_err(|e| failed(&e))?;
        let read: NdTensor<f32, 3> = read.try_into().map_err(|e| failed(&e))?;
        for (i, b) in batch.iter().enumerate() {
            if let Some(text) = text(read.slice(i), &models.letters) {
                let (x, y) = (b.x0.round() as i32, b.y0.round() as i32);
                lines.push(Line { text, x, y, width: b.x1.round() as i32 - x, height: b.y1.round() as i32 - y });
            }
        }
    }
    lines.sort_by_key(|l| (l.y, l.x));
    Ok(lines)
}

/// The boxes of the lines in the finder's map (how likely each pixel is text), in its pixels: the
/// groups of touching pixels. The game writes horizontally, so do the boxes.
fn find(map: &[f32], width: usize, height: usize) -> Vec<Box> {
    let mut seen = vec![false; map.len()];
    let mut boxes = Vec::new();
    let mut open = Vec::new();
    for start in 0..map.len() {
        if seen[start] || map[start] <= TEXT_PIXEL {
            continue;
        }
        seen[start] = true;
        open.push(start);
        let (mut x0, mut y0, mut x1, mut y1) = (width, height, 0, 0);
        while let Some(at) = open.pop() {
            let (x, y) = (at % width, at / width);
            (x0, y0, x1, y1) = (x0.min(x), y0.min(y), x1.max(x), y1.max(y));
            for ny in y.saturating_sub(1)..=(y + 1).min(height - 1) {
                for nx in x.saturating_sub(1)..=(x + 1).min(width - 1) {
                    let next = ny * width + nx;
                    if !seen[next] && map[next] > TEXT_PIXEL {
                        seen[next] = true;
                        open.push(next);
                    }
                }
            }
        }
        let (w, h) = (x1 + 1 - x0, y1 + 1 - y0);
        if w.min(h) < 3 {
            continue;
        }
        let sum: f32 = (y0..=y1).map(|y| map[y * width + x0..=y * width + x1].iter().sum::<f32>()).sum();
        if sum / ((w * h) as f32) < TEXT_LINE {
            continue;
        }
        let grow = (w * h) as f32 * GROW / (2 * (w + h)) as f32;
        boxes.push(Box {
            x0: x0 as f32 - grow,
            y0: y0 as f32 - grow,
            x1: (x1 + 1) as f32 + grow,
            y1: (y1 + 1) as f32 + grow,
        });
    }
    boxes
}

/// The text of a line: at each step along it the likeliest character, or none; the same one over
/// several steps is there once. None when it isn't sure enough.
fn text(steps: NdTensorView<f32, 2>, letters: &[(usize, char)]) -> Option<String> {
    let mut text = String::new();
    let (mut sure, mut count, mut before) = (0.0, 0, 0);
    for step in 0..steps.size(0) {
        let step = steps.slice(step);
        let (mut best, mut class, mut letter) = (step[[0]], 0, None);
        for &(i, c) in letters {
            if step[[i]] > best {
                (best, class, letter) = (step[[i]], i, Some(c));
            }
        }
        if let Some(c) = letter.filter(|_| class != before) {
            text.push(c);
            sure += best;
            count += 1;
        }
        before = class;
    }
    let text = text.trim();
    (!text.is_empty() && sure / count as f32 >= SURE).then(|| text.to_string())
}

/// A PNG as BGRA pixels, with its width and height (upstream's tests on saved screenshots).
pub fn load(png: &[u8]) -> Result<(u32, u32, Vec<u8>), String> {
    let (width, height, mut pixels) = crate::screenshot::decode(png)?;
    pixels.as_chunks_mut::<4>().0.iter_mut().for_each(|p| p.swap(0, 2));
    Ok((width, height, pixels))
}

/// BGRA pixels as a PNG, with their alpha or without.
pub fn save(width: u32, height: u32, pixels: &[u8], alpha: bool) -> Result<Vec<u8>, String> {
    let channels = if alpha { 4 } else { 3 };
    let data: Vec<u8> =
        pixels.as_chunks::<4>().0.iter().flat_map(|&[b, g, r, a]| [r, g, b, a].into_iter().take(channels)).collect();
    let mut out = Vec::new();
    let mut encoder = png::Encoder::new(&mut out, width, height);
    encoder.set_color(if alpha { png::ColorType::Rgba } else { png::ColorType::Rgb });
    encoder.set_depth(png::BitDepth::Eight);
    let mut writer = encoder.write_header().map_err(|e| e.to_string())?;
    writer.write_image_data(&data).map_err(|e| e.to_string())?;
    writer.finish().map_err(|e| e.to_string())?;
    Ok(out)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_saved_image_keeps_its_transparency_only_when_asked() {
        let pixels = [10, 20, 30, 0, 40, 50, 60, 128];
        assert_eq!(load(&save(2, 1, &pixels, true).unwrap()).unwrap(), (2, 1, pixels.to_vec()));
        assert_eq!(load(&save(2, 1, &pixels, false).unwrap()).unwrap().2, [10, 20, 30, 255, 40, 50, 60, 255]);
    }

    /// `fixtures/lines.png`: lines as the game writes them, small, coloured, over a picture.
    #[test]
    fn reads_the_games_lines_and_where_they_are() {
        let (width, height, pixels) = load(include_bytes!("../fixtures/lines.png")).unwrap();
        let lines = read(&pixels, width as i32, height as i32).unwrap();
        let texts: Vec<String> = lines.iter().map(|l| l.text.to_lowercase().replace(' ', "")).collect();
        assert_eq!(texts, ["3xgreaterexaltedorb", "111%increasedphysicaldamage", "adds18to31colddamage"]);
        for (line, y) in lines.iter().zip([30, 80, 130]) {
            assert!((line.x - 40).abs() <= 8 && (line.y - y).abs() <= 8, "{line:?}");
            assert!((15..=40).contains(&line.height), "{line:?}");
        }
        // The same image again, and one that isn't.
        assert_eq!(read(&pixels, width as i32, height as i32).unwrap(), lines);
        assert_eq!(read(&vec![0; pixels.len()], width as i32, height as i32).unwrap(), []);
        assert!(read(&pixels, width as i32, height as i32 + 1).is_err());
    }

    #[test]
    fn groups_of_likely_pixels_become_boxes() {
        let (w, h) = (40, 20);
        let mut map = vec![0.0; w * h];
        (5..9).for_each(|y| (10..30).for_each(|x| map[y * w + x] = 0.9));
        // Too unlikely as a whole, and too thin.
        (12..16).for_each(|y| (10..30).for_each(|x| map[y * w + x] = 0.4));
        (2..38).for_each(|x| map[18 * w + x] = 0.9);
        let grow = 80.0 * GROW / 48.0;
        assert_eq!(find(&map, w, h), [Box { x0: 10.0 - grow, y0: 5.0 - grow, x1: 30.0 + grow, y1: 9.0 + grow }]);
    }

    #[test]
    fn a_resized_part_keeps_its_colours() {
        let pixels = [[0, 0, 255, 255], [255, 0, 0, 255]].concat();
        let image = Image { pixels: &pixels, width: 2, height: 1 };
        let whole = Box { x0: 0.0, y0: 0.0, x1: 2.0, y1: 1.0 };
        let mut same = [0.0; 6];
        image.sample(whole, 2, 1, 2, &mut same);
        assert_eq!(same, [-1.0, 1.0, -1.0, -1.0, 1.0, -1.0]);
        let mut one = [0.0; 3];
        image.sample(whole, 1, 1, 1, &mut one);
        assert!(one[0].abs() < 1e-6 && one[1] == -1.0 && one[2].abs() < 1e-6);
    }
}
