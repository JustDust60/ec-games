use axum::{
    body::{to_bytes, Body},
    http::{Request, StatusCode},
};
use ec_games::{router, AppState};
use serde_json::{json, Value};
use tower::ServiceExt;

#[tokio::test]
async fn a_capacity_experiment_uses_the_requested_flight_and_evolution_limits_without_changing_teams(
) {
    let app = router(AppState::memory());
    let response = app
        .clone()
        .oneshot(
            Request::builder()
                .method("POST")
                .uri("/api/bats/experiment")
                .header("content-type", "application/json")
                .body(Body::from(
                    json!({"controller":"rules","family":"corridors","seed":100,
            "recipe":{"mutation":1,"selection":1,"echo":1,"pace":1},
            "search":{"generations":64,"horizon":192},"generation":1})
                    .to_string(),
                ))
                .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(response.status(), StatusCode::OK);
    let bytes = to_bytes(response.into_body(), 64 * 1024 * 1024)
        .await
        .unwrap();
    let body: Value = serde_json::from_slice(&bytes).unwrap();
    assert_eq!(body["result"]["budgets"]["generations"], 64);
    assert_eq!(body["result"]["budgets"]["horizon"], 192);
    assert_eq!(body["result"]["progress"].as_array().unwrap().len(), 64 * 3);
    assert_eq!(body["replay"]["horizon"], 192);
    assert!(body["replay"]["individuals"]
        .as_array()
        .unwrap()
        .iter()
        .any(|bat| bat["points"].as_array().unwrap().len() > 97));
    let state = app
        .oneshot(
            Request::builder()
                .uri("/api/state")
                .body(Body::empty())
                .unwrap(),
        )
        .await
        .unwrap();
    let bytes = to_bytes(state.into_body(), 16 * 1024 * 1024).await.unwrap();
    let state: Value = serde_json::from_slice(&bytes).unwrap();
    assert!(state["teams"]
        .as_array()
        .unwrap()
        .iter()
        .all(|team| team["run"].is_null() && team["draft"].is_null()));
}
