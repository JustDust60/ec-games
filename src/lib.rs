mod bats;
pub mod contracts;
mod life;
pub mod runtime;
pub mod scanner;

use axum::Router;
pub use runtime::AppState;
use tower_http::services::{ServeDir, ServeFile};

pub fn router(state: AppState) -> Router {
    Router::new()
        .merge(runtime::routes())
        .merge(scanner::routes())
        .fallback_service(
            ServeDir::new("web/dist").not_found_service(ServeFile::new("web/dist/index.html")),
        )
        .with_state(state)
}
