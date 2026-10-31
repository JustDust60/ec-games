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
async fn run(app: &Router, input: &str) -> Value {
    let (status, preview) = call(app, "POST", "/api/preview", json!({ "input": input })).await;
    assert_eq!(status, StatusCode::OK, "{preview}");
    let (status, started) = call(
        app,
        "POST",
        "/api/run",
        json!({"draft_id":preview["draft"]["id"],"submission":preview["draft"]}),
    )
    .await;
    assert_eq!(status, StatusCode::ACCEPTED, "{started}");
    let id = started["run_id"].as_str().unwrap();
    for _ in 0..1000 {
        let (_, record) = call(app, "GET", &format!("/api/runs/{id}"), Value::Null).await;
        if record["status"] == "complete" {
            return record;
        }
        tokio::time::sleep(std::time::Duration::from_millis(5)).await;
    }
    panic!("run {id} did not finish");
}

#[tokio::test]
async fn shared_hunger_and_target_apply_only_to_future_runs_and_reject_invalid_settings() {
    let app = router(AppState::memory());
    let (status, settings) = call(
        &app,
        "POST",
        "/api/settings/bats",
        json!({"hunger":"normal","target":17}),
    )
    .await;
    assert_eq!(status, StatusCode::OK, "{settings}");
    assert_eq!(settings["settings"]["hunger"], "normal");
    assert_eq!(settings["settings"]["course"]["hunger"]["enabled"], true);
    assert_eq!(settings["settings"]["target"], 17);
    let original = run(&app, "1 E 1 2 2 2").await;
    assert_eq!(original["result"]["target_arrivals"], 17);
    let id = original["id"].as_str().unwrap();
    let (_, changed) = call(
        &app,
        "POST",
        "/api/settings/bats",
        json!({"hunger":"off","target":1}),
    )
    .await;
    assert_eq!(changed["settings"]["course"]["hunger"]["enabled"], false);
    let (_, saved) = call(&app, "GET", &format!("/api/runs/{id}"), Value::Null).await;
    assert_eq!(saved["result"], original["result"]);
    let later = run(&app, "2 E 1 2 2 2").await;
    assert_eq!(later["result"]["target_arrivals"], 1);
    assert_eq!(later["result"]["course"]["hunger"]["enabled"], false);
    for bad in [
        json!({"hunger":"mystery"}),
        json!({"target":0}),
        json!({"target":81}),
    ] {
        assert_eq!(
            call(&app, "POST", "/api/settings/bats", bad).await.0,
            StatusCode::BAD_REQUEST
        );
    }
}

#[tokio::test]
async fn the_simple_teaching_demo_is_genuine_and_independent_of_team_environment_changes() {
    let app = router(AppState::memory());
    let (status, started) = call(&app, "POST", "/api/demos/bats", json!({})).await;
    assert_eq!(status, StatusCode::ACCEPTED);
    let id = started["run_id"].as_str().unwrap();
    let mut original = Value::Null;
    for _ in 0..1000 {
        let (_, record) = call(&app, "GET", &format!("/api/runs/{id}"), Value::Null).await;
        if record["status"] == "complete" {
            original = record;
            break;
        }
        tokio::time::sleep(std::time::Duration::from_millis(5)).await;
    }
    assert_eq!(
        original["result"]["course"]["walls"],
        json!([[44, 0, 8, 54]])
    );
    assert_eq!(original["result"]["course"]["hunger"]["enabled"], true);
    assert!(!original["result"]["course"]["food"]
        .as_array()
        .unwrap()
        .is_empty());
    assert!(!original["result"]["course"]["runes"]
        .as_array()
        .unwrap()
        .is_empty());
    assert!(original["result"]["median_arrivals"].as_u64().unwrap() > 0);
    for action in ["/api/settings/maze", "/api/settings/shuffle"] {
        call(&app, "POST", action, json!({})).await;
    }
    call(
        &app,
        "POST",
        "/api/settings/bats",
        json!({"hunger":"off","target":80}),
    )
    .await;
    let (_, again) = call(&app, "POST", "/api/demos/bats", json!({})).await;
    assert_eq!(again["run_id"], started["run_id"]);
    let (_, saved) = call(&app, "GET", &format!("/api/runs/{id}"), Value::Null).await;
    assert_eq!(saved["result"], original["result"]);
    let (_, state) = call(&app, "GET", "/api/state", Value::Null).await;
    assert!(state["teams"]
        .as_array()
        .unwrap()
        .iter()
        .all(|slot| slot["run"].is_null()));
}

