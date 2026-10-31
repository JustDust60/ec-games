use super::{error, scan_model};
use crate::{
    contracts::{Draft, Game, LifeMode, Warning},
    runtime::AppError,
};
use image::{imageops, DynamicImage, GrayImage, ImageDecoder, ImageReader, Luma};
use serde::Serialize;
use serde_json::Value;
use std::{io::Cursor, sync::OnceLock, time::Instant};

const SCALE: f64 = 4.0;
const WIDTH: u32 = 840;
const HEIGHT: u32 = 1188;

#[derive(Clone, Debug, Default)]
pub struct ScanOptions {
    pub template: Option<String>,
    /// Clockwise correction applied before reading an unreadable QR.
    pub rotation: Option<u16>,
    /// Offline model/data CLI only; HTTP uploads never set an export path.
    pub export_crops: Option<std::path::PathBuf>,
}

#[derive(Serialize)]
pub struct ScanStats {
    pub elapsed_ms: f64,
    pub neural_ms: f64,
    pub model_available: bool,
    pub template: String,
    pub fields: usize,
    pub warning_count: usize,
    pub preprocessing: &'static str,
    pub decision_policy: &'static str,
    pub model_sha256: String,
}

#[derive(Serialize)]
pub struct Recognition {
    pub draft: Draft,
    pub stats: ScanStats,
}

#[derive(Clone)]
struct Field {
    name: String,
    value: Value,
    bbox: [f64; 4],
    coordinate: String,
}

fn geometry() -> &'static Value {
    static GEOMETRY: OnceLock<Value> = OnceLock::new();
    GEOMETRY.get_or_init(|| {
        serde_json::from_str(include_str!("../assets/form-geometry.json"))
            .expect("bundled geometry is valid")
    })
}

fn fields(template: &str) -> Vec<Field> {
    let mut result = Vec::new();
    let definitions = geometry()["templates"][template]["fields"]
        .as_object()
        .expect("known template");
    for (name, definition) in definitions {
        if definition["kind"] == "single_choice" {
            for choice in definition["choices"].as_array().unwrap() {
                result.push(Field {
                    name: name.clone(),
                    value: choice["value"].clone(),
                    bbox: std::array::from_fn(|i| choice["bbox_mm"][i].as_f64().unwrap()),
                    coordinate: name.clone(),
                });
            }
        } else {
            let x = definition["bbox_mm"][0].as_f64().unwrap();
            let y = definition["bbox_mm"][1].as_f64().unwrap();
            let step = definition["cell_mm"].as_f64().unwrap();
            for row in 0..8 {
                for column in 0..8 {
                    result.push(Field {
                        name: name.clone(),
                        value: serde_json::json!([column, row]),
                        bbox: [x + column as f64 * step, y + row as f64 * step, step, step],
                        coordinate: format!("{}{}", (b'A' + row as u8) as char, column + 1),
                    });
                }
            }
        }
    }
    result
}

