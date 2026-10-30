use axum::{
    body::{to_bytes, Body},
    http::{Request, StatusCode},
};
use ec_games::{router, AppState};
use serde_json::Value;
use tower::ServiceExt;

fn upload(image: &[u8], extra: &str) -> Request<Body> {
    let mut data =
        "--test-boundary\r\nContent-Disposition: form-data; name=\"session\"\r\n\r\nПи1\r\n"
            .as_bytes()
            .to_vec();
    if !extra.is_empty() {
        data.extend_from_slice(extra.as_bytes());
    }
    data.extend_from_slice(b"--test-boundary\r\nContent-Disposition: form-data; name=\"image\"; filename=\"sheet.png\"\r\nContent-Type: image/png\r\n\r\n");
    data.extend_from_slice(image);
    data.extend_from_slice(b"\r\n--test-boundary--\r\n");
    Request::builder()
        .method("POST")
        .uri("/api/scans")
        .header(
            "Content-Type",
            "multipart/form-data; boundary=test-boundary",
        )
        .body(Body::from(data))
        .unwrap()
}

#[tokio::test]
async fn an_unreadable_upload_is_rejected_without_a_draft() {
    let response = router(AppState::memory())
        .oneshot(upload(b"not an image", ""))
        .await
        .unwrap();
    assert_eq!(response.status(), StatusCode::BAD_REQUEST);
    let body = to_bytes(response.into_body(), 1024 * 1024).await.unwrap();
    let response: Value = serde_json::from_slice(&body).unwrap();
    assert_eq!(response["error"]["code"], "image_decode");
}

#[tokio::test]
async fn a_photo_at_the_file_size_limit_has_room_for_its_multipart_envelope() {
    let mut image = include_bytes!("fixtures/life-glider.png").to_vec();
    image.resize(15 * 1024 * 1024, 0); // PNG permits trailing bytes after its image chunks.
    let response = router(AppState::memory())
        .oneshot(upload(&image, ""))
        .await
        .unwrap();
    assert_eq!(response.status(), StatusCode::OK);
    let body = to_bytes(response.into_body(), 1024 * 1024).await.unwrap();
    let response: Value = serde_json::from_slice(&body).unwrap();
    assert_eq!(response["draft"]["team"], 3);
}

#[tokio::test]
async fn multipart_headroom_does_not_raise_the_photo_file_size_limit() {
    let image = vec![0; 15 * 1024 * 1024 + 1];
    let response = router(AppState::memory())
        .oneshot(upload(&image, ""))
        .await
        .unwrap();
    assert_eq!(response.status(), StatusCode::BAD_REQUEST);
    let body = to_bytes(response.into_body(), 1024 * 1024).await.unwrap();
    let response: Value = serde_json::from_slice(&body).unwrap();
    assert_eq!(response["error"]["code"], "invalid_upload");
}

#[tokio::test]
async fn a_life_sheet_reads_team_and_glider_while_ignoring_attempt_marks() {
    let response = router(AppState::memory())
        .oneshot(upload(include_bytes!("fixtures/life-glider.png"), ""))
        .await
        .unwrap();
    assert_eq!(response.status(), StatusCode::OK);
    let body = to_bytes(response.into_body(), 1024 * 1024).await.unwrap();
    let response: Value = serde_json::from_slice(&body).unwrap();
    let draft = &response["draft"];
    assert_eq!(draft["team"], 3);
    assert!(draft.get("attempt").is_none());
    assert!(draft["warnings"]
        .as_array()
        .unwrap()
        .iter()
        .all(|w| w["field"] != "attempt"));
    assert_eq!(draft["game"], "life");
    assert_eq!(
        draft["cells"],
        serde_json::json!([[3, 2], [4, 3], [2, 4], [3, 4], [4, 4]])
    );
}

