//! Windows' text recognition (Windows.Media.Ocr) and the image types it takes, with the
//! platform's own.

use std::sync::{Arc, Mutex};

use lazypoe2_platform::ocr::{self, Line};

use crate::core::{Error, HSTRING, Result};
use crate::future::IAsyncOperation;

pub struct Language(String);

impl Language {
    pub fn CreateLanguage(tag: &HSTRING) -> Result<Self> {
        Ok(Self(tag.to_string_lossy()))
    }

    /// Always Latin: upstream only asks for English and French.
    pub fn Script(&self) -> Result<HSTRING> {
        Ok(HSTRING::from("Latn"))
    }
}

#[derive(Clone, Copy, PartialEq)]
pub enum BitmapPixelFormat {
    Bgra8,
}

#[derive(Clone, Copy, PartialEq)]
pub enum BitmapAlphaMode {
    /// The colours as they are, with their transparency.
    Straight,
    Ignore,
}

#[derive(Clone, Default)]
pub struct Buffer(Arc<Mutex<Vec<u8>>>);

impl Buffer {
    pub fn Create(_capacity: u32) -> Result<Self> {
        Ok(Self::default())
    }

    fn bytes(&self) -> std::sync::MutexGuard<'_, Vec<u8>> {
        self.0.lock().unwrap_or_else(|e| e.into_inner())
    }
}

/// BGRA pixels, top row first.
#[derive(Clone)]
pub struct SoftwareBitmap {
    width: i32,
    height: i32,
    pixels: Vec<u8>,
}

impl SoftwareBitmap {
    pub fn CreateCopyFromBuffer(buffer: &Buffer, _: BitmapPixelFormat, width: i32, height: i32) -> Result<Self> {
        let pixels = buffer.bytes().clone();
        if width <= 0 || height <= 0 || pixels.len() != width as usize * height as usize * 4 {
            return Err(Error::new("the image isn't the size it says"));
        }
        Ok(Self { width, height, pixels })
    }

    pub fn PixelWidth(&self) -> Result<i32> {
        Ok(self.width)
    }

    pub fn PixelHeight(&self) -> Result<i32> {
        Ok(self.height)
    }

    pub fn CopyToBuffer(&self, buffer: &Buffer) -> Result<()> {
        buffer.bytes().clone_from(&self.pixels);
        Ok(())
    }
}

#[derive(Clone, Default)]
pub struct InMemoryRandomAccessStream(Buffer);

impl InMemoryRandomAccessStream {
    pub fn new() -> Result<Self> {
        Ok(Self::default())
    }

    pub fn Size(&self) -> Result<u64> {
        Ok(self.0.bytes().len() as u64)
    }

    /// From the start: upstream reads it all.
    pub fn GetInputStreamAt(&self, _position: u64) -> Result<Buffer> {
        Ok(self.0.clone())
    }

    pub fn Seek(&self, _position: u64) -> Result<()> {
        Ok(())
    }
}

#[derive(Default)]
pub struct DataWriter(Buffer);

impl DataWriter {
    pub fn new() -> Result<Self> {
        Ok(Self::default())
    }

    pub fn CreateDataWriter(stream: &InMemoryRandomAccessStream) -> Result<Self> {
        Ok(Self(stream.0.clone()))
    }

    pub fn WriteBytes(&self, bytes: &[u8]) -> Result<()> {
        self.0.bytes().extend_from_slice(bytes);
        Ok(())
    }

    pub fn DetachBuffer(&self) -> Result<Buffer> {
        Ok(self.0.clone())
    }

    pub fn StoreAsync(&self) -> Result<IAsyncOperation<u32>> {
        Ok(IAsyncOperation::done(Ok(self.0.bytes().len() as u32)))
    }

    pub fn DetachStream(&self) -> Result<()> {
        Ok(())
    }
}

pub struct DataReader(Buffer);

impl DataReader {
    pub fn FromBuffer(buffer: &Buffer) -> Result<Self> {
        Ok(Self(buffer.clone()))
    }

    pub fn CreateDataReader(stream: &Buffer) -> Result<Self> {
        Ok(Self(stream.clone()))
    }

    /// Everything is there already.
    pub fn LoadAsync(&self, count: u32) -> Result<IAsyncOperation<u32>> {
        Ok(IAsyncOperation::done(Ok(count.min(self.0.bytes().len() as u32))))
    }

    pub fn ReadBytes(&self, out: &mut [u8]) -> Result<()> {
        let bytes = self.0.bytes();
        out.copy_from_slice(bytes.get(..out.len()).ok_or_else(|| Error::new("not that many bytes"))?);
        Ok(())
    }
}

