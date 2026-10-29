use crate::contracts::{Draft, Game, Submission};
use axum::{
    extract::{rejection::JsonRejection, Path as RoutePath, Query, State},
    http::StatusCode,
    response::IntoResponse,
    routing::{get, post},
    Json, Router,
};
use serde::{Deserialize, Serialize};
use serde_json::{json, Value};
use std::{
    collections::{BTreeMap, BTreeSet},
    fs::{self, File},
    io::{BufWriter, Write},
    path::{Path, PathBuf},
    sync::{Arc, Mutex},
};
use tokio::sync::Semaphore;

#[derive(Clone)]
pub struct AppState {
    inner: Arc<Mutex<Store>>,
    directory: Option<Arc<PathBuf>>,
    workers: Arc<Semaphore>,
    _lock_file: Option<Arc<File>>,
}

#[derive(Clone, Default, Deserialize, Serialize)]
struct Store {
    revision: u64,
    next_id: u64,
    drafts: BTreeMap<String, Draft>,
    sessions: BTreeMap<String, Session>,
    #[serde(default)]
    runs: BTreeMap<String, RunRecord>,
    #[serde(default)]
    reservations: BTreeMap<String, String>,
}
#[derive(Clone, Default, Deserialize, Serialize)]
struct Session {
    drafts: BTreeMap<u8, String>,
    unassigned: Vec<String>,
    #[serde(default)]
    runs: BTreeMap<u8, String>,
}
#[derive(Clone, Deserialize, Serialize)]
struct RunRecord {
    id: String,
    session: String,
    submission: Submission,
    status: String,
    result: Option<Value>,
    error: Option<Value>,
    #[serde(default)]
    demo: bool,
}

impl Default for AppState {
    fn default() -> Self {
        Self::memory()
    }
}
impl AppState {
    pub fn memory() -> Self {
        Self {
            inner: Arc::new(Mutex::new(Store::default())),
            directory: None,
            workers: Arc::new(Semaphore::new(2)),
            _lock_file: None,
        }
    }
    pub fn open(directory: impl AsRef<Path>) -> anyhow::Result<Self> {
        let directory = directory.as_ref().to_path_buf();
        fs::create_dir_all(&directory)?;
        let lock = File::options()
            .read(true)
            .write(true)
            .create(true)
            .truncate(false)
            .open(directory.join("runtime.lock"))?;
        lock.try_lock().map_err(|error| {
            anyhow::anyhow!(
                "Cannot lock runtime directory (another server may be using it): {error}"
            )
        })?;
        let file = directory.join("runners.json");
        let store = if file.exists() {
            serde_json::from_slice(&fs::read(file)?)?
        } else {
            Store::default()
        };
        let state = Self {
            inner: Arc::new(Mutex::new(store)),
            directory: Some(Arc::new(directory)),
            workers: Arc::new(Semaphore::new(2)),
            _lock_file: Some(Arc::new(lock)),
        };
        let interrupted = state
            .inner
            .lock()
            .map_err(|_| anyhow::anyhow!("State lock poisoned"))?
            .runs
            .values()
            .filter(|run| run.status == "running")
            .cloned()
            .collect::<Vec<_>>();
        if tokio::runtime::Handle::try_current().is_ok() {
            for run in interrupted {
                state.launch(run);
            }
        }
        Ok(state)
    }
    fn change<T>(
        &self,
        operation: impl FnOnce(&mut Store) -> Result<T, AppError>,
    ) -> Result<T, AppError> {
        let mut guard = self.inner.lock().map_err(|_| AppError::internal())?;
        let mut next = guard.clone();
        let value = operation(&mut next)?;
        next.revision += 1;
        if let Some(dir) = &self.directory {
            let result = (|| -> anyhow::Result<()> {
                let temp = dir.join("runners.json.tmp");
                let mut file = BufWriter::new(File::create(&temp)?);
                serde_json::to_writer(&mut file, &next)?;
                file.flush()?;
                // Atomic rename protects normal process restart. Avoid a full
                // physical-disk sync on every preview: classroom latency matters.
                // This does not promise survival of a sudden power failure.
                fs::rename(temp, dir.join("runners.json"))?;

                Ok(())
            })();
            if let Err(error) = result {
                eprintln!("State persistence failed: {error:#}");
                return Err(AppError::new(
                    StatusCode::INTERNAL_SERVER_ERROR,
                    "storage_error",
                    "Не удалось сохранить. Проверьте диск.",
                ));
            }
        }
        *guard = next;
        Ok(value)
    }
    fn launch(&self, run: RunRecord) {
        let state = self.clone();
        tokio::spawn(async move {
            let permit = state.workers.clone().acquire_owned().await;
            if permit.is_err() {
                return;
            }
            let _permit = permit.unwrap();
            let submission = run.submission.clone();
            let demo = run.demo;
            let computed = tokio::task::spawn_blocking(move || match submission.game {
                Game::Life => crate::life::calculate(&submission.cells),
                Game::Bats => crate::bats::calculate(
                    submission.mutation.unwrap(),
                    submission.selection.unwrap(),
                    demo,
                ),
            })
            .await;
            if let Err(error)=state.change(|store| {let record=store.runs.get_mut(&run.id).ok_or_else(AppError::internal)?;match computed {Ok(result)=>{record.status="complete".into();record.result=Some(result);},Err(error)=>{eprintln!("Calculation failed: {error}");record.status="failed".into();record.error=Some(json!({"code":"calculation_failed","message":"Расчёт прерван. Попробуйте ещё раз."}));}}Ok(())}){eprintln!("Could not complete run: {}",error.code);}
        });
    }
    pub fn publish_draft(&self, mut draft: Draft) -> Result<Draft, AppError> {
        validate_session(&draft.session)?;
        if draft.team.is_some_and(|team| !(1..=6).contains(&team)) {
            return Err(AppError::bad("invalid_team", "Выберите команду от 1 до 6."));
        }
        self.change(|store| {
            store.next_id += 1;
            draft.id = format!("draft-{}", store.next_id);
            let session = store.sessions.entry(draft.session.clone()).or_default();
            if let Some(team) = draft.team {
                if let Some(old) = session.drafts.insert(team, draft.id.clone()) {
                    store.drafts.remove(&old);
                }
            } else {
                session.unassigned.push(draft.id.clone());
                if session.unassigned.len() > 12 {
                    let old = session.unassigned.remove(0);
                    store.drafts.remove(&old);
                }
            }
            store.drafts.insert(draft.id.clone(), draft.clone());
            Ok(draft)
        })
    }
}

