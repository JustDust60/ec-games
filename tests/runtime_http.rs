use axum::{
    body::{to_bytes, Body},
    http::{Request, StatusCode},
    Router,
};
use ec_games::{router, AppState};
use serde_json::{json, Value};
use tower::ServiceExt;

async fn request(
    app: &Router,
    method: &str,
    path: &str,
    body: Option<Value>,
) -> (StatusCode, Value) {
    let response = app
        .clone()
        .oneshot(
            Request::builder()
                .method(method)
                .uri(path)
                .header("content-type", "application/json")
                .body(body.map_or_else(Body::empty, |v| Body::from(v.to_string())))
                .unwrap(),
        )
        .await
        .unwrap();
    let status = response.status();
    let bytes = to_bytes(response.into_body(), 16 * 1024 * 1024)
        .await
        .unwrap();
    (
        status,
        serde_json::from_slice(&bytes).unwrap_or(Value::Null),
    )
}

#[tokio::test]
async fn entering_a_preset_previews_it_in_the_matching_runner_without_starting() {
    let app = router(AppState::memory());
    let (status, response) = request(
        &app,
        "POST",
        "/api/preview",
        Some(json!({"session":"Пи1","input":" 3 l 2 p6 "})),
    )
    .await;
    assert_eq!(status, StatusCode::OK);
    let (_, state) = request(&app, "GET", "/api/state", None).await;
    assert_eq!(state["teams"][2]["draft"]["id"], response["draft"]["id"]);
    assert_eq!(
        state["teams"][2]["draft"]["cells"],
        json!([[3, 2], [4, 3], [2, 4], [3, 4], [4, 4]])
    );
    assert!(state["teams"][2]["run"].is_null());
}

async fn start_input(app: &Router, input: &str) -> (StatusCode, Value) {
    let (status, preview) = request(
        app,
        "POST",
        "/api/preview",
        Some(json!({"session":"Пи1","input":input})),
    )
    .await;
    assert_eq!(status, StatusCode::OK, "{preview}");
    request(app,"POST","/api/run",Some(json!({"session":"Пи1","draft_id":preview["draft"]["id"],"submission":preview["draft"]}))).await
}
async fn completed(app: &Router, id: &str) -> Value {
    for _ in 0..1000 {
        let (_, run) = request(app, "GET", &format!("/api/runs/{id}"), None).await;
        if run["status"] != "running" {
            assert_eq!(run["status"], "complete", "{run}");
            return run;
        }
        tokio::time::sleep(std::time::Duration::from_millis(5)).await;
    }
    panic!("run did not finish");
}

#[tokio::test]
async fn a_confirmed_glider_runs_beyond_the_seed_grid_and_reports_whole_pattern_travel() {
    let app = router(AppState::memory());
    let (status, started) = start_input(&app, "3 L 2 P6").await;
    assert_eq!(status, StatusCode::ACCEPTED, "{started}");
    let run = completed(&app, started["run_id"].as_str().unwrap()).await;
    let result = &run["result"];
    assert_eq!(result["peak_population"], 5);
    assert_eq!(result["first_peak_generation"], 0);
    assert!(result["pulse_period"].is_null());
    assert_eq!(result["travel"], json!({"dx":10,"dy":10,"score":10}));
    assert_eq!(result["frames"].as_array().unwrap().len(), 41);
    assert_eq!(
        result["frames"][40]["cells"],
        json!([[12, 14], [13, 12], [13, 14], [14, 13], [14, 14]])
    );
}