fn decode(bytes: &[u8]) -> Result<GrayImage, AppError> {
    if bytes.starts_with(b"%PDF-") {
        return super::pdf_input::render(bytes);
    }
    if bytes.len() > 12
        && &bytes[4..8] == b"ftyp"
        && matches!(&bytes[8..12], b"heic" | b"heix" | b"mif1" | b"hevc")
    {
        #[cfg(target_os = "macos")]
        {
            let folder = tempfile::tempdir()
                .map_err(|_| error("image_decode", "Не удалось открыть фото."))?;
            let input = folder.path().join("photo.heic");
            let output = folder.path().join("photo.png");
            std::fs::write(&input, bytes)
                .map_err(|_| error("image_decode", "Не удалось открыть фото."))?;
            let status = std::process::Command::new("/usr/bin/sips")
                .args(["-Z", "1800", "-s", "format", "png"])
                .arg(&input)
                .arg("--out")
                .arg(&output)
                .output()
                .map_err(|_| error("image_decode", "Сохраните фото как JPEG или PNG."))?;
            if !status.status.success() {
                return Err(error("image_decode", "Сохраните фото как JPEG или PNG."));
            }
            return decode(
                &std::fs::read(output)
                    .map_err(|_| error("image_decode", "Не удалось открыть фото."))?,
            );
        }
        #[cfg(not(target_os = "macos"))]
        return Err(error("image_decode", "Сохраните фото как JPEG или PNG."));
    }
    let mut reader = ImageReader::new(Cursor::new(bytes))
        .with_guessed_format()
        .map_err(|_| error("image_decode", "Не удалось открыть фото. Выберите другое."))?;
    let mut limits = image::Limits::default();
    limits.max_image_width = Some(12000);
    limits.max_image_height = Some(12000);
    limits.max_alloc = Some(256 * 1024 * 1024);
    reader.limits(limits);
    let mut decoder = reader
        .into_decoder()
        .map_err(|_| error("image_decode", "Не удалось открыть фото. Выберите другое."))?;
    let orientation = decoder
        .orientation()
        .unwrap_or(image::metadata::Orientation::NoTransforms);
    let mut decoded = DynamicImage::from_decoder(decoder)
        .map_err(|_| error("image_decode", "Не удалось открыть фото. Выберите другое."))?;
    decoded.apply_orientation(orientation);
    if decoded.width() < 350 || decoded.height() < 350 {
        return Err(error(
            "image_too_small",
            "Лист слишком маленький на фото. Снимите его ближе.",
        ));
    }
    Ok(decoded.to_luma8())
}

#[derive(Clone, Copy, Debug)]
struct Point {
    x: f64,
    y: f64,
}

fn sample(image: &GrayImage, point: Point) -> f64 {
    if point.x < 0.0
        || point.y < 0.0
        || point.x >= (image.width() - 1) as f64
        || point.y >= (image.height() - 1) as f64
    {
        return 255.0;
    }
    let x = point.x.floor() as u32;
    let y = point.y.floor() as u32;
    let fx = point.x - x as f64;
    let fy = point.y - y as f64;
    let p = |x, y| image.get_pixel(x, y)[0] as f64;
    p(x, y) * (1.0 - fx) * (1.0 - fy)
        + p(x + 1, y) * fx * (1.0 - fy)
        + p(x, y + 1) * (1.0 - fx) * fy
        + p(x + 1, y + 1) * fx * fy
}

fn marker_centers(image: &GrayImage) -> Result<[Point; 4], AppError> {
    let width = image.width() as usize;
    let height = image.height() as usize;
    let mut visited = vec![false; width * height];
    let mut candidates = Vec::new();
    let pixels = image.as_raw();
    for start in 0..pixels.len() {
        if visited[start] || pixels[start] > 90 {
            continue;
        }
        let mut queue = vec![start];
        visited[start] = true;
        let (mut left, mut top, mut right, mut bottom) = (width, height, 0, 0);
        let mut offset = 0;
        while offset < queue.len() {
            let position = queue[offset];
            offset += 1;
            let x = position % width;
            let y = position / width;
            left = left.min(x);
            right = right.max(x);
            top = top.min(y);
            bottom = bottom.max(y);
            for next in [
                if x > 0 { Some(position - 1) } else { None },
                if x + 1 < width {
                    Some(position + 1)
                } else {
                    None
                },
                if y > 0 { Some(position - width) } else { None },
                if y + 1 < height {
                    Some(position + width)
                } else {
                    None
                },
            ]
            .into_iter()
            .flatten()
            {
                if !visited[next] && pixels[next] <= 90 {
                    visited[next] = true;
                    queue.push(next);
                }
            }
        }
        let bw = right - left + 1;
        let bh = bottom - top + 1;
        if bw < 7
            || bh < 7
            || bw > width / 7
            || bh > height / 7
            || !(0.55..1.8).contains(&(bw as f64 / bh as f64))
        {
            continue;
        }
        let fraction = queue.len() as f64 / (bw * bh) as f64;
        if !(0.30..0.83).contains(&fraction) {
            continue;
        }
        let center = Point {
            x: (left + right) as f64 / 2.0,
            y: (top + bottom) as f64 / 2.0,
        };
        let at = |dx: f64, dy: f64| {
            sample(
                image,
                Point {
                    x: center.x + dx * bw as f64,
                    y: center.y + dy * bh as f64,
                },
            )
        };
        // The printed target only specifies its outer size. Rasterization and
        // perspective make its narrower white annulus asymmetric by a pixel.
        // Search a small radial band instead of assuming one exact ring width.
        let white_ring = [(1.0, 0.0), (-1.0, 0.0), (0.0, 1.0), (0.0, -1.0)]
            .iter()
            .filter(|&&(dx, dy)| {
                [0.17, 0.21, 0.25, 0.29]
                    .iter()
                    .any(|&radius| at(dx * radius, dy * radius) > 140.0)
            })
            .count();
        if at(0.0, 0.0) < 120.0 && white_ring >= 3 {
            candidates.push(center);
        }
    }
    if candidates.len() < 4 {
        return Err(error(
            "registration_missing",
            "Не видны четыре угловые метки. Снимите весь лист ровнее.",
        ));
    }
    let extreme = |score: fn(&Point) -> f64, maximum: bool| -> Point {
        *candidates
            .iter()
            .min_by(|a, b| {
                let comparison = score(a).total_cmp(&score(b));
                if maximum {
                    comparison.reverse()
                } else {
                    comparison
                }
            })
            .unwrap()
    };
    let corners = [
        extreme(|p| p.x + p.y, false),
        extreme(|p| p.x - p.y, true),
        extreme(|p| p.x + p.y, true),
        extreme(|p| p.x - p.y, false),
    ];
    for i in 0..4 {
        let a = corners[i];
        let b = corners[(i + 1) % 4];
        if (a.x - b.x).hypot(a.y - b.y) < width.min(height) as f64 * 0.35 {
            return Err(error(
                "registration_invalid",
                "Не удалось выровнять лист. Снимите весь лист без сильного наклона.",
            ));
        }
    }
    Ok(corners)
}

