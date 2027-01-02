//! The pictures the rewards are compared with. None comes with LazyPoe2: they are downloaded once, when the user
//! asks for it (Options > Experimental), from GGG's own picture server, then kept small on this computer. The
//! list comes from the official trade site (stackable items) and from poe.ninja (uniques).
//!
//! A download goes to a folder of its own (`new`): the pictures in use stay until every new one is there and
//! reads well. Stopped by the end of the app or a lost connection, it goes on from the pictures already there.

use std::collections::{BTreeMap, BTreeSet};
use std::fs;
use std::io::Read;
use std::path::{Path, PathBuf};
use std::time::{Duration, SystemTime, UNIX_EPOCH};

use base64::Engine;
use serde::{Deserialize, Serialize};
use serde_json::Value;
use sha2::{Digest, Sha256};
use tauri_plugin_http::reqwest::{self, Url};

use super::reader::{CELL, Kind, Picture};
use crate::ocr::Image;

const PICTURES: &str = "https://web.poecdn.com";
const STACKS: &str = "https://www.pathofexile.com/api/trade2/data/static";
const UNIQUES: &str = "https://poe.ninja/poe2/api/economy/stash/current/item/overview";
pub const UNIQUE_KINDS: [&str; 8] = ["UniqueWeapons", "UniqueArmours", "UniqueAccessories", "UniqueFlasks", "UniqueCharms", "UniqueJewels", "UniqueSanctumRelics", "UniqueTablets"];
/// As every request of LazyPoe2 to GGG (trade.rs).
const USER_AGENT: &str = concat!("LazyPoe2/", env!("CARGO_PKG_VERSION"), " (contact: https://github.com/andyanthoine/LazyPoe2)");
/// Pictures asked at the same time, and the rest each one takes after an answer.
const TOGETHER: usize = 3;
const REST: Duration = Duration::from_millis(60);
/// The largest picture is 190 KB and 560 pixels.
const MAX_BYTES: usize = 600_000;
const MAX_SIDE: i32 = 1200;
const MAX_LIST: usize = 12_000_000;
/// More pictures gone from the server than this part: something else is wrong.
const MAX_GONE: usize = 20;
/// Fewer than this: not the whole list.
const LEAST: usize = 300;

#[derive(Clone, Debug, Serialize, Deserialize, PartialEq)]
pub struct Wanted {
    pub url: String,
    pub names: Vec<String>,
    pub kind: Kind,
    /// poe.ninja's: "Body Armour", "[Buckler]"…
    #[serde(default)]
    pub category: String,
}

/// The pictures in use: this, then a PNG of them all, one under the other. Nothing is lost in it.
#[derive(Clone, Debug, Serialize, Deserialize)]
struct Head {
    /// Seconds since 1970.
    at: u64,
    pictures: Vec<Kept>,
}

#[derive(Clone, Debug, Serialize, Deserialize)]
struct Kept {
    names: Vec<String>,
    kind: Kind,
    boxes: Vec<(usize, usize)>,
    width: usize,
    height: usize,
}

#[derive(Clone, Debug, Serialize, PartialEq)]
pub struct Set {
    pub at: u64,
    pub count: usize,
    pub bytes: u64,
}

#[derive(Debug, PartialEq)]
pub enum Stop {
    Cancelled,
    /// The server asks to wait, in seconds.
    Wait(u64),
    Failed(String),
}

fn now() -> u64 {
    SystemTime::now().duration_since(UNIX_EPOCH).map_or(0, |d| d.as_secs())
}

fn set_path(dir: &Path) -> PathBuf {
    dir.join("pictures.bin")
}
pub fn new_dir(dir: &Path) -> PathBuf {
    dir.join("new")
}

// ---------- The list

/// Only GGG's picture server, over https, and nothing else in the address.
pub fn allowed(url: &str) -> Option<Url> {
    let url = Url::parse(url).ok()?;
    let plain = url.port().is_none() && url.username().is_empty() && url.password().is_none() && url.query().is_none() && url.fragment().is_none();
    (url.scheme() == "https" && url.host_str() == Some("web.poecdn.com") && url.path().starts_with("/gen/image/") && url.path().ends_with(".png") && plain).then_some(url)
}

