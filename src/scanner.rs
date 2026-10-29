//! Local photo import. Recognition always produces a draft, never a run.
#[path = "recognition.rs"]
mod recognition;
#[path = "scan_model.rs"]
mod scan_model;
pub use recognition::{recognize, Recognition, ScanOptions};

use crate::runtime::{AppError, AppState};
use axum::{
    extract::{DefaultBodyLimit, Multipart, State},
    http::StatusCode,
    routing::post,
    Json, Router,
};
use serde_json::{json, Value};
use tokio::sync::Semaphore;

const MAX_UPLOAD: usize = 15 * 1024 * 1024;
const MAX_MULTIPART_BODY: usize = MAX_UPLOAD + 64 * 1024;
static SCAN_WORKERS: Semaphore = Semaphore::const_new(2);

pub fn routes() -> Router<AppState> {
    Router::new()
        .route("/api/scans", post(upload))
        .layer(DefaultBodyLimit::max(MAX_MULTIPART_BODY))
}

pub(super) fn error(code: &str, message: &str) -> AppError {
    AppError {
        status: StatusCode::BAD_REQUEST,
        code: code.into(),
        message: message.into(),
    }
}

async fn upload(
    State(state): State<AppState>,
    mut multipart: Multipart,
) -> Result<Json<Value>, AppError> {
    let mut bytes = None;
    let mut options = ScanOptions::default();
    while let Some(field) = multipart.next_field().await.map_err(|_| {
        error(
            "invalid_upload",
            "Не удалось получить фото. Нужно не больше 15 МБ.",
        )
    })? {
        let name = field.name().unwrap_or("").to_owned();
        if name == "image" {
            if bytes.is_some() {
                return Err(error("multiple_images", "Отправьте одно фото."));
            }
            bytes = Some(
                field
                    .bytes()
                    .await
                    .map_err(|_| error("invalid_upload", "Не удалось получить фото."))?,
            );
        } else if ["session", "template", "rotation"].contains(&name.as_str()) {
            let value = field
                .text()
                .await
                .map_err(|_| error("invalid_upload", "Не удалось прочитать данные фото."))?;
            if value.len() > 100 {
                return Err(error("invalid_upload", "Проверьте данные фото."));
            }
            match name.as_str() {
                "session" => options.session = value,
                "template" if !value.is_empty() => options.template = Some(value),
                "rotation" if !value.is_empty() => {
                    options.rotation = Some(value.parse().map_err(|_| {
                        error(
                            "invalid_rotation",
                            "Выберите поворот листа: 0, 90, 180 или 270.",
                        )
                    })?)
                }
                _ => {}
            }
        }
    }
    if !["Пи1", "Пи2"].contains(&options.session.as_str()) {
        return Err(error("invalid_session", "Выберите группу Пи1 или Пи2."));
    }
    let bytes = bytes.ok_or_else(|| error("missing_image", "Выберите фото."))?;
    if bytes.is_empty() || bytes.len() > MAX_UPLOAD {
        return Err(error("invalid_upload", "Выберите фото не больше 15 МБ."));
    }
    let permit = SCAN_WORKERS.acquire().await.map_err(|_| {
        error(
            "scanner_busy",
            "Чтение фото остановлено. Попробуйте ещё раз.",
        )
    })?;
    let recognition = tokio::task::spawn_blocking(move || {
        let _permit = permit;
        recognize(&bytes, &options)
    })
    .await
    .map_err(|_| {
        error(
            "scan_failed",
            "Не удалось прочитать лист. Попробуйте другое фото.",
        )
    })??;
    let draft = state.publish_draft(recognition.draft)?;
    Ok(Json(json!({"draft":draft,"scan":recognition.stats})))
}
