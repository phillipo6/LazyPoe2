//! The numbers Windows' text recognition loses in a tooltip: it drops a whole word like "+41(41-45)%" however
//! large the game is, and reads the rest of the line. They are read here from the same picture, by the shapes of the
//! game's own digits and signs, and put back at their place between the words Windows did read.
//!
//! A sign that isn't clearly the closest to one shape, or a line whose words don't match what is drawn one for one:
//! nothing is added. What is added is still checked against the game's data in tooltip-marks.ts.

use crate::ocr::{Image, Line};
use crate::tooltip::{DIGITS, Glyph, alike, drawn};

/// The height of a digit in a modifier, at 1440 px.
const DIGIT: f32 = 15.0;
/// Half the height looked at around the middle of a line: brackets go lower than letters.
const HALF: i32 = 14;
/// What counts as drawn, as a share of the brightest letter: normally, then for the thin strokes of a small game ("-").
const SHARES: [f32; 2] = [0.4, 0.2];
/// Between two words; the letters of one are closer.
const WORD_GAP: i32 = 7;

/// The other signs of a number, as `DIGITS`: averages of the game's own text at 1440 px. "-" and "." are known by
/// their size and their place alone.
#[rustfmt::skip]
const SIGNS: [(char, Glyph); 4] = [
    ('(', Glyph { top: -1.140, bottom: 0.401, width: 0.396, grey: [
        0, 0, 0, 1, 65, 128, 168, 192, 0, 2, 42, 125, 246, 212, 131, 6, 1, 73, 160, 251, 238, 86, 9, 0,
        12, 170, 251, 247, 110, 35, 0, 0, 98, 201, 251, 240, 6, 1, 0, 0, 197, 234, 248, 234, 2, 0, 0, 0,
        157, 220, 249, 236, 3, 0, 0, 0, 48, 183, 252, 245, 23, 6, 0, 0, 6, 158, 242, 250, 169, 55, 0, 0,
        0, 45, 129, 250, 248, 95, 13, 0, 0, 1, 36, 112, 245, 230, 149, 10, 0, 0, 0, 1, 70, 155, 199, 203,
    ] }),
    (')', Glyph { top: -1.138, bottom: 0.400, width: 0.391, grey: [
        128, 167, 163, 104, 7, 1, 0, 0, 1, 81, 168, 248, 186, 68, 7, 0, 0, 1, 62, 204, 250, 214, 126, 9,
        0, 0, 7, 35, 239, 252, 193, 75, 0, 0, 0, 6, 226, 250, 238, 209, 0, 0, 0, 1, 193, 241, 249, 244,
        0, 0, 0, 3, 214, 247, 248, 239, 0, 0, 0, 10, 234, 252, 225, 172, 0, 0, 22, 85, 246, 252, 178, 41,
        0, 6, 80, 233, 251, 198, 107, 1, 4, 109, 197, 249, 176, 57, 3, 0, 142, 204, 196, 106, 2, 0, 0, 0,
    ] }),
    ('+', Glyph { top: -0.744, bottom: -0.130, width: 0.604, grey: [
        0, 0, 7, 130, 178, 40, 0, 0, 0, 0, 9, 136, 206, 52, 0, 0, 0, 0, 9, 138, 218, 58, 0, 0,
        1, 0, 11, 140, 220, 60, 0, 1, 24, 16, 28, 147, 227, 76, 16, 20, 181, 184, 190, 223, 249, 206, 183, 176,
        213, 235, 239, 250, 254, 241, 212, 148, 124, 160, 171, 227, 241, 180, 127, 21, 0, 0, 10, 139, 219, 59, 0, 0,
        0, 0, 9, 137, 218, 58, 0, 0, 0, 0, 7, 133, 212, 57, 0, 0, 0, 0, 4, 120, 194, 53, 0, 0,
    ] }),
    ('%', Glyph { top: -1.149, bottom: 0.008, width: 1.193, grey: [
        32, 170, 206, 48, 0, 31, 156, 6, 124, 107, 136, 136, 0, 101, 133, 1, 173, 34, 61, 175, 8, 173, 45, 0,
        188, 44, 43, 152, 67, 154, 2, 0, 153, 87, 93, 116, 152, 66, 0, 0, 66, 204, 171, 56, 175, 2, 2, 0,
        2, 40, 22, 139, 76, 120, 170, 52, 0, 0, 23, 187, 72, 138, 76, 172, 0, 1, 118, 93, 132, 80, 15, 212,
        0, 14, 176, 26, 135, 83, 1, 206, 0, 101, 123, 0, 118, 134, 42, 163, 4, 149, 53, 0, 45, 208, 190, 61,
    ] }),
];

