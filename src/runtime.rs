use crate::contracts::Draft;
use axum::{http::StatusCode, response::IntoResponse, routing::get, Json, Router};
use serde_json::json;
use std::path::Path;

#[derive(Clone, Default)]
pub struct AppState;

impl AppState {
    pub fn memory() -> Self {
        Self
    }

    pub fn open(_directory: impl AsRef<Path>) -> anyhow::Result<Self> {
        Ok(Self)
    }

    pub fn publish_draft(&self, draft: Draft) -> Result<Draft, AppError> {
        Ok(draft)
    }
}

pub struct AppError {
    pub status: StatusCode,
    pub code: String,
    pub message: String,
}

impl IntoResponse for AppError {
    fn into_response(self) -> axum::response::Response {
        (
            self.status,
            Json(json!({"error": {"code": self.code, "message": self.message}})),
        )
            .into_response()
    }
}

pub fn routes() -> Router<AppState> {
    Router::new().route("/api/state", get(initial_state))
}

async fn initial_state() -> Json<serde_json::Value> {
    Json(json!({
        "revision": 0,
        "session": "Пи1",
        "teams": (1..=6).map(|team| json!({
            "team": team, "draft": null, "run": null
        })).collect::<Vec<_>>(),
        "unassigned": []
    }))
}
