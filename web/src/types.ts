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
}
export interface Draft extends Omit<Submission, 'team'> {
    id: string;
    team: number | null;
    warnings: Notice[];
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
    course: Course;
    maze_seed: number;
    procedural?: boolean;
    hunger?: 'off' | 'normal';
    target?: number;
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
    elapsed_ms: number;
}
export interface Run {
    id: string;
    submission: Submission;
    status: 'running' | 'complete' | 'failed';
    result: LifeResult | BatsResult | null;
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
    individuals: {
        points: Cell[];
        arrived: boolean;
        crashed: boolean;
        rank?: number;
        hunger?: number[];
        pickups?: { tick: number; item: number }[];
        exhausted?: boolean;
        stop_reason?: 'arrived' | 'wall' | 'hunger' | 'plan_end';
    }[];
    best_genome: Cell[];
    parent_pool_size?: number;
    eligible_parent_indices?: number[];
    breeding_example?: {
        parent_indices: number[];
        crossover_at: number;
        parent_genomes: Cell[][];
        child_genome: Cell[];
        mutated_indices: number[];
    } | null;
}
export function message(error: unknown): string {
    if (error instanceof Error && /[А-Яа-яЁё]/.test(error.message))
        return error.message;
    return 'Не получилось. Попробуйте ещё раз.';
}
