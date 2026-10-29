export type Game = 'life' | 'bats';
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
    attempt: number;
    cells: Cell[];
    mutation: number | null;
    selection: number | null;
}
export interface Draft {
    id: string;
    session: string;
    team: number | null;
    game: Game;
    attempt: number | null;
    cells: Cell[];
    mutation: number | null;
    selection: number | null;
    warnings: Notice[];
    source: string;
}
export interface RunSummary {
    id: string;
    status: 'running' | 'complete' | 'failed';
    game: Game;
    attempt: number;
}
export interface Slot {
    team: number;
    draft: Draft | null;
    run: RunSummary | null;
}
export interface ClassroomState {
    revision: number;
    session: string;
    teams: Slot[];
    unassigned: Draft[];
}
export interface Preset {
    id: string;
    name: string;
    cells: Cell[];
}
export interface LifeFrame {
    generation: number;
    cells: Cell[];
}
export interface LifeResult {
    kind: 'life';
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
export interface Course {
    width: number;
    height: number;
    start: Cell;
    target: Cell;
    target_radius: number;
    walls: [
        number,
        number,
        number,
        number
    ][];
}
export interface BatsResult {
    kind: 'bats';
    repeats: {
        seed: number;
        arrivals: number;
    }[];
    median_arrivals: number;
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
    session: string;
    submission: Submission;
    status: 'running' | 'complete' | 'failed';
    result: LifeResult | BatsResult | null;
    error: string | {
        code?: string;
        message: string;
    } | null;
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