#[tokio::test]
async fn an_unassigned_scan_stays_in_the_inbox_until_the_teacher_assigns_it() {
    use ec_games::contracts::{Draft, Game, Warning};
    let state = AppState::memory();
    // Scanner and keyboard adapters publish through the same application handle.
    let draft = state
        .publish_draft(Draft {
            id: String::new(),
            session: "Пи1".into(),
            team: None,
            game: Game::Life,
            attempt: Some(1),
            cells: vec![[3, 3]],
            mutation: None,
            selection: None,
            warnings: vec![
                Warning {
                    code: "team_ambiguous".into(),
                    message: "Выберите команду.".into(),
                    field: Some("team".into()),
                },
                Warning {
                    code: "cell_uncertain".into(),
                    message: "Проверьте клетку.".into(),
                    field: Some("D4".into()),
                },
            ],
            source: "scan".into(),
        })
        .unwrap();
    let app = router(state);
    let (status, _) = request(
        &app,
        "POST",
        "/api/drafts/assign",
        Some(json!({"draft_id":draft.id,"session":"Пи1","team":4})),
    )
    .await;
    assert_eq!(status, StatusCode::OK);
    let (_, state) = request(&app, "GET", "/api/state", None).await;
    assert!(state["unassigned"].as_array().unwrap().is_empty());
    assert_eq!(state["teams"][3]["draft"]["team"], 4);
    assert_eq!(
        state["teams"][3]["draft"]["warnings"]
            .as_array()
            .unwrap()
            .len(),
        1
    );
    assert_eq!(state["teams"][3]["draft"]["warnings"][0]["field"], "D4");
    assert!(state["teams"][3]["run"].is_null());
}

#[tokio::test]
async fn the_teacher_can_move_a_wrongly_assigned_preview_without_starting_or_changing_its_identity()
{
    let app = router(AppState::memory());
    let (_, preview) = request(
        &app,
        "POST",
        "/api/preview",
        Some(json!({"session":"Пи1","input":"2 L 1 P6"})),
    )
    .await;
    let id = &preview["draft"]["id"];
    let (status, moved) = request(
        &app,
        "POST",
        "/api/drafts/assign",
        Some(json!({"session":"Пи1","draft_id":id,"team":5})),
    )
    .await;
    assert_eq!(status, StatusCode::OK, "{moved}");
    assert_eq!(moved["draft"]["id"], *id);
    assert_eq!(moved["draft"]["session"], "Пи1");
    let (status, unchanged) = request(
        &app,
        "POST",
        "/api/drafts/assign",
        Some(json!({"session":"Пи1","draft_id":id,"team":5})),
    )
    .await;
    assert_eq!(status, StatusCode::OK);
    assert_eq!(unchanged["draft"]["id"], *id);
    let (_, state) = request(&app, "GET", "/api/state", None).await;
    assert!(state["teams"][1]["draft"].is_null());
    assert_eq!(state["teams"][4]["draft"]["id"], *id);
    assert_eq!(state["teams"][4]["draft"]["team"], 5);
    assert!(state["teams"]
        .as_array()
        .unwrap()
        .iter()
        .all(|slot| slot["run"].is_null()));
}

#[tokio::test]
async fn moving_a_preview_cannot_silently_discard_another_teams_pending_sheet() {
    let app = router(AppState::memory());
    let (_, source) = request(
        &app,
        "POST",
        "/api/preview",
        Some(json!({"session":"Пи1","input":"2 L 1 P6"})),
    )
    .await;
    let (_, target) = request(
        &app,
        "POST",
        "/api/preview",
        Some(json!({"session":"Пи1","input":"5 L 1 P3"})),
    )
    .await;
    let (status, error) = request(
        &app,
        "POST",
        "/api/drafts/assign",
        Some(json!({"session":"Пи1","draft_id":source["draft"]["id"],"team":5})),
    )
    .await;
    assert_eq!(status, StatusCode::CONFLICT);
    assert_eq!(error["error"]["code"], "target_occupied");
    let (_, state) = request(&app, "GET", "/api/state", None).await;
    assert_eq!(state["teams"][1]["draft"]["id"], source["draft"]["id"]);
    assert_eq!(state["teams"][4]["draft"]["id"], target["draft"]["id"]);
}

