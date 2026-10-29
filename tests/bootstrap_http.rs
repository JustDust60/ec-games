use axum::{
    body::{to_bytes, Body},
    http::{Request, StatusCode},
};
use ec_games::{router, AppState};
use serde_json::Value;
use tower::ServiceExt;

#[tokio::test]
async fn a_classroom_opens_with_six_distinct_team_runners() {
    let response = router(AppState::memory())
        .oneshot(
            Request::builder()
                .uri("/api/state")
                .body(Body::empty())
                .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(response.status(), StatusCode::OK);
    let body = to_bytes(response.into_body(), 1024 * 1024).await.unwrap();
    let state: Value = serde_json::from_slice(&body).unwrap();
    let teams: Vec<u64> = state["teams"]
        .as_array()
        .unwrap()
        .iter()
        .map(|team| team["team"].as_u64().unwrap())
        .collect();
    assert_eq!(teams, vec![1, 2, 3, 4, 5, 6]);
}