#[tokio::test]
async fn a_rotated_sheet_keeps_the_paper_coordinate_orientation() {
    let response = router(AppState::memory())
        .oneshot(upload(include_bytes!("fixtures/rotated.png"), ""))
        .await
        .unwrap();
    assert_eq!(response.status(), StatusCode::OK);
    let body = to_bytes(response.into_body(), 1024 * 1024).await.unwrap();
    let response: Value = serde_json::from_slice(&body).unwrap();
    assert_eq!(
        response["draft"]["cells"],
        serde_json::json!([[3, 2], [4, 3], [2, 4], [3, 4], [4, 4]])
    );
}

#[tokio::test]
async fn a_bats_sheet_reads_both_option_blocks() {
    let response = router(AppState::memory())
        .oneshot(upload(include_bytes!("fixtures/bats.png"), ""))
        .await
        .unwrap();
    assert_eq!(response.status(), StatusCode::OK);
    let body = to_bytes(response.into_body(), 1024 * 1024).await.unwrap();
    let response: Value = serde_json::from_slice(&body).unwrap();
    assert_eq!(response["draft"]["team"], 4);
    assert!(response["draft"].get("attempt").is_none());
    assert_eq!(response["draft"]["mutation"], 2);
    assert_eq!(response["draft"]["selection"], 1);
}

#[tokio::test]
async fn an_unknown_qr_is_never_silently_treated_as_db2() {
    let response = router(AppState::memory())
        .oneshot(upload(include_bytes!("fixtures/unknown-qr.png"), ""))
        .await
        .unwrap();
    assert_eq!(response.status(), StatusCode::BAD_REQUEST);
    let body = to_bytes(response.into_body(), 1024 * 1024).await.unwrap();
    let response: Value = serde_json::from_slice(&body).unwrap();
    assert_eq!(response["error"]["code"], "unknown_qr");
}

#[tokio::test]
async fn missing_qr_requires_manual_type_and_orientation() {
    let response = router(AppState::memory())
        .oneshot(upload(include_bytes!("fixtures/missing-qr.png"), ""))
        .await
        .unwrap();
    assert_eq!(response.status(), StatusCode::BAD_REQUEST);
    let extra="--test-boundary\r\nContent-Disposition: form-data; name=\"template\"\r\n\r\nDB2-L\r\n--test-boundary\r\nContent-Disposition: form-data; name=\"rotation\"\r\n\r\n0\r\n";
    let response = router(AppState::memory())
        .oneshot(upload(include_bytes!("fixtures/missing-qr.png"), extra))
        .await
        .unwrap();
    assert_eq!(response.status(), StatusCode::OK);
    let body = to_bytes(response.into_body(), 1024 * 1024).await.unwrap();
    let response: Value = serde_json::from_slice(&body).unwrap();
    assert_eq!(response["draft"]["team"], 3);
    assert!(response["draft"]["warnings"]
        .as_array()
        .unwrap()
        .iter()
        .any(|warning| warning["code"] == "manual_template"));
}

#[tokio::test]
async fn conflicting_team_marks_produce_an_unassigned_editable_draft() {
    let response = router(AppState::memory())
        .oneshot(upload(include_bytes!("fixtures/multiple-team.png"), ""))
        .await
        .unwrap();
    assert_eq!(response.status(), StatusCode::OK);
    let body = to_bytes(response.into_body(), 1024 * 1024).await.unwrap();
    let response: Value = serde_json::from_slice(&body).unwrap();
    assert!(response["draft"]["team"].is_null());
    assert_eq!(
        response["draft"]["cells"],
        serde_json::json!([[3, 2], [4, 3], [2, 4], [3, 4], [4, 4]])
    );
}

#[tokio::test]
async fn printed_targets_with_a_narrow_white_ring_are_registered() {
    let response = router(AppState::memory())
        .oneshot(upload(include_bytes!("fixtures/narrow-targets.png"), ""))
        .await
        .unwrap();
    assert_eq!(response.status(), StatusCode::OK);
    let body = to_bytes(response.into_body(), 1024 * 1024).await.unwrap();
    let response: Value = serde_json::from_slice(&body).unwrap();
    assert_eq!(response["draft"]["team"], 3);
}

