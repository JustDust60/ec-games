//! Public offline training/export CLI boundary; no scanner internals are called.
use std::process::Command;

#[test]
fn training_exports_registered_native_inputs_after_camera_geometry() {
    let directory = tempfile::tempdir().unwrap();
    let output = Command::new(env!("CARGO_BIN_EXE_ec-games-scan"))
        .args(["--image", "tests/fixtures/projected.png", "--export-crops"])
        .arg(directory.path())
        .output()
        .unwrap();
    assert!(
        output.status.success(),
        "{}",
        String::from_utf8_lossy(&output.stderr)
    );
    let manifest: serde_json::Value =
        serde_json::from_slice(&std::fs::read(directory.path().join("crops.json")).unwrap())
            .unwrap();
    assert_eq!(manifest["template"], "DB2-L");
    assert_eq!(manifest["preprocessing"], "registered-gray64-v1");
    let fields = manifest["fields"].as_array().unwrap();
    assert_eq!(fields.len(), 70);
    assert!(!fields.iter().any(|f| f["field"] == "attempt"));
    let cell = fields.iter().find(|f| f["coordinate"] == "C4").unwrap();
    let tensor = std::fs::read(directory.path().join(cell["tensor"].as_str().unwrap())).unwrap();
    assert_eq!(tensor.len(), 64 * 64 * 4);
    let values: Vec<_> = tensor
        .chunks_exact(4)
        .map(|b| f32::from_le_bytes(b.try_into().unwrap()))
        .collect();
    assert!(values.iter().all(|&v| (-1.0..=1.0).contains(&v)));
    assert_eq!(
        image::image_dimensions(directory.path().join(cell["image"].as_str().unwrap())).unwrap(),
        (64, 64)
    );
    assert!(cell["strong"].as_f64().unwrap() >= 0.08);
}

#[test]
fn an_invalid_selected_model_cannot_fall_back_to_an_unreliable_draft() {
    let directory = tempfile::tempdir().unwrap();
    let invalid = directory.path().join("invalid.onnx");
    std::fs::write(&invalid, b"not the selected artifact").unwrap();
    for path in [invalid, directory.path().join("missing.onnx")] {
        let output = Command::new(env!("CARGO_BIN_EXE_ec-games-scan"))
            .env("EC_GAMES_MODEL", path)
            .args(["--image", "tests/fixtures/life-glider.png"])
            .output()
            .unwrap();
        assert!(!output.status.success());
        let result: serde_json::Value = serde_json::from_slice(&output.stdout).unwrap();
        assert_eq!(result["error"]["code"], "recognizer_unavailable");
        assert!(result.get("draft").is_none());
    }
}
