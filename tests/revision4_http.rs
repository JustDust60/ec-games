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
    let bytes = to_bytes(response.into_body(), 64 * 1024 * 1024)
        .await
        .unwrap();
    (
        status,
        serde_json::from_slice(&bytes).unwrap_or(Value::Null),
    )
}

#[tokio::test]
async fn old_paper_choices_remain_an_incomplete_preview_until_both_new_traits_are_chosen() {
    let app = router(AppState::memory());
    let (status, old) = call(&app, "POST", "/api/preview", json!({"input":"2 E 1 3"})).await;
    assert_eq!(status, StatusCode::OK, "{old}");
    assert!(old["draft"]["echo"].is_null());
    assert!(old["draft"]["pace"].is_null());
    let (status, rejected) = call(
        &app,
        "POST",
        "/api/run",
        json!({"draft_id":old["draft"]["id"],"submission":old["draft"]}),
    )
    .await;
    assert_eq!(status, StatusCode::BAD_REQUEST, "{rejected}");
    assert_eq!(rejected["error"]["code"], "missing_traits");
    let (_, state) = call(&app, "GET", "/api/state", Value::Null).await;
    assert_eq!(state["teams"][1]["draft"]["id"], old["draft"]["id"]);
    assert!(state["teams"][1]["run"].is_null());
    let (status, full) = call(&app, "POST", "/api/preview", json!({"input":"2 E 1 3 2 1"})).await;
    assert_eq!(status, StatusCode::OK, "{full}");
    assert_eq!(full["draft"]["echo"], 2);
    assert_eq!(full["draft"]["pace"], 1);
    let (status, _) = call(
        &app,
        "POST",
        "/api/run",
        json!({"draft_id":full["draft"]["id"],"submission":full["draft"]}),
    )
    .await;
    assert_eq!(status, StatusCode::ACCEPTED);
}

#[tokio::test]
async fn a_real_reactive_controller_exposes_local_observations_and_recovers_from_paid_bumps() {
    let app = router(AppState::memory());
    let (status, body) = call(
        &app,
        "POST",
        "/api/bats/experiment",
        json!({
            "controller":"rules", "family":"branches", "seed":11,
            "recipe":{"mutation":2,"selection":2,"echo":2,"pace":2},
            "seeds":[314159,271828,161803], "generation":1
        }),
    )
    .await;
    assert_eq!(status, StatusCode::OK, "{body}");
    assert_eq!(body["result"]["controller"]["kind"], "rules");
    assert_eq!(body["result"]["budgets"]["population"], 80);
    let replay = &body["replay"];
    assert_eq!(replay["best_genome"]["kind"], "rules");
    assert!(!replay["best_genome"]["values"]
        .as_array()
        .unwrap()
        .is_empty());
    let individuals = replay["individuals"].as_array().unwrap();
    assert_eq!(individuals.len(), 80);
    assert!(individuals
        .iter()
        .any(|bat| bat["bumps"].as_array().is_some_and(|b| !b.is_empty())));
    assert!(individuals
        .iter()
        .any(|bat| bat["bumps"]
            .as_array()
            .is_some_and(|bumps| bumps
                .iter()
                .any(|tick| tick.as_u64().unwrap() + 1
                    < bat["points"].as_array().unwrap().len() as u64))));
    for bat in individuals {
        assert_eq!(
            bat["points"].as_array().unwrap().len(),
            bat["hunger"].as_array().unwrap().len()
        );
        for tick in bat["bumps"].as_array().unwrap() {
            let tick = tick.as_u64().unwrap() as usize;
            assert_eq!(bat["points"][tick], bat["points"][tick - 1]);
            assert!(
                bat["hunger"][tick].as_f64().unwrap() > bat["hunger"][tick - 1].as_f64().unwrap()
            );
        }
    }
    assert_eq!(replay["leader_trace"]["memory_initial"], 0);
    for observation in replay["leader_trace"]["observations"].as_array().unwrap() {
        let range = observation["echo_range"].as_f64().unwrap();
        assert!(observation["wall_distances"]
            .as_array()
            .unwrap()
            .iter()
            .all(|n| n.as_f64().unwrap() <= range));
        assert!(
            observation["memory_cells"].as_u64().unwrap()
                <= replay["budgets"]["memory_limit"].as_u64().unwrap()
        );
    }
}