fn transform(from: [Point; 4], to: [Point; 4]) -> Option<[f64; 8]> {
    let mut matrix = [[0.0; 9]; 8];
    for i in 0..4 {
        let (x, y, u, v) = (from[i].x, from[i].y, to[i].x, to[i].y);
        matrix[i * 2] = [x, y, 1.0, 0.0, 0.0, 0.0, -u * x, -u * y, u];
        matrix[i * 2 + 1] = [0.0, 0.0, 0.0, x, y, 1.0, -v * x, -v * y, v];
    }
    for column in 0..8 {
        let pivot = (column..8)
            .max_by(|&a, &b| matrix[a][column].abs().total_cmp(&matrix[b][column].abs()))?;
        if matrix[pivot][column].abs() < 1e-9 {
            return None;
        }
        matrix.swap(pivot, column);
        let divisor = matrix[column][column];
        for entry in column..9 {
            matrix[column][entry] /= divisor;
        }
        for row in 0..8 {
            if row != column {
                let factor = matrix[row][column];
                for entry in column..9 {
                    matrix[row][entry] -= factor * matrix[column][entry];
                }
            }
        }
    }
    Some(std::array::from_fn(|i| matrix[i][8]))
}

fn rectify(
    image: &GrayImage,
    corners: [Point; 4],
    top_right: usize,
) -> Result<GrayImage, AppError> {
    let targets = [
        Point { x: 40.0, y: 40.0 },
        Point { x: 800.0, y: 40.0 },
        Point {
            x: 800.0,
            y: 1148.0,
        },
        Point { x: 40.0, y: 1148.0 },
    ];
    let source = [
        corners[(top_right + 3) % 4],
        corners[top_right],
        corners[(top_right + 1) % 4],
        corners[(top_right + 2) % 4],
    ];
    let matrix = transform(targets, source)
        .ok_or_else(|| error("registration_invalid", "Не удалось выровнять лист."))?;
    Ok(GrayImage::from_fn(WIDTH, HEIGHT, |x, y| {
        let (x, y) = (x as f64, y as f64);
        let divisor = matrix[6] * x + matrix[7] * y + 1.0;
        Luma([sample(
            image,
            Point {
                x: (matrix[0] * x + matrix[1] * y + matrix[2]) / divisor,
                y: (matrix[3] * x + matrix[4] * y + matrix[5]) / divisor,
            },
        )
        .round()
        .clamp(0.0, 255.0) as u8])
    }))
}