/// Something drawn: left, top, right, bottom.
type Ink = (i32, i32, i32, i32);

struct Letters<'a> {
    image: &'a Image,
}

impl Letters<'_> {
    fn at(&self, x: i32, y: i32) -> u8 {
        if x < 0 || y < 0 || x >= self.image.width || y >= self.image.height { 0 } else { self.image.pixels[((y * self.image.width + x) * 4) as usize] }
    }

    /// What is drawn in these rows, one box per stroke or group of strokes that touch each other, from the left.
    fn strokes(&self, top: i32, bottom: i32, share: f32) -> Vec<Ink> {
        let (top, bottom, width) = (top.max(0), bottom.min(self.image.height), self.image.width);
        let brightest = (top + 4..bottom - 4).flat_map(|y| (0..width).map(move |x| self.at(x, y))).max().unwrap_or(0);
        // A league's modifiers are written in a darker colour.
        let level = (f32::from(brightest) * share).max(40.0) as u8;
        let mut seen = vec![false; (width * (bottom - top).max(0)) as usize];
        let mut found = Vec::new();
        let mut next = Vec::new();
        for x in 0..width {
            for y in top..bottom {
                next.push((x, y));
                let (mut ink, mut size) = ((x, y, x + 1, y + 1), 0);
                while let Some((x, y)) = next.pop() {
                    if x < 0 || y < top || x >= width || y >= bottom || self.at(x, y) <= level || std::mem::replace(&mut seen[((y - top) * width + x) as usize], true) {
                        continue;
                    }
                    size += 1;
                    ink = (ink.0.min(x), ink.1.min(y), ink.2.max(x + 1), ink.3.max(y + 1));
                    next.extend((-1..=1).flat_map(|dy| (-1..=1).map(move |dx| (x + dx, y + dy))));
                }
                if size >= 4 {
                    found.push(ink);
                }
            }
        }
        found
    }

    /// The words of the line whose middle is at `middle`, each with its letters, and the row its letters stand on.
    fn words(&self, middle: i32, share: f32) -> Option<(Vec<Vec<Ink>>, i32)> {
        let mut strokes = self.strokes(middle - HALF, middle + HALF, share);
        let mut feet: Vec<i32> = strokes.iter().filter(|s| s.3 - s.1 >= 12).map(|s| s.3).collect();
        feet.sort_unstable();
        // Most letters stand on the line: only some digits and the brackets go lower.
        let foot = *feet.get(feet.len() / 2).filter(|_| feet.len() >= 4)?;
        // What is left of the line under a keyword. In a small game the "-" of a range can be one pixel high.
        strokes.retain(|s| s.1 < foot - 1 && (s.3 - s.1 >= 2 || is_dash(*s, foot)));
        strokes.sort_unstable();
        let mut words: Vec<Vec<Ink>> = Vec::new();
        for s in strokes {
            match words.last_mut() {
                Some(word) if s.0 - word[word.len() - 1].2 < WORD_GAP => {
                    let last = word.last_mut()?;
                    // One sign in several parts: "%".
                    if last.2.min(s.2) - s.0 >= 3 {
                        *last = (last.0, last.1.min(s.1), last.2.max(s.2), last.3.max(s.3));
                    } else {
                        word.push(s);
                    }
                }
                _ => words.push(vec![s]),
            }
        }
        Some((words, foot))
    }

    fn sign(&self, ink: Ink, foot: i32) -> Option<char> {
        let (width, height) = (ink.2 - ink.0, ink.3 - ink.1);
        let (top, bottom) = ((ink.1 - foot) as f32 / DIGIT, (ink.3 - foot) as f32 / DIGIT);
        if height <= 4 {
            return if is_dash(ink, foot) {
                Some('-')
            } else if width <= 5 && top >= -0.35 && bottom.abs() <= 0.15 {
                Some('.')
            } else {
                None
            };
        }
        let picture = drawn(|x, y| self.at(x, y), ink);
        let shapes = DIGITS.iter().enumerate().map(|(digit, shape)| ((b'0' + digit as u8) as char, shape)).chain(SIGNS.iter().map(|(sign, shape)| (*sign, shape)));
        let mut scores: Vec<(f32, char)> = shapes
            .map(|(sign, shape)| {
                let place = 0.5 * (top - shape.top).abs() + 0.5 * (bottom - shape.bottom).abs() + 0.3 * (width as f32 / DIGIT - shape.width).abs();
                (alike(&picture, &shape.grey) - place, sign)
            })
            .collect();
        scores.sort_by(|a, b| b.0.total_cmp(&a.0));
        (scores[0].0 >= 0.55 && scores[0].0 - scores[1].0 >= 0.12).then_some(scores[0].1)
    }

    /// The number this word is; None for a word, or as soon as one of its signs isn't sure.
    fn number(&self, word: &[Ink], foot: i32) -> Option<String> {
        let text = word.iter().map(|&ink| self.sign(ink, foot)).collect::<Option<String>>()?;
        is_number(&text).then_some(text)
    }
}