#[tokio::test]
async fn a_projected_shadowed_sheet_is_read_after_qr_region_rectification() {
    let response = router(AppState::memory())
        .oneshot(upload(include_bytes!("fixtures/projected.png"), ""))
        .await
        .unwrap();
    assert_eq!(response.status(), StatusCode::OK);
    let body = to_bytes(response.into_body(), 1024 * 1024).await.unwrap();
    let response: Value = serde_json::from_slice(&body).unwrap();
    assert_eq!(
        response["draft"]["cells"],
        serde_json::json!([[3, 2], [4, 3], [2, 4], [3, 4], [4, 4]])
    );
}

#[tokio::test]
async fn blurred_qr_modules_can_be_read_from_the_registered_template_region() {
    let response = router(AppState::memory())
        .oneshot(upload(include_bytes!("fixtures/projected-modules.png"), ""))
        .await
        .unwrap();
    assert_eq!(response.status(), StatusCode::OK);
    let body = to_bytes(response.into_body(), 1024 * 1024).await.unwrap();
    let response: Value = serde_json::from_slice(&body).unwrap();
    assert_eq!(
        response["draft"]["cells"],
        serde_json::json!([[3, 2], [4, 3], [2, 4], [3, 4], [4, 4]])
    );
}

#[tokio::test]
async fn a_photo_reaches_its_runner_as_a_preview_without_starting_a_run() {
    let app = router(AppState::memory());
    let response = app
        .clone()
        .oneshot(upload(include_bytes!("fixtures/life-glider.png"), ""))
        .await
        .unwrap();
    assert_eq!(response.status(), StatusCode::OK);
    let body = to_bytes(response.into_body(), 1024 * 1024).await.unwrap();
    let response: Value = serde_json::from_slice(&body).unwrap();
    let id = response["draft"]["id"].as_str().unwrap();
    assert!(!id.is_empty());
    let state = app
        .oneshot(
            Request::builder()
                .uri("/api/state")
                .body(Body::empty())
                .unwrap(),
        )
        .await
        .unwrap();
    let body = to_bytes(state.into_body(), 1024 * 1024).await.unwrap();
    let state: Value = serde_json::from_slice(&body).unwrap();
    assert_eq!(state["teams"][2]["draft"]["id"], id);
    assert!(state["teams"]
        .as_array()
        .unwrap()
        .iter()
        .all(|team| team["run"].is_null()));
}