fn qr_template(payload: &str) -> Result<String, AppError> {
    match payload {
        "DB2|L|A4P" => Ok("DB2-L".into()),
        "DB2|E|A4P" => Ok("DB2-E".into()),
        "DB2|E4|A4P|1" => Ok("DB2-E4".into()),
        _ => Err(error(
            "unknown_qr",
            "Этот QR-код не подходит. Нужен бланк DB-2.",
        )),
    }
}

fn qr_retry(image: &GrayImage, corners: [Point; 4]) -> Result<Option<(String, usize)>, AppError> {
    // Small perspective-distorted codes can fail detection in the full photo.
    // The targets locate the code independently: try its ROI in each of the
    // four possible page orientations, without guessing the form's type.
    for top_right in 0..4 {
        let targets = [
            Point { x: 40.0, y: 40.0 },
            Point { x: 800.0, y: 40.0 },
            Point {
                x: 800.0,
                y: 1148.0,
            },
            Point { x: 40.0, y: 1148.0 },
        ];
        let source = [
            corners[(top_right + 3) % 4],
            corners[top_right],
            corners[(top_right + 1) % 4],
            corners[(top_right + 2) % 4],
        ];
        let Some(matrix) = transform(targets, source) else {
            continue;
        };
        let crop = GrayImage::from_fn(396, 396, |x, y| {
            let x = 169.0 * SCALE + (x as f64 + 0.5) / 3.0;
            let y = 13.0 * SCALE + (y as f64 + 0.5) / 3.0;
            let divisor = matrix[6] * x + matrix[7] * y + 1.0;
            Luma([sample(
                image,
                Point {
                    x: (matrix[0] * x + matrix[1] * y + matrix[2]) / divisor,
                    y: (matrix[3] * x + matrix[4] * y + matrix[5]) / divisor,
                },
            )
            .round()
            .clamp(0.0, 255.0) as u8])
        });
        let mut histogram = [0u64; 256];
        for pixel in crop.pixels() {
            histogram[pixel[0] as usize] += 1;
        }
        let total = crop.width() as u64 * crop.height() as u64;
        let sum: f64 = histogram
            .iter()
            .enumerate()
            .map(|(i, &n)| i as f64 * n as f64)
            .sum();
        let (mut weight, mut partial, mut best, mut threshold) = (0u64, 0.0, -1.0, 128u8);
        for (level, &count) in histogram.iter().enumerate() {
            weight += count;
            partial += level as f64 * count as f64;
            if weight == 0 || weight == total {
                continue;
            }
            let distance = partial / weight as f64 - (sum - partial) / (total - weight) as f64;
            let variance = weight as f64 * (total - weight) as f64 * distance * distance;
            if variance > best {
                best = variance;
                threshold = level as u8;
            }
        }
        // DB-2 prints a version-one QR with four quiet modules inside its
        // documented 25 mm box. Read actual module bits from the registered
        // page when finder detection is defeated by blur. Decode still checks
        // QR error correction and the payload; this never guesses a template.
        let modules = rqrr::SimpleGrid::from_func(21, |column, row| {
            let point = Point {
                x: 48.0 + (4.0 + column as f64 + 0.5) * 300.0 / 29.0,
                y: 48.0 + (4.0 + row as f64 + 0.5) * 300.0 / 29.0,
            };
            sample(&crop, point) <= threshold as f64
        });
        if let Ok((_, payload)) = rqrr::Grid::new(modules).decode() {
            return Ok(Some((qr_template(&payload)?, top_right)));
        }
        for variant in 0..2 {
            let test = if variant == 0 {
                crop.clone()
            } else {
                GrayImage::from_fn(396, 396, |x, y| {
                    Luma([if crop.get_pixel(x, y)[0] > threshold {
                        255
                    } else {
                        0
                    }])
                })
            };
            let mut prepared = rqrr::PreparedImage::prepare(test);
            for grid in prepared.detect_grids() {
                if let Ok((_, payload)) = grid.decode() {
                    return Ok(Some((qr_template(&payload)?, top_right)));
                }
            }
        }
    }
    Ok(None)
}