#[tokio::test]
async fn seeded_generation_varies_real_topology_and_metadata_instead_of_cycling_six_courses() {
    let app = router(AppState::memory());
    let mut layouts = std::collections::BTreeSet::new();
    for family in ["corridors", "branches", "foraging"] {
        for seed in 100..106 {
            let (status, body) = call(
                &app,
                "POST",
                "/api/bats/experiment",
                json!({
                    "controller":"rules", "family":family, "seed":seed,
                    "recipe":{"mutation":2,"selection":2,"echo":2,"pace":2},
                    "inspect_only":true
                }),
            )
            .await;
            assert_eq!(status, StatusCode::OK, "{body}");
            let course = &body["course"];
            assert_eq!(course["family"], family);
            assert_eq!(course["seed"], seed);
            assert_ne!(course["start"], course["target"]);
            assert_eq!(course["qualification"]["status"], "experimental");
            layouts.insert(course["walls"].to_string());
        }
    }
    assert!(
        layouts.len() >= 15,
        "genuinely different generated geometries: {}",
        layouts.len()
    );
}

async fn completed(app: &Router, id: &str) -> Value {
    for _ in 0..4000 {
        let (_, v) = call(app, "GET", &format!("/api/runs/{id}"), Value::Null).await;
        if v["status"] == "complete" {
            return v;
        }
        assert_ne!(v["status"], "failed", "{v}");
        tokio::time::sleep(std::time::Duration::from_millis(5)).await;
    }
    panic!("run not complete");
}
#[tokio::test]
async fn teams_receive_distinct_course_snapshots_and_replay_the_actual_four_choice_controller() {
    let app = router(AppState::memory());
    let (_, state) = call(&app, "GET", "/api/state", Value::Null).await;
    let courses = state["settings"]["courses"]
        .as_array()
        .expect("one course per team");
    assert_eq!(courses.len(), 6);
    assert_eq!(
        courses
            .iter()
            .map(|c| c["id"].as_str().unwrap())
            .collect::<std::collections::BTreeSet<_>>()
            .len(),
        6
    );
    let (_, preview) = call(&app, "POST", "/api/preview", json!({"input":"3 E 2 1 3 1"})).await;
    let (_, start) = call(
        &app,
        "POST",
        "/api/run",
        json!({"draft_id":preview["draft"]["id"],"submission":preview["draft"]}),
    )
    .await;
    let id = start["run_id"].as_str().unwrap();
    let original = completed(&app, id).await;
    assert_eq!(original["result"]["course"], courses[2]);
    assert_eq!(
        original["result"]["recipe"],
        json!({"mutation":2,"selection":1,"echo":3,"pace":1})
    );
    let generations = original["result"]["budgets"]["generations"]
        .as_u64()
        .unwrap();
    let (_, replay) = call(
        &app,
        "GET",
        &format!("/api/runs/{id}/replay?repeat=0&generation={generations}"),
        Value::Null,
    )
    .await;
    assert_eq!(replay["course"], courses[2]);
    assert_eq!(
        replay["traits"]["echo_range"],
        original["result"]["traits"]["echo_range"]
    );
    assert_eq!(replay["horizon"], original["result"]["budgets"]["horizon"]);
    let (status, replaced) = call(&app, "POST", "/api/settings/maze", json!({"team":3})).await;
    assert_eq!(status, StatusCode::OK, "{replaced}");
    for (i, course) in courses.iter().enumerate() {
        if i == 2 {
            assert_ne!(replaced["settings"]["courses"][i]["id"], course["id"]);
        } else {
            assert_eq!(
                replaced["settings"]["courses"][i], *course,
                "replacement is future-only for the selected team"
            );
        }
    }
    let (status, shuffled) = call(&app, "POST", "/api/settings/shuffle", json!({})).await;
    assert_eq!(status, StatusCode::OK, "{shuffled}");
    assert_ne!(shuffled["settings"]["seeds"], state["settings"]["seeds"]);
    assert_eq!(
        shuffled["settings"]["courses"],
        replaced["settings"]["courses"]
    );
    assert!(state["settings"]["qualified_start_sets"]
        .as_array()
        .unwrap()
        .contains(&shuffled["settings"]["seeds"]));
    call(
        &app,
        "POST",
        "/api/settings/bats",
        json!({"hunger":"off","target":1}),
    )
    .await;
    let (_, again) = call(
        &app,
        "GET",
        &format!("/api/runs/{id}/replay?repeat=0&generation={generations}"),
        Value::Null,
    )
    .await;
    assert_eq!(again, replay);
    let (_, saved) = call(&app, "GET", &format!("/api/runs/{id}"), Value::Null).await;
    assert_eq!(saved["result"], original["result"]);
}

