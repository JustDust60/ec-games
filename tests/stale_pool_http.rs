//! Package-integrity regression: explicitly run with a missing/stale starter pool
//! in a temporary source copy. The normal qualified package intentionally skips it.
use axum::{
    body::{to_bytes, Body},
    http::{Request, StatusCode},
};
use ec_games::{router, AppState};
use serde_json::{json, Value};
use tower::ServiceExt;

#[tokio::test]
#[ignore = "run against a temporary package with a stale starter-pool fingerprint"]
async fn stale_starter_evidence_cannot_start_an_uncertified_classroom_run() {
    let app = router(AppState::memory());
    let send = |path: &str, body: Value| {
        app.clone().oneshot(
            Request::builder()
                .method("POST")
                .uri(path)
                .header("content-type", "application/json")
                .body(Body::from(body.to_string()))
                .unwrap(),
        )
    };
    let response = send("/api/preview", json!({"input":"1 E 2 2 2 2"}))
        .await
        .unwrap();
    assert_eq!(response.status(), StatusCode::OK);
    let draft: Value =
        serde_json::from_slice(&to_bytes(response.into_body(), 1024 * 1024).await.unwrap())
            .unwrap();
    let response = send(
        "/api/run",
        json!({"draft_id":draft["draft"]["id"],"submission":draft["draft"]}),
    )
    .await
    .unwrap();
    assert_eq!(
        response.status(),
        StatusCode::CONFLICT,
        "invalid evidence must not enable classroom Start"
    );
    let error: Value =
        serde_json::from_slice(&to_bytes(response.into_body(), 1024 * 1024).await.unwrap())
            .unwrap();
    assert_eq!(error["error"]["code"], "maps_not_ready");
    let response = app
        .clone()
        .oneshot(
            Request::builder()
                .uri("/api/state")
                .body(Body::empty())
                .unwrap(),
        )
        .await
        .unwrap();
    let state: Value =
        serde_json::from_slice(&to_bytes(response.into_body(), 1024 * 1024).await.unwrap())
            .unwrap();
    assert_eq!(state["teams"][0]["draft"]["id"], draft["draft"]["id"]);
    assert!(state["teams"][0]["run"].is_null());
}