fn model_crop(image: &GrayImage, bbox: [f64; 4]) -> Vec<f32> {
    let [x, y, width, height] = bbox;
    let padding = 0.15;
    let (left, top, w, h) = (
        (x - width * padding) * SCALE,
        (y - height * padding) * SCALE,
        width * (1.0 + 2.0 * padding) * SCALE,
        height * (1.0 + 2.0 * padding) * SCALE,
    );
    (0..64 * 64)
        .map(|i| {
            let column = i % 64;
            let row = i / 64;
            let pixel = sample(
                image,
                Point {
                    x: left + (column as f64 + 0.5) * w / 64.0 - 0.5,
                    y: top + (row as f64 + 0.5) * h / 64.0 - 0.5,
                },
            );
            (pixel as f32 / 255.0 - 0.5) / 0.5
        })
        .collect()
}

// Measure ink against nearby paper, rather than treating a shaded rectangle as
// ink. Bright local corner patches estimate smooth illumination independently
// of the cell interior. A neighboring fill may darken a corner; discard those
// contaminated estimates before interpolating the paper surface.
fn ink(image: &GrayImage, bbox: [f64; 4]) -> (f64, f64, bool) {
    let [x, y, width, height] = bbox.map(|v| v * SCALE);
    let mut anchors = [0.0; 4];
    for (index, (dx, dy)) in [(-0.12, -0.12), (0.97, -0.12), (-0.12, 0.97), (0.97, 0.97)]
        .into_iter()
        .enumerate()
    {
        let mut patch = Vec::new();
        for row in 0..10 {
            for column in 0..10 {
                patch.push(sample(
                    image,
                    Point {
                        x: x + width * (dx + column as f64 * 0.015),
                        y: y + height * (dy + row as f64 * 0.015),
                    },
                ));
            }
        }
        patch.sort_by(f64::total_cmp);
        anchors[index] = patch[85];
    }
    let mut surrounding = Vec::with_capacity(24 * 24);
    for row in 0..24 {
        for column in 0..24 {
            surrounding.push(sample(
                image,
                Point {
                    x: x + width * (-1.5 + (column as f64 + 0.5) / 6.0),
                    y: y + height * (-1.5 + (row as f64 + 0.5) / 6.0),
                },
            ));
        }
    }
    surrounding.sort_by(f64::total_cmp);
    let broad_paper = surrounding[surrounding.len() * 9 / 10];
    // A solid 3x3 cluster can contaminate all four nearby corners. The paper
    // outside that cluster supplies a fallback; it is not a global whitepoint.
    for anchor in &mut anchors {
        if *anchor < broad_paper * 0.60 {
            *anchor = broad_paper;
        }
    }
    let brightest = anchors.iter().copied().fold(0.0, f64::max);
    for anchor in &mut anchors {
        if *anchor < brightest * 0.72 {
            *anchor = brightest;
        }
    }
    let mut strong = 0;
    let mut weak = 0;
    let mut total = 0;
    let (mut min_x, mut min_y, mut max_x, mut max_y) = (32usize, 32usize, 0usize, 0usize);
    for row in 0..32 {
        for column in 0..32 {
            let u = 0.20 + (column as f64 + 0.5) * 0.60 / 32.0;
            let v = 0.20 + (row as f64 + 0.5) * 0.60 / 32.0;
            let paper = anchors[0] * (1.0 - u) * (1.0 - v)
                + anchors[1] * u * (1.0 - v)
                + anchors[2] * (1.0 - u) * v
                + anchors[3] * u * v;
            let pixel = sample(
                image,
                Point {
                    x: x + width * u,
                    y: y + height * v,
                },
            );
            let contrast = (paper - pixel) / paper.max(40.0);
            strong += usize::from(contrast > 0.45);
            weak += usize::from(contrast > 0.14);
            if contrast > 0.14 {
                min_x = min_x.min(column);
                max_x = max_x.max(column);
                min_y = min_y.min(row);
                max_y = max_y.max(row);
            }
            total += 1;
        }
    }
    let broad_shape = weak > 0 && max_x + 1 - min_x >= 12 && max_y + 1 - min_y >= 12;
    (
        strong as f64 / total as f64,
        weak as f64 / total as f64,
        broad_shape,
    )
}