#[tokio::test]
async fn plain_maze_mode_does_not_feed_invisible_food_or_danger_to_the_controller() {
    let app = router(AppState::memory());
    let (status, body) = call(
        &app,
        "POST",
        "/api/bats/experiment",
        json!({
            "controller":"rules","family":"foraging","seed":23,"hunger":"off",
            "recipe":{"mutation":2,"selection":2,"echo":3,"pace":3},"generation":1
        }),
    )
    .await;
    assert_eq!(status, StatusCode::OK, "{body}");
    assert_eq!(body["replay"]["course"]["hunger"]["enabled"], false);
    for observation in body["replay"]["leader_trace"]["observations"]
        .as_array()
        .unwrap()
    {
        assert!(observation["food"].is_null());
        assert!(observation["danger"]
            .as_array()
            .unwrap()
            .iter()
            .all(|n| n.as_f64() == Some(0.)));
    }
    for bat in body["replay"]["individuals"].as_array().unwrap() {
        assert!(bat["hunger"]
            .as_array()
            .unwrap()
            .iter()
            .all(|n| n.as_f64() == Some(0.)));
        assert!(bat["pickups"].as_array().unwrap().is_empty());
    }
}

#[tokio::test]
async fn bounded_map_preparation_can_be_cancelled_without_replacing_any_teams_course() {
    let app = router(AppState::memory());
    let (_, before) = call(&app, "GET", "/api/state", Value::Null).await;
    let (status, _) = call(
        &app,
        "POST",
        "/api/settings/maps/prepare",
        json!({"count":0}),
    )
    .await;
    assert_eq!(status, StatusCode::BAD_REQUEST);
    let (status, started) = call(
        &app,
        "POST",
        "/api/settings/maps/prepare",
        json!({"count":1}),
    )
    .await;
    assert_eq!(status, StatusCode::ACCEPTED, "{started}");
    assert_eq!(started["job"]["total"], 1);
    let (status, cancelled) = call(&app, "POST", "/api/settings/maps/cancel", json!({})).await;
    assert_eq!(status, StatusCode::OK, "{cancelled}");
    assert_eq!(cancelled["job"]["status"], "cancelling");
    let (_, after) = call(&app, "GET", "/api/state", Value::Null).await;
    assert_eq!(after["settings"]["courses"], before["settings"]["courses"]);
    let progress = tokio::time::timeout(std::time::Duration::from_secs(30), async {
        loop {
            let (_, progress) = call(&app, "GET", "/api/settings/maps/prepare", Value::Null).await;
            if progress["job"]["status"] == "cancelled" {
                break progress;
            }
            assert_eq!(progress["job"]["status"], "cancelling");
            tokio::time::sleep(std::time::Duration::from_millis(10)).await;
        }
    })
    .await
    .unwrap();
    assert_eq!(progress["job"]["id"], started["job"]["id"]);
    assert_eq!(progress["job"]["status"], "cancelled");
    assert!(progress["pool"]["available"].is_u64());
    let (status, restarted) = call(
        &app,
        "POST",
        "/api/settings/maps/prepare",
        json!({"count":1}),
    )
    .await;
    assert_eq!(status, StatusCode::ACCEPTED, "{restarted}");
    assert_ne!(restarted["job"]["id"], started["job"]["id"]);
    let (_, stopped) = call(&app, "POST", "/api/settings/maps/cancel", json!({})).await;
    assert_eq!(stopped["job"]["status"], "cancelling");
}

#[tokio::test]
async fn exploration_profiles_do_not_force_random_new_bats_into_the_final_scored_flock() {
    let app = router(AppState::memory());
    let (status, body) = call(
        &app,
        "POST",
        "/api/bats/experiment",
        json!({
            "controller":"rules","family":"branches","seed":17,
            "recipe":{"mutation":3,"selection":2,"echo":2,"pace":2}
        }),
    )
    .await;
    assert_eq!(status, StatusCode::OK, "{body}");
    for bat in body["replay"]["individuals"].as_array().unwrap() {
        let origin = bat["origin"].as_str().expect("truthful lineage origin");
        assert!(
            ["elite", "crossover"].contains(&origin),
            "final scored flock must not have a forced random-immigrant ceiling: {origin}"
        );
    }
}

