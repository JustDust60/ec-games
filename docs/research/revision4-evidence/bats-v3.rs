use serde::{Deserialize, Serialize};
use serde_json::{json, Value};
use std::{cmp::Reverse, collections::BinaryHeap, time::Instant};

pub(crate) const SEEDS: [u64; 3] = [314159, 271828, 161803];
pub(crate) const DEMO_SEEDS: [u64; 3] = [42424242, 42424243, 42424244];
const POPULATION: usize = 80;
const LIFESPAN: usize = 120;
const GENERATIONS: usize = 60;
const WIDTH: i32 = 100;
const HEIGHT: i32 = 80;
const START: [i32; 2] = [10, 40];
const TARGET: [i32; 2] = [88, 40];
const RADIUS: i32 = 5;
#[derive(Clone, Debug, Serialize, Deserialize, PartialEq)]
pub(crate) struct HungerRules {
    pub enabled: bool,
    pub initial: u16,
    pub limit: u16,
    pub move_cost: u16,
    pub rune_cost: u16,
    pub food_relief: u16,
}
impl HungerRules {
    fn new(enabled: bool) -> Self {
        Self {
            enabled,
            initial: 20,
            limit: 120,
            move_cost: 1,
            rune_cost: 3,
            food_relief: 15,
        }
    }
}
#[derive(Clone, Debug, Serialize, Deserialize, PartialEq)]
pub(crate) struct Food {
    pub position: [i32; 2],
    pub radius: i32,
}
#[derive(Clone, Debug, Serialize, Deserialize, PartialEq)]
pub(crate) struct CourseSpec {
    pub width: i32,
    pub height: i32,
    pub start: [i32; 2],
    pub target: [i32; 2],
    pub target_radius: i32,
    pub walls: Vec<[i32; 4]>,
    pub runes: Vec<[i32; 4]>,
    pub food: Vec<Food>,
    pub hunger: HungerRules,
    pub target_arrivals: u8,
}
impl CourseSpec {
    pub fn for_seed(seed: u64) -> Self {
        // A coarse castle graph keeps broad rooms, a safe upper route, a shorter
        // costly middle route, and three genuine lower dead-end branches.
        let variant = (seed / 2 % 3) as usize;
        let mut edges = vec![
            (5, 0),
            (0, 1),
            (1, 2),
            (2, 3),
            (3, 4),
            (4, 9),
            (5, 6),
            (6, 7),
            (7, 8),
            (8, 9),
        ];
        let branches = [
            vec![(5, 10), (10, 11), (7, 12), (8, 13), (13, 14)],
            vec![(6, 11), (11, 10), (7, 12), (8, 13), (13, 14)],
            vec![(5, 10), (6, 11), (11, 12), (8, 13), (13, 14)],
        ];
        edges.extend_from_slice(&branches[variant]);
        let connected = |a, b| {
            edges
                .iter()
                .any(|&(x, y)| (a == x && b == y) || (a == y && b == x))
        };
        let rows = [0, 26, 54, 80];
        let centers = [12, 40, 68];
        let mut walls = vec![];
        for row in 0..3 {
            for col in 0..5 {
                let node = row * 5 + col;
                if col < 4 {
                    let x = (col as i32 + 1) * 20 - 1;
                    if connected(node, node + 1) {
                        let center = centers[row]
                            + if row == 1 {
                                if col % 2 == 0 {
                                    -6
                                } else {
                                    6
                                }
                            } else {
                                0
                            };
                        walls.push([x, rows[row], 2, center - 5 - rows[row]]);
                        walls.push([x, center + 5, 2, rows[row + 1] - center - 5]);
                    } else {
                        walls.push([x, rows[row], 2, rows[row + 1] - rows[row]]);
                    }
                }
                if row < 2 {
                    let y = rows[row + 1] - 1;
                    let x = col as i32 * 20;
                    if connected(node, node + 5) {
                        walls.push([x, y, 3, 2]);
                        walls.push([x + 17, y, 3, 2]);
                    } else {
                        walls.push([x, y, 20, 2]);
                    }
                }
            }
        }
        let mut runes = vec![[24, 28, 12, 24], [44, 28, 12, 24], [64, 28, 12, 24]];
        let mut food = vec![
            Food {
                position: [28, 12],
                radius: 3,
            },
            Food {
                position: [30, 40],
                radius: 4,
            },
            Food {
                position: [70, 40],
                radius: 4,
            },
        ];
        if seed % 2 == 1 {
            for rect in walls.iter_mut().chain(runes.iter_mut()) {
                rect[1] = HEIGHT - rect[1] - rect[3];
            }
            for item in &mut food {
                item.position[1] = HEIGHT - item.position[1];
            }
        }
        Self {
            width: WIDTH,
            height: HEIGHT,
            start: START,
            target: TARGET,
            target_radius: RADIUS,
            walls,
            runes,
            food,
            hunger: HungerRules::new(true),
            target_arrivals: 30,
        }
    }
    pub fn teaching() -> Self {
        Self {
            width: WIDTH,
            height: HEIGHT,
            start: START,
            target: TARGET,
            target_radius: RADIUS,
            walls: vec![[44, 0, 8, 54]],
            runes: vec![],
            food: vec![],
            hunger: HungerRules::new(false),
            target_arrivals: 1,
        }
    }
}