fn export_crops(
    directory: &std::path::Path,
    template: &str,
    page: &GrayImage,
    definitions: &[Field],
    crops: &[Vec<f32>],
    predictions: Option<&Vec<f32>>,
) -> Result<(), AppError> {
    let save = || -> anyhow::Result<()> {
        std::fs::create_dir_all(directory)?;
        page.save(directory.join("registered.png"))?;
        let mut entries = Vec::new();
        for (i, field) in definitions
            .iter()
            .enumerate()
            .filter(|(_, f)| f.name != "attempt")
        {
            let name = format!("field-{i:02}");
            let image_name = format!("{name}.png");
            let tensor_name = format!("{name}.f32");
            let data: Vec<u8> = crops[i]
                .iter()
                .map(|v| ((v + 1.0) * 127.5).round().clamp(0.0, 255.0) as u8)
                .collect();
            GrayImage::from_raw(64, 64, data)
                .unwrap()
                .save(directory.join(&image_name))?;
            let exact: Vec<u8> = crops[i].iter().flat_map(|v| v.to_le_bytes()).collect();
            std::fs::write(directory.join(&tensor_name), exact)?;
            let (strong, weak, broad_shape) = ink(page, field.bbox);
            entries.push(
                serde_json::json!({"field":field.name, "coordinate":field.coordinate,
                "value":field.value,"bbox_mm":field.bbox,"image":image_name,"tensor":tensor_name,
                "strong":strong,"weak":weak,"broad_shape":broad_shape,"probability":predictions.and_then(|p|p.get(i))}),
            );
        }
        let manifest = serde_json::json!({"version":3,"template":template,
            "preprocessing":"registered-gray64-v1", "model_sha256":scan_model::expected_sha256(),
            "decision_policy":"local-paper-and-smallomr-v3", "tensor_format":"little-endian float32[1,64,64] normalized [-1,1]",
            "registration":"four-target homography; canonical 840x1188; production orientation and bilinear sampling",
            "fields":entries});
        std::fs::write(
            directory.join("crops.json"),
            serde_json::to_vec_pretty(&manifest)?,
        )?;
        Ok(())
    };
    save().map_err(|e| {
        eprintln!("Native crop export failed: {e}");
        error("crop_export", "Не удалось подготовить данные фото.")
    })
}

fn border_quality(image: &GrayImage, definitions: &[Field]) -> f64 {
    let mut dark = 0;
    let mut total = 0;
    for field in definitions
        .iter()
        .filter(|f| f.name == "team" || f.name == "attempt")
    {
        let [x, y, width, height] = field.bbox;
        for step in 2..18 {
            let t = step as f64 / 20.0;
            for point in [
                Point {
                    x: (x + t * width) * SCALE,
                    y: y * SCALE,
                },
                Point {
                    x: (x + t * width) * SCALE,
                    y: (y + height) * SCALE,
                },
                Point {
                    x: x * SCALE,
                    y: (y + t * height) * SCALE,
                },
                Point {
                    x: (x + width) * SCALE,
                    y: (y + t * height) * SCALE,
                },
            ] {
                let mut minimum: f64 = 255.0;
                for dy in -2..=2 {
                    for dx in -2..=2 {
                        minimum = minimum.min(sample(
                            image,
                            Point {
                                x: point.x + dx as f64,
                                y: point.y + dy as f64,
                            },
                        ));
                    }
                }
                dark += usize::from(minimum < 160.0);
                total += 1;
            }
        }
    }
    dark as f64 / total.max(1) as f64
}