/// PNG only: used by upstream's tests on saved screenshots.
#[derive(Clone)]
pub struct BitmapDecoder(SoftwareBitmap);

impl BitmapDecoder {
    pub fn CreateAsync(stream: &InMemoryRandomAccessStream) -> Result<IAsyncOperation<Self>> {
        let (width, height, pixels) = ocr::load(&stream.0.bytes()).map_err(Error::new)?;
        Ok(IAsyncOperation::done(Ok(Self(SoftwareBitmap { width: width as i32, height: height as i32, pixels }))))
    }

    pub fn GetSoftwareBitmapConvertedAsync(
        &self,
        _: BitmapPixelFormat,
        _: BitmapAlphaMode,
    ) -> Result<IAsyncOperation<SoftwareBitmap>> {
        Ok(IAsyncOperation::done(Ok(self.0.clone())))
    }
}

/// PNG only, into the stream it was made with.
#[derive(Clone)]
pub struct BitmapEncoder {
    stream: InMemoryRandomAccessStream,
    png: Arc<Mutex<Vec<u8>>>,
}

impl BitmapEncoder {
    /// The one format there is.
    pub fn PngEncoderId() -> Result<()> {
        Ok(())
    }

    pub fn CreateAsync(_png: (), stream: &InMemoryRandomAccessStream) -> Result<IAsyncOperation<Self>> {
        Ok(IAsyncOperation::done(Ok(Self { stream: stream.clone(), png: Arc::default() })))
    }

    pub fn SetPixelData(
        &self,
        _: BitmapPixelFormat,
        alpha: BitmapAlphaMode,
        width: u32,
        height: u32,
        _dpi_x: f64,
        _dpi_y: f64,
        pixels: &[u8],
    ) -> Result<()> {
        if pixels.len() != width as usize * height as usize * 4 {
            return Err(Error::new("the image isn't the size it says"));
        }
        let png = ocr::save(width, height, pixels, alpha == BitmapAlphaMode::Straight).map_err(Error::new)?;
        *self.png.lock().unwrap_or_else(|e| e.into_inner()) = png;
        Ok(())
    }

    pub fn FlushAsync(&self) -> Result<IAsyncOperation<()>> {
        let png = std::mem::take(&mut *self.png.lock().unwrap_or_else(|e| e.into_inner()));
        self.stream.0.bytes().extend_from_slice(&png);
        Ok(IAsyncOperation::done(Ok(())))
    }
}

/// Always there, and the same for every language written in Latin letters.
pub struct OcrEngine(String);

impl OcrEngine {
    /// So small that upstream never enlarges the image itself: `ocr::read` does, as it needs. Its
    /// second read is then of the same image, which `ocr::read` knows.
    pub fn MaxImageDimension() -> Result<u32> {
        Ok(1)
    }

    pub fn IsLanguageSupported(_language: &Language) -> Result<bool> {
        Ok(true)
    }

    pub fn TryCreateFromLanguage(language: &Language) -> Result<Self> {
        Ok(Self(language.0.clone()))
    }

    pub fn TryCreateFromUserProfileLanguages() -> Result<Self> {
        Ok(Self("en".into()))
    }

    pub fn RecognizerLanguage(&self) -> Result<Language> {
        Ok(Language(self.0.clone()))
    }

    pub fn RecognizeAsync(&self, bitmap: &SoftwareBitmap) -> Result<IAsyncOperation<OcrResult>> {
        let read = ocr::read(&bitmap.pixels, bitmap.width, bitmap.height);
        Ok(IAsyncOperation::done(read.map(OcrResult).map_err(Error::new)))
    }
}

#[derive(Clone)]
pub struct OcrResult(Vec<Line>);

impl OcrResult {
    pub fn Lines(&self) -> Result<Vec<OcrLine>> {
        Ok(self.0.iter().cloned().map(OcrLine).collect())
    }
}

/// Its words are given as one: upstream only looks at the box around them all.
pub struct OcrLine(Line);

impl OcrLine {
    pub fn Text(&self) -> Result<HSTRING> {
        Ok(HSTRING::from(self.0.text.as_str()))
    }

    pub fn Words(&self) -> Result<Vec<OcrWord>> {
        Ok(vec![OcrWord(self.0.clone())])
    }
}

pub struct OcrWord(Line);

pub struct Rect {
    pub X: f32,
    pub Y: f32,
    pub Width: f32,
    pub Height: f32,
}

impl OcrWord {
    pub fn BoundingRect(&self) -> Result<Rect> {
        let w = &self.0;
        Ok(Rect { X: w.x as f32, Y: w.y as f32, Width: w.width as f32, Height: w.height as f32 })
    }
}