#[tokio::test]
async fn only_the_current_pending_team_preview_can_start_or_be_reassigned() {
    let app = router(AppState::memory());
    let (_, preview) = request(
        &app,
        "POST",
        "/api/preview",
        Some(json!({"session":"Пи1","input":"2 L 1 P6"})),
    )
    .await;
    let mut wrong_team = preview["draft"].clone();
    wrong_team["team"] = json!(5);
    let (status, error) = request(
        &app,
        "POST",
        "/api/run",
        Some(json!({"session":"Пи1","draft_id":preview["draft"]["id"],"submission":wrong_team})),
    )
    .await;
    assert_eq!(status, StatusCode::CONFLICT);
    assert_eq!(error["error"]["code"], "draft_team_mismatch");
    let (status,started)=request(&app,"POST","/api/run",Some(json!({"session":"Пи1","draft_id":preview["draft"]["id"],"submission":preview["draft"]}))).await;
    assert_eq!(status, StatusCode::ACCEPTED);
    completed(&app, started["run_id"].as_str().unwrap()).await;
    let (status, error) = request(
        &app,
        "POST",
        "/api/drafts/assign",
        Some(json!({"session":"Пи1","draft_id":preview["draft"]["id"],"team":5})),
    )
    .await;
    assert_eq!(status, StatusCode::CONFLICT);
    assert_eq!(error["error"]["code"], "draft_not_pending");
    let mut next_attempt = preview["draft"].clone();
    next_attempt["attempt"] = json!(2);
    let (status, error) = request(
        &app,
        "POST",
        "/api/run",
        Some(json!({"session":"Пи1","draft_id":preview["draft"]["id"],"submission":next_attempt})),
    )
    .await;
    assert_eq!(status, StatusCode::CONFLICT);
    assert_eq!(error["error"]["code"], "draft_not_pending");
}

#[tokio::test]
async fn a_bats_attempt_evaluates_sixty_generations_for_three_shared_starts() {
    let app = router(AppState::memory());
    let (status, started) = start_input(&app, "1 E 1 2 2").await;
    assert_eq!(status, StatusCode::ACCEPTED);
    let run = completed(&app, started["run_id"].as_str().unwrap()).await;
    let result = &run["result"];
    assert_eq!(result["repeats"].as_array().unwrap().len(), 3);
    assert_eq!(result["progress"].as_array().unwrap().len(), 180);
    assert_eq!(result["repeats"][0]["seed"], 314159);
    assert_eq!(result["repeats"][1]["seed"], 271828);
    assert_eq!(result["repeats"][2]["seed"], 161803);
    // Frozen course calibration was separately exercised through the release HTTP server.
    assert_eq!(
        result["repeats"]
            .as_array()
            .unwrap()
            .iter()
            .map(|r| r["arrivals"].as_u64().unwrap())
            .collect::<Vec<_>>(),
        vec![48, 45, 45]
    );
    assert_eq!(result["median_arrivals"], 45);
    assert!(result["repeats"]
        .as_array()
        .unwrap()
        .iter()
        .all(|r| r["arrivals"].as_u64().is_some_and(|n| n <= 80)));
    assert_eq!(result["progress"][0]["generation"], 1);
    assert_eq!(result["progress"][179]["generation"], 60);
}

#[tokio::test]
async fn bats_settings_share_initial_flights_and_replay_only_real_safe_movements() {
    let app = router(AppState::memory());
    let (_, a) = start_input(&app, "1 E 1 1 1").await;
    let (_, b) = start_input(&app, "2 E 1 3 3").await;
    completed(&app, a["run_id"].as_str().unwrap()).await;
    completed(&app, b["run_id"].as_str().unwrap()).await;
    let (status, left) = request(
        &app,
        "GET",
        &format!(
            "/api/runs/{}/replay?repeat=0&generation=1",
            a["run_id"].as_str().unwrap()
        ),
        None,
    )
    .await;
    assert_eq!(status, StatusCode::OK);
    let (_, right) = request(
        &app,
        "GET",
        &format!(
            "/api/runs/{}/replay?repeat=0&generation=1",
            b["run_id"].as_str().unwrap()
        ),
        None,
    )
    .await;
    let paths = |value: &Value| {
        value["individuals"]
            .as_array()
            .unwrap()
            .iter()
            .map(|i| i["points"].clone())
            .collect::<Vec<_>>()
    };
    assert_eq!(paths(&left), paths(&right));
    assert_eq!(left["individuals"].as_array().unwrap().len(), 80);
    assert_eq!(left["best_genome"].as_array().unwrap().len(), 120);
    for individual in left["individuals"].as_array().unwrap() {
        assert_eq!(individual["points"][0], json!([10, 40]));
        assert!(individual["points"].as_array().unwrap().len() <= 121);
        for point in individual["points"].as_array().unwrap() {
            let x = point[0].as_i64().unwrap();
            let y = point[1].as_i64().unwrap();
            assert!((0..=100).contains(&x) && (0..=80).contains(&y));
            assert!(!(44..=52).contains(&x) || !(0..=54).contains(&y));
        }
    }
}