/// One entry for each picture, with every name it is the picture of.
pub fn wanted(stacks: &Value, uniques: &[Value]) -> Vec<Wanted> {
    let mut found: BTreeMap<String, (BTreeSet<String>, Kind, String)> = BTreeMap::new();
    let mut add = |url: String, name: &str, kind: Kind, category: &str| {
        if allowed(&url).is_some() && !name.is_empty() {
            found.entry(url).or_insert_with(|| (BTreeSet::new(), kind, category.to_string())).0.insert(name.to_string());
        }
    };
    let list = |v: &Value| v.as_array().cloned().unwrap_or_default();
    for line in uniques.iter().flat_map(|u| list(&u["lines"])) {
        add(line["icon"].as_str().unwrap_or("").to_string(), line["name"].as_str().unwrap_or(""), Kind::Unique, line["category"].as_str().unwrap_or(""));
    }
    for entry in list(&stacks["result"]).iter().flat_map(|group| list(&group["entries"])) {
        let name = entry["text"].as_str().unwrap_or("");
        let kind = if name.starts_with("Omen of ") { Kind::Omen } else { Kind::Stack };
        add(format!("{PICTURES}{}", entry["image"].as_str().unwrap_or("")), name, kind, "");
    }
    found.into_iter().map(|(url, (names, kind, category))| Wanted { url, names: names.into_iter().collect(), kind, category }).collect()
}

/// The item's size in cells, when the picture's address says it.
fn size_in(url: &str) -> Option<(usize, usize)> {
    let part = url.split("/image/").nth(1)?.split('/').next()?;
    let json = base64::engine::general_purpose::STANDARD_NO_PAD.decode(part).or_else(|_| base64::engine::general_purpose::URL_SAFE_NO_PAD.decode(part)).ok()?;
    let value: Value = serde_json::from_slice(&json).ok()?;
    let side = |k: &str| value[2][k].as_u64().filter(|n| (1..=4).contains(n)).map(|n| n as usize);
    Some((side("w")?, side("h")?))
}

/// These are larger in a grid than their picture.
fn real_size(category: &str) -> Option<(usize, usize)> {
    let is = |name: &str| category.contains(name);
    if is("Buckler") || is("Crest Shield") || is("Targe") || is("One Hand Mace") || is("Staff]") {
        Some((2, 4))
    } else if is("Two Hand Sword") {
        Some((2, 3))
    } else {
        None
    }
}

// ---------- One picture

/// How a PNG ends. Windows reads one cut before that without a word.
const PNG_END: &[u8] = b"IEND\xaeB`\x82";

/// A PNG of a sensible size, brought to `CELL` pixels a cell. None: not one.
pub fn small(bytes: &[u8], of: &Wanted) -> Option<Picture> {
    if bytes.len() > MAX_BYTES || !bytes.starts_with(b"\x89PNG\r\n\x1a\n") || !bytes.ends_with(PNG_END) {
        return None;
    }
    // Its size, before anything is unpacked.
    let side = |at: usize| bytes.get(at..at + 4).map(|b| i32::from_be_bytes([b[0], b[1], b[2], b[3]])).filter(|n| (8..=MAX_SIDE).contains(n));
    let (width, height) = (side(16)?, side(20)?);
    let image = crate::ocr::load_clear(bytes).ok()?;
    if (image.width, image.height) != (width, height) {
        return None;
    }
    let (w, h) = (width as f32, height as f32);
    let said = size_in(&of.url).filter(|_| of.kind == Kind::Unique);
    let guess = |side: f32| if side > 64.0 { (side / 128.0).round().max(1.0) as usize } else { 1 };
    let size = said.or_else(|| size_in(&of.url)).unwrap_or((guess(w), guess(h)));
    // Pixels a cell in the original.
    let usual = |side: i32| side % 47 <= 1;
    let each = if of.kind == Kind::Unique && said.is_some() && usual(width) { 47.0 } else if size_in(&of.url).is_some() { w / size.0 as f32 } else { (w / size.0 as f32).max(h / size.1 as f32) };
    let brought = |side: f32| (side * CELL as f32 / each).round().max(1.0) as usize;
    let mut boxes = vec![size];
    if of.kind == Kind::Unique {
        boxes.push(((w / 47.0).round().max(1.0) as usize, (h / 47.0).round().max(1.0) as usize));
        boxes.extend(real_size(&of.category));
    }
    boxes.sort_by_key(|b| (b.0 * b.1, b.0));
    boxes.dedup();
    let fits: Vec<_> = boxes.iter().copied().filter(|b| b.0 * CELL + 1 >= brought(w) && b.1 * CELL + 1 >= brought(h)).collect();
    let boxes = if fits.is_empty() { vec![size] } else { fits };
    let (to_w, to_h) = (brought(w).min(boxes[0].0 * CELL), brought(h).min(boxes[0].1 * CELL));
    Some(Picture { names: of.names.clone(), kind: of.kind, boxes, width: to_w, height: to_h, pixels: shrink(&image.pixels, width as usize, height as usize, to_w, to_h) })
}