#[derive(Debug)]
pub struct AppError {
    pub status: StatusCode,
    pub code: String,
    pub message: String,
}
impl AppError {
    pub fn new(status: StatusCode, code: impl Into<String>, message: impl Into<String>) -> Self {
        Self {
            status,
            code: code.into(),
            message: message.into(),
        }
    }
    fn bad(code: &str, message: &str) -> Self {
        Self::new(StatusCode::BAD_REQUEST, code, message)
    }
    fn internal() -> Self {
        Self::new(
            StatusCode::INTERNAL_SERVER_ERROR,
            "internal_error",
            "Не получилось. Попробуйте ещё раз.",
        )
    }
}
impl IntoResponse for AppError {
    fn into_response(self) -> axum::response::Response {
        (
            self.status,
            Json(json!({"error":{"code":self.code,"message":self.message}})),
        )
            .into_response()
    }
}

pub fn routes() -> Router<AppState> {
    Router::new()
        .route(
            "/api/health",
            get(|| async { Json(json!({"status":"ok"})) }),
        )
        .route("/api/state", get(current_state))
        .route("/api/preview", post(preview))
        .route("/api/drafts/assign", post(assign_draft))
        .route("/api/run", post(start_run))
        .route("/api/runs/{id}", get(get_run))
        .route("/api/runs/{id}/replay", get(bats_replay))
        .route("/api/demos/bats", post(bats_demo))
        .route("/api/demos/life/{preset}", get(life_demo))
        .route(
            "/api/presets",
            get(|| async { Json(json!({"presets":presets()})) }),
        )
}
#[derive(Deserialize)]
struct SessionQuery {
    #[serde(default = "default_session")]
    session: String,
}
fn default_session() -> String {
    "Пи1".into()
}
fn validate_session(session: &str) -> Result<(), AppError> {
    if ["Пи1", "Пи2"].contains(&session) {
        Ok(())
    } else {
        Err(AppError::bad(
            "invalid_session",
            "Выберите группу Пи1 или Пи2.",
        ))
    }
}
async fn current_state(
    State(state): State<AppState>,
    Query(query): Query<SessionQuery>,
) -> Result<Json<Value>, AppError> {
    validate_session(&query.session)?;
    let store = state.inner.lock().map_err(|_| AppError::internal())?;
    let session = store.sessions.get(&query.session);
    let teams=(1..=6).map(|team|{
        let draft=session.and_then(|s|s.drafts.get(&team)).and_then(|id|store.drafts.get(id));
        let run=session.and_then(|s|s.runs.get(&team)).and_then(|id|store.runs.get(id)).map(|r|json!({"id":r.id,"game":r.submission.game,"attempt":r.submission.attempt,"status":r.status,"error":r.error}));
        json!({"team":team,"draft":draft,"run":run})
    }).collect::<Vec<_>>();
    let unassigned = session
        .map(|s| {
            s.unassigned
                .iter()
                .filter_map(|id| store.drafts.get(id))
                .collect::<Vec<_>>()
        })
        .unwrap_or_default();
    Ok(Json(
        json!({"revision":store.revision,"session":query.session,"teams":teams,"unassigned":unassigned}),
    ))
}
#[derive(Deserialize)]
struct PreviewRequest {
    #[serde(default = "default_session")]
    session: String,
    input: Option<String>,
    submission: Option<Submission>,
}
async fn preview(
    State(state): State<AppState>,
    request: Result<Json<PreviewRequest>, JsonRejection>,
) -> Result<Json<Value>, AppError> {
    let Json(request) =
        request.map_err(|_| AppError::bad("invalid_json", "Проверьте введённые данные."))?;
    validate_session(&request.session)?;
    let submission = match (request.input, request.submission) {
        (Some(input), None) => parse_input(&input)?,
        (None, Some(submission)) => {
            validate_submission(&submission)?;
            submission
        }
        _ => {
            return Err(AppError::bad(
                "invalid_input",
                "Введите строку или заполните поля.",
            ))
        }
    };
    let draft = state.publish_draft(Draft {
        id: String::new(),
        session: request.session,
        team: Some(submission.team),
        game: submission.game,
        attempt: Some(submission.attempt),
        cells: submission.cells,
        mutation: submission.mutation,
        selection: submission.selection,
        warnings: Vec::new(),
        source: "manual".into(),
    })?;
    Ok(Json(json!({"draft":draft})))
}
fn parse_input(input: &str) -> Result<Submission, AppError> {
    if input.len() > 4096 {
        return Err(AppError::bad("input_too_long", "Строка слишком длинная."));
    }
    let tokens = input
        .split_whitespace()
        .map(str::to_ascii_uppercase)
        .collect::<Vec<_>>();
    if tokens.len() < 4 {
        return Err(AppError::bad(
            "invalid_input",
            "Пример: 3 L 2 C4 D5 E3 E4 E5.",
        ));
    }
    let number = |s: &str| {
        s.parse::<u8>()
            .map_err(|_| AppError::bad("invalid_number", "Проверьте номер команды и попытки."))
    };
    let game = match tokens[1].as_str() {
        "L" => Game::Life,
        "E" => Game::Bats,
        _ => {
            return Err(AppError::bad(
                "invalid_game",
                "Выберите L для Жизни или E для мышей.",
            ))
        }
    };
    let mut submission = Submission {
        team: number(&tokens[0])?,
        game,
        attempt: number(&tokens[2])?,
        cells: vec![],
        mutation: None,
        selection: None,
    };
    match game {
        Game::Life => {
            if tokens.len() == 4 && tokens[3].starts_with('P') {
                submission.cells = preset_cells(&tokens[3]).ok_or_else(|| {
                    AppError::bad("invalid_preset", "Выберите образец от P1 до P8.")
                })?;
            } else {
                for token in &tokens[3..] {
                    let b = token.as_bytes();
                    if b.len() != 2
                        || !(b'A'..=b'H').contains(&b[0])
                        || !(b'1'..=b'8').contains(&b[1])
                    {
                        return Err(AppError::bad(
                            "invalid_coordinate",
                            "Клетки: A1–H8. Например, C4.",
                        ));
                    }
                    submission
                        .cells
                        .push([(b[1] - b'1') as i32, (b[0] - b'A') as i32]);
                }
            }
        }
        Game::Bats => {
            if tokens.len() != 5 {
                return Err(AppError::bad(
                    "invalid_input",
                    "Пример для мышей: 3 E 1 2 1.",
                ));
            }
            submission.mutation = Some(number(&tokens[3])?);
            submission.selection = Some(number(&tokens[4])?);
        }
    }
    validate_submission(&submission)?;
    Ok(submission)
}
fn validate_submission(s: &Submission) -> Result<(), AppError> {
    if !(1..=6).contains(&s.team) {
        return Err(AppError::bad("invalid_team", "Выберите команду от 1 до 6."));
    }
    let attempts = if s.game == Game::Life { 3 } else { 2 };
    if !(1..=attempts).contains(&s.attempt) {
        return Err(AppError::bad("invalid_attempt", "Проверьте номер попытки."));
    }
    match s.game {
        Game::Life => {
            if s.cells.is_empty() || s.cells.len() > 12 {
                return Err(AppError::bad(
                    "invalid_cells",
                    "Отметьте от 1 до 12 клеток.",
                ));
            }
            if s.cells
                .iter()
                .any(|[x, y]| !(0..8).contains(x) || !(0..8).contains(y))
                || s.cells.iter().copied().collect::<BTreeSet<_>>().len() != s.cells.len()
            {
                return Err(AppError::bad(
                    "invalid_cells",
                    "Проверьте клетки. Повторы не нужны.",
                ));
            }
            if s.mutation.is_some() || s.selection.is_some() {
                return Err(AppError::bad(
                    "conflicting_input",
                    "Для Жизни нужны только клетки.",
                ));
            }
        }
        Game::Bats => {
            if !s.cells.is_empty()
                || !s.mutation.is_some_and(|n| (1..=3).contains(&n))
                || !s.selection.is_some_and(|n| (1..=3).contains(&n))
            {
                return Err(AppError::bad(
                    "invalid_choices",
                    "Для мышей выберите по одному варианту от 1 до 3.",
                ));
            }
        }
    }
    Ok(())
}
fn preset_cells(id: &str) -> Option<Vec<[i32; 2]>> {
    Some(match id {
        "P1" => vec![[3, 3], [4, 3], [3, 4], [4, 4]],
        "P2" => vec![[3, 2], [4, 2], [2, 3], [5, 3], [3, 4], [4, 4]],
        "P3" => vec![[2, 3], [3, 3], [4, 3]],
        "P4" => vec![[3, 3], [4, 3], [5, 3], [2, 4], [3, 4], [4, 4]],
        "P5" => vec![
            [2, 2],
            [3, 2],
            [2, 3],
            [3, 3],
            [4, 4],
            [5, 4],
            [4, 5],
            [5, 5],
        ],
        "P6" => vec![[3, 2], [4, 3], [2, 4], [3, 4], [4, 4]],
        "P7" => vec![
            [2, 2],
            [5, 2],
            [1, 3],
            [1, 4],
            [5, 4],
            [1, 5],
            [2, 5],
            [3, 5],
            [4, 5],
        ],
        "P8" => vec![[3, 2], [4, 2], [2, 3], [3, 3], [3, 4]],
        _ => return None,
    })
}
fn presets() -> Vec<Value> {
    [
        "Блок",
        "Улей",
        "Мигалка",
        "Жаба",
        "Маяк",
        "Глайдер",
        "Лёгкий корабль",
        "R-пентамино",
    ]
    .into_iter()
    .enumerate()
    .map(|(i, name)| {
        let id = format!("P{}", i + 1);
        json!({"id":id,"name":name,"cells":preset_cells(&id).unwrap()})
    })
    .collect()
}