#[tokio::test]
async fn life_demos_match_the_independently_checked_printed_examples() {
    let app = router(AppState::memory());
    let expected = [
        ("P1", 4, 0, None, 4, None),
        ("P2", 6, 0, None, 6, None),
        ("P3", 3, 0, Some(2), 3, None),
        ("P4", 6, 0, Some(2), 6, None),
        ("P5", 8, 0, Some(2), 8, None),
        ("P6", 5, 0, None, 5, Some(10)),
        ("P7", 12, 1, None, 9, Some(20)),
        ("P8", 46, 24, None, 33, None),
    ];
    for (preset, peak, first, pulse, final_population, travel) in expected {
        let (status, result) =
            request(&app, "GET", &format!("/api/demos/life/{preset}"), None).await;
        assert_eq!(status, StatusCode::OK);
        assert_eq!(result["peak_population"], peak, "{preset}");
        assert_eq!(result["first_peak_generation"], first, "{preset}");
        assert_eq!(result["pulse_period"], json!(pulse), "{preset}");
        assert_eq!(
            result["frames"][40]["cells"].as_array().unwrap().len(),
            final_population,
            "{preset}"
        );
        assert_eq!(
            result["travel"]
                .get("score")
                .cloned()
                .unwrap_or(Value::Null),
            json!(travel),
            "{preset}"
        );
    }
}

#[tokio::test]
async fn births_may_leave_the_paper_grid_and_moving_debris_does_not_earn_travel() {
    let app = router(AppState::memory());
    let (_, start) = start_input(&app, "1 L 1 A1 A2 A3").await;
    let run = completed(&app, start["run_id"].as_str().unwrap()).await;
    assert_eq!(
        run["result"]["frames"][1]["cells"],
        json!([[1, -1], [1, 0], [1, 1]])
    );
    let (_, start) = start_input(&app, "2 L 1 A1 A2 B1 B2 C4 D5 E3 E4 E5").await;
    let run = completed(&app, start["run_id"].as_str().unwrap()).await;
    assert!(run["result"]["travel"].is_null());
}

#[tokio::test]
async fn the_bats_demo_is_a_successful_evolved_run_without_consuming_an_attempt() {
    let app = router(AppState::memory());
    let (status, start) = request(&app, "POST", "/api/demos/bats", Some(json!({}))).await;
    assert_eq!(status, StatusCode::ACCEPTED);
    let run = completed(&app, start["run_id"].as_str().unwrap()).await;
    assert!(
        run["result"]["median_arrivals"].as_u64().unwrap() > 0,
        "{run}"
    );
    let (_, state) = request(&app, "GET", "/api/state", None).await;
    assert!(state["teams"]
        .as_array()
        .unwrap()
        .iter()
        .all(|team| team["run"].is_null()));
}

#[tokio::test]
async fn two_confirmations_reserve_the_same_attempt_only_once() {
    let app = router(AppState::memory());
    let (_, preview) = request(
        &app,
        "POST",
        "/api/preview",
        Some(json!({"session":"Пи1","input":"3 L 1 P3"})),
    )
    .await;
    let body =
        json!({"session":"Пи1","draft_id":preview["draft"]["id"],"submission":preview["draft"]});
    let (left, right) = tokio::join!(
        request(&app, "POST", "/api/run", Some(body.clone())),
        request(&app, "POST", "/api/run", Some(body))
    );
    let mut statuses = [left.0.as_u16(), right.0.as_u16()];
    statuses.sort_unstable();
    assert_eq!(statuses, [202, 409]);
    let rejected = if left.0 == StatusCode::CONFLICT {
        left.1
    } else {
        right.1
    };
    assert_eq!(rejected["error"]["code"], "duplicate_attempt");
}