/// As wide as a "-", and at its height above the row the letters stand on.
fn is_dash(ink: Ink, foot: i32) -> bool {
    (4..=9).contains(&(ink.2 - ink.0)) && ink.3 - ink.1 <= 4 && (-0.65..=-0.3).contains(&((ink.1 - foot) as f32 / DIGIT))
}

/// "41", "+41(41-45)%", "31.1(29.1-33)", "-7(-8--6)%".
fn is_number(text: &str) -> bool {
    let plain = |t: &str| {
        let mut parts = t.split('.');
        let whole = |p: Option<&str>| p.is_some_and(|p| !p.is_empty() && p.bytes().all(|b| b.is_ascii_digit()));
        whole(parts.next()) && parts.next().is_none_or(|p| whole(Some(p))) && parts.next().is_none()
    };
    let signed = |t: &str| plain(t.strip_prefix(['+', '-']).unwrap_or(t));
    let text = text.strip_suffix('%').unwrap_or(text);
    match text.split_once('(') {
        None => signed(text),
        Some((value, range)) => {
            signed(value)
                && range.strip_suffix(')').is_some_and(|range| {
                    // The first "-" after a digit is between the two.
                    range.char_indices().skip(1).find(|(_, c)| *c == '-').is_some_and(|(at, _)| signed(&range[..at]) && signed(&range[at + 1..]))
                })
        }
    }
}