#[derive(Deserialize)]
struct RunRequest {
    session: String,
    draft_id: String,
    submission: Submission,
}
async fn start_run(
    State(state): State<AppState>,
    request: Result<Json<RunRequest>, JsonRejection>,
) -> Result<(StatusCode, Json<Value>), AppError> {
    let Json(request) =
        request.map_err(|_| AppError::bad("invalid_json", "Проверьте введённые данные."))?;
    validate_session(&request.session)?;
    validate_submission(&request.submission)?;
    let record = state.change(|store| {
        let key = format!(
            "{}:{}:{:?}:{}",
            request.session,
            request.submission.team,
            request.submission.game,
            request.submission.attempt
        );
        if store.reservations.contains_key(&key) {
            return Err(AppError::new(
                StatusCode::CONFLICT,
                "duplicate_attempt",
                "Эта попытка уже запущена. Откройте её результат.",
            ));
        }
        let draft = store
            .drafts
            .get(&request.draft_id)
            .ok_or_else(|| AppError::bad("missing_draft", "Сначала проверьте введённый лист."))?;
        if !is_pending_draft(store, draft) {
            return Err(AppError::new(
                StatusCode::CONFLICT,
                "draft_not_pending",
                "Этот лист уже использован. Загрузите новый лист.",
            ));
        }
        if draft.team != Some(request.submission.team) {
            return Err(AppError::new(
                StatusCode::CONFLICT,
                "draft_team_mismatch",
                "Сначала перенесите лист в нужную команду.",
            ));
        }
        if draft.session != request.session || draft.game != request.submission.game {
            return Err(AppError::bad(
                "draft_mismatch",
                "Проверьте группу и игру перед стартом.",
            ));
        }
        let session = store.sessions.entry(request.session.clone()).or_default();
        if session
            .runs
            .get(&request.submission.team)
            .and_then(|id| store.runs.get(id))
            .is_some_and(|run| run.status == "running")
        {
            return Err(AppError::new(
                StatusCode::CONFLICT,
                "team_busy",
                "Эта команда ещё играет. Дождитесь результата.",
            ));
        }
        store.next_id += 1;
        let id = format!("run-{}", store.next_id);
        let record = RunRecord {
            id: id.clone(),
            session: request.session,
            submission: request.submission,
            status: "running".into(),
            result: None,
            error: None,
            demo: false,
        };
        session.runs.insert(record.submission.team, id.clone());
        session.drafts.remove(&record.submission.team);
        store.reservations.insert(key, id.clone());
        store.runs.insert(id, record.clone());
        Ok(record)
    })?;
    let id = record.id.clone();
    state.launch(record);
    Ok((
        StatusCode::ACCEPTED,
        Json(json!({"run_id":id,"status":"running"})),
    ))
}
async fn get_run(
    State(state): State<AppState>,
    RoutePath(id): RoutePath<String>,
) -> Result<Json<Value>, AppError> {
    let store = state.inner.lock().map_err(|_| AppError::internal())?;
    let run = store.runs.get(&id).ok_or_else(|| {
        AppError::new(StatusCode::NOT_FOUND, "run_not_found", "Запуск не найден.")
    })?;
    Ok(Json(
        serde_json::to_value(run).map_err(|_| AppError::internal())?,
    ))
}
async fn life_demo(
    State(state): State<AppState>,
    RoutePath(id): RoutePath<String>,
) -> Result<Json<Value>, AppError> {
    let cells = preset_cells(&id.to_ascii_uppercase())
        .ok_or_else(|| AppError::bad("invalid_preset", "Выберите образец от P1 до P8."))?;
    let _permit = state
        .workers
        .clone()
        .acquire_owned()
        .await
        .map_err(|_| AppError::internal())?;
    let result = tokio::task::spawn_blocking(move || crate::life::calculate(&cells))
        .await
        .map_err(|_| AppError::internal())?;
    Ok(Json(result))
}

