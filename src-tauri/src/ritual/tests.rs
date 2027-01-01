use super::pictures::*;
use super::reader::*;
use super::*;
use base64::Engine;

fn env(name: &str) -> String {
    std::env::var(name).unwrap_or_else(|_| panic!("{name}"))
}

/// Real screenshots, kept out of the repository: `RITUAL_IMAGES=a.png;b.png RITUAL_DIR=<folder of pictures.bin>
/// cargo test real_screens -- --ignored --nocapture`.
#[test]
#[ignore]
fn reads_real_screens() {
    let (set, pictures) = load(std::path::Path::new(&env("RITUAL_DIR"))).expect("pictures");
    let kept = to_bytes(0, &pictures).unwrap();
    let t = Instant::now();
    assert!(from_bytes(&kept).unwrap().1 == pictures);
    println!("{} bytes once written, read in {:?}", kept.len(), t.elapsed());
    let without = std::env::var("RITUAL_WITHOUT").unwrap_or_default();
    let pictures: Vec<Picture> = pictures.into_iter().filter(|p| !without.split(';').any(|w| p.names.iter().any(|n| n == w))).collect();
    println!("{set:?}");
    for path in env("RITUAL_IMAGES").split(';') {
        let image = crate::ocr::load(&std::fs::read(path).unwrap()).unwrap();
        let t = Instant::now();
        let lines = crate::ocr::read_both(&image, "en", if image.height <= 1600 { 2 } else { 1 }, (0, 0)).unwrap();
        let read = t.elapsed();
        let t = Instant::now();
        let grid = window(&image, &lines, (0, 0));
        println!("{path} {}x{} text {read:?} window {:?} {grid:?}", image.width, image.height, t.elapsed());
        println!("  titles {:?}", lines.iter().filter(|l| l.text.to_lowercase().contains("vour")).collect::<Vec<_>>());
        if std::env::var("RITUAL_LINES").is_ok() {
            lines.iter().for_each(|l| println!("  | {},{} {}x{} {}", l.x, l.y, l.width, l.height, l.text));
        }
        if let Some(grid) = grid {
            let t = Instant::now();
            let found = rewards(&image, &grid, &pictures, (0, 0));
            println!("  rewards {:?}", t.elapsed());
            for r in found {
                println!("  {:?} {}x{} {:?} {:?} {:.3} {:.3}", r.at, r.width, r.height, r.kind, r.name, r.score, r.lead);
            }
        }
    }
}

/// The real download, whole: `RITUAL_DIR=<folder> RITUAL_LEAGUE=… cargo test downloads_for_real -- --ignored --nocapture`.
/// `RITUAL_STOP`: stops after so many pictures.
#[test]
#[ignore]
fn downloads_for_real() {
    let folder = PathBuf::from(env("RITUAL_DIR"));
    let stop: usize = std::env::var("RITUAL_STOP").ok().and_then(|s| s.parse().ok()).unwrap_or(usize::MAX);
    let last = Mutex::new(Progress::default());
    let t = Instant::now();
    let end = tauri::async_runtime::block_on(download(&folder, &env("RITUAL_LEAGUE"), || lock(&last).done >= stop, |p| *lock(&last) = p));
    println!("{end:?} {:?} in {:?}, unfinished {:?}", lock(&last), t.elapsed(), unfinished(&folder));
}

// ---------- Screens drawn here: a grid, rewards of simple shapes, never anything of the game's

/// A reward of a drawn screen: its place, its size, its picture.
type Placed<'a> = (usize, usize, (usize, usize), &'a Picture);

const BLUE: [f32; 3] = [40.0, 8.0, 6.0];

