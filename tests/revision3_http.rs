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
    let original = run(&app, "1 E 1 2").await;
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
    let later = run(&app, "2 E 1 2").await;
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
    assert_eq!(original["result"]["course"]["hunger"]["enabled"], false);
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

// Inspect room-door connectivity from the published physical rectangles, not engine metadata.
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
    let rows = [0i64, 26, 54, 80];
    let mut graph = vec![vec![]; 15];
    for row in 0..3 {
        for col in 0..5 {
            let a = row * 5 + col;
            if col < 4 {
                let x = (col as i64 + 1) * 20;
                if ((rows[row] + 4)..=(rows[row + 1] - 4))
                    .any(|y| y % 2 == 0 && ((x - 2)..=(x + 2)).all(|xx| clear(xx, y)))
                {
                    graph[a].push(a + 1);
                    graph[a + 1].push(a);
                }
            }
            if row < 2 {
                let y = rows[row + 1];
                if ((col as i64 * 20 + 4)..=(col as i64 * 20 + 16))
                    .any(|x| x % 2 == 0 && ((y - 2)..=(y + 2)).all(|yy| clear(x, yy)))
                {
                    graph[a].push(a + 5);
                    graph[a + 5].push(a);
                }
            }
        }
    }
    graph
}
#[tokio::test]
async fn published_castles_have_real_dead_end_rooms_and_a_connected_fork_instead_of_a_slalom() {
    let app = router(AppState::memory());
    let mut seen = std::collections::BTreeSet::new();
    for _ in 0..6 {
        let (_, state) = call(&app, "GET", "/api/state", Value::Null).await;
        let course = &state["settings"]["course"];
        let graph = room_graph(course);
        assert!(
            graph
                .iter()
                .enumerate()
                .filter(|(room, neighbors)| *room != 5 && *room != 9 && neighbors.len() == 1)
                .count()
                >= 3,
            "{course}"
        );
        assert!(
            graph
                .iter()
                .filter(|neighbors| neighbors.len() >= 3)
                .count()
                >= 3
        );
        let mut visited = std::collections::BTreeSet::from([5]);
        let mut pending = vec![5];
        while let Some(room) = pending.pop() {
            for &next in &graph[room] {
                if visited.insert(next) {
                    pending.push(next)
                }
            }
        }
        assert_eq!(
            visited.len(),
            15,
            "all rooms must connect, including exit room 9"
        );
        assert!(
            graph.iter().map(Vec::len).sum::<usize>() / 2 >= 15,
            "a loop offers two routes"
        );
        fn route_lengths(
            graph: &[Vec<usize>],
            at: usize,
            visited: u16,
            depth: usize,
            lengths: &mut Vec<usize>,
        ) {
            if at == 9 {
                lengths.push(depth);
                return;
            }
            for &next in &graph[at] {
                if visited & (1 << next) == 0 {
                    route_lengths(graph, next, visited | (1 << next), depth + 1, lengths);
                }
            }
        }
        let mut lengths = vec![];
        route_lengths(&graph, 5, 1 << 5, 0, &mut lengths);
        lengths.sort();
        assert_eq!(
            lengths,
            vec![4, 6],
            "the loop must offer a shorter and a longer start-to-exit route"
        );
        assert!(!course["runes"].as_array().unwrap().is_empty());
        assert!(!course["food"].as_array().unwrap().is_empty());
        seen.insert(course["walls"].to_string());
        assert_eq!(
            call(&app, "POST", "/api/settings/maze", json!({})).await.0,
            StatusCode::OK
        );
    }
    assert_eq!(
        seen.len(),
        6,
        "the shipped family has distinct physical layouts"
    );
}

#[tokio::test]
async fn hunger_replay_tracks_the_shown_moves_and_distinguishes_exhaustion_from_wall_collision() {
    let app = router(AppState::memory());
    let record = run(&app, "1 E 1 2").await;
    let id = record["id"].as_str().unwrap();
    let (_, replay) = call(
        &app,
        "GET",
        &format!("/api/runs/{id}/replay?repeat=0&generation=1"),
        Value::Null,
    )
    .await;
    let mut charged_rune = false;
    for bat in replay["individuals"].as_array().unwrap() {
        let points = bat["points"].as_array().unwrap();
        let hunger = bat["hunger"]
            .as_array()
            .expect("hunger trace is part of replay");
        assert_eq!(points.len(), hunger.len());
        assert_eq!(hunger[0], 20);
        for (point, value) in points.iter().skip(1).zip(hunger.iter().skip(1)) {
            assert!(value.as_u64().unwrap() <= 120);
            if point[0].as_i64().unwrap() == 12 && point[1].as_i64().unwrap() == 40 {
                assert!(value.as_u64().unwrap() >= 21);
            }
        }
        if points.len() > 1 {
            let p = &points[1];
            let rune = replay["course"]["runes"]
                .as_array()
                .unwrap()
                .iter()
                .any(|r| {
                    p[0].as_i64().unwrap() >= r[0].as_i64().unwrap()
                        && p[0].as_i64().unwrap() <= r[0].as_i64().unwrap() + r[2].as_i64().unwrap()
                        && p[1].as_i64().unwrap() >= r[1].as_i64().unwrap()
                        && p[1].as_i64().unwrap() <= r[1].as_i64().unwrap() + r[3].as_i64().unwrap()
                });
            assert_eq!(hunger[1], if rune { 23 } else { 21 });
        }
        for pair in hunger.windows(2) {
            charged_rune |= pair[1].as_i64().unwrap() - pair[0].as_i64().unwrap() == 3;
        }
        assert_eq!(
            bat["exhausted"].as_bool().unwrap(),
            bat["stop_reason"] == "hunger"
        );
        if bat["crashed"] == true {
            assert_eq!(bat["stop_reason"], "wall");
        }
    }
    assert!(
        charged_rune,
        "actual initial flights cross visible dangerous ground"
    );
    call(&app, "POST", "/api/settings/bats", json!({"hunger":"off"})).await;
    let free = run(&app, "2 E 1 2").await;
    let (_, replay) = call(
        &app,
        "GET",
        &format!(
            "/api/runs/{}/replay?repeat=0&generation=1",
            free["id"].as_str().unwrap()
        ),
        Value::Null,
    )
    .await;
    assert!(replay["individuals"]
        .as_array()
        .unwrap()
        .iter()
        .all(
            |bat| bat["hunger"].as_array().unwrap().iter().all(|n| n == 0)
                && bat["exhausted"] == false
        ));
}