#[tokio::test]
async fn weak_local_marks_stay_empty_and_require_explicit_review_before_start() {
    let app = router(AppState::memory());
    let response = app
        .clone()
        .oneshot(upload(include_bytes!("fixtures/local-uncertain.png"), ""))
        .await
        .unwrap();
    assert_eq!(response.status(), StatusCode::OK);
    let body = to_bytes(response.into_body(), 1024 * 1024).await.unwrap();
    let response: Value = serde_json::from_slice(&body).unwrap();
    let draft = &response["draft"];
    assert_eq!(draft["team"], 3);
    assert_eq!(
        draft["cells"],
        serde_json::json!([[3, 2], [4, 3], [2, 4], [3, 4], [4, 4]])
    );
    assert_eq!(draft["unresolved_fields"], serde_json::json!(["A1"]));
    let request = serde_json::json!({"draft_id": draft["id"], "submission": {
        "team":3,"game":"life","cells":[[3,2],[4,3],[2,4],[3,4],[4,4]]
    }});
    let response = app
        .clone()
        .oneshot(
            Request::builder()
                .method("POST")
                .uri("/api/run")
                .header("Content-Type", "application/json")
                .body(Body::from(request.to_string()))
                .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(response.status(), StatusCode::CONFLICT);
    let body = to_bytes(response.into_body(), 1024 * 1024).await.unwrap();
    assert_eq!(
        serde_json::from_slice::<Value>(&body).unwrap()["error"]["code"],
        "unresolved_fields"
    );
    let mut reviewed = request;
    reviewed["reviewed_fields"] = serde_json::json!(["A1"]);
    let response = app
        .oneshot(
            Request::builder()
                .method("POST")
                .uri("/api/run")
                .header("Content-Type", "application/json")
                .body(Body::from(reviewed.to_string()))
                .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(response.status(), StatusCode::ACCEPTED);
}

#[tokio::test]
async fn the_printed_four_choice_bats_sheet_reads_its_exact_version_and_all_choices() {
    let response = router(AppState::memory())
        .oneshot(upload(include_bytes!("fixtures/bats-four-choice.png"), ""))
        .await
        .unwrap();
    assert_eq!(response.status(), StatusCode::OK);
    let body = to_bytes(response.into_body(), 1024 * 1024).await.unwrap();
    let response: Value = serde_json::from_slice(&body).unwrap();
    let d = &response["draft"];
    assert_eq!(d["team"], 5);
    assert_eq!(d["mutation"], 3);
    assert_eq!(d["selection"], 2);
    assert_eq!(d["echo"], 1);
    assert_eq!(d["pace"], 3);
    assert_eq!(d["unresolved_fields"], serde_json::json!([]));
    assert_eq!(d["warnings"], serde_json::json!([]));
    assert_eq!(response["scan"]["template"], "DB2-E4");
}

#[tokio::test]
async fn widespread_weak_evidence_requests_a_retake_without_replacing_a_valid_draft() {
    let app = router(AppState::memory());
    let good = app
        .clone()
        .oneshot(upload(include_bytes!("fixtures/life-glider.png"), ""))
        .await
        .unwrap();
    let body = to_bytes(good.into_body(), 1024 * 1024).await.unwrap();
    let good: Value = serde_json::from_slice(&body).unwrap();
    let response = app
        .clone()
        .oneshot(upload(include_bytes!("fixtures/poor-light.png"), ""))
        .await
        .unwrap();
    assert_eq!(response.status(), StatusCode::BAD_REQUEST);
    let body = to_bytes(response.into_body(), 1024 * 1024).await.unwrap();
    assert_eq!(
        serde_json::from_slice::<Value>(&body).unwrap()["error"]["code"],
        "photo_quality"
    );
    let response = app
        .oneshot(
            Request::builder()
                .uri("/api/state")
                .body(Body::empty())
                .unwrap(),
        )
        .await
        .unwrap();
    let body = to_bytes(response.into_body(), 1024 * 1024).await.unwrap();
    let state: Value = serde_json::from_slice(&body).unwrap();
    assert_eq!(state["teams"][2]["draft"]["id"], good["draft"]["id"]);
    assert!(state["teams"][2]["run"].is_null());
}

#[tokio::test]
async fn neighboring_full_dark_fills_do_not_erase_the_center_cell() {
    let response = router(AppState::memory())
        .oneshot(upload(include_bytes!("fixtures/filled-neighbors.png"), ""))
        .await
        .unwrap();
    assert_eq!(response.status(), StatusCode::OK);
    let body = to_bytes(response.into_body(), 1024 * 1024).await.unwrap();
    let response: Value = serde_json::from_slice(&body).unwrap();
    assert_eq!(
        response["draft"]["cells"],
        serde_json::json!([
            [1, 1],
            [2, 1],
            [3, 1],
            [1, 2],
            [2, 2],
            [3, 2],
            [1, 3],
            [2, 3],
            [3, 3]
        ])
    );
    assert_eq!(
        response["draft"]["unresolved_fields"],
        serde_json::json!([])
    );
}

#[tokio::test]
async fn a_thin_gray_paper_crease_is_not_eight_uncertain_filled_squares() {
    let response = router(AppState::memory())
        .oneshot(upload(include_bytes!("fixtures/paper-crease.png"), ""))
        .await
        .unwrap();
    assert_eq!(response.status(), StatusCode::OK);
    let body = to_bytes(response.into_body(), 1024 * 1024).await.unwrap();
    let response: Value = serde_json::from_slice(&body).unwrap();
    assert_eq!(
        response["draft"]["cells"],
        serde_json::json!([[3, 2], [4, 3], [2, 4], [3, 4], [4, 4]])
    );
    assert_eq!(
        response["draft"]["unresolved_fields"],
        serde_json::json!([])
    );
}
