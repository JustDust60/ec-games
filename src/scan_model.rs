use ort::{session::Session, value::Tensor};
use sha2::{Digest, Sha256};
use std::{
    path::PathBuf,
    sync::{Mutex, OnceLock},
};

const APPROVED_SHA256: &str = "f2c7608a61f456bcdc5b43074d8f0cff41ed3f6b59ac672401079efb1c012b61";
struct Model {
    path: PathBuf,
    sha256: String,
    session: Session,
}
static MODEL: OnceLock<Mutex<Option<Model>>> = OnceLock::new();

pub fn expected_sha256() -> String {
    std::env::var("EC_GAMES_MODEL_SHA256").unwrap_or_else(|_| APPROVED_SHA256.into())
}

pub fn classify(crops: &[Vec<f32>]) -> Result<Vec<f32>, String> {
    let path = PathBuf::from(
        std::env::var("EC_GAMES_MODEL").unwrap_or_else(|_| "assets/scanner/omr-v3.onnx".into()),
    );
    let library = PathBuf::from(
        std::env::var("ORT_DYLIB_PATH").unwrap_or_else(|_| "models/libonnxruntime.dylib".into()),
    );
    if !path.is_file() || !library.is_file() {
        return Err(
            "Selected recognizer or native runtime is missing; restore the candidate or run tools/model.py fetch --runtime-dir models during setup"
                .into(),
        );
    }
    let mut model = MODEL
        .get_or_init(|| Mutex::new(None))
        .lock()
        .map_err(|_| "Model lock unavailable")?;
    let expected = expected_sha256();
    if model
        .as_ref()
        .is_none_or(|loaded| loaded.path != path || loaded.sha256 != expected)
    {
        let bytes = std::fs::read(&path).map_err(|e| e.to_string())?;
        let digest = format!("{:x}", Sha256::digest(&bytes));
        if digest != expected {
            return Err("Classifier checksum mismatch".into());
        }
        let library = library.canonicalize().map_err(|e| e.to_string())?;
        ort::init_from(library.to_string_lossy())
            .with_name("db2-local")
            .commit()
            .map_err(|e| e.to_string())?;
        let session = Session::builder()
            .map_err(|e| e.to_string())?
            .with_intra_threads(2)
            .map_err(|e| e.to_string())?
            .commit_from_file(&path)
            .map_err(|e| e.to_string())?;
        *model = Some(Model {
            path,
            sha256: expected,
            session,
        });
    }
    let data: Vec<f32> = crops.iter().flatten().copied().collect();
    let input = Tensor::from_array(([crops.len(), 1, 64, 64], data.into_boxed_slice()))
        .map_err(|e| e.to_string())?;
    let output = model
        .as_mut()
        .unwrap()
        .session
        .run(ort::inputs!["input"=>input])
        .map_err(|e| e.to_string())?;
    let (_, logits) = output["logit"]
        .try_extract_tensor::<f32>()
        .map_err(|e| e.to_string())?;
    if logits.len() != crops.len() || logits.iter().any(|value| !value.is_finite()) {
        return Err("Unexpected classifier output shape or nonfinite values".into());
    }
    Ok(logits
        .iter()
        .map(|&x| {
            if x >= 0.0 {
                1.0 / (1.0 + (-x).exp())
            } else {
                let y = x.exp();
                y / (1.0 + y)
            }
        })
        .collect())
}
