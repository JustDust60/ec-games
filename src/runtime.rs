use crate::contracts::{Draft, Game, LifeMode, Submission};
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
    path::Path,
    sync::{
        atomic::{AtomicBool, Ordering},
        Arc, Mutex,
    },
    time::{Duration, Instant, SystemTime, UNIX_EPOCH},
};
use tokio::sync::Semaphore;

#[derive(Clone)]
pub struct AppState {
    inner: Arc<Mutex<Store>>,
    workers: Arc<Semaphore>,
    preparation_workers: Arc<Semaphore>,
}
#[derive(Default)]
struct Store {
    revision: u64,
    next_id: u64,
    boot_id: String,
    drafts: BTreeMap<String, Draft>,
    slots: BTreeMap<u8, String>,
    unassigned: Vec<String>,
    runs: BTreeMap<String, RunRecord>,
    team_runs: BTreeMap<u8, String>,
    display: Display,
    settings: Settings,
    pool: Vec<crate::bats_v4::CourseSpec>,
    certificates: BTreeMap<String, Value>,
    preparation: Option<MapJob>,
    preparation_cancel: Option<Arc<AtomicBool>>,
    generation_cursor: u32,
}
#[derive(Clone, Serialize)]
struct RunRecord {
    id: String,
    submission: Submission,
    status: String,
    result: Option<Value>,
    error: Option<Value>,
    calculation_progress: Option<Value>,
    demo: bool,
    playback: Playback,
    #[serde(skip)]
    stream: Option<LifeStream>,
    seeds: [u64; 3],
    course: crate::bats_v4::CourseSpec,
    #[serde(skip)]
    calculation: Option<Arc<crate::bats_v4::Calculation>>,
}
fn initial_calculation_progress(game: Game) -> Option<Value> {
    (game == Game::Bats).then(|| json!({"completed":0,"total":3*crate::bats_v4::GENERATIONS,"repeat":null,"generation":0,"elapsed_ms":0.}))
}
fn now_ms() -> u64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .unwrap_or_default()
        .as_millis() as u64
}
impl Default for AppState {
    fn default() -> Self {
        Self::memory()
    }
}
impl AppState {
    pub fn memory() -> Self {
        let boot_id = format!(
            "{}-{}",
            std::process::id(),
            SystemTime::now()
                .duration_since(UNIX_EPOCH)
                .unwrap_or_default()
                .as_nanos()
        );
        let certified_maps = crate::bats_maps::bundled();
        let certificates = certified_maps
            .iter()
            .map(|m| (m.course.id.clone(), m.evidence.clone()))
            .collect();
        let pool = certified_maps
            .into_iter()
            .map(|m| m.course)
            .collect::<Vec<_>>();
        let settings = Settings::from_pool(&pool);
        Self {
            inner: Arc::new(Mutex::new(Store {
                boot_id,
                pool,
                certificates,
                settings,
                generation_cursor: 1000,
                ..Store::default()
            })),
            workers: Arc::new(Semaphore::new(6)),
            preparation_workers: Arc::new(Semaphore::new(1)),
        }
    }
    /// Legacy callers may still pass a directory; classroom state is now exclusively transient.
    pub fn open(_directory: impl AsRef<Path>) -> anyhow::Result<Self> {
        Ok(Self::memory())
    }
    fn change<T>(&self, f: impl FnOnce(&mut Store) -> Result<T, AppError>) -> Result<T, AppError> {
        let mut store = self.inner.lock().map_err(|_| AppError::internal())?;
        let result = f(&mut store)?;
        store.revision += 1;
        Ok(result)
    }
    fn launch(&self, run: RunRecord) {
        if run.submission.game == Game::Life && run.submission.life_mode == LifeMode::Endless {
            self.launch_endless(run);
            return;
        }
        let state = self.clone();
        let deadline = Instant::now() + Duration::from_secs(10);
        tokio::spawn(async move {
            let permit =
                tokio::time::timeout_at(deadline.into(), state.workers.clone().acquire_owned())
                    .await;
            let Ok(Ok(_permit)) = permit else {
                let _ = state.change(|store| {
                    if let Some(record) = store.runs.get_mut(&run.id) {
                        record.status = "failed".into();
                        record.error = Some(json!({"code":"calculation_timeout","message":"Расчёт занял слишком много времени. Попробуйте ещё раз."}));
                    }
                    Ok(())
                });
                return;
            };
            if !state
                .inner
                .lock()
                .is_ok_and(|store| store.runs.contains_key(&run.id))
            {
                return;
            }
            let submission = run.submission.clone();
            let seeds = run.seeds;
            let course = run.course.clone();
            let progress_state = state.clone();
            let progress_id = run.id.clone();
            let result = tokio::task::spawn_blocking(move || match submission.game {
                Game::Life => Some((crate::life::calculate(&submission.cells), None)),
                Game::Bats => {
                    let calculation = Arc::new(crate::bats_v4::calculate_controlled(
                        crate::bats_v4::Recipe {
                            mutation: submission.mutation.unwrap(),
                            selection: submission.selection.unwrap(),
                            echo: submission.echo.unwrap(),
                            pace: submission.pace.unwrap(),
                        },
                        seeds,
                        &course,
                        crate::bats_v4::SELECTED,
                        crate::bats_v4::SearchConfig::default(),
                        Some(deadline),
                        |progress| {
                            progress_state
                                .change(|store| {
                                    let Some(record) = store.runs.get_mut(&progress_id) else {
                                        return Ok(false);
                                    };
                                    record.calculation_progress = Some(progress);
                                    Ok(true)
                                })
                                .unwrap_or(false)
                        },
                    )?);
                    Some((calculation.result.clone(), Some(calculation)))
                }
            })
            .await;
            let _ = state.change(|store| {
                if let Some(record) = store.runs.get_mut(&run.id) {
                    match result {
                        Ok(Some((result, calculation))) => {
                            record.status = "complete".into();
                            let duration_ms = if record.submission.game == Game::Life {
                                7200
                            } else if record.demo {
                                6000
                            } else {
                                // Calculation stays fast; each actual displayed flight gets
                                // enough time to follow it through the maze at normal speed.
                                result.get("replay_generations").and_then(Value::as_array)
                                    .map_or(1, |generations| generations.len().max(1)) as u64 * 8000
                            };
                            record.playback = Playback::new(duration_ms);
                            record.playback.paused = false;
                            record.result = Some(result);
                            record.calculation = calculation;
                        }
                        Ok(None) => { record.status="failed".into();record.error=Some(json!({"code":"calculation_timeout","message":"Расчёт занял слишком много времени. Попробуйте ещё раз."})); }
                        Err(_) => { record.status="failed".into();record.error=Some(json!({"code":"calculation_failed","message":"Расчёт прерван. Попробуйте ещё раз."})); }
                    }
                }
                Ok(())
            });
        });
    }
    pub fn publish_draft(&self, mut draft: Draft) -> Result<Draft, AppError> {
        if draft.team.is_some_and(|team| !(1..=6).contains(&team)) {
            return Err(AppError::bad("invalid_team", "Выберите команду от 1 до 6."));
        }
        self.change(|store| {
            store.next_id += 1;
            draft.id = format!("{}-draft-{}", store.boot_id, store.next_id);
            if let Some(team) = draft.team {
                if let Some(old) = store.slots.insert(team, draft.id.clone()) {
                    store.drafts.remove(&old);
                }
            } else {
                store.unassigned.push(draft.id.clone());
                if store.unassigned.len() > 12 {
                    let old = store.unassigned.remove(0);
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
        .route("/api/bats/experiment", post(bats_experiment))
        .route("/api/bats/benchmarks", get(bats_benchmarks))
        .route("/api/display", post(update_display))
        .route("/api/settings/shuffle", post(shuffle))
        .route("/api/settings/maze", post(new_maze))
        .route(
            "/api/settings/maps/prepare",
            get(preparation_status).post(prepare_maps),
        )
        .route("/api/settings/maps/cancel", post(cancel_maps))
        .route("/api/settings/bats", post(bats_settings))
        .route("/api/runs/{id}/control", post(control_run))
        .route("/api/preview", post(preview))
        .route("/api/drafts/assign", post(assign_draft))
        .route("/api/run", post(start_run))
        .route("/api/runs/{id}", get(get_run))
        .route("/api/runs/{id}/replay", get(bats_replay))
        .route("/api/demos/bats", post(bats_demo))
        .route("/api/demos/life/{preset}", get(life_demo))
        .route(
            "/api/presets",
            get(|| async { Json(json!({ "presets": presets() })) }),
        )
}
async fn current_state(State(state): State<AppState>) -> Result<Json<Value>, AppError> {
    let store = state.inner.lock().map_err(|_| AppError::internal())?;
    let teams=(1..=6).map(|team|{let draft=store.slots.get(&team).and_then(|id|store.drafts.get(id));let run=store.team_runs.get(&team).and_then(|id|store.runs.get(id)).map(|r|json!({"id":r.id,"game":r.submission.game,"status":r.status,"error":r.error,"calculation_progress":r.calculation_progress,"playback":r.playback.snapshot(),"generation":r.stream.as_ref().map(|s|s.generation)}));json!({"team":team,"draft":draft,"run":run})}).collect::<Vec<_>>();
    let unassigned = store
        .unassigned
        .iter()
        .filter_map(|id| store.drafts.get(id))
        .collect::<Vec<_>>();
    Ok(Json(
        json!({"revision":store.revision,"boot_id":store.boot_id,"server_time_ms":now_ms(),"teams":teams,"unassigned":unassigned,"display":store.display,"settings":store.settings}),
    ))
}
#[derive(Deserialize)]
struct PreviewRequest {
    input: Option<String>,
    submission: Option<Submission>,
}
async fn preview(
    State(state): State<AppState>,
    request: Result<Json<PreviewRequest>, JsonRejection>,
) -> Result<Json<Value>, AppError> {
    let Json(request) =
        request.map_err(|_| AppError::bad("invalid_json", "Проверьте введённые данные."))?;
    let s = match (request.input, request.submission) {
        (Some(input), None) => parse_input(&input)?,
        (None, Some(s)) => {
            validate_choices(&s, false)?;
            s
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
        team: Some(s.team),
        game: s.game,
        life_mode: s.life_mode,
        cells: s.cells,
        mutation: s.mutation,
        selection: s.selection,
        echo: s.echo,
        pace: s.pace,
        warnings: vec![],
        unresolved_fields: vec![],
        source: "manual".into(),
    })?;
    Ok(Json(json!({ "draft": draft })))
}
fn parse_input(input: &str) -> Result<Submission, AppError> {
    if input.len() > 4096 {
        return Err(AppError::bad("input_too_long", "Строка слишком длинная."));
    }
    let tokens = input
        .split_whitespace()
        .map(str::to_ascii_uppercase)
        .collect::<Vec<_>>();
    if tokens.len() < 3 {
        return Err(AppError::bad("invalid_input", "Пример: 3 L P6."));
    }
    let number = |s: &str| {
        s.parse::<u8>()
            .map_err(|_| AppError::bad("invalid_number", "Проверьте числа."))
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
    let mut s = Submission {
        team: number(&tokens[0])?,
        game,
        life_mode: LifeMode::Finite,
        cells: vec![],
        mutation: None,
        selection: None,
        echo: None,
        pace: None,
    };
    match game {
        Game::Life => {
            if tokens.len() == 3 && tokens[2].starts_with('P') {
                s.cells = preset_cells(&tokens[2])
                    .ok_or_else(|| AppError::bad("invalid_preset", "Выберите паттерн."))?;
            } else {
                for token in &tokens[2..] {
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
                    s.cells.push([(b[1] - b'1') as i32, (b[0] - b'A') as i32]);
                }
            }
        }
        Game::Bats => {
            if tokens.len() != 4 && tokens.len() != 6 {
                return Err(AppError::bad("invalid_input", "Пример для мышей: 3 E 2 1."));
            }
            s.mutation = Some(number(&tokens[2])?);
            s.selection = Some(number(&tokens[3])?);
            if tokens.len() == 6 {
                s.echo = Some(number(&tokens[4])?);
                s.pace = Some(number(&tokens[5])?);
            }
        }
    }
    validate_choices(&s, false)?;
    Ok(s)
}
fn validate_choices(s: &Submission, complete: bool) -> Result<(), AppError> {
    if !(1..=6).contains(&s.team) {
        return Err(AppError::bad("invalid_team", "Выберите команду от 1 до 6."));
    }
    match s.game {
        Game::Life => {
            let finite = s.life_mode == LifeMode::Finite;
            if s.cells.is_empty() || s.cells.len() > if finite { 12 } else { 20000 } {
                return Err(AppError::bad(
                    "invalid_cells",
                    if finite {
                        "Отметьте от 1 до 12 клеток."
                    } else {
                        "Нужно от 1 до 20000 клеток."
                    },
                ));
            }
            if s.cells.iter().any(|[x, y]| {
                if finite {
                    !(0..8).contains(x) || !(0..8).contains(y)
                } else {
                    x.unsigned_abs() > 1000000 || y.unsigned_abs() > 1000000
                }
            }) || s.cells.iter().copied().collect::<BTreeSet<_>>().len() != s.cells.len()
            {
                return Err(AppError::bad(
                    "invalid_cells",
                    "Проверьте клетки и границы начального поля.",
                ));
            }
            if s.mutation.is_some() || s.selection.is_some() || s.echo.is_some() || s.pace.is_some()
            {
                return Err(AppError::bad(
                    "conflicting_input",
                    "Для Жизни нужны только клетки.",
                ));
            }
        }
        Game::Bats => {
            if complete && (s.echo.is_none() || s.pace.is_none()) {
                return Err(AppError::bad(
                    "missing_traits",
                    "Выберите эхо и темп перед стартом.",
                ));
            }
            if s.echo.is_some_and(|n| !(1..=3).contains(&n))
                || s.pace.is_some_and(|n| !(1..=3).contains(&n))
            {
                return Err(AppError::bad(
                    "invalid_traits",
                    "Эхо и темп: варианты от 1 до 3.",
                ));
            }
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
#[derive(Deserialize)]
struct RunRequest {
    draft_id: String,
    submission: Submission,
    #[serde(default)]
    reviewed_fields: Vec<String>,
}
async fn start_run(
    State(state): State<AppState>,
    request: Result<Json<RunRequest>, JsonRejection>,
) -> Result<(StatusCode, Json<Value>), AppError> {
    let Json(request) =
        request.map_err(|_| AppError::bad("invalid_json", "Проверьте введённые данные."))?;
    validate_choices(&request.submission, true)?;
    let record = state.change(|store| {
        let draft = store.drafts.get(&request.draft_id).ok_or_else(|| {
            AppError::new(
                StatusCode::CONFLICT,
                "draft_not_pending",
                "Сначала проверьте лист.",
            )
        })?;
        if draft.team != Some(request.submission.team) {
            return Err(AppError::new(
                StatusCode::CONFLICT,
                "draft_team_mismatch",
                "Сначала перенесите лист в нужную команду.",
            ));
        }
        if store.slots.get(&request.submission.team) != Some(&request.draft_id) {
            return Err(AppError::new(
                StatusCode::CONFLICT,
                "draft_not_pending",
                "Сначала проверьте лист.",
            ));
        }
        if draft.game != request.submission.game {
            return Err(AppError::bad(
                "draft_mismatch",
                "Проверьте игру перед стартом.",
            ));
        }
        if draft
            .unresolved_fields
            .iter()
            .any(|field| !request.reviewed_fields.contains(field))
        {
            return Err(AppError::new(
                StatusCode::CONFLICT,
                "unresolved_fields",
                "Проверьте выделенные поля перед стартом.",
            ));
        }
        if request.submission.game == Game::Bats
            && !crate::bats_maps::certified(
                &store.settings.courses[request.submission.team as usize - 1],
            )
        {
            return Err(AppError::new(
                StatusCode::CONFLICT,
                "maps_not_ready",
                "Карты не прошли проверку. Подготовьте и выберите новые карты.",
            ));
        }
        store.next_id += 1;
        let id = format!("{}-run-{}", store.boot_id, store.next_id);
        let team = request.submission.team;
        let record = RunRecord {
            id: id.clone(),
            submission: request.submission,
            status: "running".into(),
            result: None,
            error: None,
            calculation_progress: initial_calculation_progress(draft.game),
            demo: false,
            playback: Playback::new(7200),
            stream: None,
            seeds: store.settings.seeds,
            course: store.settings.courses[team as usize - 1].clone(),
            calculation: None,
        };
        if let Some(old) = store.team_runs.insert(record.submission.team, id.clone()) {
            store.runs.remove(&old);
        }
        store.slots.remove(&record.submission.team);
        store.drafts.remove(&request.draft_id);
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
    Ok(Json(run_json(run)))
}
#[derive(Deserialize)]
struct AssignRequest {
    draft_id: String,
    team: u8,
    submission: Option<Submission>,
    #[serde(default)]
    reviewed_fields: Vec<String>,
}
async fn assign_draft(
    State(state): State<AppState>,
    request: Result<Json<AssignRequest>, JsonRejection>,
) -> Result<Json<Value>, AppError> {
    let Json(request) = request.map_err(|_| AppError::bad("invalid_json", "Проверьте данные."))?;
    if !(1..=6).contains(&request.team) {
        return Err(AppError::bad("invalid_team", "Выберите команду от 1 до 6."));
    }
    if let Some(s) = &request.submission {
        // Moving an editor does not confirm it: empty/incomplete choices and
        // temporarily invalid scored seeds must remain editable at destination.
        if s.team != request.team
            || s.cells.len() > 20000
            || s.cells
                .iter()
                .any(|[x, y]| x.unsigned_abs() > 1000000 || y.unsigned_abs() > 1000000)
            || [s.mutation, s.selection, s.echo, s.pace]
                .iter()
                .flatten()
                .any(|n| !(1..=3).contains(n))
        {
            return Err(AppError::bad(
                "invalid_submission",
                "Проверьте введённые данные.",
            ));
        }
    }
    let draft = state.change(|store| {
        let mut draft = store
            .drafts
            .get(&request.draft_id)
            .cloned()
            .ok_or_else(|| {
                AppError::new(
                    StatusCode::CONFLICT,
                    "draft_not_pending",
                    "Сначала проверьте лист.",
                )
            })?;
        if store
            .slots
            .get(&request.team)
            .is_some_and(|id| id != &request.draft_id)
        {
            return Err(AppError::new(
                StatusCode::CONFLICT,
                "target_occupied",
                "У этой команды уже есть лист. Сначала проверьте его.",
            ));
        }
        if let Some(team) = draft.team {
            store.slots.remove(&team);
        }
        store.unassigned.retain(|id| id != &request.draft_id);
        if let Some(s) = request.submission {
            draft.game = s.game;
            draft.life_mode = s.life_mode;
            draft.cells = s.cells;
            draft.mutation = s.mutation;
            draft.selection = s.selection;
            draft.echo = s.echo;
            draft.pace = s.pace;
        }
        draft.team = Some(request.team);
        draft
            .unresolved_fields
            .retain(|field| field != "team" && !request.reviewed_fields.contains(field));
        draft.warnings.retain(|w| {
            w.field.as_deref() != Some("team")
                && !w
                    .field
                    .as_ref()
                    .is_some_and(|field| request.reviewed_fields.contains(field))
        });
        store.slots.insert(request.team, request.draft_id.clone());
        store.drafts.insert(request.draft_id, draft.clone());
        Ok(draft)
    })?;
    Ok(Json(json!({ "draft": draft })))
}
async fn life_demo(
    State(state): State<AppState>,
    RoutePath(id): RoutePath<String>,
) -> Result<Json<Value>, AppError> {
    let cells = preset_cells(&id.to_ascii_uppercase())
        .ok_or_else(|| AppError::bad("invalid_preset", "Выберите паттерн."))?;
    let _permit = state
        .workers
        .clone()
        .acquire_owned()
        .await
        .map_err(|_| AppError::internal())?;
    let horizon = match id.to_ascii_uppercase().as_str() {
        "P11" => 160,
        "P12" => 130,
        "P13" => 120,
        "P8" => 80,
        _ => 40,
    };
    let result = tokio::task::spawn_blocking(move || crate::life::demo(&cells, horizon))
        .await
        .map_err(|_| AppError::internal())?;
    Ok(Json(result))
}
#[derive(Deserialize)]
struct ReplayQuery {
    #[serde(default)]
    repeat: usize,
    generation: Option<usize>,
}
async fn bats_replay(
    State(state): State<AppState>,
    RoutePath(id): RoutePath<String>,
    Query(query): Query<ReplayQuery>,
) -> Result<Json<Value>, AppError> {
    if query.repeat > 2 {
        return Err(AppError::bad("invalid_replay", "Выберите старт 1–3."));
    }
    let calculation = {
        let store = state.inner.lock().map_err(|_| AppError::internal())?;
        let record = store.runs.get(&id).ok_or_else(|| {
            AppError::new(StatusCode::NOT_FOUND, "run_not_found", "Запуск не найден.")
        })?;
        if record.submission.game != Game::Bats {
            return Err(AppError::bad(
                "wrong_game",
                "Этот повтор доступен только для мышей.",
            ));
        }
        record.calculation.clone().ok_or_else(|| {
            AppError::new(StatusCode::CONFLICT, "run_not_ready", "Дождитесь расчёта.")
        })?
    };
    let generation = query.generation.unwrap_or(crate::bats_v4::GENERATIONS);
    if !(1..=crate::bats_v4::GENERATIONS).contains(&generation) {
        return Err(AppError::bad(
            "invalid_replay",
            "Проверьте номер поколения.",
        ));
    }
    let _permit = state
        .workers
        .clone()
        .acquire_owned()
        .await
        .map_err(|_| AppError::internal())?;
    let value = tokio::task::spawn_blocking(move || calculation.replay(query.repeat, generation))
        .await
        .map_err(|_| AppError::internal())?;
    Ok(Json(value))
}

async fn bats_demo(State(state): State<AppState>) -> Result<(StatusCode, Json<Value>), AppError> {
    let (record, created) = state.change(|store| {
        if let Some(run) = store.runs.values().find(|r| r.demo) {
            return Ok((run.clone(), false));
        }
        store.next_id += 1;
        let id = format!("{}-demo-{}", store.boot_id, store.next_id);
        let run = RunRecord {
            id: id.clone(),
            submission: Submission {
                team: 1,
                game: Game::Bats,
                life_mode: LifeMode::Finite,
                cells: vec![],
                mutation: Some(2),
                selection: Some(3),
                echo: Some(2),
                pace: Some(2),
            },
            status: "running".into(),
            result: None,
            error: None,
            calculation_progress: initial_calculation_progress(Game::Bats),
            demo: true,
            playback: Playback::new(6000),
            stream: None,
            seeds: crate::bats_v4::DEMO_SEEDS,
            course: teaching_resources(),
            calculation: None,
        };
        store.runs.insert(id, run.clone());
        Ok((run, true))
    })?;
    let id = record.id.clone();
    if created {
        state.launch(record);
    }
    Ok((
        StatusCode::ACCEPTED,
        Json(json!({"run_id":id,"status":"running"})),
    ))
}

fn teaching_resources() -> crate::bats_v4::CourseSpec {
    // Keep the single-wall lesson; resources illustrate the normal game rules
    // without changing its topology or the qualified team-map generator.
    let mut course = crate::bats_v4::CourseSpec::teaching();
    course.hunger = crate::bats_v4::normal_hunger();
    course.food = vec![
        crate::bats_v4::Food {
            position: [36, 58],
            radius: 5,
        },
        crate::bats_v4::Food {
            position: [66, 58],
            radius: 5,
        },
    ];
    course.runes = vec![[54, 54, 10, 8]];
    course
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
        "P9" => pattern_rows(&[
            "..OOO...OOO..",
            ".............",
            "O....O.O....O",
            "O....O.O....O",
            "O....O.O....O",
            "..OOO...OOO..",
            ".............",
            "..OOO...OOO..",
            "O....O.O....O",
            "O....O.O....O",
            "O....O.O....O",
            ".............",
            "..OOO...OOO..",
        ]),
        "P10" => pattern_rows(&["..O....O..", "OO.OOOO.OO", "..O....O.."]),
        "P11" => pattern_rows(&[".O.....", "...O...", "OO..OOO"]),
        "P12" => pattern_rows(&["......O.", "OO......", ".O...OOO"]),
        "P13" => pattern_rows(&[
            "........................O...........",
            "......................O.O...........",
            "............OO......OO............OO",
            "...........O...O....OO............OO",
            "OO........O.....O...OO..............",
            "OO........O...O.OO....O.O...........",
            "..........O.....O.......O...........",
            "...........O...O....................",
            "............OO......................",
        ]),
        _ => return None,
    })
}
fn pattern_rows(rows: &[&str]) -> Vec<[i32; 2]> {
    let mut cells = vec![];
    for (y, row) in rows.iter().enumerate() {
        for (x, cell) in row.bytes().enumerate() {
            if cell == b'O' {
                cells.push([x as i32, y as i32]);
            }
        }
    }
    cells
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
        "Пульсар",
        "Пентадекафлон",
        "Жёлудь",
        "Долгожитель",
        "Глайдерная пушка",
    ]
    .into_iter()
    .enumerate()
    .map(|(i, name)| {
        let id = format!("P{}", i + 1);
        json!({"id":id,"name":name,"cells":preset_cells(&id).unwrap(),"advanced":i>=6,"demo_steps":match i+1{1|2=>4,3..=5=>8,6|7=>16,9=>12,10=>30,11=>160,12=>130,13=>120,_=>80}})
    })
    .collect()
}

#[derive(Clone, Serialize)]
struct Playback {
    paused: bool,
    position_ms: f64,
    updated_at_ms: u64,
    speed: f64,
    finished: bool,
    duration_ms: u64,
}
impl Playback {
    fn new(duration_ms: u64) -> Self {
        Self {
            paused: true,
            position_ms: 0.,
            updated_at_ms: now_ms(),
            speed: 1.,
            finished: false,
            duration_ms,
        }
    }
    fn snapshot(&self) -> Self {
        let mut p = self.clone();
        if !p.paused && !p.finished {
            p.position_ms += (now_ms().saturating_sub(p.updated_at_ms)) as f64 * p.speed;
            p.updated_at_ms = now_ms();
            if p.duration_ms > 0 && p.position_ms >= p.duration_ms as f64 {
                p.position_ms = p.duration_ms as f64;
                p.finished = true;
                p.paused = true;
            }
        }
        p
    }
}
fn run_json(run: &RunRecord) -> Value {
    let mut v = serde_json::to_value(run).unwrap();
    v["playback"] = json!(run.playback.snapshot());
    if let Some(stream) = &run.stream {
        v["result"] = stream.result();
    }
    v
}
#[derive(Clone, Serialize)]
struct Display {
    view: String,
    game: Game,
    focus_team: Option<u8>,
    demo: Value,
}
impl Default for Display {
    fn default() -> Self {
        Self {
            view: "teams".into(),
            game: Game::Life,
            focus_team: None,
            demo: json!({"kind":"life","preset":"P1","stage":0,"motion":false,"loop":true,"playing":false,"updated_at_ms":now_ms()}),
        }
    }
}
async fn update_display(
    State(state): State<AppState>,
    request: Result<Json<Value>, JsonRejection>,
) -> Result<Json<Value>, AppError> {
    let Json(patch) =
        request.map_err(|_| AppError::bad("invalid_json", "Проверьте настройки показа."))?;
    let display = state.change(|store| {
        let mut display = store.display.clone();
        if let Some(view) = patch.get("view") {
            let view = view
                .as_str()
                .filter(|v| ["teams", "demo"].contains(v))
                .ok_or_else(|| AppError::bad("invalid_display", "Выберите вид показа."))?;
            display.view = view.into();
        }
        if let Some(game) = patch.get("game") {
            display.game = serde_json::from_value(game.clone())
                .map_err(|_| AppError::bad("invalid_game", "Выберите игру."))?;
        }
        if let Some(focus) = patch.get("focus_team") {
            display.focus_team = if focus.is_null() {
                None
            } else {
                Some(
                    focus
                        .as_u64()
                        .filter(|n| (1..=6).contains(n))
                        .ok_or_else(|| {
                            AppError::bad("invalid_team", "Выберите команду от 1 до 6.")
                        })? as u8,
                )
            }
        }
        if let Some(demo) = patch.get("demo") {
            let object = demo
                .as_object()
                .ok_or_else(|| AppError::bad("invalid_display", "Проверьте показ."))?;
            for (key, value) in object {
                let valid = match key.as_str() {
                    "kind" => value
                        .as_str()
                        .is_some_and(|x| ["life", "bats"].contains(&x)),
                    "preset" => value.as_str().is_some_and(|x| preset_cells(x).is_some()),
                    "stage" => value.as_u64().is_some_and(|n| n <= 10000),
                    "motion" | "loop" | "playing" => value.is_boolean(),
                    _ => false,
                };
                if !valid {
                    return Err(AppError::bad("invalid_display", "Проверьте показ."));
                }
                display.demo[key] = value.clone();
            }
            display.demo["updated_at_ms"] = json!(now_ms());
        }
        store.display = display.clone();
        Ok(display)
    })?;
    Ok(Json(json!({ "display": display })))
}
#[derive(Deserialize)]
struct ControlRequest {
    action: String,
    speed: Option<f64>,
}
async fn control_run(
    State(state): State<AppState>,
    RoutePath(id): RoutePath<String>,
    request: Result<Json<ControlRequest>, JsonRejection>,
) -> Result<Json<Value>, AppError> {
    let Json(request) =
        request.map_err(|_| AppError::bad("invalid_json", "Проверьте действие."))?;
    if !["pause", "resume", "reset", "stop", "finish", "speed"].contains(&request.action.as_str()) {
        return Err(AppError::bad("invalid_action", "Выберите действие."));
    }
    if request.action == "speed"
        && !request
            .speed
            .is_some_and(|s| s.is_finite() && (0.25..=8.).contains(&s))
    {
        return Err(AppError::bad(
            "invalid_speed",
            "Выберите скорость от ¼ до 8.",
        ));
    }
    let run = state.change(|store| {
        let run = store.runs.get_mut(&id).ok_or_else(|| {
            AppError::new(StatusCode::NOT_FOUND, "run_not_found", "Запуск не найден.")
        })?;
        if run.result.is_none() {
            return Err(AppError::new(
                StatusCode::CONFLICT,
                "run_not_ready",
                "Дождитесь расчёта.",
            ));
        }
        run.playback = run.playback.snapshot();
        match request.action.as_str() {
            "pause" => run.playback.paused = true,
            "resume" => {
                run.playback.paused = false;
                run.playback.finished = false;
                if run.stream.is_some() {
                    run.status = "running".into();
                }
            }
            "reset" => {
                run.playback.position_ms = 0.;
                run.playback.paused = false;
                run.playback.finished = false;
                if let Some(stream) = &run.stream {
                    let epoch = stream.epoch + 1;
                    let mut stream = LifeStream::new(&run.submission.cells);
                    stream.epoch = epoch;
                    run.result = Some(json!({"kind":"life","mode":"endless"}));
                    run.stream = Some(stream);
                    run.status = "running".into();
                    run.error = None;
                }
            }
            "stop" | "finish" => {
                run.playback.paused = true;
                run.playback.finished = true;
                run.playback.position_ms = run.playback.duration_ms as f64;
                if run.stream.is_some() {
                    run.status = "complete".into();
                }
            }
            "speed" => {
                run.playback.speed = request
                    .speed
                    .filter(|x| x.is_finite() && (0.25..=8.).contains(x))
                    .ok_or_else(|| AppError::bad("invalid_speed", "Выберите скорость от ¼ до 8."))?
            }
            _ => return Err(AppError::bad("invalid_action", "Выберите действие.")),
        }
        run.playback.updated_at_ms = now_ms();
        Ok(run_json(run))
    })?;
    Ok(Json(json!({ "run": run })))
}

#[derive(Clone)]
struct LifeStream {
    cells: BTreeSet<[i32; 2]>,
    generation: u64,
    peak: usize,
    epoch: u64,
    frames: std::collections::VecDeque<Value>,
}
impl LifeStream {
    fn new(seed: &[[i32; 2]]) -> Self {
        let cells = seed.iter().copied().collect::<BTreeSet<_>>();
        Self {
            peak: cells.len(),
            cells,
            generation: 0,
            epoch: 0,
            frames: std::collections::VecDeque::from([json!({"generation":0,"cells":seed})]),
        }
    }
    fn result(&self) -> Value {
        json!({"kind":"life","mode":"endless","generation":self.generation,"population":self.cells.len(),"peak_population":self.peak,"frames":self.frames,"elapsed_ms":0.0})
    }
}
impl AppState {
    fn launch_endless(&self, run: RunRecord) {
        let id = run.id.clone();
        let _ = self.change(|store| {
            if let Some(record) = store.runs.get_mut(&id) {
                let stream = LifeStream::new(&record.submission.cells);
                record.result = Some(json!({"kind":"life","mode":"endless"}));
                record.stream = Some(stream);
                record.playback = Playback::new(0);
                record.playback.paused = false;
            }
            Ok(())
        });
        let weak = Arc::downgrade(&self.inner);
        tokio::spawn(async move {
            let mut last = tokio::time::Instant::now();
            let mut accumulated = 0.;
            loop {
                tokio::time::sleep(std::time::Duration::from_millis(5)).await;
                let Some(inner) = weak.upgrade() else { break };
                let now = tokio::time::Instant::now();
                let elapsed = now.duration_since(last).as_secs_f64() * 1000.;
                last = now;
                let input = {
                    let Ok(store) = inner.lock() else { break };
                    let Some(record) = store.runs.get(&id) else {
                        break;
                    };
                    if record.playback.paused || record.playback.finished {
                        accumulated = 0.;
                        None
                    } else {
                        accumulated += elapsed * record.playback.speed;
                        if accumulated < 50. {
                            None
                        } else {
                            accumulated -= 50.;
                            record
                                .stream
                                .as_ref()
                                .map(|s| (s.cells.clone(), s.epoch, s.generation))
                        }
                    }
                };
                let Some((cells, epoch, generation)) = input else {
                    continue;
                };
                drop(inner);
                let Ok(cells) =
                    tokio::task::spawn_blocking(move || crate::life::step(&cells)).await
                else {
                    break;
                };
                let Some(inner) = weak.upgrade() else { break };
                let Ok(mut store) = inner.lock() else { break };
                let Some(record) = store.runs.get_mut(&id) else {
                    break;
                };
                if record.playback.paused || record.playback.finished {
                    continue;
                }
                let Some(stream) = record.stream.as_mut() else {
                    break;
                };
                if stream.epoch != epoch || stream.generation != generation {
                    continue;
                }
                if cells.len() > 100000 {
                    record.playback.paused = true;
                    record.error = Some(
                        json!({"code":"life_resource_limit","message":"Слишком много клеток. Игра на паузе. Уменьшите паттерн."}),
                    );
                    store.revision += 1;
                    continue;
                }
                stream.cells = cells;
                stream.generation += 1;
                stream.peak = stream.peak.max(stream.cells.len());
                stream
                    .frames
                    .push_back(json!({"generation":stream.generation,"cells":stream.cells}));
                while stream.frames.len() > 8 {
                    stream.frames.pop_front();
                }
                record.result = Some(json!({"kind":"life","mode":"endless"}));
                store.revision += 1;
            }
        });
    }
}

#[derive(Clone, Serialize)]
struct Settings {
    seeds: [u64; 3],
    course: crate::bats_v4::CourseSpec,
    maze_seed: u64,
    hunger: String,
    target: u8,
    courses: Vec<crate::bats_v4::CourseSpec>,
    levels: Value,
    qualified_start_sets: [[u64; 3]; 3],
}
impl Default for Settings {
    fn default() -> Self {
        Self {
            seeds: crate::bats_v4::SEEDS,
            course: crate::bats_v4::generate(100, "corridors"),
            maze_seed: 0,
            hunger: "normal".into(),
            target: 30,
            courses: (0..6)
                .map(|team| {
                    crate::bats_v4::generate(
                        100 + team as u32,
                        ["corridors", "branches", "foraging"][team % 3],
                    )
                })
                .collect(),
            levels: crate::bats_v4::levels(),
            qualified_start_sets: crate::bats_maps::DEVELOPMENT_STARTS,
        }
    }
}
impl Settings {
    fn from_pool(pool: &[crate::bats_v4::CourseSpec]) -> Self {
        let mut settings = Self::default();
        let mut assigned = vec![];
        for i in 0..6 {
            let family = ["corridors", "branches", "foraging"][i % 3];
            if let Some(course) = pool.iter().filter(|c| c.family == family).nth(i / 3) {
                assigned.push(course.clone());
            }
        }
        if assigned.len() == 6 {
            settings.courses = assigned;
            settings.course = settings.courses[0].clone();
        }
        settings
    }
}

async fn shuffle(State(state): State<AppState>) -> Result<Json<Value>, AppError> {
    let settings = state.change(|store| {
        // These are disclosed audited random-start sets, not prepared genomes.
        if store
            .settings
            .courses
            .iter()
            .any(|course| !crate::bats_maps::certified(course))
        {
            return Err(AppError::new(
                StatusCode::CONFLICT,
                "starts_not_ready",
                "Сначала подготовьте проверенные карты.",
            ));
        }
        let current = crate::bats_maps::DEVELOPMENT_STARTS
            .iter()
            .position(|s| *s == store.settings.seeds)
            .unwrap_or(0);
        store.settings.seeds = crate::bats_maps::DEVELOPMENT_STARTS
            [(current + 1) % crate::bats_maps::DEVELOPMENT_STARTS.len()];
        Ok(store.settings.clone())
    })?;
    Ok(Json(json!({ "settings": settings })))
}

#[derive(Deserialize, Default)]
#[serde(deny_unknown_fields)]
struct MazeRequest {
    team: Option<u8>,
}
async fn new_maze(
    State(state): State<AppState>,
    request: Result<Json<MazeRequest>, JsonRejection>,
) -> Result<Json<Value>, AppError> {
    let Json(request) = request.map_err(|_| AppError::bad("invalid_team", "Проверьте команду."))?;
    if request.team.is_some_and(|n| !(1..=6).contains(&n)) {
        return Err(AppError::bad("invalid_team", "Выберите команду от 1 до 6."));
    }
    let settings = state.change(|store| {
        let used = store
            .settings
            .courses
            .iter()
            .map(|c| c.id.as_str())
            .collect::<BTreeSet<_>>();
        let mut available = store
            .pool
            .iter()
            .rev()
            .filter(|c| !used.contains(c.id.as_str()))
            .cloned()
            .collect::<Vec<_>>();
        let needed = if request.team.is_some() { 1 } else { 6 };
        if available.len() < needed {
            return Err(AppError::new(
                StatusCode::CONFLICT,
                "maps_not_ready",
                "Сначала подготовьте новые карты.",
            ));
        }
        if let Some(team) = request.team {
            let mut course = available.remove(0);
            course.hunger.enabled = store.settings.hunger == "normal";
            course.target_arrivals = store.settings.target;
            store.settings.courses[team as usize - 1] = course;
        } else {
            let mut next = vec![];
            for i in 0..6 {
                let family = ["corridors", "branches", "foraging"][i % 3];
                let position = available
                    .iter()
                    .position(|c| c.family == family)
                    .unwrap_or(0);
                let mut course = available.remove(position);
                course.hunger.enabled = store.settings.hunger == "normal";
                course.target_arrivals = store.settings.target;
                next.push(course);
            }
            store.settings.courses = next;
        }
        store.settings.course = store.settings.courses[0].clone();
        store.settings.maze_seed = store.settings.maze_seed.wrapping_add(1);
        Ok(store.settings.clone())
    })?;
    Ok(Json(json!({ "settings": settings })))
}

#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
struct BatsSettingsPatch {
    hunger: Option<String>,
    target: Option<u8>,
}
async fn bats_settings(
    State(state): State<AppState>,
    request: Result<Json<BatsSettingsPatch>, JsonRejection>,
) -> Result<Json<Value>, AppError> {
    let Json(patch) =
        request.map_err(|_| AppError::bad("invalid_settings", "Проверьте настройки мышей."))?;
    if patch
        .hunger
        .as_deref()
        .is_some_and(|x| !["off", "normal"].contains(&x))
    {
        return Err(AppError::bad("invalid_hunger", "Выберите режим голода."));
    }
    if patch.target.is_some_and(|x| !(1..=80).contains(&x)) {
        return Err(AppError::bad("invalid_target", "Цель: от 1 до 80 мышей."));
    }
    let settings = state.change(|store| {
        if let Some(hunger) = patch.hunger {
            store.settings.hunger = hunger;
        }
        if let Some(target) = patch.target {
            store.settings.target = target;
        }
        for course in &mut store.settings.courses {
            course.hunger.enabled = store.settings.hunger == "normal";
            course.target_arrivals = store.settings.target;
        }
        store.settings.course = store.settings.courses[0].clone();
        store.settings.course.hunger.enabled = store.settings.hunger == "normal";
        store.settings.course.target_arrivals = store.settings.target;
        Ok(store.settings.clone())
    })?;
    Ok(Json(json!({ "settings": settings })))
}

#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
struct ExperimentRequest {
    controller: crate::bats_v4::ControllerKind,
    #[serde(default)]
    generator: crate::bats_v4::GeneratorProfile,
    family: String,
    seed: u32,
    recipe: crate::bats_v4::Recipe,
    #[serde(default = "experiment_seeds")]
    seeds: [u64; 3],
    #[serde(default)]
    generation: Option<usize>,
    #[serde(default)]
    search: crate::bats_v4::SearchConfig,
    #[serde(default)]
    inspect_only: bool,
    #[serde(default)]
    hunger: Option<String>,
    #[serde(default = "experiment_replay")]
    replay: bool,
    #[serde(default)]
    qualify: bool,
    #[serde(default)]
    full_menu: bool,
}
fn experiment_replay() -> bool {
    true
}
fn experiment_seeds() -> [u64; 3] {
    crate::bats_v4::SEEDS
}
async fn bats_experiment(
    State(state): State<AppState>,
    request: Result<Json<ExperimentRequest>, JsonRejection>,
) -> Result<Json<Value>, AppError> {
    let Json(request) =
        request.map_err(|_| AppError::bad("invalid_experiment", "Проверьте параметры опыта."))?;
    if request
        .hunger
        .as_deref()
        .is_some_and(|v| !["normal", "off"].contains(&v))
        || !request.recipe.valid()
        || !["corridors", "branches", "foraging"].contains(&request.family.as_str())
        || !request.search.valid()
        || request
            .generation
            .is_some_and(|g| !(1..=request.search.generations).contains(&g))
        || (request.full_menu && !request.qualify)
        || (request.qualify
            && (request.generator != crate::bats_v4::SELECTED_GENERATOR
                || request.search != crate::bats_v4::SearchConfig::default()
                || request.hunger.as_deref() == Some("off")
                || request.inspect_only))
    {
        return Err(AppError::bad(
            "invalid_experiment",
            "Проверьте параметры опыта.",
        ));
    }
    let _permit = state
        .workers
        .clone()
        .acquire_owned()
        .await
        .map_err(|_| AppError::internal())?;
    let output=tokio::task::spawn_blocking(move || {
        let mut course=crate::bats_v4::generate_profile(request.seed,&request.family,request.generator);
        course.hunger.enabled=request.hunger.as_deref()!=Some("off");
        course=crate::bats_v4::configured_course(&course,request.search);
        if request.qualify {let audit=crate::bats_maps::qualify(course,request.controller,request.full_menu,|_|true).unwrap();return json!({"course":audit.map.course,"accepted":audit.accepted,"reason":audit.reason,"initial_bands_complete":crate::bats_maps::teacher_summary(&audit.map.evidence,0)["benchmarks"].as_array().is_some_and(|r|r.len()==3),"evidence":audit.map.evidence,"controller":crate::bats_v4::controller(request.controller),"budgets":request.search.budgets(),"engine_fingerprint":crate::bats_v4::fingerprint(),"engine_version":crate::bats_v4::VERSION});}
        if request.inspect_only {return json!({"course":course,"levels":crate::bats_v4::levels_for(request.search),"budgets":request.search.budgets(),"engine_fingerprint":crate::bats_v4::fingerprint(),"engine_version":crate::bats_v4::VERSION,"qualification_starts":crate::bats_maps::DEVELOPMENT_STARTS});}
        let calculated=crate::bats_v4::calculate_config(request.recipe,request.seeds,&course,request.controller,request.search);
        if request.replay {json!({"result":calculated.result,"replay":calculated.replay(0,request.generation.unwrap_or(request.search.generations))})}else{json!({"result":calculated.result})}
    }).await.map_err(|_|AppError::internal())?;
    Ok(Json(output))
}

async fn bats_benchmarks(State(state): State<AppState>) -> Result<Json<Value>, AppError> {
    let store = state.inner.lock().map_err(|_| AppError::internal())?;
    let start_index = crate::bats_maps::DEVELOPMENT_STARTS
        .iter()
        .position(|s| *s == store.settings.seeds);
    let teams = store.settings.courses.iter().enumerate().map(|(index,course)| {
        let mut details = start_index.and_then(|start| store.certificates.get(&course.id).map(|e|crate::bats_maps::teacher_summary(e,start))).unwrap_or_else(||json!({"default_recipe":null,"benchmarks":[],"passing_recipes":[],"available_bands":[]}));
        details["team"]=json!(index+1);
        details["course_id"]=json!(course.id);
        details["certified"]=json!(crate::bats_maps::certified(course) && details["passing_recipes"].as_array().is_some_and(|r|r.len()>=3));
        details["profile_matches_current"]=json!(store.settings.hunger=="normal" && store.settings.target==30);
        details
    }).collect::<Vec<_>>();
    Ok(Json(
        json!({"engine_fingerprint":crate::bats_v4::fingerprint(),"engine_version":crate::bats_v4::VERSION,"controller":crate::bats_v4::controller(crate::bats_v4::SELECTED),"budgets":crate::bats_v4::SearchConfig::default().budgets(),"checked_target":30,"checked_hunger":crate::bats_v4::normal_hunger(),"starts":store.settings.seeds,"qualified_start_sets":crate::bats_maps::DEVELOPMENT_STARTS,"ready":teams.iter().all(|t|t["certified"]==true),"teams":teams}),
    ))
}

#[derive(Clone, Serialize)]
struct MapJob {
    id: String,
    status: String,
    completed: usize,
    total: usize,
    accepted: usize,
    rejected: usize,
    message: String,
}
#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
struct PrepareRequest {
    #[serde(default = "prepare_count")]
    count: usize,
}
fn prepare_count() -> usize {
    6
}
fn pool_summary(store: &Store) -> Value {
    let used = store
        .settings
        .courses
        .iter()
        .map(|c| c.id.as_str())
        .collect::<BTreeSet<_>>();
    let available = store
        .pool
        .iter()
        .filter(|c| !used.contains(c.id.as_str()))
        .collect::<Vec<_>>();
    json!({"total":store.pool.len(),"available":available.len(),"by_family":{"corridors":available.iter().filter(|c|c.family=="corridors").count(),"branches":available.iter().filter(|c|c.family=="branches").count(),"foraging":available.iter().filter(|c|c.family=="foraging").count()}})
}
async fn preparation_status(State(state): State<AppState>) -> Result<Json<Value>, AppError> {
    let store = state.inner.lock().map_err(|_| AppError::internal())?;
    Ok(Json(
        json!({"job":store.preparation,"pool":pool_summary(&store)}),
    ))
}
async fn cancel_maps(State(state): State<AppState>) -> Result<Json<Value>, AppError> {
    let job = state.change(|store| {
        if let Some(cancel) = &store.preparation_cancel {
            cancel.store(true, Ordering::Relaxed);
        }
        if let Some(job) = &mut store.preparation {
            if ["queued", "running"].contains(&job.status.as_str()) {
                job.status = "cancelling".into();
                job.message = "Останавливаем подготовку. Карты команд прежние.".into();
            }
        }
        Ok(store.preparation.clone())
    })?;
    Ok(Json(json!({ "job": job })))
}
async fn prepare_maps(
    State(state): State<AppState>,
    request: Result<Json<PrepareRequest>, JsonRejection>,
) -> Result<(StatusCode, Json<Value>), AppError> {
    let Json(request) =
        request.map_err(|_| AppError::bad("invalid_preparation", "Проверьте число карт."))?;
    if !(1..=12).contains(&request.count) {
        return Err(AppError::bad(
            "invalid_preparation",
            "За один раз: от 1 до 12 карт.",
        ));
    }
    let permit = state
        .preparation_workers
        .clone()
        .try_acquire_owned()
        .map_err(|_| {
            AppError::new(
                StatusCode::CONFLICT,
                "preparation_busy",
                "Подготовка ещё идёт. Подождите окончания или отмены.",
            )
        })?;
    let cancel = Arc::new(AtomicBool::new(false));
    let job = state.change(|store| {
        if store
            .preparation
            .as_ref()
            .is_some_and(|j| ["queued", "running", "cancelling"].contains(&j.status.as_str()))
        {
            return Err(AppError::new(
                StatusCode::CONFLICT,
                "preparation_busy",
                "Карты уже готовятся.",
            ));
        }
        store.next_id += 1;
        let job = MapJob {
            id: format!("{}-maps-{}", store.boot_id, store.next_id),
            status: "queued".into(),
            completed: 0,
            total: request.count,
            accepted: 0,
            rejected: 0,
            message: "Готовим карты. Карты команд пока прежние.".into(),
        };
        store.preparation = Some(job.clone());
        store.preparation_cancel = Some(cancel.clone());
        Ok(job)
    })?;
    let worker = state.clone();
    let id = job.id.clone();
    tokio::spawn(async move {
        let blocking = worker.clone();
        let final_id = id.clone();
        let result = tokio::task::spawn_blocking(move || {
            let mut accepted = 0;
            for attempt in 0..request.count * 12 {
                if cancel.load(Ordering::Relaxed) {
                    return accepted;
                }
                let seed = match blocking.change(|store| {
                    store.generation_cursor = store
                        .generation_cursor
                        .wrapping_mul(1664525)
                        .wrapping_add(1013904223);
                    Ok(store.generation_cursor)
                }) {
                    Ok(seed) => seed,
                    Err(_) => return accepted,
                };
                let family = ["corridors", "branches", "foraging"][attempt % 3];
                let course = crate::bats_v4::generate(seed, family);
                let audit =
                    crate::bats_maps::qualify(course, crate::bats_v4::SELECTED, false, |done| {
                        if cancel.load(Ordering::Relaxed) {
                            return false;
                        }
                        // Qualification yields between complete recipe evaluations; active team runs win.
                        while blocking.workers.available_permits() < 6 {
                            if cancel.load(Ordering::Relaxed) {
                                return false;
                            }
                            std::thread::sleep(std::time::Duration::from_millis(20));
                        }
                        let _ = blocking.change(|store| {
                            if let Some(job) = &mut store.preparation {
                                if job.id == id
                                    && ["queued", "running"].contains(&job.status.as_str())
                                {
                                    job.status = "running".into();
                                    job.message = format!(
                                        "Проверяем карту: {done} проб. Карты команд прежние."
                                    );
                                }
                            }
                            Ok(())
                        });
                        true
                    });
                let Some(audit) = audit else { return accepted };
                let _ = blocking.change(|store| {
                    if !store.preparation.as_ref().is_some_and(|j| {
                        j.id == id && ["queued", "running"].contains(&j.status.as_str())
                    }) {
                        return Ok(());
                    }
                    if audit.accepted {
                        if !store.pool.iter().any(|c| c.id == audit.map.course.id) {
                            while store.pool.len() >= crate::bats_maps::MAX_POOL {
                                let used = store
                                    .settings
                                    .courses
                                    .iter()
                                    .map(|c| c.id.as_str())
                                    .collect::<BTreeSet<_>>();
                                if let Some(index) = store
                                    .pool
                                    .iter()
                                    .position(|c| !used.contains(c.id.as_str()))
                                {
                                    let removed = store.pool.remove(index);
                                    store.certificates.remove(&removed.id);
                                } else {
                                    break;
                                }
                            }
                            store
                                .certificates
                                .insert(audit.map.course.id.clone(), audit.map.evidence.clone());
                            store.pool.push(audit.map.course.clone());
                            accepted += 1;
                        }
                        if let Some(job) = &mut store.preparation {
                            job.accepted = accepted;
                            job.completed = accepted;
                        }
                    } else if let Some(job) = &mut store.preparation {
                        job.rejected += 1;
                        job.message = audit.reason.clone();
                    }
                    Ok(())
                });
                if accepted == request.count {
                    break;
                }
            }
            accepted
        })
        .await;
        let _ = worker.change(|store| {
            // Publish readiness in the same transaction that releases the slot,
            // after cooperative work has exited (including cancellation/panic).
            drop(permit);
            if let Some(job) = &mut store.preparation {
                if job.id == final_id {
                    let (status, message) = if job.status == "cancelling" {
                        ("cancelled", "Подготовка остановлена. Карты команд прежние.")
                    } else {
                        match result {
                            Ok(accepted) if accepted == request.count => (
                                "complete",
                                "Новые карты готовы. Выберите команду и замените карту.",
                            ),
                            Ok(_) => (
                                "failed",
                                "Не все карты прошли проверку. Карты команд прежние.",
                            ),
                            Err(_) => (
                                "failed",
                                "Не получилось подготовить карты. Попробуйте ещё раз.",
                            ),
                        }
                    };
                    job.status = status.into();
                    job.message = message.into();
                    store.preparation_cancel = None;
                }
            }
            Ok(())
        });
    });
    Ok((StatusCode::ACCEPTED, Json(json!({ "job": job }))))
}