#[tokio::test]
async fn food_relief_is_real_once_per_individual_and_not_a_shared_or_repeatable_resource() {
    let app = router(AppState::memory());
    let mut saw_food = false;
    let mut saw_repeat_visit = false;
    let mut independent_pickups = 0;
    for (mutation, selection) in [(1, 2), (2, 3), (1, 3)] {
        let record = run(&app, &format!("1 E {mutation} {selection}")).await;
        for generation in [20, 60] {
            let (_, replay) = call(
                &app,
                "GET",
                &format!(
                    "/api/runs/{}/replay?repeat=0&generation={generation}",
                    record["id"].as_str().unwrap()
                ),
                Value::Null,
            )
            .await;
            for bat in replay["individuals"].as_array().unwrap() {
                let mut expected = 20i64;
                let mut eaten = std::collections::BTreeSet::new();
                for (tick, point) in bat["points"].as_array().unwrap().iter().enumerate().skip(1) {
                    let (x, y) = (point[0].as_i64().unwrap(), point[1].as_i64().unwrap());
                    let rune = replay["course"]["runes"]
                        .as_array()
                        .unwrap()
                        .iter()
                        .any(|r| {
                            x >= r[0].as_i64().unwrap()
                                && x <= r[0].as_i64().unwrap() + r[2].as_i64().unwrap()
                                && y >= r[1].as_i64().unwrap()
                                && y <= r[1].as_i64().unwrap() + r[3].as_i64().unwrap()
                        });
                    expected += if rune { 3 } else { 1 };
                    for (index, item) in replay["course"]["food"]
                        .as_array()
                        .unwrap()
                        .iter()
                        .enumerate()
                    {
                        let dx = x - item["position"][0].as_i64().unwrap();
                        let dy = y - item["position"][1].as_i64().unwrap();
                        if dx * dx + dy * dy <= item["radius"].as_i64().unwrap().pow(2) {
                            if eaten.insert(index) {
                                expected = (expected - 15).max(0);
                                saw_food = true;
                                independent_pickups += 1;
                            } else {
                                saw_repeat_visit = true;
                            }
                        }
                    }
                    assert_eq!(
                        bat["hunger"][tick], expected,
                        "food must lower the real hunger budget once at tick {tick}"
                    );
                }
                assert_eq!(bat["pickups"].as_array().unwrap().len(), eaten.len());
            }
        }
        if saw_food && saw_repeat_visit && independent_pickups > 1 {
            break;
        }
    }
    assert!(
        saw_food,
        "fixture evolution must actually visit a food item"
    );
    assert!(saw_repeat_visit, "repeated visits must not farm food");
    assert!(
        independent_pickups > 1,
        "food remains independent for different bats"
    );
}

#[tokio::test]
async fn normal_hunger_has_both_meaningful_success_and_failure_within_the_paper_choices() {
    let app = router(AppState::memory());
    let mut scores = Vec::new();
    for mutation in 1..=3 {
        for selection in 1..=3 {
            let record = run(&app, &format!("1 E {mutation} {selection}")).await;
            let result = &record["result"];
            assert_eq!(result["course"]["hunger"]["enabled"], true);
            assert_eq!(result["repeats"].as_array().unwrap().len(), 3);
            let progress = result["progress"].as_array().unwrap();
            assert_eq!(progress.len(), 180);
            assert!(
                progress
                    .iter()
                    .filter(|p| p["generation"] == 1)
                    .all(|p| p["arrivals"] == 0),
                "the initial random plans must not contain a winning seed"
            );
            scores.push(result["median_arrivals"].as_u64().unwrap());
        }
    }
    assert!(
        scores.iter().any(|&score| score >= 1),
        "a normal challenge needs a genuinely evolved median escape: {scores:?}"
    );
    assert!(
        scores.contains(&0),
        "paper choices must still be able to fail: {scores:?}"
    );
}
