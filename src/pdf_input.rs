//! Bounded, single-page PDF rasterization through the operating system.
use super::error;
use crate::runtime::AppError;
use image::GrayImage;

pub(super) fn render(bytes: &[u8]) -> Result<GrayImage, AppError> {
    if bytes.len() > 15 * 1024 * 1024 {
        return Err(error("invalid_upload", "Выберите файл не больше 15 МБ."));
    }
    #[cfg(target_os = "macos")]
    return native::render(bytes);
    #[cfg(not(target_os = "macos"))]
    Err(error(
        "pdf_unsupported",
        "На этом компьютере выберите фотографию вместо PDF.",
    ))
}

#[cfg(target_os = "macos")]
mod native {
    use super::*;
    use image::{DynamicImage, RgbaImage};
    use std::{ffi::c_void, ptr::NonNull};

    const MAX_EDGE: f64 = 1800.0;
    const MAX_PAGE_SIZE: f64 = 20_000.0;
    const CROP_BOX: i32 = 1;

    #[repr(C)]
    #[derive(Clone, Copy)]
    struct Point {
        x: f64,
        y: f64,
    }
    #[repr(C)]
    #[derive(Clone, Copy)]
    struct Size {
        width: f64,
        height: f64,
    }
    #[repr(C)]
    #[derive(Clone, Copy)]
    struct Rect {
        origin: Point,
        size: Size,
    }
    #[repr(C)]
    struct Transform {
        a: f64,
        b: f64,
        c: f64,
        d: f64,
        tx: f64,
        ty: f64,
    }
    type Release = unsafe extern "C" fn(*mut c_void);

    // Signatures and integer constants follow the installed CoreGraphics SDK.
    #[link(name = "CoreGraphics", kind = "framework")]
    unsafe extern "C" {
        fn CGDataProviderCreateWithCFData(data: *mut c_void) -> *mut c_void;
        fn CGDataProviderRelease(provider: *mut c_void);
        fn CGPDFDocumentCreateWithProvider(provider: *mut c_void) -> *mut c_void;
        fn CGPDFDocumentRelease(document: *mut c_void);
        fn CGPDFDocumentIsUnlocked(document: *mut c_void) -> bool;
        fn CGPDFDocumentGetNumberOfPages(document: *mut c_void) -> usize;
        fn CGPDFDocumentGetPage(document: *mut c_void, index: usize) -> *mut c_void;
        fn CGPDFPageGetBoxRect(page: *mut c_void, box_kind: i32) -> Rect;
        fn CGPDFPageGetRotationAngle(page: *mut c_void) -> i32;
        fn CGPDFPageGetDrawingTransform(
            page: *mut c_void,
            box_kind: i32,
            rect: Rect,
            rotate: i32,
            preserve_aspect: bool,
        ) -> Transform;
        fn CGColorSpaceCreateDeviceRGB() -> *mut c_void;
        fn CGColorSpaceRelease(space: *mut c_void);
        fn CGBitmapContextCreate(
            data: *mut c_void,
            width: usize,
            height: usize,
            bits: usize,
            stride: usize,
            space: *mut c_void,
            bitmap_info: u32,
        ) -> *mut c_void;
        fn CGContextRelease(context: *mut c_void);
        fn CGContextSetRGBFillColor(context: *mut c_void, r: f64, g: f64, b: f64, a: f64);
        fn CGContextFillRect(context: *mut c_void, rect: Rect);
        fn CGContextScaleCTM(context: *mut c_void, x: f64, y: f64);
        fn CGContextConcatCTM(context: *mut c_void, transform: Transform);
        fn CGContextClipToRect(context: *mut c_void, rect: Rect);
        fn CGContextDrawPDFPage(context: *mut c_void, page: *mut c_void);
        fn CGContextFlush(context: *mut c_void);
    }

    #[link(name = "CoreFoundation", kind = "framework")]
    unsafe extern "C" {
        fn CFDataCreate(allocator: *const c_void, bytes: *const u8, length: isize) -> *mut c_void;
        fn CFRelease(value: *const c_void);
    }
    unsafe extern "C" fn release_cf_data(value: *mut c_void) {
        unsafe { CFRelease(value) }
    }

    struct Owned {
        pointer: NonNull<c_void>,
        release: Release,
    }
    impl Owned {
        fn new(pointer: *mut c_void, release: Release) -> Result<Self, AppError> {
            Ok(Self {
                pointer: NonNull::new(pointer).ok_or_else(|| {
                    error(
                        "pdf_decode",
                        "Не удалось открыть PDF. Выберите другой скан.",
                    )
                })?,
                release,
            })
        }
        fn as_ptr(&self) -> *mut c_void {
            self.pointer.as_ptr()
        }
    }
    impl Drop for Owned {
        fn drop(&mut self) {
            // Every handle is a nonnull +1 Create result and is released once.
            unsafe { (self.release)(self.as_ptr()) }
        }
    }

    fn checked_rect(rect: Rect) -> bool {
        [
            rect.origin.x,
            rect.origin.y,
            rect.size.width,
            rect.size.height,
        ]
        .into_iter()
        .all(f64::is_finite)
            && rect.origin.x.abs() <= 1_000_000.0
            && rect.origin.y.abs() <= 1_000_000.0
            && (1.0..=MAX_PAGE_SIZE).contains(&rect.size.width)
            && (1.0..=MAX_PAGE_SIZE).contains(&rect.size.height)
    }