// Recover the coarse graph from the published geometry, independently of the generator's graph.
fn room_graph(course: &Value) -> Vec<Vec<usize>> {
    let walls = course["walls"].as_array().unwrap();
    let clear = |x: i64, y: i64| {
        !walls.iter().any(|r| {
            x >= r[0].as_i64().unwrap()
                && x <= r[0].as_i64().unwrap() + r[2].as_i64().unwrap()
                && y >= r[1].as_i64().unwrap()
                && y <= r[1].as_i64().unwrap() + r[3].as_i64().unwrap()
        })
    };
    let mut graph = vec![vec![]; 20];
    for row in 0..4 {
        for col in 0..5 {
            let a = row * 5 + col;
            if col < 4
                && (row as i64 * 20 + 1..row as i64 * 20 + 20)
                    .any(|y| (col as i64 * 20 + 18..=col as i64 * 20 + 22).all(|x| clear(x, y)))
            {
                graph[a].push(a + 1);
                graph[a + 1].push(a);
            }
            if row < 3
                && (col as i64 * 20 + 1..col as i64 * 20 + 20)
                    .any(|x| (row as i64 * 20 + 18..=row as i64 * 20 + 22).all(|y| clear(x, y)))
            {
                graph[a].push(a + 5);
                graph[a + 5].push(a);
            }
        }
    }
    graph
}
#[tokio::test]
async fn assigned_castles_have_real_connected_dead_ends_and_different_physical_layouts() {
    let app = router(AppState::memory());
    let (_, state) = call(&app, "GET", "/api/state", Value::Null).await;
    let mut layouts = std::collections::BTreeSet::new();
    for course in state["settings"]["courses"].as_array().unwrap() {
        let graph = room_graph(course);
        let room = |point: &Value| {
            (point[1].as_u64().unwrap() / 20 * 5 + point[0].as_u64().unwrap() / 20) as usize
        };
        let start = room(&course["start"]);
        let end = room(&course["target"]);
        assert!(
            graph
                .iter()
                .enumerate()
                .filter(|(i, n)| *i != start && *i != end && n.len() == 1)
                .count()
                >= 3,
            "{course}"
        );
        let mut seen = std::collections::BTreeSet::from([start]);
        let mut todo = vec![start];
        while let Some(at) = todo.pop() {
            for &next in &graph[at] {
                if seen.insert(next) {
                    todo.push(next);
                }
            }
        }
        assert_eq!(
            seen.len(),
            20,
            "all rooms connect, including real cul-de-sacs"
        );
        layouts.insert(course["walls"].to_string());
    }
    assert_eq!(layouts.len(), 6);
}

#[tokio::test]
async fn normal_hunger_can_pass_or_fail_with_four_choices_and_actual_evolution() {
    let app = router(AppState::memory());
    let mut scores = vec![];
    for (echo, pace) in [(1, 1), (3, 1)] {
        let (status, body) = call(
            &app,
            "POST",
            "/api/bats/experiment",
            json!({
                "controller":"recurrent","family":"branches","seed":2,"replay":false,
                "recipe":{"mutation":1,"selection":1,"echo":echo,"pace":pace}
            }),
        )
        .await;
        assert_eq!(status, StatusCode::OK, "{body}");
        let result = &body["result"];
        scores.push(result["median_arrivals"].as_u64().unwrap());
        assert_eq!(
            result["progress"].as_array().unwrap().len(),
            result["budgets"]["generations"].as_u64().unwrap() as usize * 3
        );
        assert!(result["progress"]
            .as_array()
            .unwrap()
            .iter()
            .any(|p| p["generation"] == 1 && p["arrivals"] == 0));
    }
    assert!(
        scores.iter().any(|&n| n >= 30) && scores.iter().any(|&n| n < 30),
        "real four-choice outcomes: {scores:?}"
    );
}