fn is_pending_draft(store: &Store, draft: &Draft) -> bool {
    store
        .sessions
        .get(&draft.session)
        .is_some_and(|session| match draft.team {
            Some(team) => session.drafts.get(&team) == Some(&draft.id),
            None => session.unassigned.contains(&draft.id),
        })
}

#[derive(Deserialize)]
struct AssignRequest {
    session: String,
    draft_id: String,
    team: u8,
}
async fn assign_draft(
    State(state): State<AppState>,
    request: Result<Json<AssignRequest>, JsonRejection>,
) -> Result<Json<Value>, AppError> {
    let Json(request) = request.map_err(|_| AppError::bad("invalid_json", "Проверьте данные."))?;
    validate_session(&request.session)?;
    if !(1..=6).contains(&request.team) {
        return Err(AppError::bad("invalid_team", "Выберите команду от 1 до 6."));
    }
    let draft = state.change(|store| {
        let mut draft = store
            .drafts
            .get(&request.draft_id)
            .cloned()
            .ok_or_else(|| {
                AppError::bad("missing_draft", "Лист не найден. Загрузите его ещё раз.")
            })?;
        if draft.session != request.session {
            return Err(AppError::bad(
                "draft_mismatch",
                "Выберите правильную группу.",
            ));
        }
        if !is_pending_draft(store, &draft) {
            return Err(AppError::new(
                StatusCode::CONFLICT,
                "draft_not_pending",
                "Этот лист уже использован. Загрузите новый лист.",
            ));
        }
        if store
            .sessions
            .get(&request.session)
            .and_then(|session| session.drafts.get(&request.team))
            .is_some_and(|id| id != &request.draft_id)
        {
            return Err(AppError::new(
                StatusCode::CONFLICT,
                "target_occupied",
                "У этой команды уже есть лист. Сначала проверьте его.",
            ));
        }
        let previous_team = draft.team;
        draft.team = Some(request.team);
        draft
            .warnings
            .retain(|warning| warning.field.as_deref() != Some("team"));
        let session = store.sessions.entry(request.session).or_default();
        if let Some(team) = previous_team {
            session.drafts.remove(&team);
        }
        session.unassigned.retain(|id| id != &request.draft_id);
        session
            .drafts
            .insert(request.team, request.draft_id.clone());
        store.drafts.insert(request.draft_id, draft.clone());
        Ok(draft)
    })?;
    Ok(Json(json!({"draft":draft})))
}