/// Each new pixel is the average of those it covers, by how opaque they are.
fn shrink(pixels: &[u8], w: usize, h: usize, to_w: usize, to_h: usize) -> Vec<u8> {
    let covered = |i: usize, from: usize, to: usize| {
        let (a, b) = (i as f32 * from as f32 / to as f32, (i + 1) as f32 * from as f32 / to as f32);
        (a as usize..(b.ceil() as usize).min(from)).map(move |s| (s, (b.min(s as f32 + 1.0) - a.max(s as f32)).max(0.0))).filter(|s| s.1 > 0.0).collect::<Vec<_>>()
    };
    let columns: Vec<_> = (0..to_w).map(|x| covered(x, w, to_w)).collect();
    let mut out = Vec::with_capacity(to_w * to_h * 4);
    for y in 0..to_h {
        let rows = covered(y, h, to_h);
        for column in &columns {
            let (mut sum, mut all) = ([0f32; 4], 0f32);
            for (sy, wy) in &rows {
                for (sx, wx) in column {
                    let p = &pixels[(sy * w + sx) * 4..][..4];
                    let (part, solid) = (wx * wy, f32::from(p[3]) / 255.0);
                    for c in 0..3 {
                        sum[c] += part * solid * f32::from(p[c]);
                    }
                    sum[3] += part * f32::from(p[3]);
                    all += part;
                }
            }
            out.extend(sum.map(|v| (v / all.max(1e-6)).round().clamp(0.0, 255.0) as u8));
        }
    }
    out
}

pub fn to_bytes(at: u64, pictures: &[Picture]) -> Result<Vec<u8>, Stop> {
    let width = pictures.iter().map(|p| p.width).max().unwrap_or(1);
    let height = pictures.iter().map(|p| p.height).sum::<usize>();
    let mut pixels = Vec::with_capacity(width * height * 4);
    for p in pictures {
        for row in p.pixels.chunks(p.width * 4) {
            pixels.extend(row);
            pixels.resize(pixels.len() + (width - p.width) * 4, 0);
        }
    }
    let png = crate::ocr::to_clear_png(&Image { width: width as i32, height: height as i32, pixels }).map_err(|e| Stop::Failed(format!("The pictures can't be saved: {e}")))?;
    let kept = pictures.iter().map(|p| Kept { names: p.names.clone(), kind: p.kind, boxes: p.boxes.clone(), width: p.width, height: p.height }).collect();
    let head = serde_json::to_vec(&Head { at, pictures: kept }).map_err(|e| Stop::Failed(e.to_string()))?;
    let mut out = (head.len() as u32).to_le_bytes().to_vec();
    out.extend(head);
    out.extend(png);
    Ok(out)
}

pub fn from_bytes(bytes: &[u8]) -> Option<(u64, Vec<Picture>)> {
    let length = u32::from_le_bytes(bytes.get(..4)?.try_into().ok()?) as usize;
    let head: Head = serde_json::from_slice(bytes.get(4..4 + length)?).ok()?;
    let sheet = crate::ocr::load_clear(bytes.get(4 + length..).filter(|png| png.ends_with(PNG_END))?).ok()?;
    let line = sheet.width as usize * 4;
    let mut rows = sheet.pixels.chunks(line);
    let mut out = Vec::with_capacity(head.pictures.len());
    for k in head.pictures {
        let fits = k.width > 0 && k.width * 4 <= line && k.boxes.iter().all(|b| b.0 * CELL >= k.width && b.1 * CELL >= k.height);
        if !fits || k.names.is_empty() {
            return None;
        }
        let mut pixels = Vec::with_capacity(k.width * k.height * 4);
        for _ in 0..k.height {
            pixels.extend(&rows.next()?[..k.width * 4]);
        }
        out.push(Picture { names: k.names, kind: k.kind, boxes: k.boxes, width: k.width, height: k.height, pixels });
    }
    rows.next().is_none().then_some((head.at, out))
}

/// What `load` would say of the pictures in use, without reading them.
pub fn about(dir: &Path) -> Option<Set> {
    let mut file = fs::File::open(set_path(dir)).ok()?;
    let bytes = file.metadata().ok()?.len();
    let mut length = [0; 4];
    file.read_exact(&mut length).ok()?;
    let length = u64::from(u32::from_le_bytes(length));
    let mut head = Vec::new();
    file.take(length.min(bytes)).read_to_end(&mut head).ok()?;
    let head: Head = serde_json::from_slice(&head).ok()?;
    Some(Set { at: head.at, count: head.pictures.len(), bytes })
}