    pub(super) fn render(bytes: &[u8]) -> Result<GrayImage, AppError> {
        // A bounded CFData copy owns the input even if native PDF internals
        // retain their provider past a draw call. No callback borrows Rust data.
        unsafe {
            let data = Owned::new(
                CFDataCreate(std::ptr::null(), bytes.as_ptr(), bytes.len() as isize),
                release_cf_data,
            )?;
            let provider = Owned::new(
                CGDataProviderCreateWithCFData(data.as_ptr()),
                CGDataProviderRelease,
            )?;
            let document = Owned::new(
                CGPDFDocumentCreateWithProvider(provider.as_ptr()),
                CGPDFDocumentRelease,
            )?;
            if !CGPDFDocumentIsUnlocked(document.as_ptr()) {
                return Err(error(
                    "pdf_locked",
                    "PDF закрыт паролем. Выберите другой скан.",
                ));
            }
            if CGPDFDocumentGetNumberOfPages(document.as_ptr()) != 1 {
                return Err(error(
                    "pdf_pages",
                    "Нужен PDF с одной страницей — один бланк.",
                ));
            }
            // GetPage is borrowed from document; it must not be released here.
            let page = NonNull::new(CGPDFDocumentGetPage(document.as_ptr(), 1))
                .ok_or_else(|| error("pdf_decode", "Не удалось открыть страницу PDF."))?;
            let crop = CGPDFPageGetBoxRect(page.as_ptr(), CROP_BOX);
            let media = CGPDFPageGetBoxRect(page.as_ptr(), 0);
            if !checked_rect(crop) || !checked_rect(media) {
                return Err(error(
                    "pdf_bounds",
                    "Не удалось прочитать размер страницы PDF.",
                ));
            }
            // Match the effective box used by CGPDFPageGetDrawingTransform.
            let width = (crop.origin.x + crop.size.width).min(media.origin.x + media.size.width)
                - crop.origin.x.max(media.origin.x);
            let height = (crop.origin.y + crop.size.height).min(media.origin.y + media.size.height)
                - crop.origin.y.max(media.origin.y);
            let rotation = CGPDFPageGetRotationAngle(page.as_ptr()).rem_euclid(360);
            if width < 1.0 || height < 1.0 || rotation % 90 != 0 {
                return Err(error(
                    "pdf_bounds",
                    "Не удалось прочитать размер страницы PDF.",
                ));
            }
            let (width, height) = if rotation % 180 == 0 {
                (width, height)
            } else {
                (height, width)
            };
            let scale = MAX_EDGE / width.max(height);
            let width = (width * scale).round() as u32;
            let height = (height * scale).round() as u32;
            if width < 350 || height < 350 || width > 1800 || height > 1800 {
                return Err(error(
                    "pdf_bounds",
                    "Нужен скан всего бланка на одной странице.",
                ));
            }
            let stride = (width as usize).checked_mul(4);
            let size = stride.and_then(|row| row.checked_mul(height as usize));
            let (stride, size) = match (stride, size) {
                (Some(stride), Some(size)) if size <= 1800 * 1800 * 4 => (stride, size),
                _ => return Err(error("pdf_bounds", "Страница PDF слишком большая.")),
            };
            let mut pixels = vec![255_u8; size];
            let space = Owned::new(CGColorSpaceCreateDeviceRGB(), CGColorSpaceRelease)?;
            // kCGImageAlphaPremultipliedLast | kCGBitmapByteOrder32Big gives RGBA.
            let context = Owned::new(
                CGBitmapContextCreate(
                    pixels.as_mut_ptr().cast(),
                    width as usize,
                    height as usize,
                    8,
                    stride,
                    space.as_ptr(),
                    1 | (4 << 12),
                ),
                CGContextRelease,
            )?;
            let destination = Rect {
                origin: Point { x: 0.0, y: 0.0 },
                size: Size {
                    width: width as f64,
                    height: height as f64,
                },
            };
            CGContextSetRGBFillColor(context.as_ptr(), 1.0, 1.0, 1.0, 1.0);
            CGContextFillRect(context.as_ptr(), destination);
            // GetDrawingTransform scales down, never up. Scale the bitmap CTM
            // explicitly and ask it to fit the rotated crop in logical units.
            // A memory bitmap already has the row order expected by image; an
            // additional UIKit-style Y flip would mirror the paper's contents.
            CGContextScaleCTM(context.as_ptr(), scale, scale);
            let logical = Rect {
                origin: Point { x: 0.0, y: 0.0 },
                size: Size {
                    width: width as f64 / scale,
                    height: height as f64 / scale,
                },
            };
            CGContextConcatCTM(
                context.as_ptr(),
                CGPDFPageGetDrawingTransform(page.as_ptr(), CROP_BOX, logical, 0, true),
            );
            CGContextClipToRect(context.as_ptr(), crop);
            CGContextDrawPDFPage(context.as_ptr(), page.as_ptr());
            CGContextFlush(context.as_ptr());
            // End native access before moving the backing allocation.
            drop(context);
            let image = RgbaImage::from_raw(width, height, pixels)
                .ok_or_else(|| error("pdf_decode", "Не удалось подготовить скан PDF."))?;
            Ok(DynamicImage::ImageRgba8(image).to_luma8())
        }
    }
}