pub fn recognize(bytes: &[u8], options: &ScanOptions) -> Result<Recognition, AppError> {
    let started = Instant::now();
    if options
        .rotation
        .is_some_and(|rotation| ![0, 90, 180, 270].contains(&rotation))
    {
        return Err(error(
            "invalid_rotation",
            "Выберите поворот листа: 0, 90, 180 или 270.",
        ));
    }
    if options
        .template
        .as_ref()
        .is_some_and(|template| !["DB2-L", "DB2-E", "DB2-E4"].contains(&template.as_str()))
    {
        return Err(error(
            "unknown_template",
            "Этот тип бланка не поддерживается.",
        ));
    }
    let decoded = decode(bytes)?;
    let mut image = if decoded.width().max(decoded.height()) > 1800 {
        DynamicImage::ImageLuma8(decoded)
            .resize(1800, 1800, imageops::FilterType::Triangle)
            .to_luma8()
    } else {
        decoded
    };
    image = match options.rotation.unwrap_or(0) {
        90 => imageops::rotate90(&image),
        180 => imageops::rotate180(&image),
        270 => imageops::rotate270(&image),
        _ => image,
    };
    let corners = marker_centers(&image)?;
    let mut prepared = rqrr::PreparedImage::prepare(image.clone());
    let mut identified = None;
    for grid in prepared.detect_grids() {
        if let Ok((_, payload)) = grid.decode() {
            let template = qr_template(&payload)?;
            if identified.is_some() {
                return Err(error(
                    "multiple_qr",
                    "На фото несколько бланков. Снимите один лист.",
                ));
            }
            let center = Point {
                x: grid.bounds.iter().map(|p| p.x as f64).sum::<f64>() / 4.0,
                y: grid.bounds.iter().map(|p| p.y as f64).sum::<f64>() / 4.0,
            };
            let nearest = (0..4)
                .min_by(|&a, &b| {
                    let distance = |i: usize| {
                        (corners[i].x - center.x).powi(2) + (corners[i].y - center.y).powi(2)
                    };
                    distance(a).total_cmp(&distance(b))
                })
                .unwrap();
            identified = Some((template, nearest));
        }
    }
    if identified.is_none() {
        identified = qr_retry(&image, corners)?;
    }
    let mut warnings = Vec::new();
    let (template, top_right) = if let Some((template, corner)) = identified {
        if options
            .template
            .as_ref()
            .is_some_and(|requested| requested != &template)
        {
            return Err(error(
                "template_mismatch",
                "Тип листа и QR-код не совпадают.",
            ));
        }
        (template, corner)
    } else {
        let template = options.template.clone().ok_or_else(|| {
            error(
                "qr_unreadable",
                "QR-код не читается. Выберите тип листа и его поворот.",
            )
        })?;
        if options.rotation.is_none() {
            return Err(error(
                "orientation_required",
                "Укажите поворот листа: 0, 90, 180 или 270.",
            ));
        }
        warnings.push(Warning {
            code: "manual_template".into(),
            message: "QR-код не прочитан. Проверьте тип листа и клетки.".into(),
            field: None,
        });
        (template, 1)
    };
    let page = rectify(&image, corners, top_right)?;
    let definitions = fields(&template);
    if border_quality(&page, &definitions) < 0.45 {
        return Err(error(
            "registration_invalid",
            "Поля листа не совпали. Проверьте поворот или сделайте новое фото.",
        ));
    }
    let crops: Vec<Vec<f32>> = definitions
        .iter()
        .map(|f| model_crop(&page, f.bbox))
        .collect();
    let neural_started = Instant::now();
    let predictions = scan_model::classify(&crops);
    let neural_ms = neural_started.elapsed().as_secs_f64() * 1000.0;
    if let Err(diagnostic) = &predictions {
        eprintln!("DB-2 selected recognizer unavailable: {diagnostic}");
        return Err(error(
            "recognizer_unavailable",
            "Чтение фото недоступно. Введите данные вручную.",
        ));
    }
    if let Some(directory) = &options.export_crops {
        export_crops(
            directory,
            &template,
            &page,
            &definitions,
            &crops,
            predictions.as_ref().ok(),
        )?;
    }
    let mut uncertain_count = 0;
    let mut unresolved = std::collections::BTreeSet::new();
    let mut selected: std::collections::BTreeMap<String, Vec<Value>> =
        std::collections::BTreeMap::new();
    for (index, field) in definitions.iter().enumerate() {
        if field.name == "attempt" {
            continue;
        }
        let (strong, weak, broad_shape) = ink(&page, field.bbox);
        let optical_mark = strong >= 0.08 && broad_shape;
        let neural = predictions.as_ref().unwrap()[index];
        // Dark ink, a two-dimensional mark and the adapted classifier must
        // agree. A raw neural score can never turn shaded paper into a mark.
        let marked = optical_mark && neural >= 0.5;
        let uncertain = !marked && (strong > 0.015 || weak > 0.035 && broad_shape);
        if uncertain {
            uncertain_count += 1;
            unresolved.insert(field.coordinate.clone());
            warnings.push(Warning {
                code: "uncertain_mark".into(),
                message: if field.name == "cells" {
                    format!("Проверьте клетку {}.", field.coordinate)
                } else {
                    format!(
                        "Проверьте поле: {}.",
                        match field.name.as_str() {
                            "team" => "команда",
                            "mutation" => "изменения",
                            "selection" => "родители",
                            "echo" => "эхо",
                            "pace" => "темп",
                            _ => "поле",
                        }
                    )
                },
                field: Some(field.coordinate.clone()),
            });
        }
        if marked && !uncertain {
            selected
                .entry(field.name.clone())
                .or_default()
                .push(field.value.clone());
        }
    }
    let active_count = definitions.iter().filter(|f| f.name != "attempt").count();
    if uncertain_count >= 12 || (uncertain_count >= 5 && uncertain_count * 2 > active_count) {
        return Err(error(
            "photo_quality",
            "Отметки плохо видны. Снимите лист при ровном свете без бликов.",
        ));
    }
    let mut choice = |name: &str, label: &str| -> Option<u8> {
        let values = selected.get(name).map(Vec::as_slice).unwrap_or(&[]);
        if values.len() == 1 && !unresolved.contains(name) {
            return values[0].as_u64().map(|v| v as u8);
        }
        unresolved.insert(name.into());
        warnings.push(Warning {
            code: "invalid_choice".into(),
            message: format!("Выберите один вариант: {label}."),
            field: Some(name.into()),
        });
        None
    };
    let team = choice("team", "команда");
    let game = if template == "DB2-L" {
        Game::Life
    } else {
        Game::Bats
    };
    let mutation = if game == Game::Bats {
        choice("mutation", "изменения")
    } else {
        None
    };
    let selection = if game == Game::Bats {
        choice("selection", "родители")
    } else {
        None
    };
    let echo = (template == "DB2-E4")
        .then(|| choice("echo", "эхо"))
        .flatten();
    let pace = (template == "DB2-E4")
        .then(|| choice("pace", "темп"))
        .flatten();
    let cells: Vec<[i32; 2]> = selected
        .get("cells")
        .map(|values| {
            values
                .iter()
                .map(|v| [v[0].as_i64().unwrap() as i32, v[1].as_i64().unwrap() as i32])
                .collect()
        })
        .unwrap_or_default();
    if game == Game::Life && cells.is_empty() {
        warnings.push(Warning {
            code: "invalid_cells".into(),
            message: "Нужна хотя бы одна живая клетка.".into(),
            field: Some("cells".into()),
        });
    }
    if game == Game::Bats && template != "DB2-E4" {
        unresolved.extend(["echo".to_owned(), "pace".to_owned()]);
        warnings.push(Warning {
            code: "missing_echo".into(),
            message: "На этом бланке нет эха. Выберите его на экране.".into(),
            field: Some("echo".into()),
        });
        warnings.push(Warning {
            code: "missing_pace".into(),
            message: "На этом бланке нет темпа. Выберите его на экране.".into(),
            field: Some("pace".into()),
        });
    }
    let warning_count = warnings.len();
    let draft = Draft {
        id: String::new(),
        team,
        game,
        life_mode: LifeMode::Finite,
        cells,
        mutation,
        selection,
        echo,
        pace,
        warnings,
        unresolved_fields: unresolved.into_iter().collect(),
        source: "scan".into(),
    };
    Ok(Recognition {
        draft,
        stats: ScanStats {
            elapsed_ms: started.elapsed().as_secs_f64() * 1000.0,
            neural_ms,
            model_available: predictions.is_ok(),
            template,
            fields: definitions.len(),
            warning_count,
            preprocessing: "registered-gray64-v1",
            decision_policy: "local-paper-and-smallomr-v3",
            model_sha256: scan_model::expected_sha256(),
        },
    })
}