#[derive(Deserialize)]
struct ReplayQuery {
    #[serde(default)]
    repeat: usize,
    #[serde(default = "last_generation")]
    generation: usize,
}
fn last_generation() -> usize {
    60
}
async fn bats_replay(
    State(state): State<AppState>,
    RoutePath(id): RoutePath<String>,
    Query(query): Query<ReplayQuery>,
) -> Result<Json<Value>, AppError> {
    if query.repeat > 2 || !(1..=60).contains(&query.generation) {
        return Err(AppError::bad(
            "invalid_replay",
            "Выберите старт 1–3 и поколение 1–60.",
        ));
    }
    let record = state
        .inner
        .lock()
        .map_err(|_| AppError::internal())?
        .runs
        .get(&id)
        .cloned()
        .ok_or_else(|| {
            AppError::new(StatusCode::NOT_FOUND, "run_not_found", "Запуск не найден.")
        })?;
    if record.submission.game != Game::Bats {
        return Err(AppError::bad(
            "wrong_game",
            "Этот повтор доступен только для мышей.",
        ));
    }
    if record.status != "complete" {
        return Err(AppError::new(
            StatusCode::CONFLICT,
            "run_not_ready",
            "Дождитесь завершения расчёта.",
        ));
    }
    let _permit = state
        .workers
        .clone()
        .acquire_owned()
        .await
        .map_err(|_| AppError::internal())?;
    let result = tokio::task::spawn_blocking(move || {
        crate::bats::replay(
            record.submission.mutation.unwrap(),
            record.submission.selection.unwrap(),
            record.demo,
            query.repeat,
            query.generation,
        )
    })
    .await
    .map_err(|_| AppError::internal())?;
    Ok(Json(result))
}

async fn bats_demo(State(state): State<AppState>) -> Result<(StatusCode, Json<Value>), AppError> {
    let existing = state
        .inner
        .lock()
        .map_err(|_| AppError::internal())?
        .runs
        .values()
        .find(|run| run.demo)
        .cloned();
    if let Some(run) = existing {
        return Ok((
            StatusCode::ACCEPTED,
            Json(json!({"run_id":run.id,"status":run.status})),
        ));
    }
    let record = state.change(|store| {
        store.next_id += 1;
        let id = format!("demo-{}", store.next_id);
        let record = RunRecord {
            id: id.clone(),
            session: "demo".into(),
            submission: Submission {
                team: 1,
                game: Game::Bats,
                attempt: 1,
                cells: vec![],
                mutation: Some(2),
                selection: Some(3),
            },
            status: "running".into(),
            result: None,
            error: None,
            demo: true,
        };
        store.runs.insert(id, record.clone());
        Ok(record)
    })?;
    let id = record.id.clone();
    state.launch(record);
    Ok((
        StatusCode::ACCEPTED,
        Json(json!({"run_id":id,"status":"running"})),
    ))
}