/// The pictures in use. None: never downloaded, or damaged.
pub fn load(dir: &Path) -> Option<(Set, Vec<Picture>)> {
    let bytes = fs::read(set_path(dir)).ok()?;
    let (at, pictures) = from_bytes(&bytes)?;
    Some((Set { at, count: pictures.len(), bytes: bytes.len() as u64 }, pictures))
}

/// Pictures a stopped download already has, and how many it wants.
pub fn unfinished(dir: &Path) -> Option<(usize, usize)> {
    let list: Vec<Wanted> = serde_json::from_slice(&fs::read(new_dir(dir).join("list.json")).ok()?).ok()?;
    Some((list.iter().filter(|w| new_dir(dir).join(file(&w.url)).exists()).count(), list.len()))
}

pub fn forget_unfinished(dir: &Path) {
    let _ = fs::remove_dir_all(new_dir(dir));
}

pub fn delete(dir: &Path) -> Result<(), String> {
    forget_unfinished(dir);
    match fs::remove_file(set_path(dir)) {
        Err(e) if e.kind() != std::io::ErrorKind::NotFound => Err(e.to_string()),
        _ => Ok(()),
    }
}

pub fn file(url: &str) -> String {
    Sha256::digest(url.as_bytes()).iter().take(10).map(|b| format!("{b:02x}")).collect::<String>() + ".bin"
}

/// Written whole or not at all.
fn write(path: &Path, bytes: &[u8]) -> Result<(), Stop> {
    let part = path.with_extension("part");
    fs::write(&part, bytes).and_then(|()| fs::rename(&part, path)).map_err(|e| Stop::Failed(format!("The pictures can't be saved: {e}")))
}

// ---------- The download

/// What the bar shows.
#[derive(Clone, Debug, Default, Serialize, PartialEq)]
pub struct Progress {
    pub done: usize,
    /// 0: the list isn't there yet.
    pub total: usize,
    /// Received so far, by this download.
    pub bytes: u64,
}

pub fn client() -> Result<reqwest::Client, Stop> {
    // Never followed to another address.
    reqwest::Client::builder().user_agent(USER_AGENT).timeout(Duration::from_secs(25)).redirect(reqwest::redirect::Policy::none()).build().map_err(|e| Stop::Failed(e.to_string()))
}

enum Answer {
    Body(Vec<u8>),
    /// The server doesn't have it.
    Gone,
}

async fn get(client: &reqwest::Client, url: Url, most: usize) -> Result<Answer, Stop> {
    let host = url.host_str().unwrap_or("").to_string();
    let lost = |e: reqwest::Error| Stop::Failed(if e.is_timeout() { format!("{host} didn't answer in time.") } else { format!("{host} can't be reached. Check your connection.") });
    let mut answer = client.get(url).send().await.map_err(lost)?;
    let status = answer.status().as_u16();
    if matches!(status, 429 | 503) {
        let asked = answer.headers().get("retry-after").and_then(|v| v.to_str().ok()).and_then(|v| v.trim().parse().ok());
        return Err(Stop::Wait(asked.unwrap_or(300u64).clamp(1, 86_400)));
    }
    if matches!(status, 404 | 410) {
        return Ok(Answer::Gone);
    }
    if status != 200 {
        return Err(Stop::Failed(format!("{host} refused (answer {status}).")));
    }
    let mut body = Vec::new();
    while let Some(part) = answer.chunk().await.map_err(lost)? {
        body.extend_from_slice(&part);
        if body.len() > most {
            return Err(Stop::Failed(format!("{host} sent something larger than expected.")));
        }
    }
    Ok(Answer::Body(body))
}

async fn get_list(client: &reqwest::Client, league: &str) -> Result<Vec<Wanted>, Stop> {
    let json = async |url: Url| match get(client, url, MAX_LIST).await? {
        Answer::Body(body) => serde_json::from_slice::<Value>(&body).map_err(|_| Stop::Failed("The list of the pictures can't be read.".into())),
        Answer::Gone => Err(Stop::Failed("The list of the pictures can't be read.".into())),
    };
    let address = |r: Result<Url, _>| r.map_err(|_| Stop::Failed("The list of the pictures can't be read.".into()));
    let stacks = json(address(Url::parse(STACKS))?).await?;
    let mut uniques = Vec::new();
    for kind in UNIQUE_KINDS {
        uniques.push(json(address(Url::parse_with_params(UNIQUES, [("league", league), ("type", kind)]))?).await?);
        tokio_rest().await;
    }
    let list = wanted(&stacks, &uniques);
    if list.len() < LEAST { Err(Stop::Failed("The list of the pictures can't be read.".into())) } else { Ok(list) }
}