#[tokio::test]
async fn invalid_input_leaves_the_attempt_available_for_a_corrected_submission() {
    let app = router(AppState::memory());
    let (status, _) = request(
        &app,
        "POST",
        "/api/preview",
        Some(json!({"session":"Пи1","input":"1 L 1 A1 A1"})),
    )
    .await;
    assert_eq!(status, StatusCode::BAD_REQUEST);
    let (status, started) = start_input(&app, "1 L 1 P1").await;
    assert_eq!(status, StatusCode::ACCEPTED);
    let run = completed(&app, started["run_id"].as_str().unwrap()).await;
    assert_eq!(run["result"]["peak_population"], 4);
}

#[tokio::test]
async fn restart_recovers_the_same_runner_result_and_duplicate_protection() {
    let unique = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .unwrap()
        .as_nanos();
    let directory = std::env::temp_dir().join(format!(
        "db2-runtime-recovery-{}-{unique}",
        std::process::id()
    ));
    let app = router(AppState::open(&directory).unwrap());
    let (_, started) = start_input(&app, "4 L 2 P3").await;
    let id = started["run_id"].as_str().unwrap();
    completed(&app, id).await;
    drop(app);
    let recovered = router(AppState::open(&directory).unwrap());
    let (_, state) = request(&recovered, "GET", "/api/state", None).await;
    assert_eq!(state["teams"][3]["run"]["id"], id);
    let (status, _) = start_input(&recovered, "4 L 2 P1").await;
    assert_eq!(status, StatusCode::CONFLICT);
    let (_, second_group) =
        request(&recovered, "GET", "/api/state?session=%D0%9F%D0%B82", None).await;
    assert!(second_group["teams"][3]["run"].is_null());
    drop(recovered);
    std::fs::remove_dir_all(directory).unwrap();
}

#[tokio::test]
async fn the_six_runners_finish_independently_without_sending_frames_in_state_polls() {
    let app = router(AppState::memory());
    let mut ids = Vec::new();
    for team in 1..=6 {
        let (status, start) = start_input(&app, &format!("{team} L 1 P3")).await;
        assert_eq!(status, StatusCode::ACCEPTED);
        ids.push(start["run_id"].as_str().unwrap().to_string());
    }
    for id in &ids {
        assert_eq!(completed(&app, id).await["result"]["pulse_period"], 2);
    }
    let (_, state) = request(&app, "GET", "/api/state", None).await;
    for (team, id) in state["teams"].as_array().unwrap().iter().zip(ids) {
        assert_eq!(team["run"]["id"], id);
        assert!(team["run"].get("result").is_none());
    }
    assert!(state.to_string().len() < 2048);
}

#[tokio::test]
async fn a_breeding_example_changes_every_mutated_gene_and_keeps_other_inherited_moves() {
    let app = router(AppState::memory());
    let (_, start) = start_input(&app, "1 E 1 3 2").await;
    let id = start["run_id"].as_str().unwrap();
    completed(&app, id).await;
    let (_, replay) = request(
        &app,
        "GET",
        &format!("/api/runs/{id}/replay?repeat=0&generation=1"),
        None,
    )
    .await;
    let example = &replay["breeding_example"];
    let split = example["crossover_at"].as_u64().unwrap() as usize;
    let mutated = example["mutated_indices"].as_array().unwrap();
    assert!(!mutated.is_empty());
    for index in 0..120 {
        let inherited = &example["parent_genomes"][usize::from(index >= split)][index];
        let child = &example["child_genome"][index];
        if mutated.contains(&json!(index)) {
            assert_ne!(child, inherited);
        } else {
            assert_eq!(child, inherited);
        }
    }
}