/// The window on a screen of this height, 16/9 or wider, and the line the text recognition would read in it.
fn screen(width: i32, height: i32, placed: &[Placed]) -> (Image, Line) {
    let (cw, ch) = (COLUMNS * CELL, ROWS * CELL);
    let mut canvas = vec![[2f32; 3]; cw * ch];
    for &(c, r, (w, h), picture) in placed {
        let (x0, y0) = (c * CELL, r * CELL);
        for y in 0..h * CELL {
            for x in 0..w * CELL {
                canvas[(y0 + y) * cw + x0 + x] = BLUE;
            }
        }
        let (left, top) = (x0 + (w * CELL - picture.width) / 2, y0 + (h * CELL - picture.height) / 2);
        for (i, p) in picture.pixels.chunks(4).enumerate() {
            let at = &mut canvas[(top + i / picture.width) * cw + left + i % picture.width];
            let clear = 1.0 - f32::from(p[3]) / 255.0;
            *at = [0, 1, 2].map(|k| f32::from(p[k]) + clear * at[k]);
        }
        if picture.kind == Kind::Unique {
            for (drawn, x1, y1) in [(&FIRST, x0, y0), (&LAST, x0 + w * CELL - 10, y0 + h * CELL - 10)] {
                for i in 0..100 {
                    let light = (drawn[i / 10][i % 10] as char).to_digit(16).unwrap() as f32 * 15.0;
                    canvas[(y1 + i / 10) * cw + x1 + i % 10] = [light * 0.35, light * 0.7, light];
                }
            }
        }
    }
    let cell = height as f32 * 0.0487;
    let (x0, y0) = ((height as f32 * 0.284).round(), (height as f32 * 0.247).round());
    let mut pixels = vec![12u8; (width * height * 4) as usize];
    let (gw, gh) = ((cell * COLUMNS as f32).round() as usize, (cell * ROWS as f32).round() as usize);
    let thick = (height as f32 / 1440.0).round().max(1.0);
    let line = |v: f32| (v - (v / cell).round() * cell).abs() <= thick / 2.0;
    for y in 0..=gh {
        for x in 0..=gw {
            let at = |v: usize, last: usize| {
                let v = ((v as f32 + 0.5) / cell * CELL as f32 - 0.5).clamp(0.0, last as f32);
                (v as usize, (v as usize + 1).min(last), v.fract())
            };
            let ((xa, xb, fx), (ya, yb, fy)) = (at(x, cw - 1), at(y, ch - 1));
            let mut p = [0, 1, 2].map(|k| {
                (canvas[ya * cw + xa][k] * (1.0 - fx) + canvas[ya * cw + xb][k] * fx) * (1.0 - fy) + (canvas[yb * cw + xa][k] * (1.0 - fx) + canvas[yb * cw + xb][k] * fx) * fy
            });
            if line(x as f32) || line(y as f32) {
                p = [42.0, 58.0, 70.0];
            }
            let to = ((y0 as usize + y) * width as usize + x0 as usize + x) * 4;
            for k in 0..3 {
                pixels[to + k] = p[k].clamp(0.0, 255.0) as u8;
            }
        }
    }
    let middle = x0 + cell * COLUMNS as f32 / 2.0;
    let title = Line { text: "FAVOURS".into(), x: middle as i32 - 40, y: (y0 - 2.17 * cell) as i32 - 10, width: 80, height: 20 };
    (Image { width, height, pixels }, title)
}

fn read(width: i32, height: i32, placed: &[Placed], pictures: &[Picture]) -> Vec<Reward> {
    let (image, title) = screen(width, height, placed);
    let grid = window(&image, &[title], (0, 0)).expect("window");
    rewards(&image, &grid, pictures, (0, 0))
}

