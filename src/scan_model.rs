use ort::{session::Session, value::Tensor};
use sha2::{Digest, Sha256};
use std::{
    path::PathBuf,
    sync::{Mutex, OnceLock},
};

const APPROVED_SHA256: &str = "ada735da9eef990edc82e0c98c0621426b8b85bc35f204e3256f7ea89057e115";
struct Model {
    path: PathBuf,
    session: Session,
}
static MODEL: OnceLock<Mutex<Option<Model>>> = OnceLock::new();

pub fn classify(crops: &[Vec<f32>]) -> Result<Vec<f32>, String> {
    let path = PathBuf::from(
        std::env::var("EC_GAMES_MODEL").unwrap_or_else(|_| "models/omr_model.onnx".into()),
    );
    let library = PathBuf::from(
        std::env::var("ORT_DYLIB_PATH").unwrap_or_else(|_| "models/libonnxruntime.dylib".into()),
    );
    if !path.is_file() || !library.is_file() {
        return Err(
            "Model or native runtime is not installed; run tools/model.py fetch during setup"
                .into(),
        );
    }
    let mut model = MODEL
        .get_or_init(|| Mutex::new(None))
        .lock()
        .map_err(|_| "Model lock unavailable")?;
    if model.as_ref().is_none_or(|loaded| loaded.path != path) {
        let bytes = std::fs::read(&path).map_err(|e| e.to_string())?;
        let digest = format!("{:x}", Sha256::digest(&bytes));
        let expected =
            std::env::var("EC_GAMES_MODEL_SHA256").unwrap_or_else(|_| APPROVED_SHA256.into());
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
        *model = Some(Model { path, session });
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
