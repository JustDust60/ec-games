use axum::{
    body::{to_bytes, Body},
    http::{Request, StatusCode},
    Router,
};
use ec_games::{router, AppState};
use serde_json::{json, Value};
use tower::ServiceExt;
async fn call(app: &Router, method: &str, path: &str, body: Value) -> (StatusCode, Value) {
    let response = app
        .clone()
        .oneshot(
            Request::builder()
                .method(method)
                .uri(path)
                .header("content-type", "application/json")
                .body(if body.is_null() {
                    Body::empty()
                } else {
                    Body::from(body.to_string())
                })
                .unwrap(),
        )
        .await
        .unwrap();
    let status = response.status();
    let bytes = to_bytes(response.into_body(), 32 * 1024 * 1024)
        .await
        .unwrap();
    (
        status,
        serde_json::from_slice(&bytes).unwrap_or(Value::Null),
    )
}
#[tokio::test]
async fn deliberate_identical_runs_are_unlimited_and_have_no_attempt_or_group() {
    let app = router(AppState::memory());
    for _ in 0..5 {
        let (status, draft) = call(&app, "POST", "/api/preview", json!({"input":"3 L P6"})).await;
        assert_eq!(status, StatusCode::OK, "{draft}");
        assert!(draft["draft"].get("attempt").is_none());
        assert!(draft["draft"].get("session").is_none());
        let (status, started) = call(
            &app,
            "POST",
            "/api/run",
            json!({"draft_id":draft["draft"]["id"],"submission":draft["draft"]}),
        )
        .await;
        assert_eq!(status, StatusCode::ACCEPTED, "{started}");
        for _ in 0..100 {
            let (_, run) = call(
                &app,
                "GET",
                &format!("/api/runs/{}", started["run_id"].as_str().unwrap()),
                Value::Null,
            )
            .await;
            if run["status"] == "complete" {
                break;
            }
            tokio::time::sleep(std::time::Duration::from_millis(10)).await;
        }
    }
}
#[tokio::test]
async fn teacher_display_and_playback_actions_are_shared_without_finishing_calculation_early() {
    let app = router(AppState::memory());
    let (status, _) = call(
        &app,
        "POST",
        "/api/display",
        json!({"view":"demo","demo":{"kind":"life","preset":"P6","motion":true,"loop":true}}),
    )
    .await;
    assert_eq!(status, StatusCode::OK);
    let (_, state) = call(&app, "GET", "/api/state", Value::Null).await;
    assert_eq!(state["display"]["demo"]["motion"], true);
    assert_eq!(state["display"]["view"], "demo");
    let (_, draft) = call(&app, "POST", "/api/preview", json!({"input":"1 L P3"})).await;
    let (_, start) = call(
        &app,
        "POST",
        "/api/run",
        json!({"draft_id":draft["draft"]["id"],"submission":draft["draft"]}),
    )
    .await;
    let path = format!("/api/runs/{}", start["run_id"].as_str().unwrap());
    for _ in 0..100 {
        let (_, run) = call(&app, "GET", &path, Value::Null).await;
        if run["status"] == "complete" {
            assert_eq!(run["playback"]["finished"], false);
            break;
        }
        tokio::time::sleep(std::time::Duration::from_millis(10)).await;
    }
    let (status, paused) = call(
        &app,
        "POST",
        &format!("{path}/control"),
        json!({"action":"pause"}),
    )
    .await;
    assert_eq!(status, StatusCode::OK);
    assert_eq!(paused["run"]["playback"]["paused"], true);
    let (_, finished) = call(
        &app,
        "POST",
        &format!("{path}/control"),
        json!({"action":"finish"}),
    )
    .await;
    assert_eq!(finished["run"]["playback"]["finished"], true);
}
#[tokio::test]
async fn endless_life_grows_beyond_forty_and_shared_pause_reset_stop_keep_bounded_frames() {
    let app = router(AppState::memory());
    let submission = json!({"team":1,"game":"life","life_mode":"endless","cells":[[3,2],[4,3],[2,4],[3,4],[4,4]]});
    let (status, draft) = call(
        &app,
        "POST",
        "/api/preview",
        json!({ "submission": submission }),
    )
    .await;
    assert_eq!(status, StatusCode::OK);
    let (_, start) = call(
        &app,
        "POST",
        "/api/run",
        json!({"draft_id":draft["draft"]["id"],"submission":submission}),
    )
    .await;
    let path = format!("/api/runs/{}", start["run_id"].as_str().unwrap());
    tokio::time::sleep(std::time::Duration::from_millis(30)).await;
    let (status, _) = call(
        &app,
        "POST",
        &format!("{path}/control"),
        json!({"action":"speed","speed":8}),
    )
    .await;
    assert_eq!(status, StatusCode::OK);
    let mut observed = Value::Null;
    for _ in 0..100 {
        let (_, run) = call(&app, "GET", &path, Value::Null).await;
        if run["result"]["generation"].as_u64().unwrap_or(0) > 80 {
            observed = run;
            break;
        }
        tokio::time::sleep(std::time::Duration::from_millis(20)).await;
    }
    assert!(
        observed["result"]["generation"].as_u64().unwrap_or(0) > 80,
        "{observed}"
    );
    assert!(observed["result"]["frames"].as_array().unwrap().len() <= 8);
    assert_eq!(observed["result"]["population"], 5);
    let (_, paused) = call(
        &app,
        "POST",
        &format!("{path}/control"),
        json!({"action":"pause"}),
    )
    .await;
    let generation = paused["run"]["result"]["generation"].clone();
    tokio::time::sleep(std::time::Duration::from_millis(80)).await;
    let (_, still) = call(&app, "GET", &path, Value::Null).await;
    assert_eq!(still["result"]["generation"], generation);
    let (_, reset) = call(
        &app,
        "POST",
        &format!("{path}/control"),
        json!({"action":"reset"}),
    )
    .await;
    assert_eq!(reset["run"]["result"]["generation"], 0);
    let (_, stopped) = call(
        &app,
        "POST",
        &format!("{path}/control"),
        json!({"action":"stop"}),
    )
    .await;
    assert_eq!(stopped["run"]["status"], "complete");
}
#[tokio::test]
async fn shared_maze_and_start_changes_leave_existing_replays_immutable() {
    let app = router(AppState::memory());
    let (_, state) = call(&app, "GET", "/api/state", Value::Null).await;
    assert!(
        state["settings"]["course"]["walls"]
            .as_array()
            .is_some_and(|walls| walls.len() >= 2),
        "{state}"
    );
    let (_, draft) = call(&app, "POST", "/api/preview", json!({"input":"1 E 2 2 2 2"})).await;
    let (_, start) = call(
        &app,
        "POST",
        "/api/run",
        json!({"draft_id":draft["draft"]["id"],"submission":draft["draft"]}),
    )
    .await;
    let id = start["run_id"].as_str().unwrap();
    let mut original = Value::Null;
    for _ in 0..1000 {
        let (_, run) = call(&app, "GET", &format!("/api/runs/{id}"), Value::Null).await;
        if run["status"] == "complete" {
            original = run;
            break;
        }
        tokio::time::sleep(std::time::Duration::from_millis(5)).await;
    }
    let (status, shuffled) = call(&app, "POST", "/api/settings/shuffle", json!({})).await;
    assert_eq!(status, StatusCode::OK);
    assert_ne!(shuffled["settings"]["seeds"], state["settings"]["seeds"]);
    let (status, maze) = call(&app, "POST", "/api/settings/maze", json!({})).await;
    assert_eq!(status, StatusCode::OK);
    assert_ne!(maze["settings"]["course"], state["settings"]["course"]);
    let (status, replay) = call(
        &app,
        "GET",
        &format!(
            "/api/runs/{id}/replay?repeat=0&generation={}",
            original["result"]["budgets"]["generations"]
                .as_u64()
                .unwrap()
        ),
        Value::Null,
    )
    .await;
    assert_eq!(status, StatusCode::OK);
    assert_eq!(replay["course"], original["result"]["course"]);
    assert_eq!(replay["repeat"], 0);
    assert_eq!(
        original["result"]["seeds"][0],
        original["result"]["repeats"][0]["seed"]
    );
}
#[tokio::test]
async fn advanced_patterns_are_explicit_and_keep_their_published_behavior() {
    let app = router(AppState::memory());
    let (_, presets) = call(&app, "GET", "/api/presets", Value::Null).await;
    assert_eq!(presets["presets"].as_array().unwrap().len(), 13);
    let (_, pulsar) = call(&app, "GET", "/api/demos/life/P9", Value::Null).await;
    assert_eq!(pulsar["frames"][0]["cells"].as_array().unwrap().len(), 48);
    assert_eq!(pulsar["frames"][0]["cells"], pulsar["frames"][3]["cells"]);
    let (_, gun) = call(&app, "GET", "/api/demos/life/P13", Value::Null).await;
    assert_eq!(gun["frames"][0]["cells"].as_array().unwrap().len(), 36);
    assert_eq!(gun["frames"][60]["cells"].as_array().unwrap().len(), 46);
    let (_, diehard) = call(&app, "GET", "/api/demos/life/P12", Value::Null).await;
    assert_eq!(diehard["frames"][130]["cells"], json!([]));
    let seed = gun["frames"][0]["cells"].clone();
    let (status, _) = call(
        &app,
        "POST",
        "/api/preview",
        json!({"submission":{"team":1,"game":"life","cells":seed}}),
    )
    .await;
    assert_eq!(status, StatusCode::BAD_REQUEST);
    let (status, _) = call(
        &app,
        "POST",
        "/api/preview",
        json!({"submission":{"team":1,"game":"life","life_mode":"endless","cells":seed}}),
    )
    .await;
    assert_eq!(status, StatusCode::OK);
}
#[tokio::test]
async fn changing_team_mazes_keeps_a_genuine_simple_demo_and_team_runs_separate() {
    let app = router(AppState::memory());
    for seed in 0..9 {
        let (_, start) = call(&app, "POST", "/api/demos/bats", json!({})).await;
        let id = start["run_id"].as_str().unwrap();
        let mut result = Value::Null;
        for _ in 0..1000 {
            let (_, run) = call(&app, "GET", &format!("/api/runs/{id}"), Value::Null).await;
            if run["status"] == "complete" {
                result = run["result"].clone();
                break;
            }
            tokio::time::sleep(std::time::Duration::from_millis(5)).await;
        }
        assert!(
            result["median_arrivals"].as_u64().unwrap_or(0) > 0,
            "generated maze {seed}: {result}"
        );
        let (_, state) = call(&app, "GET", "/api/state", Value::Null).await;
        assert_eq!(result["course"]["walls"], json!([[44, 0, 8, 54]]));
        assert_eq!(result["course"]["hunger"]["enabled"], true);
        assert!(!result["course"]["food"].as_array().unwrap().is_empty());
        assert!(!result["course"]["runes"].as_array().unwrap().is_empty());
        assert_ne!(result["course"], state["settings"]["course"]);
        assert!(state["teams"]
            .as_array()
            .unwrap()
            .iter()
            .all(|slot| slot["run"].is_null()));
        let (status, _) = call(&app, "POST", "/api/settings/maze", json!({})).await;
        assert_eq!(status, StatusCode::OK);
    }
}