/// The lines under `from` with the numbers no read has, each where it is in the picture.
/// `letters`: the text alone, in grey on black, that these reads are from.
pub fn lost(letters: &Image, reads: &[Vec<Line>], from: i32) -> Vec<Line> {
    rebuilt(letters, reads, from, false)
}
/// Every line whose numbers are read by their shapes, whether a read has them too: one more look at their value.
pub fn drawn_ones(letters: &Image, reads: &[Vec<Line>]) -> Vec<Line> {
    rebuilt(letters, reads, 0, true)
}
fn rebuilt(letters: &Image, reads: &[Vec<Line>], from: i32, all: bool) -> Vec<Line> {
    let letters = Letters { image: letters };
    let middle = |l: &Line| l.y + l.height / 2;
    let mut middles: Vec<i32> = Vec::new();
    for line in reads.iter().flatten().filter(|l| middle(l) >= from) {
        if !middles.iter().any(|m| (m - middle(line)).abs() < 12) {
            middles.push(middle(line));
        }
    }
    let mut found = Vec::new();
    for at in middles {
        // The words of this line in each read.
        let texts: Vec<Vec<&str>> = reads
            .iter()
            .map(|lines| {
                let mut row: Vec<&Line> = lines.iter().filter(|l| (middle(l) - at).abs() < 12).collect();
                row.sort_by_key(|l| l.x);
                row.iter().flat_map(|l| l.text.split_whitespace()).collect()
            })
            .collect();
        // Known already, or put back: the first way to look at the line that fits its words.
        found.extend(SHARES.iter().find_map(|&share| completed(&letters, at, share, &texts, all)).flatten());
    }
    found
}

/// The line whose middle is at `at`, its numbers put back between the words of a read. Some(None): a read has it whole;
/// None: what is drawn doesn't fit any read. `all`: given even then.
fn completed(letters: &Letters, at: i32, share: f32, texts: &[Vec<&str>], all: bool) -> Option<Option<Line>> {
    let (words, foot) = letters.words(at, share)?;
    let numbers: Vec<Option<String>> = words.iter().map(|w| letters.number(w, foot)).collect();
    let count = numbers.iter().flatten().count();
    if count == 0 {
        return None;
    }
    let is_word = |w: &&&str| !w.bytes().any(|b| b.is_ascii_digit());
    let text = texts.iter().find(|text| text.iter().filter(is_word).count() == words.len() - count)?;
    let mut others = text.iter().filter(is_word).copied();
    let whole: Vec<&str> = numbers.iter().filter_map(|n| n.as_deref().or_else(|| others.next())).collect();
    if !all && texts.contains(&whole) {
        return Some(None);
    }
    let (left, right) = (words[0][0].0, words[words.len() - 1].iter().map(|w| w.2).max().unwrap_or(0));
    Some(Some(Line { text: whole.join(" "), x: left, y: foot - DIGIT as i32, width: right - left, height: DIGIT as i32 }))
}

#[cfg(test)]
mod tests {
    use super::*;

    /// A line drawn with the kept shapes, its other words as plain blocks: "+41(41-45)% # ####".
    fn line_of(text: &str) -> Image {
        line_with(text, 2, 7)
    }
    /// The same, with a "-" this thick, this far above the foot of the line.
    fn line_with(text: &str, thick: i32, high: i32) -> Image {
        let (width, height, foot) = (600, 60, 38);
        let mut image = Image { width, height, pixels: [0, 0, 0, 255].repeat((width * height) as usize) };
        let mut dot = |x: i32, y: i32, v: u8| image.pixels[((y * width + x) * 4) as usize..][..3].fill(v);
        let mut x = 20;
        for c in text.chars() {
            let shape = c.to_digit(10).map(|d| &DIGITS[d as usize]).or_else(|| SIGNS.iter().find(|(sign, _)| *sign == c).map(|(_, shape)| shape));
            match (c, shape) {
                (' ', _) => x += 8,
                ('-', _) => {
                    (0..thick * 6).for_each(|i| dot(x + i % 6, foot - high + i / 6, 255));
                    x += 9;
                }
                ('.', _) => {
                    (0..9).for_each(|i| dot(x + i % 3, foot - 3 + i / 3, 255));
                    x += 6;
                }
                (_, Some(shape)) => {
                    let at = |v: f32| (v * DIGIT).round() as i32;
                    let (top, tall, wide) = (foot + at(shape.top), at(shape.bottom) - at(shape.top), at(shape.width));
                    for i in 0..tall * wide {
                        dot(x + i % wide, top + i / wide, shape.grey[((i / wide * 12 / tall) * 8 + i % wide * 8 / wide) as usize]);
                    }
                    x += wide + 3;
                }
                _ => {
                    (0..14 * 9).for_each(|i| dot(x + i % 9, foot - 14 + i / 9, 255));
                    x += 12;
                }
            }
        }
        image
    }
    fn read(text: &str) -> Vec<Line> {
        vec![Line { text: text.into(), x: 100, y: 23, width: 200, height: 15 }]
    }
    fn found(drawn: &str, reads: &[&str]) -> Vec<String> {
        found_in(&line_of(drawn), reads)
    }
    fn found_in(drawn: &Image, reads: &[&str]) -> Vec<String> {
        lost(drawn, &reads.iter().map(|r| read(r)).collect::<Vec<_>>(), 0).into_iter().map(|l| l.text).collect()
    }

