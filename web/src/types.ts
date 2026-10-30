export type Game = 'life' | 'bats';
export type LifeMode = 'finite' | 'endless';
export type Cell = [
    number,
    number
];
export interface Notice {
    code: string;
    message: string;
    field?: string | null;
}
export interface Submission {
    team: number;
    game: Game;
    life_mode: LifeMode;
    cells: Cell[];
    mutation: number | null;
    selection: number | null;
    echo: number | null;
    pace: number | null;
}
export interface Draft extends Omit<Submission, 'team'> {
    id: string;
    team: number | null;
    warnings: Notice[];
    unresolved_fields?: string[];
    source: string;
}
export interface Playback {
    paused: boolean;
    position_ms: number;
    updated_at_ms: number;
    speed: number;
    finished: boolean;
    duration_ms: number;
}
export interface RunSummary {
    id: string;
    status: 'running' | 'complete' | 'failed';
    game: Game;
    playback: Playback;
    generation?: number;
    calculation_progress?: CalculationProgress | null;
}
export interface Slot {
    team: number;
    draft: Draft | null;
    run: RunSummary | null;
}
export interface DemoState {
    kind: Game;
    preset: string;
    stage: number;
    motion: boolean;
    loop: boolean;
    playing: boolean;
    updated_at_ms: number;
}
export interface DisplayState {
    view: 'teams' | 'demo';
    game: Game;
    focus_team: number | null;
    demo: DemoState;
}
export interface ClassroomState {
    boot_id: string;
    revision: number;
    server_time_ms: number;
    teams: Slot[];
    unassigned: Draft[];
    display: DisplayState;
    settings: Settings;
}
export interface Preset {
    id: string;
    name: string;
    cells: Cell[];
    advanced?: boolean;
}
export interface LifeFrame {
    generation: number;
    cells: Cell[];
}
export interface LifeResult {
    kind: 'life';
    mode?: LifeMode;
    population?: number;
    peak_population: number;
    first_peak_generation: number;
    pulse_period: number | null;
    travel: {
        dx: number;
        dy: number;
        score: number;
    } | null;
    frames: LifeFrame[];
    elapsed_ms: number;
}
export type Rect = [number, number, number, number];
export interface HungerRules {
    enabled: boolean;
    initial: number;
    limit: number;
    move_cost: number;
    rune_cost: number;
    food_relief: number;
}
export interface Course {
    id?: string;
    family?: 'corridors' | 'branches' | 'foraging';
    seed?: number;
    qualification?: {
        status: 'qualified' | 'teaching' | 'experimental';
        target: number;
        passing_recipes: number;
        starts_tested: number;
        hunger?: 'normal' | 'off';
        version?: string;
        engine_version?: string;
        fingerprint?: string;
    };
    width: number;
    height: number;
    start: Cell;
    target: Cell;
    target_radius: number;
    walls: Rect[];
    runes?: Rect[];
    food?: { position: Cell; radius: number }[];
    hunger?: HungerRules;
    target_arrivals?: number;
}
export interface Settings {
    seeds: number[];
    qualified_start_sets?: number[][];
    course: Course;
    courses?: Course[];
    maze_seed: number;
    procedural?: boolean;
    hunger?: 'off' | 'normal';
    target?: number;
    levels?: Partial<Record<BatsChoice, ParameterLevel[]>>;
}
export type BatsChoice = 'mutation' | 'selection' | 'echo' | 'pace';
export interface ParameterLevel {
    level: number;
    label: string;
    description: string;
}
export interface PreparationJob {
    id: string;
    status: 'queued' | 'running' | 'cancelling' | 'complete' | 'failed' | 'cancelled';
    completed: number;
    total: number;
    accepted: number;
    rejected: number;
    message: string;
}
export interface PreparationState {
    job: PreparationJob | null;
    pool: { available?: number; total?: number; by_family?: Record<string, number> };
}
export interface BatsResult {
    kind: 'bats';
    repeats: {
        seed: number;
        arrivals: number;
    }[];
    median_arrivals: number;
    target_arrivals?: number;
    reached_target?: boolean;
    median_repeat_index: number;
    progress: {
        repeat: number;
        generation: number;
        arrivals: number;
    }[];
    course: Course;
    recipe: Record<BatsChoice, number>;
    seeds: number[];
    controller: BatsController;
    engine_fingerprint?: string;
    budgets: BatsBudgets;
    traits: BatsTraits;
    replay_generations: number[];
    demo_generations: number[];
    elapsed_ms: number;
}
export type BatsRecipe = Record<BatsChoice, number>;
export interface BatsController {
    kind: 'rules' | 'recurrent' | 'memory';
    version: string;
    labels: string[];
    full_labels: string[];
    hidden_units: number;
    layout: { key: string; label: string; indices: number[] }[];
}
export interface CalculationProgress {
    completed: number;
    total: number;
    repeat: number | null;
    generation: number;
    elapsed_ms: number;
}
export interface BatsBenchmark {
    band?: 'passing' | 'middle' | 'strong';
    recipe: BatsRecipe;
    median_arrivals: number;
    repeats: { seed: number; arrivals: number }[];
}
export interface TeamBenchmarks {
    team: number;
    course_id: string;
    certified: boolean;
    profile_matches_current: boolean;
    default_recipe: BatsRecipe | null;
    passing_recipes: BatsBenchmark[];
    available_bands: string[];
    benchmarks: BatsBenchmark[];
}
export interface BatsBenchmarks {
    engine_fingerprint: string;
    engine_version: string;
    controller: BatsController;
    budgets: BatsBudgets;
    checked_target: number;
    checked_hunger: HungerRules;
    starts: number[];
    ready: boolean;
    teams: TeamBenchmarks[];
}
export interface BatsBudgets {
    population: number;
    generations: number;
    horizon: number;
    memory_limit: number;
}
export interface BatsTraits {
    echo_range: number;
    echo_cost: number;
    pace: number;
    move_cost_per_unit: number;
    bump_cost: number;
    memory_limit: number;
}
export interface Genome {
    kind: 'rules' | 'recurrent' | 'memory';
    values: number[];
    labels: string[];
}
export interface LeaderObservation {
    tick: number;
    position: Cell;
    wall_distances: number[];
    echo_range: number;
    food: Cell | null;
    danger: number[];
    hunger: number;
    previous_action: number | null;
    previous_bump: boolean;
    memory_cells: number;
    memory_limit: number;
    controller_state?: number[];
}
export interface Run {
    id: string;
    submission: Submission;
    status: 'running' | 'complete' | 'failed';
    result: LifeResult | BatsResult | null;
    calculation_progress?: CalculationProgress | null;
    error: string | {
        code?: string;
        message: string;
    } | null;
    playback: Playback;
}
export interface Replay {
    repeat: number;
    generation: number;
    course: Course;
    horizon?: number;
    budgets?: BatsBudgets;
    traits?: BatsTraits;
    controller?: BatsResult['controller'];
    leader_trace?: {
        individual_index: number;
        memory_initial: number;
        observations: LeaderObservation[];
    };
    individuals: {
        points: Cell[];
        arrived: boolean;
        crashed: boolean;
        rank?: number;
        hunger?: number[];
        pickups?: { tick: number; item: number }[];
        bumps?: number[];
        exhausted?: boolean;
        stop_reason?: 'arrived' | 'hunger' | 'horizon';
    }[];
    best_genome: Genome;
    parent_pool_size?: number;
    eligible_parent_indices?: number[];
    breeding_example?: {
        parent_indices: number[];
        crossover_at: number;
        parent_genomes: Genome[];
        child_genome: Genome;
        mutated_indices: number[];
    } | null;
}
export type FlightScene = Pick<Replay, 'course' | 'individuals'>;
export function message(error: unknown): string {
    if (error instanceof Error && /[А-Яа-яЁё]/.test(error.message))
        return error.message;
    return 'Не получилось. Попробуйте ещё раз.';
}