#[tokio::test]
async fn unchanged_bats_paper_explicitly_warns_that_echo_and_pace_require_teacher_choices() {
    let app = router(AppState::memory());
    let boundary = "db2-v4-scan-boundary";
    let mut bytes=format!("--{boundary}\r\nContent-Disposition: form-data; name=\"image\"; filename=\"bats.png\"\r\nContent-Type: image/png\r\n\r\n").into_bytes();
    bytes.extend_from_slice(include_bytes!("fixtures/bats.png"));
    bytes.extend_from_slice(format!("\r\n--{boundary}--\r\n").as_bytes());
    let response = app
        .clone()
        .oneshot(
            Request::builder()
                .method("POST")
                .uri("/api/scans")
                .header(
                    "Content-Type",
                    format!("multipart/form-data; boundary={boundary}"),
                )
                .body(Body::from(bytes))
                .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(response.status(), StatusCode::OK);
    let body: Value =
        serde_json::from_slice(&to_bytes(response.into_body(), 1024 * 1024).await.unwrap())
            .unwrap();
    assert!(body["draft"]["echo"].is_null() && body["draft"]["pace"].is_null());
    for field in ["echo", "pace"] {
        assert!(
            body["draft"]["warnings"]
                .as_array()
                .unwrap()
                .iter()
                .any(|warning| warning["field"] == field),
            "old paper must not silently choose {field}: {body}"
        );
    }
    let (_, state) = call(&app, "GET", "/api/state", Value::Null).await;
    assert!(state["teams"]
        .as_array()
        .unwrap()
        .iter()
        .all(|team| team["run"].is_null()));
}

fn position(value: &Value) -> [i64; 2] {
    [value[0].as_i64().unwrap(), value[1].as_i64().unwrap()]
}
fn in_rectangle(p: [i64; 2], rect: &Value) -> bool {
    let x = rect[0].as_i64().unwrap();
    let y = rect[1].as_i64().unwrap();
    p[0] >= x
        && p[0] <= x + rect[2].as_i64().unwrap()
        && p[1] >= y
        && p[1] <= y + rect[3].as_i64().unwrap()
}

#[tokio::test]
async fn actual_replays_obey_swept_walls_upfront_affordability_and_single_use_food() {
    let app = router(AppState::memory());
    let mut witnessed = [false; 3]; // bump, rune, food
    for (family, seed) in [("branches", 17), ("foraging", 23), ("corridors", 11)] {
        let (status, body) = call(
            &app,
            "POST",
            "/api/bats/experiment",
            json!({
                "controller":"rules","family":family,"seed":seed,"generation":1,
                "recipe":{"mutation":2,"selection":2,"echo":2,"pace":3}
            }),
        )
        .await;
        assert_eq!(status, StatusCode::OK, "{body}");
        let replay = &body["replay"];
        let course = &replay["course"];
        let traits = &replay["traits"];
        let limit = course["hunger"]["limit"].as_f64().unwrap();
        let relief = course["hunger"]["food_relief"].as_f64().unwrap();
        let rune = course["hunger"]["rune_cost"].as_f64().unwrap();
        let sense = traits["echo_cost"].as_f64().unwrap();
        let unit = traits["move_cost_per_unit"].as_f64().unwrap();
        let stride = traits["pace"].as_i64().unwrap();
        for bat in replay["individuals"].as_array().unwrap() {
            let points = bat["points"].as_array().unwrap();
            let hunger = bat["hunger"].as_array().unwrap();
            let mut eaten = std::collections::BTreeSet::new();
            let mut pickups = vec![];
            for tick in 1..points.len() {
                let a = position(&points[tick - 1]);
                let b = position(&points[tick]);
                let dx = b[0] - a[0];
                let dy = b[1] - a[1];
                let distance = dx.abs().max(dy.abs());
                let before = hunger[tick - 1].as_f64().unwrap();
                let mut cost = sense;
                if distance == 0 {
                    witnessed[0] = true;
                    assert!(bat["bumps"].as_array().unwrap().contains(&json!(tick)));
                    cost += traits["bump_cost"].as_f64().unwrap();
                } else {
                    assert!(distance <= stride && (dx == 0 || dy == 0 || dx.abs() == dy.abs()));
                    cost += distance as f64 * unit;
                    for step in 1..=distance {
                        let point = [a[0] + dx.signum() * step, a[1] + dy.signum() * step];
                        assert!((0..=course["width"].as_i64().unwrap()).contains(&point[0]));
                        assert!((0..=course["height"].as_i64().unwrap()).contains(&point[1]));
                        assert!(
                            !course["walls"]
                                .as_array()
                                .unwrap()
                                .iter()
                                .any(|r| in_rectangle(point, r)),
                            "swept wall crossing: {a:?}->{b:?}"
                        );
                        if course["runes"]
                            .as_array()
                            .unwrap()
                            .iter()
                            .any(|r| in_rectangle(point, r))
                        {
                            witnessed[1] = true;
                            cost += rune;
                        }
                    }
                }
                assert!(
                    before + cost <= limit + 0.001,
                    "food cannot fund an unaffordable proposed stride"
                );
                let mut expected = before + cost;
                for step in 1..=distance {
                    let point = [a[0] + dx.signum() * step, a[1] + dy.signum() * step];
                    for (item, food) in course["food"].as_array().unwrap().iter().enumerate() {
                        let f = position(&food["position"]);
                        let radius = food["radius"].as_i64().unwrap();
                        if !eaten.contains(&item)
                            && (f[0] - point[0]).pow(2) + (f[1] - point[1]).pow(2) <= radius.pow(2)
                        {
                            eaten.insert(item);
                            witnessed[2] = true;
                            expected = (expected - relief).max(0.);
                            pickups.push(json!({"tick":tick,"item":item,"position":point}));
                        }
                    }
                }
                assert!(
                    (hunger[tick].as_f64().unwrap() - expected).abs() < 0.0011,
                    "actual resource accounting at {family}/{seed} tick {tick}"
                );
            }
            assert_eq!(bat["pickups"], json!(pickups));
        }
    }
    assert!(
        witnessed.into_iter().all(|yes| yes),
        "test must cover real bump/rune/food events: {witnessed:?}"
    );
}

#[tokio::test]
async fn recurrent_state_is_actual_bounded_and_resets_for_new_flights() {
    let app = router(AppState::memory());
    for generation in [1, 2] {
        let (status, body) = call(
            &app,
            "POST",
            "/api/bats/experiment",
            json!({
                "controller":"recurrent","family":"branches","seed":17,"generation":generation,
                "recipe":{"mutation":2,"selection":2,"echo":2,"pace":2}
            }),
        )
        .await;
        assert_eq!(status, StatusCode::OK, "{body}");
        let observations = body["replay"]["leader_trace"]["observations"]
            .as_array()
            .unwrap();
        assert_eq!(observations[0]["controller_state"], json!([0., 0., 0., 0.]));
        assert_eq!(observations[0]["memory"], json!([]));
        assert!(observations.iter().skip(1).any(|o| o["controller_state"]
            .as_array()
            .unwrap()
            .iter()
            .any(|n| n.as_f64().unwrap().abs() > 0.001)));
        for observation in observations {
            let state = observation["controller_state"].as_array().unwrap();
            assert_eq!(state.len(), 4);
            assert!(state.iter().all(|n| n.as_f64().unwrap().abs() <= 1.));
            assert!(observation["memory"].as_array().unwrap().len() <= 20);
        }
    }
}

#[tokio::test]
async fn fixed_problem_and_rng_starts_reproduce_actual_learning_and_leader_replay() {
    let app = router(AppState::memory());
    let input = json!({"controller":"rules","family":"branches","seed":17,"generation":16,
        "seeds":[314159,271828,161803],"recipe":{"mutation":2,"selection":1,"echo":2,"pace":2}});
    let mut copies = vec![];
    for _ in 0..2 {
        let (status, mut body) = call(&app, "POST", "/api/bats/experiment", input.clone()).await;
        assert_eq!(status, StatusCode::OK, "{body}");
        body["result"].as_object_mut().unwrap().remove("elapsed_ms");
        copies.push(body);
    }
    assert_eq!(copies[0],copies[1],"separate real calculations reproduce counts, evolution, genotype, inheritance and actual traces");
    let mut changed = input;
    changed["seeds"] = json!([4248371487u64, 2506840368u64, 4051070756u64]);
    let (status, other) = call(&app, "POST", "/api/bats/experiment", changed).await;
    assert_eq!(status, StatusCode::OK, "{other}");
    assert_ne!(
        copies[0]["replay"]["best_genome"], other["replay"]["best_genome"],
        "new RNG starts genuinely change evolved policies"
    );
}