    #[test]
    fn a_number_every_read_lost_is_put_back_at_its_place() {
        let lost_by_all = ["TO FIRE RESISTANCE"; 4];
        for number in ["+41(41-45)%", "+42(41-45)%", "+43(41-45)%", "+44(41-45)%", "+45(41-45)%", "+38(36-40)%", "31.1(29.1-33)", "+120(120-139)", "67%"] {
            assert_eq!(found(&format!("{number} ## #### #####"), &lost_by_all), [format!("{number} TO FIRE RESISTANCE")]);
        }
        assert_eq!(found("#### 29(21-31) ## 44(36-53) ######## ######", &["ADDS TO 44(36-53) PHYSICAL DAMAGE"]), ["ADDS 29(21-31) TO 44(36-53) PHYSICAL DAMAGE"]);
    }

    /// "14(11-14)% increased Rarity of Items found": one pixel high in a small game, the "-" was taken for dirt.
    #[test]
    fn the_thin_dash_of_a_small_game_is_read() {
        let words = "######### ###### ## ##### #####";
        let lost_by_all = ["INCREASED RARITY OF ITEMS FOUND"; 4];
        for number in ["14(11-14)%", "11(11-14)%", "11(11-15)%", "15(11-15)%", "14(14-17)%", "17(14-17)%", "16(15-18)%", "7(6-10)%", "+41(41-45)%", "+74(71-77)%"] {
            let whole = format!("{number} INCREASED RARITY OF ITEMS FOUND");
            for thick in [1, 2, 3] {
                assert_eq!(found_in(&line_with(&format!("{number} {words}"), thick, 7), &lost_by_all), [whole.as_str()], "{thick}");
            }
        }
        // One pixel high too, but not where a "-" is: under the letters' feet or at their top, no range.
        for high in [1, 3, 14] {
            assert!(found_in(&line_with(&format!("14(11-14)% {words}"), 1, high), &lost_by_all).is_empty(), "{high}");
        }
    }

    #[test]
    fn nothing_is_added_when_a_read_has_it_or_when_the_words_do_not_match() {
        assert!(found("+41(41-45)% ## #### #####", &["TO FIRE RESISTANCE", "+41(41-45)% TO FIRE RESISTANCE"]).is_empty());
        assert!(found("+41(41-45)% ## #### #####", &["TO FIRERESISTANCE"]).is_empty());
        assert!(found("## #### #####", &["TO FIRE RESISTANCE"]).is_empty());
        // A sign that is no number's: the word isn't read by halves.
        assert!(found("+41(4#-45)% ## #### #####", &["TO FIRE RESISTANCE"]).is_empty());
        // Above the modifiers: not looked at.
        assert!(lost(&line_of("+41(41-45)% ## #### #####"), &[read("TO FIRE RESISTANCE")], 50).is_empty());
    }

    #[test]
    fn a_number_is_written_as_the_game_does() {
        for number in ["41", "+41(41-45)%", "31.1(29.1-33)", "-7(-8--6)%", "30%", "+5"] {
            assert!(is_number(number), "{number}");
        }
        for other in ["", "%", "+", "41(41-45", "41(4145)", "41)", "4-1", "1.2.3", "41(41-45)%%", "(41-45)", ".5"] {
            assert!(!is_number(other), "{other}");
        }
    }
}