const MOVES: [[i32; 2]; 8] = [
    [2, 0],
    [2, 2],
    [0, 2],
    [-2, 2],
    [-2, 0],
    [-2, -2],
    [0, -2],
    [2, -2],
];
type Genome = [u8; LIFESPAN];

// Explicit xorshift64* transition and integer sampling keep this small educational
// simulation reproducible across platforms/builds without a changing RNG adapter.
struct Random(u64);
impl Random {
    fn new(seed: u64) -> Self {
        Self(seed ^ 0x9e3779b97f4a7c15)
    }
    fn next(&mut self) -> u64 {
        let mut x = self.0;
        x ^= x >> 12;
        x ^= x << 25;
        x ^= x >> 27;
        self.0 = x;
        x.wrapping_mul(2685821657736338717)
    }
    fn index(&mut self, n: usize) -> usize {
        let n = n as u64;
        let threshold = n.wrapping_neg() % n;
        loop {
            let value = self.next();
            if value >= threshold {
                return (value % n) as usize;
            }
        }
    }
}
struct Course {
    spec: CourseSpec,
    distances: Vec<u16>,
}
impl Course {
    fn new(spec: CourseSpec) -> Self {
        let mut distances = vec![u16::MAX; ((WIDTH / 2 + 1) * (HEIGHT / 2 + 1)) as usize];
        let mut queue = BinaryHeap::new();
        for x in (0..=WIDTH).step_by(2) {
            for y in (0..=HEIGHT).step_by(2) {
                let p = [x, y];
                if !blocked(p, &spec) && arrived(p) {
                    distances[index(p)] = 0;
                    queue.push(Reverse((0u16, p)));
                }
            }
        }
        // Reverse shortest-cost field guides selection, never the movement plan.
        // Food is stateful and intentionally absent from this static heuristic.
        while let Some(Reverse((distance, p))) = queue.pop() {
            if distance != distances[index(p)] {
                continue;
            }
            let next_distance = distance + movement_cost(p, &spec);
            for direction in MOVES {
                let q = [p[0] + direction[0], p[1] + direction[1]];
                if legal_move(p, q, &spec) && next_distance < distances[index(q)] {
                    distances[index(q)] = next_distance;
                    queue.push(Reverse((next_distance, q)));
                }
            }
        }
        Self { spec, distances }
    }
    fn distance(&self, p: [i32; 2]) -> u16 {
        self.distances[index(p)]
    }
}
fn index([x, y]: [i32; 2]) -> usize {
    (y / 2 * (WIDTH / 2 + 1) + x / 2) as usize
}
fn in_rect([x, y]: [i32; 2], r: &[i32; 4]) -> bool {
    x >= r[0] && x <= r[0] + r[2] && y >= r[1] && y <= r[1] + r[3]
}
fn movement_cost(p: [i32; 2], spec: &CourseSpec) -> u16 {
    if spec.hunger.enabled && spec.runes.iter().any(|r| in_rect(p, r)) {
        spec.hunger.rune_cost
    } else {
        spec.hunger.move_cost
    }
}
fn blocked([x, y]: [i32; 2], spec: &CourseSpec) -> bool {
    x < 0
        || y < 0
        || x > WIDTH
        || y > HEIGHT
        || spec.walls.iter().any(|wall| {
            x >= wall[0] && x <= wall[0] + wall[2] && y >= wall[1] && y <= wall[1] + wall[3]
        })
}
fn legal_move(p: [i32; 2], q: [i32; 2], spec: &CourseSpec) -> bool {
    !blocked(q, spec) && !blocked([(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], spec)
}
fn arrived(p: [i32; 2]) -> bool {
    (p[0] - TARGET[0]).pow(2) + (p[1] - TARGET[1]).pow(2) <= RADIUS * RADIUS
}

struct Flight {
    arrived: bool,
    crashed: bool,
    best_distance: u16,
    final_distance: u16,
    best_step: usize,
    arrival_step: usize,
    points: Vec<[i32; 2]>,
    hunger: Vec<u16>,
    pickups: Vec<Value>,
    exhausted: bool,
    stop_reason: &'static str,
}
fn fly(genome: &Genome, course: &Course, trace: bool) -> Flight {
    let mut position = START;
    let mut best_distance = course.distance(position);
    let mut best_step = 0;
    let rules = &course.spec.hunger;
    let mut hunger = if rules.enabled { rules.initial } else { 0 };
    let mut eaten = vec![false; course.spec.food.len()];
    let mut flight = Flight {
        arrived: false,
        crashed: false,
        best_distance,
        final_distance: best_distance,
        best_step,
        arrival_step: LIFESPAN + 1,
        points: if trace { vec![position] } else { vec![] },
        hunger: if trace { vec![hunger] } else { vec![] },
        pickups: vec![],
        exhausted: false,
        stop_reason: "plan_end",
    };
    for (step, &gene) in genome.iter().enumerate() {
        let direction = MOVES[gene as usize];
        let next = [position[0] + direction[0], position[1] + direction[1]];
        if !legal_move(position, next, &course.spec) {
            flight.crashed = true;
            flight.stop_reason = "wall";
            break;
        }
        if rules.enabled {
            let cost = movement_cost(next, &course.spec);
            if hunger + cost > rules.limit {
                flight.exhausted = true;
                flight.stop_reason = "hunger";
                break;
            }
            hunger += cost;
        }
        position = next;
        if rules.enabled {
            for (item, food) in course.spec.food.iter().enumerate() {
                if !eaten[item]
                    && (position[0] - food.position[0]).pow(2)
                        + (position[1] - food.position[1]).pow(2)
                        <= food.radius.pow(2)
                {
                    eaten[item] = true;
                    hunger = hunger.saturating_sub(rules.food_relief);
                    if trace {
                        flight.pickups.push(json!({"tick":step+1,"item":item}));
                    }
                }
            }
        }
        if trace {
            flight.points.push(position);
            flight.hunger.push(hunger);
        }
        let distance = course.distance(position);
        if distance < best_distance
            && (!rules.enabled || hunger.saturating_add(distance) <= rules.limit)
        {
            best_distance = distance;
            best_step = step + 1;
        }
        if arrived(position) {
            flight.arrived = true;
            flight.arrival_step = step + 1;
            flight.stop_reason = "arrived";
            break;
        }
        if rules.enabled && hunger == rules.limit {
            flight.exhausted = true;
            flight.stop_reason = "hunger";
            break;
        }
    }
    flight.best_distance = best_distance;
    flight.final_distance = course.distance(position);
    flight.best_step = best_step;
    flight
}
fn rank(flights: &[Flight]) -> Vec<usize> {
    let mut order = (0..flights.len()).collect::<Vec<_>>();
    order.sort_by_key(|&i| {
        let f = &flights[i];
        (
            !f.arrived,
            if f.arrived {
                f.arrival_step
            } else {
                f.best_distance as usize
            },
            f.final_distance,
            f.crashed,
            f.best_step,
            i,
        )
    });
    order
}
fn initial(random: &mut Random) -> Vec<Genome> {
    (0..POPULATION)
        .map(|_| {
            let mut genes = [0; LIFESPAN];
            for gene in &mut genes {
                *gene = random.index(8) as u8;
            }
            genes
        })
        .collect()
}
fn movements(genome: &Genome) -> Vec<[i32; 2]> {
    genome.iter().map(|&g| MOVES[g as usize]).collect()
}
fn reproduce(
    population: &[Genome],
    order: &[usize],
    pool: usize,
    mutation: usize,
    random: &mut Random,
    example: bool,
) -> (Vec<Genome>, Option<Value>) {
    let mut next = Vec::with_capacity(POPULATION);
    next.push(population[order[0]]);
    let mut sample = None;
    let mut sample_has_mutation = false;
    for child_index in 1..POPULATION {
        let a = order[random.index(pool)];
        let b = order[random.index(pool)];
        let split = 1 + random.index(LIFESPAN - 1);
        let mut child = population[a];
        child[split..].copy_from_slice(&population[b][split..]);
        let mut mutations = Vec::new();
        for (i, gene) in child.iter_mut().enumerate() {
            if random.index(100) < mutation {
                *gene = ((*gene as usize + 1 + random.index(7)) % 8) as u8;
                if example {
                    mutations.push(i);
                }
            }
        }
        if example && (sample.is_none() || (!sample_has_mutation && !mutations.is_empty())) {
            sample_has_mutation = !mutations.is_empty();
            sample = Some(
                json!({"child_index":child_index,"parent_indices":[a,b],"crossover_at":split,"parent_genomes":[movements(&population[a]),movements(&population[b])],"child_genome":movements(&child),"mutated_indices":mutations}),
            );
        }
        next.push(child);
    }
    (next, sample)
}
struct Repeat {
    arrivals: usize,
    progress: Vec<Value>,
    replay: Option<Value>,
}
fn repeat(
    seed: u64,
    mutation: u8,
    selection: u8,
    until: usize,
    trace: bool,
    spec: &CourseSpec,
) -> Repeat {
    let started = Instant::now();
    let course = Course::new(spec.clone());
    let mut random = Random::new(seed);
    let mut population = initial(&mut random);
    let mut progress = Vec::with_capacity(until);
    let mut arrivals = 0;
    let mut replay = None;
    let pool = [40, 20, 8][selection as usize - 1];
    let mutation = [1, 5, 20][mutation as usize - 1];
    for generation in 1..=until {
        let capture = trace && generation == until;
        let flights = population
            .iter()
            .map(|g| fly(g, &course, capture))
            .collect::<Vec<_>>();
        arrivals = flights.iter().filter(|f| f.arrived).count();
        let order = rank(&flights);
        progress.push(json!({"generation":generation,"arrivals":arrivals,"best_distance":flights[order[0]].best_distance}));
        if capture {
            let mut ranks = vec![0; POPULATION];
            for (rank, &i) in order.iter().enumerate() {
                ranks[i] = rank;
            }
            let (_, example) = if generation < GENERATIONS {
                reproduce(&population, &order, pool, mutation, &mut random, true)
            } else {
                (vec![], None)
            };
            replay = Some(
                json!({"generation":generation,"seed":seed,"course":spec,"individuals":flights.iter().enumerate().map(|(i,f)|json!({"points":f.points,"arrived":f.arrived,"crashed":f.crashed,"rank":ranks[i],"hunger":f.hunger,"pickups":f.pickups,"exhausted":f.exhausted,"stop_reason":f.stop_reason})).collect::<Vec<_>>(),"best_genome":movements(&population[order[0]]),"parent_pool_size":pool,"eligible_parent_indices":order[..pool].to_vec(),"breeding_example":example,"elapsed_ms":started.elapsed().as_secs_f64()*1000.0}),
            );
        }
        if generation < until {
            population = reproduce(&population, &order, pool, mutation, &mut random, false).0;
        }
    }
    Repeat {
        arrivals,
        progress,
        replay,
    }
}
pub(crate) fn calculate(mutation: u8, selection: u8, seeds: [u64; 3], spec: &CourseSpec) -> Value {
    let started = Instant::now();
    let mut results = Vec::new();
    let mut progress = Vec::new();
    for (index, seed) in seeds.into_iter().enumerate() {
        let result = repeat(seed, mutation, selection, GENERATIONS, false, spec);
        results.push(json!({"seed":seed,"arrivals":result.arrivals}));
        for mut value in result.progress {
            value["repeat"] = json!(index);
            progress.push(value);
        }
    }
    let mut counts = results
        .iter()
        .map(|r| r["arrivals"].as_u64().unwrap())
        .collect::<Vec<_>>();
    counts.sort_unstable();
    let median = counts[1];
    let median_index = results
        .iter()
        .position(|r| r["arrivals"] == median)
        .unwrap();
    json!({"kind":"bats","repeats":results,"median_arrivals":median,"median_repeat_index":median_index,"progress":progress,"course":spec,"target_arrivals":spec.target_arrivals,"reached_target":median >= spec.target_arrivals as u64,"engine_version":"db2-maze-v3","elapsed_ms":started.elapsed().as_secs_f64()*1000.0})
}
pub(crate) fn replay(
    mutation: u8,
    selection: u8,
    seeds: [u64; 3],
    spec: &CourseSpec,
    repeat_index: usize,
    generation: usize,
) -> Value {
    let seed = seeds[repeat_index];
    let mut value = repeat(seed, mutation, selection, generation, true, spec)
        .replay
        .unwrap();
    value["repeat"] = json!(repeat_index);
    value
}