async fn tokio_rest() {
    let _ = tauri::async_runtime::spawn_blocking(|| std::thread::sleep(REST)).await;
}

/// Downloads what is missing, then puts the whole set in use. `stopped`: asked before each request.
/// `address`: where a picture is asked (its own address; a test's server).
pub async fn download(dir: &Path, league: &str, stopped: impl Fn() -> bool + Sync, tell: impl Fn(Progress) + Sync) -> Result<Set, Stop> {
    let client = client()?;
    let new = new_dir(dir);
    fs::create_dir_all(&new).map_err(|e| Stop::Failed(format!("The pictures can't be saved: {e}")))?;
    tell(Progress::default());
    // The list of a download stopped less than a day ago is still good.
    let path = new.join("list.json");
    let recent = fs::metadata(&path).and_then(|m| m.modified()).is_ok_and(|at| at.elapsed().is_ok_and(|age| age < Duration::from_secs(86_400)));
    let kept: Option<Vec<Wanted>> = fs::read(&path).ok().filter(|_| recent).and_then(|b| serde_json::from_slice(&b).ok());
    let list = match kept {
        Some(list) => list,
        None => {
            let list = get_list(&client, league).await?;
            write(&path, &serde_json::to_vec(&list).unwrap_or_default())?;
            list
        }
    };
    fetch(&client, dir, &list, allowed, stopped, tell).await?;
    finish(dir, &list)
}

pub async fn fetch(client: &reqwest::Client, dir: &Path, list: &[Wanted], address: impl Fn(&str) -> Option<Url> + Sync, stopped: impl Fn() -> bool + Sync, tell: impl Fn(Progress) + Sync) -> Result<(), Stop> {
    let new = new_dir(dir);
    let missing: Vec<&Wanted> = list.iter().filter(|w| !new.join(file(&w.url)).exists()).collect();
    let mut progress = Progress { done: list.len() - missing.len(), total: list.len(), bytes: 0 };
    tell(progress.clone());
    let mut gone = 0;
    for few in missing.chunks(TOGETHER) {
        if stopped() {
            return Err(Stop::Cancelled);
        }
        let mut asked = Vec::new();
        for want in few {
            let url = address(&want.url).ok_or_else(|| Stop::Failed("The list of the pictures can't be read.".into()))?;
            let client = client.clone();
            asked.push(tauri::async_runtime::spawn(async move { get(&client, url, MAX_BYTES).await }));
        }
        let mut stop = None;
        for (want, answer) in few.iter().zip(asked) {
            match answer.await.map_err(|e| Stop::Failed(e.to_string())).and_then(|a| a) {
                Ok(Answer::Body(body)) => {
                    // The original is never written: only the small one.
                    let picture = small(&body, want).ok_or_else(|| Stop::Failed("The server sent something that isn't one of the pictures.".into()))?;
                    write(&new.join(file(&want.url)), &to_bytes(0, &[picture])?)?;
                    progress.bytes += body.len() as u64;
                    progress.done += 1;
                }
                Ok(Answer::Gone) => {
                    gone += 1;
                    if gone > MAX_GONE {
                        stop = Some(Stop::Failed("Too many pictures are gone from the server.".into()));
                    }
                    // Known as gone: not asked again.
                    write(&new.join(file(&want.url)), &[])?;
                    progress.done += 1;
                }
                // One that asks to wait counts before a failure.
                Err(e) => stop = match (stop, e) { (Some(Stop::Wait(n)), _) => Some(Stop::Wait(n)), (_, e) => Some(e) },
            }
        }
        tell(progress.clone());
        if let Some(stop) = stop {
            return Err(stop);
        }
        tokio_rest().await;
    }
    Ok(())
}

/// Every picture is there and reads well: they take the place of the ones in use.
pub fn finish(dir: &Path, list: &[Wanted]) -> Result<Set, Stop> {
    let mut pictures = Vec::with_capacity(list.len());
    for want in list {
        let path = new_dir(dir).join(file(&want.url));
        let bytes = fs::read(&path).unwrap_or_default();
        if bytes.is_empty() && path.exists() {
            continue;
        }
        match from_bytes(&bytes) {
            Some((_, mut one)) if one.len() == 1 => pictures.append(&mut one),
            _ => {
                let _ = fs::remove_file(&path);
                return Err(Stop::Failed("A picture was damaged: Retry downloads it again.".into()));
            }
        }
    }
    let whole = to_bytes(now(), &pictures)?;
    write(&set_path(dir), &whole)?;
    let (set, _) = load(dir).ok_or_else(|| Stop::Failed("The pictures can't be read back.".into()))?;
    forget_unfinished(dir);
    Ok(set)
}