/// The pictures that can't be downloaded (`RITUAL_EXTRA`: the trial's folder), and each of the others in turn, on a
/// screen while they are missing from the set: the names they would pass for.
#[test]
#[ignore]
fn look_alikes() {
    let (_, pictures) = load(std::path::Path::new(&env("RITUAL_DIR"))).expect("pictures");
    let folder = PathBuf::from(env("RITUAL_EXTRA"));
    let list: Value = serde_json::from_slice(&std::fs::read(folder.join("data/catalog.json")).unwrap()).unwrap();
    for entry in list.as_array().unwrap().iter().filter(|e| e["group"] == "repoe") {
        let kind = if entry["kind"] == "unique" { Kind::Unique } else { Kind::Omen };
        let names: Vec<String> = serde_json::from_value(entry["names"].clone()).unwrap();
        // These are 104 pixels a cell and a little more.
        let cells = |side: &str| (entry[side].as_f64().unwrap() / 106.0).round() as usize;
        let size = (cells("w"), cells("h").min(4));
        let said = base64::engine::general_purpose::STANDARD_NO_PAD.encode(format!(r#"[25,14,{{"w":{},"h":{}}}]"#, size.0, size.1));
        let want = Wanted { url: format!("/image/{said}/"), names, kind: Kind::Omen, category: String::new() };
        let mut picture = small(&std::fs::read(folder.join(entry["file"].as_str().unwrap())).unwrap(), &want).unwrap();
        picture.kind = kind;
        let found = read(2560, 1440, &[(1, 1, size, &picture)], &pictures);
        println!("missing {:?} {size:?} -> {:?}", picture.names, found.iter().map(|r| (r.name.clone(), r.score, r.lead)).collect::<Vec<_>>());
    }
    let (mut right, mut unsure) = (0, 0);
    for (i, picture) in pictures.iter().enumerate() {
        let size = *picture.boxes.last().unwrap();
        let (image, title) = screen(2560, 1440, &[(1, 1, size, picture)]);
        let grid = window(&image, &[title], (0, 0)).expect("window");
        for r in rewards(&image, &grid, &pictures, (0, 0)) {
            match &r.name {
                Some(name) if picture.names.contains(name) => right += 1,
                Some(name) => println!("WRONG {:?} -> {name} {:.3} {:.3}", picture.names, r.score, r.lead),
                None => unsure += 1,
            }
        }
        let mut others = pictures.clone();
        others.remove(i);
        for r in rewards(&image, &grid, &others, (0, 0)) {
            if let Some(name) = r.name && !picture.names.contains(&name) {
                println!("without {:?} -> {name} {:.3} {:.3}", picture.names, r.score, r.lead);
            }
        }
    }
    println!("right {right}, no name {unsure}");
}

/// A picture of coloured discs, the same for the same number.
fn drawn(number: u32, name: &str, kind: Kind, (w, h): (usize, usize)) -> Picture {
    let mut next = number.wrapping_mul(2_654_435_761) | 1;
    let mut any = |most: f32| {
        next ^= next << 13;
        next ^= next >> 17;
        next ^= next << 5;
        next as f32 / u32::MAX as f32 * most
    };
    let (width, height) = (w * CELL, h * CELL);
    let discs: Vec<[f32; 6]> = (0..9 * w * h).map(|_| [any(width as f32), any(height as f32), 4.0 + any(7.0), any(255.0), any(255.0), any(255.0)]).collect();
    let mut pixels = vec![0u8; width * height * 4];
    for (i, p) in pixels.chunks_mut(4).enumerate() {
        let (x, y) = ((i % width) as f32, (i / width) as f32);
        for d in discs.iter().filter(|d| (x - d[0]).hypot(y - d[1]) < d[2]) {
            p.copy_from_slice(&[d[3] as u8, d[4] as u8, d[5] as u8, 255]);
        }
    }
    Picture { names: vec![name.into()], kind, boxes: vec![(w, h)], width, height, pixels }
}

fn some_pictures() -> Vec<Picture> {
    let mut all = vec![
        drawn(1, "Helmet", Kind::Unique, (2, 2)),
        drawn(2, "Bow", Kind::Unique, (2, 4)),
        drawn(3, "Ring", Kind::Unique, (1, 1)),
        drawn(4, "Omen of One", Kind::Omen, (1, 1)),
        drawn(5, "Omen of Two", Kind::Omen, (1, 1)),
        drawn(6, "Orb", Kind::Stack, (1, 1)),
    ];
    all.extend((20..60).map(|n| drawn(n, &format!("Other {n}"), [Kind::Unique, Kind::Omen][n as usize % 2], [(1, 1), (2, 2), (2, 3), (2, 4)][n as usize / 2 % 4])));
    all.retain(|p| p.kind == Kind::Unique || p.boxes == [(1, 1)]);
    all
}

fn names(found: &[Reward]) -> Vec<((usize, usize), Option<&str>)> {
    found.iter().map(|r| (r.at, r.name.as_deref())).collect()
}

#[test]
fn names_the_rewards_at_every_size_of_screen() {
    let all = some_pictures();
    let placed: Vec<Placed> = vec![(0, 0, (2, 2), &all[0]), (2, 0, (2, 4), &all[1]), (4, 0, (1, 1), &all[2]), (0, 2, (1, 1), &all[3]), (11, 9, (1, 1), &all[4]), (6, 6, (1, 1), &all[5])];
    for (width, height) in [(1920, 1080), (2560, 1440), (3840, 2160), (5120, 2160)] {
        let found = read(width, height, &placed, &all);
        assert_eq!(
            names(&found),
            [((0, 0), Some("Helmet")), ((2, 0), Some("Bow")), ((4, 0), Some("Ring")), ((0, 2), Some("Omen of One")), ((6, 6), Some("Orb")), ((11, 9), Some("Omen of Two"))],
            "{width}x{height}"
        );
        let cell = height as f32 * 0.0487;
        assert!((found[1].width as f32 - 2.0 * cell).abs() < 3.0 && (found[1].height as f32 - 4.0 * cell).abs() < 3.0);
    }
}

#[test]
fn a_reward_without_its_picture_or_with_a_twin_has_no_name() {
    let all = some_pictures();
    let without = |name: &str| all.iter().filter(|p| p.names[0] != name).cloned().collect::<Vec<_>>();
    for (i, size) in [(0, (2, 2)), (3, (1, 1))] {
        let placed = [(3, 3, size, &all[i])];
        let found = read(1920, 1080, &placed, &without(&all[i].names[0]));
        assert!(!found.is_empty() && found.iter().all(|r| r.name.is_none()), "{found:?}");
        // Another one with almost the same picture: neither is named.
        let mut twin = all[i].clone();
        twin.names = vec!["Twin".into()];
        twin.pixels.iter_mut().step_by(4).for_each(|blue| *blue = blue.saturating_sub(6));
        let mut both = all.clone();
        both.push(twin);
        assert_eq!(names(&read(1920, 1080, &placed, &both)), [((3, 3), None)]);
        // The same picture for two names.
        let mut shared = all.clone();
        shared[i].names.push("Second".into());
        assert_eq!(names(&read(1920, 1080, &placed, &shared)), [((3, 3), None)]);
    }
}

/// Those that would be taken for something else, whose picture can't be downloaded.
#[test]
fn some_names_are_never_given() {
    let mut all = some_pictures();
    all[3].names = vec!["Omen of Bartering".into()];
    assert_eq!(names(&read(2560, 1440, &[(3, 3, (1, 1), &all[3])], &all)), [((3, 3), None)]);
}

#[test]
fn a_grey_unique_and_a_stack_with_its_count_are_still_recognised() {
    let all = some_pictures();
    let (mut image, title) = screen(2560, 1440, &[(0, 0, (2, 2), &all[0]), (5, 5, (1, 1), &all[5])]);
    let grid = window(&image, std::slice::from_ref(&title), (0, 0)).unwrap();
    let cell = grid.cell;
    let (x0, y0) = (grid.x as usize, grid.y as usize);
    for y in 0..(2.0 * cell) as usize {
        for x in 0..(2.0 * cell) as usize {
            let at = ((y0 + y) * 2560 + x0 + x) * 4;
            let grey = (image.pixels[at..at + 3].iter().map(|v| u32::from(*v)).sum::<u32>() / 3) as u8;
            image.pixels[at..at + 3].fill(grey);
        }
    }
    // A white count, in the first corner.
    for y in 6..24 {
        for x in 8..14 {
            let at = ((y0 + (5.0 * cell) as usize + y) * 2560 + x0 + (5.0 * cell) as usize + x) * 4;
            image.pixels[at..at + 3].fill(250);
        }
    }
    assert_eq!(names(&rewards(&image, &grid, &all, (0, 0))), [((0, 0), Some("Helmet")), ((5, 5), Some("Orb"))]);
}

#[test]
fn the_window_is_found_by_its_title_or_its_last_line_only() {
    let all = some_pictures();
    let (image, title) = screen(2560, 1440, &[(0, 0, (2, 2), &all[0])]);
    let true_one = window(&image, std::slice::from_ref(&title), (0, 0)).unwrap();
    let same = |g: Option<Grid>| g.is_some_and(|g| (g.x - true_one.x).abs() < 3.0 && (g.y - true_one.y).abs() < 3.0);
    let line = |text: &str, x: i32, y: i32| Line { text: text.into(), x: x - 100, y: y - 8, width: 200, height: 16 };
    let middle = title.x + title.width / 2;
    let under = true_one.bottom() + (1.72 * true_one.cell) as i32;
    assert!(same(window(&image, &[line("OFFER TRIBUTE TO THE KING", middle, under)], (0, 0))));
    assert!(same(window(&image, &[line("0FFER TRIBUTE T0 THE KING", middle, under)], (0, 0))));
    // A second title, read where it isn't: the true one is clearer.
    let wrong = Line { x: title.x + true_one.cell as i32, y: title.y - true_one.cell as i32, ..title.clone() };
    assert!(same(window(&image, &[wrong, title.clone()], (0, 0))));
    // Other words, or the title without its grid.
    for text in ["INVENTORY", "FAVOURITES", "STASH", "Runeshape Combinations"] {
        assert!(window(&image, &[Line { text: text.into(), ..title.clone() }], (0, 0)).is_none());
    }
    let empty = Image { width: 2560, height: 1440, pixels: vec![30; 2560 * 1440 * 4] };
    assert!(window(&empty, &[title], (0, 0)).is_none());
}

// ---------- The pictures

/// A server on this computer: what it answers to each request, by its path and how many came before.
fn server(answer: impl Fn(&str, usize) -> (u16, &'static str, Vec<u8>) + Send + 'static) -> (String, Arc<Mutex<Vec<String>>>) {
    use std::io::{Read, Write};
    let listener = std::net::TcpListener::bind("127.0.0.1:0").unwrap();
    let address = format!("http://{}", listener.local_addr().unwrap());
    let asked = Arc::new(Mutex::new(Vec::new()));
    let kept = asked.clone();
    std::thread::spawn(move || {
        for stream in listener.incoming() {
            let Ok(mut stream) = stream else { break };
            let mut buffer = [0; 4096];
            let n = stream.read(&mut buffer).unwrap_or(0);
            let text = String::from_utf8_lossy(&buffer[..n]).to_string();
            let path = text.split(' ').nth(1).unwrap_or("").to_string();
            let before = lock(&kept).len();
            lock(&kept).push(text);
            let (status, more, body) = answer(&path, before);
            let _ = stream.write_all(format!("HTTP/1.1 {status} x\r\ncontent-length: {}\r\n{more}connection: close\r\n\r\n", body.len()).as_bytes());
            let _ = stream.write_all(&body);
        }
    });
    (address, asked)
}

fn png(number: u32) -> Vec<u8> {
    let p = drawn(number, "", Kind::Stack, (2, 2));
    crate::ocr::to_clear_png(&Image { width: 64, height: 64, pixels: p.pixels }).unwrap()
}

fn list_of(count: usize) -> Vec<Wanted> {
    (0..count).map(|n| Wanted { url: format!("https://web.poecdn.com/gen/image/{n}.png"), names: vec![format!("Item {n}")], kind: Kind::Stack, category: String::new() }).collect()
}

fn folder(name: &str) -> PathBuf {
    let dir = std::env::temp_dir().join(format!("lazypoe2-ritual-{}-{name}", std::process::id()));
    let _ = std::fs::remove_dir_all(&dir);
    std::fs::create_dir_all(new_dir(&dir)).unwrap();
    dir
}

/// Downloads this list from that server, then puts it in use. The last progress told, too.
fn ask(dir: &std::path::Path, list: &[Wanted], server: &str, stopped: impl Fn(usize) -> bool + Sync) -> (Result<Set, Stop>, Progress) {
    let last = Mutex::new(Progress::default());
    std::fs::create_dir_all(new_dir(dir)).unwrap();
    std::fs::write(new_dir(dir).join("list.json"), serde_json::to_vec(list).unwrap()).unwrap();
    let to = |url: &str| allowed(url).and_then(|u| format!("{server}{}", u.path()).parse().ok());
    let end = tauri::async_runtime::block_on(fetch(&client().unwrap(), dir, list, to, || stopped(lock(&last).done), |p| *lock(&last) = p));
    let progress = lock(&last).clone();
    (end.and_then(|()| finish(dir, list)), progress)
}

#[test]
fn a_whole_download_is_put_in_use_and_reads_the_same() {
    let dir = folder("whole");
    let (server, asked) = server(|path, _| (200, "", png(path.len() as u32)));
    let list = list_of(7);
    let (end, progress) = ask(&dir, &list, &server, |_| false);
    assert_eq!(end.unwrap().count, 7);
    assert_eq!((progress.done, progress.total), (7, 7));
    assert!(progress.bytes > 0 && lock(&asked).iter().all(|a| a.to_lowercase().contains("user-agent: lazypoe2/")));
    let (_, pictures) = load(&dir).unwrap();
    assert_eq!(from_bytes(&to_bytes(5, &pictures).unwrap()).unwrap(), (5, pictures.clone()));
    assert!((pictures[0].width, pictures[0].height) == (CELL, CELL) && unfinished(&dir).is_none() && !new_dir(&dir).exists());
    // Damaged: as if they weren't there.
    let bytes = std::fs::read(dir.join("pictures.bin")).unwrap();
    std::fs::write(dir.join("pictures.bin"), &bytes[..bytes.len() / 2]).unwrap();
    assert!(load(&dir).is_none());
    delete(&dir).unwrap();
    assert!(!dir.join("pictures.bin").exists());
}

#[test]
fn a_stopped_download_goes_on_and_the_pictures_in_use_stay_meanwhile() {
    let dir = folder("stopped");
    let (first, _) = server(|_, _| (200, "", png(1)));
    ask(&dir, &list_of(4), &first, |_| false).0.unwrap();
    let list = list_of(12);
    let (second, asked) = server(|_, _| (200, "", png(2)));
    assert_eq!(ask(&dir, &list, &second, |done| done >= 6).0, Err(Stop::Cancelled));
    assert_eq!((unfinished(&dir), load(&dir).unwrap().0.count, lock(&asked).len()), (Some((6, 12)), 4, 6));
    // The connection lost, then back: only what is missing is asked.
    let (end, progress) = ask(&dir, &list, "http://127.0.0.1:9", |_| false);
    assert!(matches!(end, Err(Stop::Failed(_))) && progress.done == 6 && load(&dir).unwrap().0.count == 4);
    assert_eq!(ask(&dir, &list, &second, |_| false).0.unwrap().count, 12);
    assert_eq!(lock(&asked).len(), 12);
    let _ = std::fs::remove_dir_all(&dir);
}

#[test]
fn a_server_that_asks_to_wait_is_not_asked_again() {
    let dir = folder("wait");
    let (server, asked) = server(|_, before| if before >= 3 { (429, "retry-after: 77\r\n", Vec::new()) } else { (200, "", png(3)) });
    assert_eq!(ask(&dir, &list_of(30), &server, |_| false).0, Err(Stop::Wait(77)));
    assert_eq!((lock(&asked).len(), unfinished(&dir)), (6, Some((3, 30))));
    let _ = std::fs::remove_dir_all(&dir);
}

#[test]
fn what_is_not_a_picture_is_refused() {
    let large = || { let mut p = png(1); p.resize(700_000, 0); p };
    type Answer = fn() -> (u16, &'static str, Vec<u8>);
    let answers: [Answer; 5] = [
        || (200, "", b"<html>not a picture</html>".to_vec()),
        || (200, "", { let p = png(1); p[..p.len() - 40].to_vec() }),
        || (403, "", Vec::new()),
        || (302, "location: https://example.com/a.png\r\n", Vec::new()),
        || (200, "content-type: text/html\r\n", b"\x89PNG\r\n\x1a\n and nothing more".to_vec()),
    ];
    for (i, answer) in answers.into_iter().enumerate() {
        let dir = folder(&format!("refused{i}"));
        let (server, _) = server(move |_, _| answer());
        assert!(matches!(ask(&dir, &list_of(5), &server, |_| false).0, Err(Stop::Failed(_))), "{i}");
        assert!(load(&dir).is_none());
        let _ = std::fs::remove_dir_all(&dir);
    }
    let dir = folder("large");
    let (server, _) = server(move |_, _| (200, "", large()));
    assert!(matches!(ask(&dir, &list_of(1), &server, |_| false).0, Err(Stop::Failed(why)) if why.contains("larger")));
    let _ = std::fs::remove_dir_all(&dir);
}

#[test]
fn a_few_pictures_gone_are_left_out_many_are_a_failure() {
    let dir = folder("gone");
    let (server, _) = server(|path, _| if path.ends_with("/1.png") || path.len() > "/gen/image/99.png".len() { (404, "", Vec::new()) } else { (200, "", png(3)) });
    assert_eq!(ask(&dir, &list_of(5), &server, |_| false).0.unwrap().count, 4);
    let many: Vec<Wanted> = list_of(140).split_off(100);
    assert!(matches!(ask(&dir, &many, &server, |_| false).0, Err(Stop::Failed(_))));
    assert_eq!(load(&dir).unwrap().0.count, 4);
    let _ = std::fs::remove_dir_all(&dir);
}

#[test]
fn only_the_games_picture_server_is_asked() {
    assert!(allowed("https://web.poecdn.com/gen/image/abc/1/A.png").is_some());
    for url in [
        "http://web.poecdn.com/gen/image/a.png", "https://web.poecdn.com.example.com/gen/image/a.png", "https://example.com/gen/image/a.png",
        "https://me@web.poecdn.com/gen/image/a.png", "https://web.poecdn.com:8443/gen/image/a.png", "https://web.poecdn.com/gen/image/a.exe",
        "https://web.poecdn.com/other/a.png", "https://web.poecdn.com/gen/image/a.png?x=1", "file:///gen/image/a.png",
    ] {
        assert!(allowed(url).is_none(), "{url}");
    }
    let stacks = serde_json::json!({ "result": [{ "entries": [{ "text": "Omen of X", "image": "/gen/image/x.png" }, { "text": "Orb", "image": "/gen/image/o.png" }, { "text": "No picture" }] }] });
    let uniques = serde_json::json!({ "lines": [
        { "name": "Two", "icon": "https://web.poecdn.com/gen/image/t.png", "category": "Ring" }, { "name": "Also Two", "icon": "https://web.poecdn.com/gen/image/t.png" },
        { "name": "Elsewhere", "icon": "https://example.com/gen/image/e.png" },
    ] });
    let list = wanted(&stacks, &[uniques]);
    assert_eq!(list.iter().map(|w| (w.names.join("+"), w.kind)).collect::<Vec<_>>(), [("Orb".into(), Kind::Stack), ("Also Two+Two".into(), Kind::Unique), ("Omen of X".into(), Kind::Omen)]);
}

// ---------- The prices

#[test]
fn a_range_is_wide_when_its_end_is_twice_its_start() {
    for text in ["(5-30)% increased Damage", "+(10-20) to Strength", "Adds (1-3) to (4-5) Damage", "(-20-10)% to Fire Resistance"] {
        assert!(is_wide(text), "{text}");
    }
    for text in ["(20-30)% increased Damage", "+15 to Strength", "(see below)", "", "Gain (1-1) Charge"] {
        assert!(!is_wide(text), "{text}");
    }
}

#[test]
fn quotes_keep_each_base_and_drop_what_has_no_price() {
    let mut found = HashMap::new();
    quotes(
        &serde_json::json!({ "lines": [
            { "name": "A", "baseType": "One", "primaryValue": 2.0, "listingCount": 40, "explicitModifiers": [{ "text": "(1-9) Life" }] },
            { "name": "A", "baseType": "Two", "primaryValue": 3.0, "corrupted": true },
            { "name": "B", "primaryValue": 0 }, { "name": "C" }, { "primaryValue": 4 },
        ] }),
        &mut found,
    );
    let quote = |base: &str, value, listings, corrupted, wide| Quote { base: base.into(), value, listings, corrupted, wide };
    assert_eq!(found, HashMap::from([("A".to_string(), vec![quote("One", 2.0, 40, false, true), quote("Two", 3.0, 0, true, false)])]));
}
