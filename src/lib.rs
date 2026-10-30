mod bats_maps;
mod bats_v4;
pub mod contracts;
mod life;
pub mod runtime;
pub mod scanner;

use axum::Router;
pub use runtime::AppState;
use tower_http::services::{ServeDir, ServeFile};

pub fn router(state: AppState) -> Router {
    let mut routes = Router::new()
        .merge(runtime::routes())
        .merge(scanner::routes())
        .route_service("/capture", ServeFile::new("web/dist/index.html"))
        .route_service("/capture/", ServeFile::new("web/dist/index.html"));
    for path in [
        "/teacher",
        "/teacher/",
        "/wall",
        "/wall/",
        "/demo",
        "/demo/",
    ] {
        routes = routes.route_service(path, ServeFile::new("web/dist/index.html"));
    }
    for team in 1..=6 {
        for suffix in ["", "/"] {
            routes = routes.route_service(
                &format!("/team/{team}{suffix}"),
                ServeFile::new("web/dist/index.html"),
            );
        }
    }
    routes
        .fallback_service(ServeDir::new("web/dist"))
        .with_state(state)
}
