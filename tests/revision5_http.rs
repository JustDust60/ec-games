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

#[tokio::test]
async fn bounded_experiments_reject_invalid_work_without_computing_a_team_run() {
    let app = router(AppState::memory());
    for search in [
        json!({"generations":0,"horizon":192}),
        json!({"generations":64,"horizon":100000}),
    ] {
        let response = app
            .clone()
            .oneshot(
                Request::builder()
                    .method("POST")
                    .uri("/api/bats/experiment")
                    .header("content-type", "application/json")
                    .body(Body::from(
                        json!({"controller":"rules","family":"branches","seed":2,
            "recipe":{"mutation":2,"selection":2,"echo":2,"pace":2},"search":search})
                        .to_string(),
                    ))
                    .unwrap(),
            )
            .await
            .unwrap();
        assert_eq!(response.status(), StatusCode::BAD_REQUEST);
        let body: Value =
            serde_json::from_slice(&to_bytes(response.into_body(), 1024 * 1024).await.unwrap())
                .unwrap();
        assert_eq!(body["error"]["code"], "invalid_experiment");
    }
}

#[tokio::test]
async fn a_larger_recurrent_candidate_evolves_actual_inherited_values_and_reset_bounded_state() {
    let app = router(AppState::memory());
    let response = app
        .oneshot(
            Request::builder()
                .method("POST")
                .uri("/api/bats/experiment")
                .header("content-type", "application/json")
                .body(Body::from(
                    json!({"controller":"memory","family":"branches","seed":2,
            "recipe":{"mutation":2,"selection":2,"echo":2,"pace":2},
            "search":{"generations":16,"horizon":192},"generation":1})
                    .to_string(),
                ))
                .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(response.status(), StatusCode::OK);
    let body: Value = serde_json::from_slice(
        &to_bytes(response.into_body(), 64 * 1024 * 1024)
            .await
            .unwrap(),
    )
    .unwrap();
    let units = body["result"]["controller"]["hidden_units"]
        .as_u64()
        .unwrap();
    assert!(units > 4);
    let replay = &body["replay"];
    assert_eq!(replay["best_genome"]["kind"], "memory");
    assert!(replay["best_genome"]["values"].as_array().unwrap().len() > 57);
    let observations = replay["leader_trace"]["observations"].as_array().unwrap();
    assert!(observations[0]["controller_state"]
        .as_array()
        .unwrap()
        .iter()
        .all(|x| x.as_f64() == Some(0.0)));
    assert!(observations.iter().skip(1).any(|o| o["controller_state"]
        .as_array()
        .unwrap()
        .iter()
        .any(|x| x.as_f64().unwrap().abs() > 0.001)));
    assert!(observations
        .iter()
        .all(|o| o["controller_state"].as_array().unwrap().len() == units as usize));
    assert!(!replay["breeding_example"]["parent_genomes"][0]["values"]
        .as_array()
        .unwrap()
        .is_empty());
}

#[tokio::test]
async fn a_schedule_pilot_changes_real_offspring_while_keeping_the_same_random_initial_parents() {
    let app = router(AppState::memory());
    let mut outcomes = vec![];
    for floor in [0.0, 0.12] {
        let response=app.clone().oneshot(Request::builder().method("POST").uri("/api/bats/experiment")
            .header("content-type","application/json")
            .body(Body::from(json!({"controller":"rules","family":"branches","seed":2,
                "recipe":{"mutation":2,"selection":2,"echo":2,"pace":2},
                "search":{"generations":16,"horizon":96,"mutation_floor":[floor,floor,floor]},"generation":1}).to_string())).unwrap()).await.unwrap();
        assert_eq!(response.status(), StatusCode::OK);
        let body: Value = serde_json::from_slice(
            &to_bytes(response.into_body(), 64 * 1024 * 1024)
                .await
                .unwrap(),
        )
        .unwrap();
        assert!(
            (body["result"]["budgets"]["mutation_floor"][1]
                .as_f64()
                .unwrap()
                - floor)
                .abs()
                < 0.00001
        );
        outcomes.push(body);
    }
    assert_eq!(
        outcomes[0]["replay"]["breeding_example"]["parent_genomes"],
        outcomes[1]["replay"]["breeding_example"]["parent_genomes"]
    );
    assert_ne!(
        outcomes[0]["replay"]["breeding_example"]["child_genome"]["values"],
        outcomes[1]["replay"]["breeding_example"]["child_genome"]["values"]
    );
}

#[tokio::test]
async fn a_resource_pilot_reports_the_actual_resource_budget_used_by_every_trace() {
    let app = router(AppState::memory());
    let response = app
        .oneshot(
            Request::builder()
                .method("POST")
                .uri("/api/bats/experiment")
                .header("content-type", "application/json")
                .body(Body::from(
                    json!({"controller":"rules","family":"branches","seed":2,
            "recipe":{"mutation":3,"selection":3,"echo":3,"pace":2},
            "search":{"generations":16,"horizon":192,"hunger_limit":180.0}})
                    .to_string(),
                ))
                .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(response.status(), StatusCode::OK);
    let body: Value = serde_json::from_slice(
        &to_bytes(response.into_body(), 64 * 1024 * 1024)
            .await
            .unwrap(),
    )
    .unwrap();
    assert_eq!(body["result"]["course"]["hunger"]["limit"], 180.0);
    assert_eq!(body["replay"]["course"], body["result"]["course"]);
    assert!(body["replay"]["individuals"]
        .as_array()
        .unwrap()
        .iter()
        .flat_map(|bat| bat["hunger"].as_array().unwrap())
        .all(|n| n.as_f64().unwrap() <= 180.0));
}

#[tokio::test]
async fn conditional_start_variation_is_seeded_local_and_exactly_replayed() {
    let app = router(AppState::memory());
    let mut bodies = vec![];
    for _ in 0..2 {
        let response = app
            .clone()
            .oneshot(
                Request::builder()
                    .method("POST")
                    .uri("/api/bats/experiment")
                    .header("content-type", "application/json")
                    .body(Body::from(
                        json!({"controller":"rules","family":"branches","seed":2,
                "recipe":{"mutation":2,"selection":2,"echo":2,"pace":2},
                "search":{"generations":16,"horizon":96,"start_spread":2},"generation":1})
                        .to_string(),
                    ))
                    .unwrap(),
            )
            .await
            .unwrap();
        assert_eq!(response.status(), StatusCode::OK);
        bodies.push(
            serde_json::from_slice::<Value>(
                &to_bytes(response.into_body(), 64 * 1024 * 1024)
                    .await
                    .unwrap(),
            )
            .unwrap(),
        );
    }
    let flights = bodies[0]["replay"]["individuals"].as_array().unwrap();
    let start = &bodies[0]["result"]["course"]["start"];
    let positions = flights
        .iter()
        .map(|b| b["points"][0].to_string())
        .collect::<std::collections::BTreeSet<_>>();
    assert!(positions.len() > 1);
    for bat in flights {
        for axis in 0..2 {
            assert!(
                (bat["points"][0][axis].as_i64().unwrap() - start[axis].as_i64().unwrap()).abs()
                    <= 2
            );
        }
    }
    assert_eq!(
        bodies[0]["replay"]["individuals"],
        bodies[1]["replay"]["individuals"]
    );
    assert_eq!(
        bodies[0]["result"]["progress"],
        bodies[1]["result"]["progress"]
    );
}

#[tokio::test]
async fn classroom_calculation_progress_tracks_real_completed_generations() {
    let app = router(AppState::memory());
    let response = app
        .clone()
        .oneshot(
            Request::builder()
                .method("POST")
                .uri("/api/demos/bats")
                .body(Body::empty())
                .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(response.status(), StatusCode::ACCEPTED);
    let started: Value =
        serde_json::from_slice(&to_bytes(response.into_body(), 1024 * 1024).await.unwrap())
            .unwrap();
    let path = format!("/api/runs/{}", started["run_id"].as_str().unwrap());
    let mut previous = 0;
    let mut observed_incomplete = false;
    for _ in 0..1000 {
        let response = app
            .clone()
            .oneshot(Request::builder().uri(&path).body(Body::empty()).unwrap())
            .await
            .unwrap();
        let run: Value = serde_json::from_slice(
            &to_bytes(response.into_body(), 64 * 1024 * 1024)
                .await
                .unwrap(),
        )
        .unwrap();
        let progress = &run["calculation_progress"];
        let completed = progress["completed"]
            .as_u64()
            .expect("actual calculation progress");
        let total = progress["total"].as_u64().unwrap();
        assert!(completed >= previous && completed <= total);
        previous = completed;
        if run["status"] == "complete" {
            assert_eq!(completed, total);
            assert_eq!(
                total,
                run["result"]["progress"].as_array().unwrap().len() as u64
            );
            assert!(observed_incomplete);
            return;
        }
        observed_incomplete = true;
        tokio::time::sleep(std::time::Duration::from_millis(5)).await;
    }
    panic!("bounded demo calculation did not complete");
}

#[tokio::test]
async fn teacher_benchmarks_are_cached_scoped_metadata_without_solutions_in_wall_state() {
    let app = router(AppState::memory());
    async fn get(app: &axum::Router, path: &str) -> Value {
        let response = app
            .clone()
            .oneshot(Request::builder().uri(path).body(Body::empty()).unwrap())
            .await
            .unwrap();
        assert_eq!(response.status(), StatusCode::OK);
        serde_json::from_slice(
            &to_bytes(response.into_body(), 64 * 1024 * 1024)
                .await
                .unwrap(),
        )
        .unwrap()
    }
    let before = get(&app, "/api/state").await;
    let benchmarks = get(&app, "/api/bats/benchmarks").await;
    assert_eq!(benchmarks["teams"].as_array().unwrap().len(), 6);
    assert_eq!(benchmarks["starts"], before["settings"]["seeds"]);
    assert_eq!(benchmarks["checked_target"], 30);
    assert!(benchmarks["engine_fingerprint"].as_str().unwrap().len() == 64);
    for (index, team) in benchmarks["teams"].as_array().unwrap().iter().enumerate() {
        assert_eq!(team["team"], index + 1);
        assert_eq!(
            team["course_id"],
            before["settings"]["courses"][index]["id"]
        );
        let serialized = before["settings"]["courses"][index]["qualification"].to_string();
        assert!(!serialized.contains("\"recipe\":"));
        assert!(!serialized.contains("default_recipe"));
    }
    let after = get(&app, "/api/state").await;
    for field in ["revision", "teams", "settings", "display", "unassigned"] {
        assert_eq!(
            before[field], after[field],
            "a teacher lookup must not evolve or alter {field}"
        );
    }
}

#[tokio::test]
async fn recurrent_teaching_metadata_describes_every_actual_inherited_value() {
    let app = router(AppState::memory());
    let response=app.oneshot(Request::builder().method("POST").uri("/api/bats/experiment").header("content-type","application/json").body(Body::from(json!({"controller":"recurrent","family":"branches","seed":2,"recipe":{"mutation":2,"selection":2,"echo":2,"pace":2},"search":{"generations":16,"horizon":96},"generation":1}).to_string())).unwrap()).await.unwrap();
    assert_eq!(response.status(), StatusCode::OK);
    let body: Value = serde_json::from_slice(
        &to_bytes(response.into_body(), 64 * 1024 * 1024)
            .await
            .unwrap(),
    )
    .unwrap();
    let actual = body["replay"]["best_genome"]["values"].as_array().unwrap();
    let controller = &body["replay"]["controller"];
    let labels = controller["full_labels"]
        .as_array()
        .expect("actual inherited value labels");
    assert_eq!(labels.len(), actual.len());
    assert_eq!(
        body["replay"]["best_genome"]["labels"],
        controller["full_labels"]
    );
    assert!(labels.len() > controller["labels"].as_array().unwrap().len());
    assert!(labels
        .iter()
        .all(|label| label.as_str().is_some_and(|s| !s.is_empty())));
    let mut covered = controller["layout"]
        .as_array()
        .unwrap()
        .iter()
        .flat_map(|group| group["indices"].as_array().unwrap())
        .map(|i| i.as_u64().unwrap())
        .collect::<Vec<_>>();
    covered.sort_unstable();
    assert_eq!(covered, (0..actual.len() as u64).collect::<Vec<_>>());
}

#[tokio::test]
async fn generated_map_evidence_contains_three_actual_solutions_for_every_allowed_start() {
    let app = router(AppState::memory());
    async fn experiment(app: &axum::Router, request: Value) -> Value {
        let response = app
            .clone()
            .oneshot(
                Request::builder()
                    .method("POST")
                    .uri("/api/bats/experiment")
                    .header("content-type", "application/json")
                    .body(Body::from(request.to_string()))
                    .unwrap(),
            )
            .await
            .unwrap();
        assert_eq!(response.status(), StatusCode::OK);
        serde_json::from_slice(
            &to_bytes(response.into_body(), 64 * 1024 * 1024)
                .await
                .unwrap(),
        )
        .unwrap()
    }
    let audit=experiment(&app,json!({"controller":"recurrent","family":"branches","seed":5,"recipe":{"mutation":2,"selection":2,"echo":2,"pace":2},"qualify":true})).await;
    assert_eq!(audit["accepted"], true);
    assert_eq!(
        audit["course"]["qualification"]["slow_feasible"], true,
        "a presented level needs an actual slow resource-feasibility witness"
    );
    let records = audit["evidence"]["recipes"].as_array().unwrap();
    assert!(records.iter().any(|r| r["recipe"]["pace"] == 1
        && r["repeats"]
            .as_array()
            .unwrap()
            .iter()
            .flat_map(|counts| counts.as_array().unwrap())
            .any(|count| count.as_u64().unwrap() > 0)));
    let starts = audit["evidence"]["development_starts"].as_array().unwrap();
    for (index, seeds) in starts.iter().enumerate() {
        let passing = records
            .iter()
            .filter(|r| r["medians"][index].as_u64().unwrap() >= 30)
            .collect::<Vec<_>>();
        assert!(passing.len() >= 3);
        let record = passing[0];
        let result=experiment(&app,json!({"controller":"recurrent","family":"branches","seed":5,"recipe":record["recipe"],"seeds":seeds,"replay":false})).await;
        assert_eq!(
            result["result"]["median_arrivals"],
            record["medians"][index]
        );
        let actual = result["result"]["repeats"]
            .as_array()
            .unwrap()
            .iter()
            .map(|r| r["arrivals"].clone())
            .collect::<Vec<_>>();
        assert_eq!(json!(actual), record["repeats"][index]);
    }
}

#[tokio::test]
#[ignore = "expensive full native certificate audit; run before source freeze"]
async fn initial_certificate_can_retain_the_complete_menu_on_all_declared_triplets() {
    let app = router(AppState::memory());
    let response=app.oneshot(Request::builder().method("POST").uri("/api/bats/experiment").header("content-type","application/json").body(Body::from(json!({"controller":"recurrent","family":"branches","seed":5,"recipe":{"mutation":2,"selection":2,"echo":2,"pace":2},"qualify":true,"full_menu":true}).to_string())).unwrap()).await.unwrap();
    assert_eq!(response.status(), StatusCode::OK);
    let audit: Value = serde_json::from_slice(
        &to_bytes(response.into_body(), 64 * 1024 * 1024)
            .await
            .unwrap(),
    )
    .unwrap();
    assert_eq!(audit["accepted"], true);
    assert_eq!(audit["evidence"]["recipes"].as_array().unwrap().len(), 81);
    assert_eq!(
        audit["evidence"]["development_starts"]
            .as_array()
            .unwrap()
            .len(),
        3
    );
    assert_eq!(
        audit["course"]["qualification"]["fingerprint"]
            .as_str()
            .unwrap()
            .len(),
        64
    );
}

#[tokio::test]
async fn all_initial_defaults_reproduce_their_hidden_certificate_on_each_allowed_triplet() {
    let app = router(AppState::memory());
    async fn call(app: &axum::Router, method: &str, path: &str, body: Value) -> Value {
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
        assert!(response.status().is_success(), "{}", response.status());
        serde_json::from_slice(
            &to_bytes(response.into_body(), 64 * 1024 * 1024)
                .await
                .unwrap(),
        )
        .unwrap()
    }
    for triplet in 0..3 {
        let benchmarks = call(&app, "GET", "/api/bats/benchmarks", Value::Null).await;
        assert_eq!(
            benchmarks["ready"], true,
            "initial certificates must match the frozen engine"
        );
        let mut runs = vec![];
        let state = call(&app, "GET", "/api/state", Value::Null).await;
        for (index, team) in benchmarks["teams"].as_array().unwrap().iter().enumerate() {
            assert_eq!(team["certified"], true);
            assert_eq!(team["profile_matches_current"], true);
            let certificate = &state["settings"]["courses"][index]["qualification"];
            assert_eq!(certificate["slow_feasible"], true);
            assert!(certificate["dead_ends"].as_u64().unwrap() >= 3);
            assert!(certificate["physical_shortest"].as_u64().unwrap() <= 192);
            let passing = team["passing_recipes"].as_array().unwrap();
            assert!(passing.len() >= 3);
            if triplet == 0 {
                assert_eq!(team["benchmarks"].as_array().unwrap().len(), 3);
            }
            for benchmark in team["benchmarks"].as_array().unwrap() {
                let mut raw = benchmark["repeats"]
                    .as_array()
                    .unwrap()
                    .iter()
                    .map(|repeat| repeat["arrivals"].as_u64().unwrap())
                    .collect::<Vec<_>>();
                assert_eq!(raw.len(), 3);
                raw.sort_unstable();
                assert_eq!(benchmark["median_arrivals"], raw[1]);
                let range = match benchmark["band"].as_str().unwrap() {
                    "passing" => 30..=44,
                    "middle" => 45..=64,
                    "strong" => 65..=80,
                    other => panic!("unknown teacher score band: {other}"),
                };
                assert!(range.contains(&raw[1]));
                let retained = passing
                    .iter()
                    .find(|record| record["recipe"] == benchmark["recipe"])
                    .expect("teacher examples must come from this start's retained evidence");
                assert_eq!(retained["repeats"], benchmark["repeats"]);
                assert_eq!(retained["median_arrivals"], benchmark["median_arrivals"]);
            }
            let recipe = &team["default_recipe"];
            let expected = passing
                .iter()
                .find(|p| p["recipe"] == *recipe)
                .unwrap()
                .clone();
            let input = format!(
                "{} E {} {} {} {}",
                team["team"],
                recipe["mutation"],
                recipe["selection"],
                recipe["echo"],
                recipe["pace"]
            );
            let preview = call(&app, "POST", "/api/preview", json!({"input":input})).await;
            let started = call(
                &app,
                "POST",
                "/api/run",
                json!({"draft_id":preview["draft"]["id"],"submission":preview["draft"]}),
            )
            .await;
            runs.push((started["run_id"].as_str().unwrap().to_owned(), expected));
        }
        for (id, expected) in runs {
            let begun = std::time::Instant::now();
            loop {
                let run = call(&app, "GET", &format!("/api/runs/{id}"), Value::Null).await;
                assert_ne!(run["status"], "failed", "{run}");
                if run["status"] == "complete" {
                    assert_eq!(
                        run["result"]["median_arrivals"],
                        expected["median_arrivals"]
                    );
                    assert_eq!(run["result"]["repeats"], expected["repeats"]);
                    assert_eq!(run["result"]["seeds"], benchmarks["starts"]);
                    assert!(run["result"]["median_arrivals"].as_u64().unwrap() >= 30);
                    break;
                }
                assert!(begun.elapsed().as_secs_f64() < 10.5, "run deadline missing");
                tokio::time::sleep(std::time::Duration::from_millis(10)).await;
            }
        }
        call(&app, "POST", "/api/settings/shuffle", json!({})).await;
    }
    call(
        &app,
        "POST",
        "/api/settings/bats",
        json!({"hunger":"off","target":80}),
    )
    .await;
    let practice = call(&app, "GET", "/api/bats/benchmarks", Value::Null).await;
    assert_eq!(practice["checked_target"], 30);
    assert!(practice["teams"]
        .as_array()
        .unwrap()
        .iter()
        .all(|t| t["profile_matches_current"] == false));
}

#[tokio::test]
async fn a_long_foraging_profile_uses_a_farther_generated_exit_without_replacing_its_maze() {
    let app = router(AppState::memory());
    let mut courses = vec![];
    for generator in ["classic", "long_foraging"] {
        let response=app.clone().oneshot(Request::builder().method("POST").uri("/api/bats/experiment").header("content-type","application/json").body(Body::from(json!({"controller":"recurrent","family":"foraging","seed":700003,"recipe":{"mutation":1,"selection":1,"echo":1,"pace":1},"generator":generator,"inspect_only":true}).to_string())).unwrap()).await.unwrap();
        assert_eq!(response.status(), StatusCode::OK);
        let body: Value = serde_json::from_slice(
            &to_bytes(response.into_body(), 64 * 1024 * 1024)
                .await
                .unwrap(),
        )
        .unwrap();
        assert_eq!(
            body["course"]["qualification"]["generator_profile"],
            generator
        );
        courses.push(body["course"].clone());
    }
    assert_eq!(courses[0]["walls"], courses[1]["walls"]);
    assert_eq!(courses[0]["start"], courses[1]["start"]);
    assert_ne!(courses[0]["target"], courses[1]["target"]);
    assert!(
        courses[1]["qualification"]["room_route"].as_u64().unwrap()
            > courses[0]["qualification"]["room_route"].as_u64().unwrap()
    );
}

#[tokio::test]
async fn generated_passage_runes_charge_real_flights_without_replacing_the_long_maze() {
    let app = router(AppState::memory());
    let mut bodies = vec![];
    for generator in ["long_foraging", "passage_runes"] {
        let response=app.clone().oneshot(Request::builder().method("POST").uri("/api/bats/experiment").header("content-type","application/json").body(Body::from(json!({"controller":"recurrent","family":"foraging","seed":700003,"recipe":{"mutation":2,"selection":2,"echo":2,"pace":2},"generator":generator,"search":{"generations":16},"generation":1}).to_string())).unwrap()).await.unwrap();
        assert_eq!(response.status(), StatusCode::OK);
        bodies.push(
            serde_json::from_slice::<Value>(
                &to_bytes(response.into_body(), 64 * 1024 * 1024)
                    .await
                    .unwrap(),
            )
            .unwrap(),
        );
    }
    let plain = &bodies[0]["result"]["course"];
    let runes = &bodies[1]["result"]["course"];
    for field in ["walls", "start", "target", "food"] {
        assert_eq!(plain[field], runes[field]);
    }
    assert_ne!(plain["runes"], runes["runes"]);
    assert!(bodies[1]["replay"]["individuals"].as_array().unwrap().iter().any(|bat| {
        let hunger=bat["hunger"].as_array().unwrap();
        hunger.windows(2).any(|pair|pair[1].as_f64().unwrap()-pair[0].as_f64().unwrap()>2.0)
    }),"visible passage runes must actually consume hunger beyond the1.9 ordinary two-cell decision");
}

#[tokio::test]
async fn far_echo_energy_is_paid_and_reported_by_actual_two_cell_flights() {
    let app = router(AppState::memory());
    let response=app.oneshot(Request::builder().method("POST").uri("/api/bats/experiment").header("content-type","application/json").body(Body::from(json!({"controller":"recurrent","family":"branches","seed":2,"recipe":{"mutation":1,"selection":1,"echo":3,"pace":2},"search":{"generations":16},"generation":1}).to_string())).unwrap()).await.unwrap();
    assert_eq!(response.status(), StatusCode::OK);
    let body: Value = serde_json::from_slice(
        &to_bytes(response.into_body(), 64 * 1024 * 1024)
            .await
            .unwrap(),
    )
    .unwrap();
    assert!((body["result"]["traits"]["echo_cost"].as_f64().unwrap() - 1.0).abs() < 1e-9);
    assert!(
        body["replay"]["individuals"]
            .as_array()
            .unwrap()
            .iter()
            .any(|bat| {
                let points = bat["points"].as_array().unwrap();
                if points.len() < 2 {
                    return false;
                }
                let stride = (0..2)
                    .map(|axis| {
                        (points[1][axis].as_i64().unwrap() - points[0][axis].as_i64().unwrap())
                            .abs()
                    })
                    .max()
                    .unwrap();
                let hunger = bat["hunger"].as_array().unwrap();
                stride == 2
                    && (hunger[1].as_f64().unwrap() - hunger[0].as_f64().unwrap() - 2.5).abs()
                        < 1e-6
            }),
        "a plain two-cell flight must pay1.0 echo +1.5 movement"
    );
}

#[tokio::test]
async fn a_deeper_seeded_castle_keeps_a_slow_recovery_budget() {
    let app = router(AppState::memory());
    let mut courses = vec![];
    for _ in 0..2 {
        let response=app.clone().oneshot(Request::builder().method("POST").uri("/api/bats/experiment").header("content-type","application/json").body(Body::from(json!({"controller":"recurrent","family":"corridors","seed":700002,"recipe":{"mutation":1,"selection":1,"echo":1,"pace":1},"generator":"deep_castle","inspect_only":true}).to_string())).unwrap()).await.unwrap();
        assert_eq!(response.status(), StatusCode::OK);
        let body: Value = serde_json::from_slice(
            &to_bytes(response.into_body(), 64 * 1024 * 1024)
                .await
                .unwrap(),
        )
        .unwrap();
        let distance = body["course"]["qualification"]["physical_shortest"]
            .as_u64()
            .unwrap();
        assert!(
            distance > 107,
            "the old107-step corridor is the retained reference"
        );
        assert!(
            body["budgets"]["horizon"].as_u64().unwrap() - distance >= 32,
            "slow flight needs genuine recovery slack"
        );
        courses.push(body["course"].clone());
    }
    assert_eq!(
        courses[0], courses[1],
        "seeded topology and exits must reproduce"
    );
}

#[tokio::test]
async fn branching_exit_depth_extends_the_same_seeded_castle_for_both_original_maps() {
    let app = router(AppState::memory());
    for seed in [2, 5] {
        let mut courses = vec![];
        for generator in ["passage_runes", "balanced_castle"] {
            let response=app.clone().oneshot(Request::builder().method("POST").uri("/api/bats/experiment").header("content-type","application/json").body(Body::from(json!({"controller":"recurrent","family":"branches","seed":seed,"recipe":{"mutation":1,"selection":1,"echo":1,"pace":1},"generator":generator,"inspect_only":true}).to_string())).unwrap()).await.unwrap();
            assert_eq!(response.status(), StatusCode::OK);
            let body: Value = serde_json::from_slice(
                &to_bytes(response.into_body(), 64 * 1024 * 1024)
                    .await
                    .unwrap(),
            )
            .unwrap();
            courses.push(body["course"].clone());
        }
        for field in ["walls", "start"] {
            assert_eq!(courses[0][field], courses[1][field]);
        }
        assert_ne!(courses[0]["target"], courses[1]["target"]);
        assert!(
            courses[1]["qualification"]["room_route"].as_u64().unwrap()
                > courses[0]["qualification"]["room_route"].as_u64().unwrap()
        );
    }
}

#[tokio::test]
async fn regular_foraging_places_route_food_and_offroute_rewards_without_replacing_the_castle() {
    use std::collections::{BTreeSet, VecDeque};
    let app = router(AppState::memory());
    for (family, seed) in [
        ("foraging", 900002),
        ("foraging", 900004),
        ("corridors", 900001),
        ("branches", 2),
    ] {
        let mut courses = vec![];
        for generator in ["balanced_castle", "regular_foraging"] {
            let response=app.clone().oneshot(Request::builder().method("POST").uri("/api/bats/experiment").header("content-type","application/json").body(Body::from(json!({"controller":"recurrent","family":family,"seed":seed,"recipe":{"mutation":1,"selection":2,"echo":2,"pace":1},"generator":generator,"inspect_only":true}).to_string())).unwrap()).await.unwrap();
            assert_eq!(response.status(), StatusCode::OK);
            let body: Value = serde_json::from_slice(
                &to_bytes(response.into_body(), 64 * 1024 * 1024)
                    .await
                    .unwrap(),
            )
            .unwrap();
            assert_eq!(
                body["course"]["qualification"]["generator_profile"],
                generator
            );
            courses.push(body["course"].clone());
        }
        for field in [
            "walls",
            "start",
            "target",
            "runes",
            "hunger",
            "target_radius",
        ] {
            assert_eq!(
                courses[0][field], courses[1][field],
                "{family}/{seed}/{field}"
            );
        }
        if family != "foraging" {
            assert_eq!(courses[0]["food"], courses[1]["food"]);
            continue;
        }
        let course = &courses[1];
        assert_eq!(course["qualification"]["room_route"], 9);
        assert_eq!(course["food"].as_array().unwrap().len(), 6);
        let blocked = |x: i64, y: i64| {
            course["walls"].as_array().unwrap().iter().any(|r| {
                x >= r[0].as_i64().unwrap()
                    && x <= r[0].as_i64().unwrap() + r[2].as_i64().unwrap()
                    && y >= r[1].as_i64().unwrap()
                    && y <= r[1].as_i64().unwrap() + r[3].as_i64().unwrap()
            })
        };
        let mut graph = vec![vec![]; 20];
        for row in 0..4usize {
            for col in 0..5usize {
                let at = row * 5 + col;
                for (other, vertical) in [(at + 1, true), (at + 5, false)] {
                    if (vertical && col == 4) || (!vertical && row == 3) {
                        continue;
                    }
                    let passage = (1..20).any(|offset| {
                        (0..3).all(|wide| {
                            let (x, y) = if vertical {
                                (col * 20 + 19 + wide, row * 20 + offset)
                            } else {
                                (col * 20 + offset, row * 20 + 19 + wide)
                            };
                            !blocked(x as i64, y as i64)
                        })
                    });
                    if passage {
                        graph[at].push(other);
                        graph[other].push(at);
                    }
                }
            }
        }
        let room =
            |p: &Value| (p[1].as_u64().unwrap() / 20 * 5 + p[0].as_u64().unwrap() / 20) as usize;
        let start = room(&course["start"]);
        let target = room(&course["target"]);
        let foods = course["food"]
            .as_array()
            .unwrap()
            .iter()
            .map(|f| room(&f["position"]))
            .collect::<BTreeSet<_>>();
        assert_eq!(foods.len(), 6);
        assert_eq!(foods.iter().filter(|&&at| graph[at].len() == 1).count(), 2);
        let mut distance = [usize::MAX; 20];
        distance[start] = 0;
        let mut queue = VecDeque::from([start]);
        while let Some(at) = queue.pop_front() {
            for &other in &graph[at] {
                if distance[other] == usize::MAX {
                    distance[other] = distance[at] + 1;
                    queue.push_back(other);
                }
            }
        }
        let mut paths = vec![vec![target]];
        let mut valid = false;
        while let Some(mut path) = paths.pop() {
            let at = *path.last().unwrap();
            if at == start {
                path.reverse();
                let expected = path
                    .iter()
                    .enumerate()
                    .filter(|(i, _)| *i > 0 && *i < path.len() - 1 && *i % 2 == 0)
                    .map(|(_, room)| *room)
                    .collect::<BTreeSet<_>>();
                if expected.is_subset(&foods)
                    && foods
                        .difference(&expected)
                        .all(|room| !path.contains(room) && graph[*room].len() == 1)
                {
                    valid = true;
                    break;
                }
            } else {
                for &other in &graph[at] {
                    if distance[other] + 1 == distance[at] {
                        let mut previous = path.clone();
                        previous.push(other);
                        paths.push(previous);
                    }
                }
            }
        }
        assert!(valid,"regular rewards must follow an actual shortest room route and two distinct off-route dead ends");
    }
    let response=app.oneshot(Request::builder().method("POST").uri("/api/bats/experiment").header("content-type","application/json").body(Body::from(json!({"controller":"recurrent","family":"foraging","seed":900002,"recipe":{"mutation":1,"selection":2,"echo":2,"pace":1},"generator":"regular_foraging","qualify":true}).to_string())).unwrap()).await.unwrap();
    assert_eq!(
        response.status(),
        StatusCode::BAD_REQUEST,
        "development profile must not certify classroom maps"
    );
}

#[tokio::test]
async fn an_experimental_256_generation_search_keeps_the_ordinary_128_generation_default() {
    let app = router(AppState::memory());
    let request = |generations| {
        Request::builder().method("POST").uri("/api/bats/experiment")
            .header("content-type", "application/json")
            .body(Body::from(json!({"controller":"recurrent","generator":"regular_foraging",
                "family":"corridors","seed":100,"recipe":{"mutation":1,"selection":2,"echo":3,"pace":2},
                "search":{"generations":generations,"horizon":192},"replay":false}).to_string())).unwrap()
    };
    let response = app.clone().oneshot(request(256)).await.unwrap();
    assert_eq!(response.status(), StatusCode::OK);
    let result: Value = serde_json::from_slice(
        &to_bytes(response.into_body(), 64 * 1024 * 1024)
            .await
            .unwrap(),
    )
    .unwrap();
    assert_eq!(result["result"]["budgets"]["generations"], 256);
    let progress = result["result"]["progress"].as_array().unwrap();
    assert_eq!(progress.len(), 256 * 3);
    for repeat in 0..3 {
        let actual = progress
            .iter()
            .filter(|p| p["repeat"] == repeat)
            .map(|p| p["generation"].as_u64().unwrap())
            .collect::<Vec<_>>();
        assert_eq!(actual, (1..=256).collect::<Vec<_>>());
    }
    let response = app
        .clone()
        .oneshot(
            Request::builder()
                .uri("/api/bats/benchmarks")
                .body(Body::empty())
                .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(response.status(), StatusCode::OK);
    let ordinary: Value = serde_json::from_slice(
        &to_bytes(response.into_body(), 16 * 1024 * 1024)
            .await
            .unwrap(),
    )
    .unwrap();
    assert_eq!(ordinary["budgets"]["generations"], 128);
    let response = app.oneshot(request(257)).await.unwrap();
    assert_eq!(response.status(), StatusCode::BAD_REQUEST);
}

#[tokio::test]
async fn actual_breeding_diagnostics_observe_local_checkpoint_copies_without_changing_the_run() {
    let app = router(AppState::memory());
    let mut outputs = vec![];
    for enabled in [false, true] {
        let response=app.clone().oneshot(Request::builder().method("POST").uri("/api/bats/experiment").header("content-type","application/json").body(Body::from(json!({"controller":"recurrent","generator":"regular_foraging","family":"corridors","seed":100,"recipe":{"mutation":1,"selection":2,"echo":3,"pace":2},"search":{"generations":16,"horizon":96},"replay":false,"breeding_diagnostics":enabled}).to_string())).unwrap()).await.unwrap();
        assert_eq!(response.status(), StatusCode::OK);
        let body: Value = serde_json::from_slice(
            &to_bytes(response.into_body(), 64 * 1024 * 1024)
                .await
                .unwrap(),
        )
        .unwrap();
        outputs.push(body);
    }
    for field in [
        "repeats",
        "median_arrivals",
        "progress",
        "budgets",
        "traits",
        "course",
    ] {
        assert_eq!(outputs[0]["result"][field], outputs[1]["result"][field]);
    }
    assert!(outputs[0].get("breeding_diagnostics").is_none());
    let diagnostic = &outputs[1]["breeding_diagnostics"];
    assert_eq!(diagnostic["schema"], "db2-breeding-diagnostic-v1");
    assert_eq!(diagnostic["normal_flight_evaluations"], 80 * 16 * 3);
    assert_eq!(diagnostic["extra_flight_evaluations"], 1476);
    assert_eq!(diagnostic["checkpoint_generations"], json!([4, 8, 12]));
    assert_eq!(diagnostic["child_indices"], json!([1, 20, 40, 79]));
    assert_eq!(diagnostic["normal_progress_matches"], true);
    assert_eq!(diagnostic["checkpoint_checks"].as_array().unwrap().len(), 9);
    assert!(diagnostic["checkpoint_checks"]
        .as_array()
        .unwrap()
        .iter()
        .all(|c| c["matches"] == true));
    let samples = diagnostic["samples"].as_array().unwrap();
    assert_eq!(samples.len(), 36);
    for sample in samples {
        assert_eq!(
            sample["child_generation"].as_u64().unwrap(),
            sample["generation"].as_u64().unwrap() + 1
        );
        assert!([1, 20, 40, 79].contains(&sample["child_index"].as_u64().unwrap()));
        let a = sample["parents"][0]["genome"]["values"].as_array().unwrap();
        let b = sample["parents"][1]["genome"]["values"].as_array().unwrap();
        let crossed = sample["crossed"]["genome"]["values"].as_array().unwrap();
        let child = sample["child"]["genome"]["values"].as_array().unwrap();
        assert_eq!(a.len(), 57);
        assert_eq!(crossed.len(), 57);
        assert_eq!(child.len(), 57);
        let split = sample["crossover_at"].as_u64().unwrap() as usize;
        assert_eq!(&crossed[..split], &a[..split]);
        assert_eq!(&crossed[split..], &b[split..]);
        let changed = crossed
            .iter()
            .zip(child)
            .enumerate()
            .filter(|(_, (before, after))| before != after)
            .map(|(index, _)| index)
            .collect::<Vec<_>>();
        assert_eq!(sample["changed_indices"], json!(changed));
        assert_eq!(
            sample["self_mating"],
            sample["parent_indices"][0] == sample["parent_indices"][1]
        );
        assert_eq!(sample["same_genome_parents"], a == b);
    }
}

#[tokio::test]
async fn tail_profiles_share_the_entire_early_population_and_rng_and_describe_one_real_parent() {
    let app = router(AppState::memory());
    async fn request(app: &axum::Router, profile: &str, generation: Option<usize>) -> Value {
        let response=app.clone().oneshot(Request::builder().method("POST").uri("/api/bats/experiment").header("content-type","application/json").body(Body::from(json!({"controller":"recurrent","generator":"regular_foraging","family":"corridors","seed":100,"recipe":{"mutation":1,"selection":2,"echo":3,"pace":2},"search":{"generations":16,"horizon":96,"breeding":profile,"breeding_proof":true},"replay":generation.is_some(),"generation":generation}).to_string())).unwrap()).await.unwrap();
        assert_eq!(response.status(), StatusCode::OK);
        serde_json::from_slice(
            &to_bytes(response.into_body(), 64 * 1024 * 1024)
                .await
                .unwrap(),
        )
        .unwrap()
    }
    let profiles = [
        "standard",
        "late_parent_a",
        "late_m1_gentle",
        "late_parent_a_gentle",
    ];
    let mut values = vec![];
    for profile in profiles {
        let value = request(&app, profile, None).await;
        assert_eq!(value["result"]["breeding"]["profile"], profile);
        assert_eq!(value["result"]["breeding"]["late_start_generation"], 12);
        assert_eq!(value["result"]["breeding_proof"]["prefix_generations"], 12);
        let late = value["result"]["breeding"]["schedule"]
            .as_array()
            .unwrap()
            .last()
            .unwrap();
        if profile.contains("gentle") {
            assert!((late["effective_chance"].as_f64().unwrap() - 0.03).abs() < 1e-6);
        }
        for origins in value["result"]["final_origins"].as_array().unwrap() {
            assert_eq!(origins["counts"]["elite"], 1);
            assert_eq!(
                origins["counts"][if profile.contains("parent_a") {
                    "single_parent"
                } else {
                    "crossover"
                }],
                79
            );
        }
        values.push(value);
    }
    for value in &values[1..] {
        let a = values[0]["result"]["progress"]
            .as_array()
            .unwrap()
            .iter()
            .filter(|p| p["generation"].as_u64().unwrap() <= 12)
            .collect::<Vec<_>>();
        let b = value["result"]["progress"]
            .as_array()
            .unwrap()
            .iter()
            .filter(|p| p["generation"].as_u64().unwrap() <= 12)
            .collect::<Vec<_>>();
        assert_eq!(a, b);
        for repeat in 0..3 {
            for field in [
                "prefix_population_hash",
                "prefix_rng_hash",
                "final_rng_hash",
            ] {
                assert_eq!(
                    values[0]["result"]["breeding_proof"]["repeats"][repeat][field],
                    value["result"]["breeding_proof"]["repeats"][repeat][field]
                );
            }
        }
    }
    assert_ne!(
        values[0]["result"]["breeding_proof"]["repeats"][0]["final_population_hash"],
        values[2]["result"]["breeding_proof"]["repeats"][0]["final_population_hash"]
    );
    for (generation, kind, parents) in [(1, "crossover", 2), (13, "single_parent", 1)] {
        let value = request(&app, "late_parent_a", Some(generation)).await;
        let example = &value["replay"]["breeding_example"];
        assert_eq!(example["inheritance_kind"], kind);
        assert_eq!(example["parent_indices"].as_array().unwrap().len(), parents);
        assert_eq!(example["parent_genomes"].as_array().unwrap().len(), parents);
        assert_eq!(example["drawn_parent_indices"].as_array().unwrap().len(), 2);
        if kind == "single_parent" {
            assert!(example["crossover_at"].is_null());
            assert_eq!(
                example["parent_indices"][0],
                example["drawn_parent_indices"][0]
            );
            assert!(example["consumed_crossover_at"].as_u64().unwrap() > 0);
            let parent = example["parent_genomes"][0]["values"].as_array().unwrap();
            let child = example["child_genome"]["values"].as_array().unwrap();
            let changed = example["mutated_indices"].as_array().unwrap();
            for (index, (a, b)) in parent.iter().zip(child).enumerate() {
                if !changed.contains(&json!(index)) {
                    assert_eq!(a, b);
                }
            }
        } else {
            assert!(example["crossover_at"].as_u64().unwrap() > 0);
        }
    }
}
