//! Reactive evolutionary controllers. Geometry guides selection, never actions.
use serde::{ser::SerializeStruct, Deserialize, Serialize, Serializer};
use serde_json::{json, Value};
use sha2::{Digest, Sha256};
use std::{
    collections::{BTreeMap, VecDeque},
    sync::{Arc, Mutex, OnceLock},
    time::Instant,
};

pub(crate) const SEEDS: [u64; 3] = [314159, 271828, 161803];
pub(crate) const DEMO_SEEDS: [u64; 3] = [42424242, 42424243, 42424244];
pub(crate) const POPULATION: usize = 80;
pub(crate) const GENERATIONS: usize = 128;
pub(crate) const HORIZON: usize = 192;
pub(crate) const MEMORY: usize = 20;
pub(crate) const VERSION: &str = "db2-reactive-v5-tail-pilot1";
pub(crate) const SELECTED: ControllerKind = ControllerKind::Recurrent;
#[derive(Clone, Copy, Debug, Deserialize, Serialize, PartialEq, Eq)]
#[serde(rename_all = "snake_case")]
pub(crate) enum GeneratorProfile {
    Classic,
    LongForaging,
    PassageRunes,
    DeepCastle,
    BalancedCastle,
    RegularForaging,
}
pub(crate) const SELECTED_GENERATOR: GeneratorProfile = GeneratorProfile::BalancedCastle;
impl Default for GeneratorProfile {
    fn default() -> Self {
        SELECTED_GENERATOR
    }
}
#[derive(Clone, Copy, Debug, Default, Deserialize, Serialize, PartialEq, Eq)]
#[serde(rename_all = "snake_case")]
pub(crate) enum BreedingProfile {
    #[default]
    Standard,
    LateParentA,
    LateM1Gentle,
    LateParentAGentle,
}
impl BreedingProfile {
    fn copy_late(self) -> bool {
        matches!(self, Self::LateParentA | Self::LateParentAGentle)
    }
    fn gentle_m1(self) -> bool {
        matches!(self, Self::LateM1Gentle | Self::LateParentAGentle)
    }
}
#[derive(Clone, Copy, Debug, Deserialize, Serialize, PartialEq)]
#[serde(default, deny_unknown_fields)]
pub(crate) struct SearchConfig {
    pub generations: usize,
    pub horizon: usize,
    pub mutation_floor: [f32; 3],
    pub hunger_limit: Option<f64>,
    pub start_spread: u8,
    pub breeding: BreedingProfile,
    pub breeding_proof: bool,
}
impl Default for SearchConfig {
    fn default() -> Self {
        Self {
            generations: GENERATIONS,
            horizon: HORIZON,
            mutation_floor: [0.05, 0.5, 1.0],
            hunger_limit: None,
            start_spread: 0,
            breeding: BreedingProfile::Standard,
            breeding_proof: false,
        }
    }
}
impl SearchConfig {
    pub fn valid(self) -> bool {
        self.start_spread <= 4
            && (16..=256).contains(&self.generations)
            && (96..=384).contains(&self.horizon)
            && self
                .mutation_floor
                .iter()
                .all(|n| n.is_finite() && (0.0..=1.0).contains(n))
            && self
                .hunger_limit
                .is_none_or(|n| n.is_finite() && (64.0..=300.0).contains(&n))
    }
    fn replay_generations(self) -> [usize; 5] {
        [
            1,
            self.generations / 4,
            self.generations / 2,
            self.generations * 3 / 4,
            self.generations,
        ]
    }
    pub fn budgets(self) -> Value {
        json!({"population":POPULATION,"generations":self.generations,"horizon":self.horizon,"memory_limit":MEMORY,"mutation_floor":self.mutation_floor,"hunger_limit":self.hunger_limit,"start_spread":self.start_spread})
    }
    pub fn breeding_metadata(self, recipe: Recipe) -> Value {
        let start = self.generations * 3 / 4;
        let last = self.generations - 1;
        let pool = [40, 20, 8][recipe.selection as usize - 1];
        let schedule = [1, start, last].map(|generation| {
            let settings = reproduction_settings(recipe, self, generation);
            json!({"generation":generation,"original_chance":settings.original_chance,"effective_chance":settings.chance,"sigma":settings.sigma,"single_parent":settings.single_parent})
        });
        json!({"profile":self.breeding,"late_start_generation":start,"final_breeding_generation":last,"parent_pool_size":pool,"late_parent_a_enabled":self.breeding.copy_late(),"late_gentle_m1_enabled":self.breeding.gentle_m1(),"gentle_effective_for_this_choice":self.breeding.gentle_m1()&&recipe.mutation==1,"parent_a_scope":"all_mutation_choices","gentle_scope":"mutation_1_only","schedule":schedule,"rng_policy":"consume_original_parent_b_cut_and_original_gated_deltas"})
    }
}

pub(crate) fn fingerprint() -> &'static str {
    static VALUE: OnceLock<String> = OnceLock::new();
    VALUE
        .get_or_init(|| {
            Sha256::digest(
                concat!(include_str!("bats_v4.rs"), include_str!("bats_maps.rs")).as_bytes(),
            )
            .iter()
            .map(|b| format!("{b:02x}"))
            .collect()
        })
        .as_str()
}
const DIRS: [[i32; 2]; 8] = [
    [1, 0],
    [1, 1],
    [0, 1],
    [-1, 1],
    [-1, 0],
    [-1, -1],
    [0, -1],
    [1, -1],
];
const LABELS: [&str; 8] = [
    "К выходу",
    "Свободный путь",
    "Новые места",
    "Продолжать",
    "К еде",
    "Осторожно",
    "Поворот",
    "После удара",
];

#[derive(Clone, Copy, Debug, Deserialize, Serialize, PartialEq, Eq)]
#[serde(deny_unknown_fields)]
pub(crate) struct Recipe {
    pub mutation: u8,
    pub selection: u8,
    pub echo: u8,
    pub pace: u8,
}
impl Recipe {
    pub fn valid(self) -> bool {
        [self.mutation, self.selection, self.echo, self.pace]
            .iter()
            .all(|n| (1..=3).contains(n))
    }
}
#[derive(Clone, Copy, Debug, Deserialize, Serialize, PartialEq, Eq)]
#[serde(rename_all = "snake_case")]
pub(crate) enum ControllerKind {
    Rules,
    Recurrent,
    Memory,
}
#[derive(Clone, Debug, Serialize, Deserialize, PartialEq)]
pub(crate) struct HungerRules {
    pub enabled: bool,
    pub initial: f64,
    pub limit: f64,
    pub move_cost: f64,
    pub rune_cost: f64,
    pub food_relief: f64,
}
#[derive(Clone, Debug, Serialize, Deserialize, PartialEq)]
pub(crate) struct Food {
    pub position: [i32; 2],
    pub radius: i32,
}
#[derive(Clone, Debug, Serialize, Deserialize, PartialEq)]
pub(crate) struct CourseSpec {
    pub id: String,
    pub family: String,
    pub seed: u32,
    pub qualification: Value,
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
    pub fn teaching() -> Self {
        let mut course = generate(42424242, "branches");
        course.id = "teaching-reactive".into();
        course.start = [10, 40];
        course.target = [88, 40];
        course.target_radius = 5;
        course.walls = vec![[44, 0, 8, 54]];
        course.runes.clear();
        course.food.clear();
        course.hunger.enabled = false;
        course.target_arrivals = 1;
        course.qualification = json!({"status":"teaching","target":1,"version":VERSION});
        course
    }
}

pub(crate) fn generate(seed: u32, family: &str) -> CourseSpec {
    generate_profile(seed, family, SELECTED_GENERATOR)
}
pub(crate) fn generate_profile(seed: u32, family: &str, profile: GeneratorProfile) -> CourseSpec {
    let salt = match family {
        "corridors" => 0x91,
        "branches" => 0x237,
        _ => 0x985,
    };
    let mut random = Random::new(u64::from(seed) ^ salt);
    let cols = 5usize;
    let rows = 4usize;
    let rooms = cols * rows;
    let mut graph = vec![Vec::new(); rooms];
    let mut visited = vec![false; rooms];
    let mut frontier = vec![random.index(rooms)];
    visited[frontier[0]] = true;
    while !frontier.is_empty() {
        let pick = if family == "corridors"
            && (random.index(10) < 8 || profile == GeneratorProfile::DeepCastle)
        {
            frontier.len() - 1
        } else {
            random.index(frontier.len())
        };
        let at = frontier[pick];
        let x = at % cols;
        let y = at / cols;
        let mut neighbors = vec![];
        if x > 0 && !visited[at - 1] {
            neighbors.push(at - 1)
        }
        if x + 1 < cols && !visited[at + 1] {
            neighbors.push(at + 1)
        }
        if y > 0 && !visited[at - cols] {
            neighbors.push(at - cols)
        }
        if y + 1 < rows && !visited[at + cols] {
            neighbors.push(at + cols)
        }
        if neighbors.is_empty() {
            frontier.swap_remove(pick);
            continue;
        }
        let next = neighbors[random.index(neighbors.len())];
        graph[at].push(next);
        graph[next].push(at);
        visited[next] = true;
        frontier.push(next);
    }
    if family == "foraging" {
        for at in 0..rooms {
            if graph.iter().filter(|e| e.len() == 1).count() <= 5 {
                break;
            }
            if graph[at].len() != 1 || random.index(3) == 0 {
                continue;
            }
            let x = at % cols;
            let y = at / cols;
            let mut choices = vec![];
            if x > 0 && !graph[at].contains(&(at - 1)) {
                choices.push(at - 1)
            }
            if x + 1 < cols && !graph[at].contains(&(at + 1)) {
                choices.push(at + 1)
            }
            if y > 0 && !graph[at].contains(&(at - cols)) {
                choices.push(at - cols)
            }
            if y + 1 < rows && !graph[at].contains(&(at + cols)) {
                choices.push(at + cols)
            }
            if !choices.is_empty() {
                let next = choices[random.index(choices.len())];
                graph[at].push(next);
                graph[next].push(at);
            }
        }
    }
    let start_room = random.index(rows) * cols;
    let mut distance = vec![usize::MAX; rooms];
    let mut parent = vec![usize::MAX; rooms];
    distance[start_room] = 0;
    let mut queue = VecDeque::from([start_room]);
    while let Some(at) = queue.pop_front() {
        for &next in &graph[at] {
            if distance[next] == usize::MAX {
                distance[next] = distance[at] + 1;
                parent[next] = at;
                queue.push_back(next);
            }
        }
    }
    let exit_col = if family == "branches" {
        2
    } else if family == "foraging" {
        3
    } else {
        4
    };
    let mut exits = (0..rows)
        .map(|row| row * cols + exit_col)
        .collect::<Vec<_>>();
    exits.sort_by_key(|&n| distance[n]);
    let mut exit = if family == "corridors" {
        *exits
            .iter()
            .filter(|&&n| distance[n] <= 12)
            .next_back()
            .unwrap_or(&exits[0])
    } else if family == "branches" {
        if matches!(
            profile,
            GeneratorProfile::BalancedCastle | GeneratorProfile::RegularForaging
        ) {
            exits
                .iter()
                .copied()
                .find(|&room| distance[room] > distance[exits[0]])
                .unwrap_or(exits[0])
        } else {
            exits[0]
        }
    } else {
        // Consume the same draw so changing the exit does not replace the maze.
        let classic = exits[random.index(exits.len())];
        if profile == GeneratorProfile::Classic {
            classic
        } else {
            (0..rooms)
                .filter(|&room| room % cols >= 2 && distance[room] <= 12)
                .max_by_key(|&room| (distance[room], room))
                .unwrap_or(classic)
        }
    };
    let mut path = vec![exit];
    while *path.last().unwrap() != start_room {
        path.push(parent[*path.last().unwrap()]);
    }
    path.reverse();
    let center = |room: usize| {
        [
            (room % cols) as i32 * 20 + 10,
            (room / cols) as i32 * 20 + 10,
        ]
    };
    let connected = |a: usize, b: usize| graph[a].contains(&b);
    let door_half = if family == "branches" { 3 } else { 4 };
    let mut walls = vec![];
    let mut passage_runes = vec![];
    for row in 0..rows {
        for col in 0..cols {
            let at = row * cols + col;
            if col + 1 < cols {
                let x = col as i32 * 20 + 19;
                let y = row as i32 * 20;
                if connected(at, at + 1) {
                    let door = 7 + random.index(7) as i32;
                    if path.windows(2).any(|edge| {
                        (edge[0] == at && edge[1] == at + 1) || (edge[1] == at && edge[0] == at + 1)
                    }) {
                        passage_runes.push([x - 1, y + door - door_half + 1, 4, 2 * door_half - 2]);
                    }
                    walls.push([x, y, 2, door - door_half]);
                    walls.push([x, y + door + door_half, 2, 20 - door - door_half]);
                } else {
                    walls.push([x, y, 2, 20]);
                }
            }
            if row + 1 < rows {
                let x = col as i32 * 20;
                let y = row as i32 * 20 + 19;
                if connected(at, at + cols) {
                    let door = 7 + random.index(7) as i32;
                    if path.windows(2).any(|edge| {
                        (edge[0] == at && edge[1] == at + cols)
                            || (edge[1] == at && edge[0] == at + cols)
                    }) {
                        passage_runes.push([x + door - door_half + 1, y - 1, 2 * door_half - 2, 4]);
                    }
                    walls.push([x, y, door - door_half, 2]);
                    walls.push([x + door + door_half, y, 20 - door - door_half, 2]);
                } else {
                    walls.push([x, y, 20, 2]);
                }
            }
        }
    }
    let mut physical_shortest = None;
    if family == "corridors" && profile == GeneratorProfile::DeepCastle {
        // Authoring only: these distances never enter the controller observations.
        let physical = generator_distances(100, 80, center(start_room), &walls);
        let goal_distance = |room| {
            let p = center(room);
            (p[1] - 4..=p[1] + 4)
                .flat_map(|y| (p[0] - 4..=p[0] + 4).map(move |x| (x, y)))
                .filter(|&(x, y)| (x - p[0]).pow(2) + (y - p[1]).pow(2) <= 16)
                .map(|(x, y)| physical[(y * 101 + x) as usize])
                .min()
                .unwrap()
        };
        let choose = |right_only: bool| {
            (0..rooms)
                .filter(|&room| room != start_room && (!right_only || room % cols >= 2))
                .map(|room| (room, goal_distance(room)))
                .filter(|&(_, steps)| steps <= 160)
                .max_by_key(|&(room, steps)| (steps, room))
        };
        if let Some((room, steps)) = choose(true).or_else(|| choose(false)) {
            exit = room;
            physical_shortest = Some(steps);
            path = vec![exit];
            while *path.last().unwrap() != start_room {
                path.push(parent[*path.last().unwrap()]);
            }
            path.reverse();
        }
    }
    let mut food = vec![];
    let mut runes = vec![];
    if family == "corridors" {
        for &room in path
            .iter()
            .skip(1)
            .take(path.len().saturating_sub(2))
            .step_by(2)
        {
            food.push(Food {
                position: center(room),
                radius: 3,
            });
        }
    } else if family == "branches" {
        for _ in 0..2 {
            let room = random.index(rooms);
            if room != start_room && room != exit {
                food.push(Food {
                    position: center(room),
                    radius: 3,
                });
            }
        }
        for &room in path.iter().skip(1).take(2) {
            let p = center(room);
            runes.push([p[0] - 5, p[1] - 5, 10, 10]);
        }
    } else {
        for &room in path.iter().skip(1).take(path.len().saturating_sub(2)) {
            let p = center(room);
            if random.index(2) == 0 {
                runes.push([p[0] - 6, p[1] - 6, 12, 12]);
            } else {
                food.push(Food {
                    position: p,
                    radius: 3,
                });
            }
        }
        for _ in 0..3 {
            let room = random.index(rooms);
            if room != start_room && room != exit {
                food.push(Food {
                    position: center(room),
                    radius: 3,
                });
            }
        }
    }
    if family == "foraging" && profile == GeneratorProfile::RegularForaging {
        food.clear();
        for (index, &room) in path.iter().enumerate() {
            if index > 0 && index + 1 < path.len() && index % 2 == 0 {
                food.push(Food {
                    position: center(room),
                    radius: 3,
                });
            }
        }
        let mut rewards = (0..rooms)
            .filter(|room| graph[*room].len() == 1 && !path.contains(room))
            .collect::<Vec<_>>();
        for _ in 0..2.min(rewards.len()) {
            let pick = random.index(rewards.len());
            let room = rewards.swap_remove(pick);
            food.push(Food {
                position: center(room),
                radius: 3,
            });
        }
    }
    if family == "foraging"
        && matches!(
            profile,
            GeneratorProfile::PassageRunes
                | GeneratorProfile::DeepCastle
                | GeneratorProfile::BalancedCastle
                | GeneratorProfile::RegularForaging
        )
    {
        runes = passage_runes;
    }
    food.sort_by_key(|f| f.position);
    food.dedup_by_key(|f| f.position);
    let dead_ends = graph
        .iter()
        .enumerate()
        .filter(|(n, e)| *n != start_room && *n != exit && e.len() == 1)
        .count();
    let edges = graph.iter().map(Vec::len).sum::<usize>() / 2;
    CourseSpec {
        id: format!("{family}-{seed}"),
        family: family.into(),
        seed,
        qualification: json!({"generator_profile":profile,"physical_shortest":physical_shortest,"status":"experimental","target":30,"passing_recipes":0,"starts_tested":0,"version":VERSION,"dead_ends":dead_ends,"room_edges":edges,"room_route":distance[exit]}),
        width: 100,
        height: 80,
        start: center(start_room),
        target: center(exit),
        target_radius: 4,
        walls,
        runes,
        food,
        hunger: normal_hunger(),
        target_arrivals: 30,
    }
}

fn generator_distances(width: i32, height: i32, start: [i32; 2], walls: &[[i32; 4]]) -> Vec<u16> {
    let index = |p: [i32; 2]| (p[1] * (width + 1) + p[0]) as usize;
    let mut blocked = vec![false; ((width + 1) * (height + 1)) as usize];
    for y in 0..=height {
        for x in 0..=width {
            blocked[index([x, y])] = walls.iter().any(|r| in_rect([x, y], r));
        }
    }
    let mut distances = vec![u16::MAX; blocked.len()];
    distances[index(start)] = 0;
    let mut queue = VecDeque::from([start]);
    while let Some(p) = queue.pop_front() {
        for direction in DIRS {
            let q = [p[0] + direction[0], p[1] + direction[1]];
            if q[0] < 0 || q[1] < 0 || q[0] > width || q[1] > height {
                continue;
            }
            let i = index(q);
            if !blocked[i] && distances[i] == u16::MAX {
                distances[i] = distances[index(p)] + 1;
                queue.push_back(q);
            }
        }
    }
    distances
}

pub(crate) fn normal_hunger() -> HungerRules {
    HungerRules {
        enabled: true,
        initial: 10.,
        limit: 180.,
        move_cost: 0.5,
        rune_cost: 2.,
        food_relief: 24.,
    }
}

#[derive(Clone, Copy, Serialize)]
pub(crate) struct Traits {
    pub echo_range: i32,
    pub echo_cost: f64,
    pub pace: i32,
    pub move_cost_per_unit: f64,
    pub bump_cost: f64,
    pub memory_limit: usize,
}
pub(crate) fn traits(recipe: Recipe) -> Traits {
    Traits {
        echo_range: [4, 10, 20][recipe.echo as usize - 1],
        echo_cost: [0.1, 0.4, 1.0][recipe.echo as usize - 1],
        pace: [1, 2, 3][recipe.pace as usize - 1],
        move_cost_per_unit: [0.5, 0.75, 1.1][recipe.pace as usize - 1],
        bump_cost: 1.5,
        memory_limit: MEMORY,
    }
}
pub(crate) fn levels() -> Value {
    levels_for(SearchConfig::default())
}
pub(crate) fn levels_for(config: SearchConfig) -> Value {
    let mut levels = json!({
     "mutation":[{"level":1,"label":"Мягкие","description":"Малые изменения","initial_sigma":0.18,"late_sigma":0.025,"initial_immigrants":0},{"level":2,"label":"Средние","description":"Средние изменения; вначале есть новые мыши","initial_sigma":0.55,"late_sigma":0.025,"initial_immigrants":4},{"level":3,"label":"Смелые","description":"Сильные изменения; вначале есть новые мыши","initial_sigma":1.1,"late_sigma":0.025,"initial_immigrants":8}],
     "selection":[{"level":1,"label":"Много","description":"Из 40 лучших"},{"level":2,"label":"Средне","description":"Из 20 лучших"},{"level":3,"label":"Мало","description":"Из 8 лучших"}],
     "echo":[{"level":1,"label":"Близко","description":"4 клетки; голод +0,1 за решение","range":4,"cost":0.1},{"level":2,"label":"Средне","description":"10 клеток; голод +0,4 за решение","range":10,"cost":0.4},{"level":3,"label":"Далеко","description":"20 клеток; голод +1 за решение","range":20,"cost":1.}],
     "pace":[{"level":1,"label":"Медленно","description":"1 клетка; голод +0,5 за клетку","distance":1,"cost":0.5},{"level":2,"label":"Обычно","description":"2 клетки; голод +0,75 за клетку","distance":2,"cost":0.75},{"level":3,"label":"Быстро","description":"3 клетки; голод +1,1 за клетку","distance":3,"cost":1.1}]
    });
    for i in 0..3 {
        levels["mutation"][i]["late_sigma"] = json!(config.mutation_floor[i]);
        levels["mutation"][i]["initial_sigma"] = json!(
            config.mutation_floor[i]
                + [0.18, 0.55, 1.1][i] * (1. - 1. / config.generations as f32).powi(3)
        );
    }
    levels
}
#[derive(Clone)]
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
        x.wrapping_mul(0x2545f4914f6cdd1d)
    }
    fn index(&mut self, n: usize) -> usize {
        (self.next() % n as u64) as usize
    }
    fn unit(&mut self) -> f32 {
        (self.next() >> 40) as f32 / (1u32 << 24) as f32
    }
    fn signed(&mut self) -> f32 {
        self.unit() * 2. - 1.
    }
}
#[derive(Clone, Copy, Serialize)]
#[serde(rename_all = "snake_case")]
enum Origin {
    Initial,
    Elite,
    Crossover,
    Immigrant,
    SingleParent,
}
#[derive(Clone)]
struct Genotype {
    kind: ControllerKind,
    values: Vec<f32>,
    origin: Origin,
}
impl Serialize for Genotype {
    fn serialize<S: Serializer>(&self, serializer: S) -> Result<S::Ok, S::Error> {
        let mut state = serializer.serialize_struct("Genotype", 3)?;
        state.serialize_field("kind", &self.kind)?;
        state.serialize_field("values", &self.values)?;
        let (labels, _) = genome_metadata(self.kind);
        state.serialize_field("labels", &labels)?;
        state.end()
    }
}
fn genotype(kind: ControllerKind, random: &mut Random) -> Genotype {
    let units = hidden_units(kind);
    let size = if units == 0 {
        8
    } else {
        units * (8 + units + 1) + units + 1
    };
    let scale = if kind == ControllerKind::Memory {
        0.8
    } else {
        2.5
    };
    Genotype {
        kind,
        values: (0..size).map(|_| random.signed() * scale).collect(),
        origin: Origin::Initial,
    }
}
struct World {
    spec: CourseSpec,
    blocked: Vec<bool>,
    danger: Vec<bool>,
    rays: Vec<[u8; 8]>,
    distance: Vec<u16>,
    compass: Vec<[f32; 8]>,
    turn: Vec<[f32; 8]>,
    sensed_danger: [Vec<[f32; 8]>; 3],
}
impl World {
    fn new(spec: CourseSpec) -> Self {
        let len = ((spec.width + 1) * (spec.height + 1)) as usize;
        let mut world = Self {
            spec,
            blocked: vec![false; len],
            danger: vec![false; len],
            rays: vec![[0; 8]; len],
            distance: vec![u16::MAX; len],
            compass: vec![[0.; 8]; len],
            turn: vec![[0.; 8]; len],
            sensed_danger: std::array::from_fn(|_| vec![[0.; 8]; len]),
        };
        for y in 0..=world.spec.height {
            for x in 0..=world.spec.width {
                let p = [x, y];
                let i = world.index(p);
                world.blocked[i] = world.spec.walls.iter().any(|r| in_rect(p, r));
                world.danger[i] = world.spec.runes.iter().any(|r| in_rect(p, r));
            }
        }
        for y in 0..=world.spec.height {
            for x in 0..=world.spec.width {
                let p = [x, y];
                let i = world.index(p);
                if world.blocked[i] {
                    continue;
                }
                let goal = [world.spec.target[0] - x, world.spec.target[1] - y];
                for (d, dir) in DIRS.iter().enumerate() {
                    world.compass[i][d] = dot(*dir, goal);
                    world.turn[i][d] = (dir[0] * goal[1] - dir[1] * goal[0]) as f32
                        / (goal[0].abs() + goal[1].abs()).max(1) as f32;
                    let mut length = 0;
                    for step in 1..=20 {
                        if world.blocked([x + dir[0] * step, y + dir[1] * step]) {
                            break;
                        }
                        length = step;
                    }
                    world.rays[i][d] = length as u8;
                    for (level, range) in [4, 10, 20].into_iter().enumerate() {
                        let count = (1..=range.min(length))
                            .filter(|&step| {
                                world.danger[world.index([x + dir[0] * step, y + dir[1] * step])]
                            })
                            .count();
                        world.sensed_danger[level][i][d] = count as f32 / range as f32;
                    }
                }
            }
        }
        let mut queue = VecDeque::new();
        for y in 0..=world.spec.height {
            for x in 0..=world.spec.width {
                let p = [x, y];
                if !world.blocked(p) && world.arrived(p) {
                    let i = world.index(p);
                    world.distance[i] = 0;
                    queue.push_back(p);
                }
            }
        }
        while let Some(p) = queue.pop_front() {
            let next = world.distance[world.index(p)] + 1;
            for dir in DIRS {
                let q = [p[0] + dir[0], p[1] + dir[1]];
                if !world.blocked(q) {
                    let i = world.index(q);
                    if next < world.distance[i] {
                        world.distance[i] = next;
                        queue.push_back(q);
                    }
                }
            }
        }
        world
    }
    fn index(&self, p: [i32; 2]) -> usize {
        (p[1] * (self.spec.width + 1) + p[0]) as usize
    }
    fn blocked(&self, p: [i32; 2]) -> bool {
        p[0] < 0
            || p[1] < 0
            || p[0] > self.spec.width
            || p[1] > self.spec.height
            || self.blocked[self.index(p)]
    }
    fn arrived(&self, p: [i32; 2]) -> bool {
        (p[0] - self.spec.target[0]).pow(2) + (p[1] - self.spec.target[1]).pow(2)
            <= self.spec.target_radius.pow(2)
    }
    fn distance(&self, p: [i32; 2]) -> u16 {
        self.distance[self.index(p)]
    }
    fn visible(&self, a: [i32; 2], b: [i32; 2]) -> bool {
        let dx = b[0] - a[0];
        let dy = b[1] - a[1];
        let n = dx.abs().max(dy.abs());
        (1..=n).all(|s| {
            !self.blocked([
                a[0] + (dx as f32 * s as f32 / n as f32).round() as i32,
                a[1] + (dy as f32 * s as f32 / n as f32).round() as i32,
            ])
        })
    }
}
fn in_rect(p: [i32; 2], r: &[i32; 4]) -> bool {
    p[0] >= r[0] && p[0] <= r[0] + r[2] && p[1] >= r[1] && p[1] <= r[1] + r[3]
}
fn dot(a: [i32; 2], b: [i32; 2]) -> f32 {
    let norm =
        ((a[0] * a[0] + a[1] * a[1]) as f32).sqrt() * ((b[0] * b[0] + b[1] * b[1]) as f32).sqrt();
    if norm == 0. {
        0.
    } else {
        (a[0] * b[0] + a[1] * b[1]) as f32 / norm
    }
}
fn coarse(p: [i32; 2]) -> [i32; 2] {
    [p[0] / 4, p[1] / 4]
}
fn activation(x: f32) -> f32 {
    x / (1. + x.abs())
}
fn hidden_units(kind: ControllerKind) -> usize {
    match kind {
        ControllerKind::Rules => 0,
        ControllerKind::Recurrent => 4,
        ControllerKind::Memory => 8,
    }
}
fn score(g: &Genotype, features: &[f32; 8], state: &[f32; 8]) -> (f32, [f32; 8]) {
    if g.kind == ControllerKind::Rules {
        return (
            g.values.iter().zip(features).map(|(w, x)| w * x).sum(),
            *state,
        );
    }
    let units = hidden_units(g.kind);
    let stride = 8 + units + 1;
    let mut next = [0.; 8];
    for (h, output) in next.iter_mut().enumerate().take(units) {
        let start = h * stride;
        let mut value = g.values[start + stride - 1];
        for (i, feature) in features.iter().enumerate() {
            value += g.values[start + i] * feature;
        }
        for (i, memory) in state.iter().enumerate().take(units) {
            value += g.values[start + 8 + i] * memory;
        }
        *output = activation(value);
    }
    let output = units * stride;
    let value = g.values[output + units]
        + (0..units)
            .map(|i| g.values[output + i] * next[i])
            .sum::<f32>();
    (value, next)
}
#[derive(Clone)]
struct Flight {
    arrived: bool,
    best: u16,
    final_distance: u16,
    steps: usize,
    hunger_end: f64,
    bumps_count: usize,
    points: Vec<[i32; 2]>,
    hunger: Vec<f64>,
    bumps: Vec<usize>,
    pickups: Vec<Value>,
    observations: Vec<Value>,
    exhausted: bool,
    stop_reason: &'static str,
}
fn fly(
    g: &Genotype,
    world: &World,
    recipe: Recipe,
    config: SearchConfig,
    start: [i32; 2],
    trace: bool,
    observations: bool,
) -> Flight {
    let abilities = traits(recipe);
    let rules = &world.spec.hunger;
    let mut p = start;
    let mut hunger = if rules.enabled { rules.initial } else { 0. };
    let mut memory = VecDeque::<[i32; 2]>::new();
    let mut hidden = [0.; 8];
    let mut previous = None;
    let mut bumped = false;
    let mut eaten = vec![false; world.spec.food.len()];
    let mut flight = Flight {
        arrived: false,
        best: world.distance(p),
        final_distance: world.distance(p),
        steps: 0,
        hunger_end: hunger,
        bumps_count: 0,
        points: if trace { vec![p] } else { vec![] },
        hunger: if trace { vec![hunger] } else { vec![] },
        bumps: vec![],
        pickups: vec![],
        observations: vec![],
        exhausted: false,
        stop_reason: "horizon",
    };
    for tick in 0..config.horizon {
        let distances = world.rays[world.index(p)].map(|n| i32::from(n).min(abilities.echo_range));
        let food = if rules.enabled {
            world
                .spec
                .food
                .iter()
                .enumerate()
                .filter(|(i, f)| {
                    !eaten[*i]
                        && (f.position[0] - p[0])
                            .abs()
                            .max((f.position[1] - p[1]).abs())
                            <= abilities.echo_range
                        && world.visible(p, f.position)
                })
                .min_by_key(|(_, f)| (f.position[0] - p[0]).pow(2) + (f.position[1] - p[1]).pow(2))
                .map(|(_, f)| f.position)
        } else {
            None
        };
        let mut danger = [0.; 8];
        let mut best_score = f32::NEG_INFINITY;
        let mut choice = 0;
        let mut chosen_hidden = hidden;
        for (d, dir) in DIRS.iter().enumerate() {
            let q = [
                p[0] + dir[0] * abilities.pace,
                p[1] + dir[1] * abilities.pace,
            ];
            let cell = coarse(q);
            let revisit = memory.iter().filter(|&&m| m == cell).count() as f32;
            let clear = distances[d] as f32 / abilities.echo_range as f32;
            danger[d] = if rules.enabled {
                world.sensed_danger[recipe.echo as usize - 1][world.index(p)][d]
            } else {
                0.
            };
            let features = [
                world.compass[world.index(p)][d],
                clear,
                -revisit,
                previous.map_or(0., |old: usize| dot(*dir, DIRS[old])),
                food.map_or(0., |f| {
                    dot(*dir, [f[0] - p[0], f[1] - p[1]])
                        * (0.2 + hunger as f32 / rules.limit as f32)
                }),
                -danger[d],
                world.turn[world.index(p)][d],
                if bumped && previous == Some(d) {
                    -1.
                } else {
                    0.
                },
            ];
            let (value, next) = score(g, &features, &hidden);
            if value > best_score {
                best_score = value;
                choice = d;
                chosen_hidden = next;
            }
        }
        if observations {
            flight.observations.push(json!({"tick":tick,"position":p,"wall_distances":distances,"echo_range":abilities.echo_range,"food":food,"danger":danger,"hunger":hunger,"previous_action":previous,"previous_bump":bumped,"memory_cells":memory.len(),"memory_limit":MEMORY,"memory":memory,"controller_state":hidden[..hidden_units(g.kind)].to_vec()}));
        }
        let dir = DIRS[choice];
        let mut path = [[0; 2]; 3];
        let mut path_len = 0;
        let mut collision = false;
        for s in 1..=abilities.pace {
            let q = [p[0] + dir[0] * s, p[1] + dir[1] * s];
            if world.blocked(q) {
                collision = true;
                break;
            }
            path[path_len] = q;
            path_len += 1;
            if world.arrived(q) {
                break;
            }
        }
        let mut cost = abilities.echo_cost;
        if collision {
            cost += abilities.bump_cost;
        } else {
            cost += path_len as f64 * abilities.move_cost_per_unit;
            if rules.enabled {
                cost += path[..path_len]
                    .iter()
                    .filter(|&&q| world.danger[world.index(q)])
                    .count() as f64
                    * rules.rune_cost;
            }
        }
        if rules.enabled && hunger + cost > rules.limit + 1e-7 {
            flight.exhausted = true;
            flight.stop_reason = "hunger";
            break;
        }
        if rules.enabled {
            hunger += cost;
        }
        previous = Some(choice);
        bumped = collision;
        hidden = chosen_hidden;
        flight.steps = tick + 1;
        if collision {
            flight.bumps_count += 1;
            if trace {
                flight.bumps.push(tick + 1);
            }
        } else {
            for &q in &path[..path_len] {
                p = q;
                if rules.enabled {
                    for (item, f) in world.spec.food.iter().enumerate() {
                        if !eaten[item]
                            && (p[0] - f.position[0]).pow(2) + (p[1] - f.position[1]).pow(2)
                                <= f.radius.pow(2)
                        {
                            eaten[item] = true;
                            hunger = (hunger - rules.food_relief).max(0.);
                            if trace {
                                flight
                                    .pickups
                                    .push(json!({"tick":tick+1,"item":item,"position":p}));
                            }
                        }
                    }
                }
                if world.arrived(p) {
                    flight.arrived = true;
                    flight.stop_reason = "arrived";
                    break;
                }
            }
        }
        let cell = coarse(p);
        if memory.back() != Some(&cell) {
            memory.push_back(cell);
            if memory.len() > MEMORY {
                memory.pop_front();
            }
        }
        flight.best = flight.best.min(world.distance(p));
        if trace {
            flight.points.push(p);
            flight.hunger.push((hunger * 1000.).round() / 1000.);
        }
        if flight.arrived {
            break;
        }
        if rules.enabled && hunger >= rules.limit - 1e-7 {
            flight.exhausted = true;
            flight.stop_reason = "hunger";
            break;
        }
    }
    flight.final_distance = world.distance(p);
    flight.hunger_end = hunger;
    flight
}
fn rank(flights: &[Flight]) -> Vec<usize> {
    let mut order = (0..flights.len()).collect::<Vec<_>>();
    order.sort_by(|&a, &b| {
        let x = &flights[a];
        let y = &flights[b];
        (
            !x.arrived,
            if x.arrived { x.steps } else { x.best as usize },
            x.final_distance,
            x.bumps_count,
        )
            .cmp(&(
                !y.arrived,
                if y.arrived { y.steps } else { y.best as usize },
                y.final_distance,
                y.bumps_count,
            ))
            .then_with(|| x.hunger_end.total_cmp(&y.hunger_end))
            .then(a.cmp(&b))
    });
    order
}
const DIAGNOSTIC_CHILDREN: [usize; 4] = [1, 20, 40, 79];
struct CapturedChild {
    child_index: usize,
    parents: [usize; 2],
    crossover_at: usize,
    crossed: Genotype,
    changed: Vec<usize>,
    chance: f32,
    sigma: f32,
}
enum ReproductionCapture<'a> {
    None,
    Example,
    Children(&'a mut Vec<CapturedChild>),
}
fn origin_name(origin: Origin) -> &'static str {
    match origin {
        Origin::Initial => "initial",
        Origin::Elite => "elite",
        Origin::Crossover => "crossover",
        Origin::Immigrant => "immigrant",
        Origin::SingleParent => "single_parent",
    }
}
fn update_population_hash(hasher: &mut Sha256, population: &[Genotype]) {
    hasher.update((population.len() as u64).to_le_bytes());
    for genome in population {
        hasher.update([hidden_units(genome.kind) as u8]);
        hasher.update(origin_name(genome.origin).as_bytes());
        hasher.update((genome.values.len() as u64).to_le_bytes());
        for value in &genome.values {
            hasher.update(value.to_bits().to_le_bytes());
        }
    }
}
fn finish_hash(hasher: Sha256) -> String {
    hasher
        .finalize()
        .iter()
        .map(|b| format!("{b:02x}"))
        .collect()
}
fn population_hash(population: &[Genotype]) -> String {
    let mut hash = Sha256::new();
    update_population_hash(&mut hash, population);
    finish_hash(hash)
}
fn rng_hash(random: &Random) -> String {
    let mut hash = Sha256::new();
    hash.update(random.0.to_le_bytes());
    finish_hash(hash)
}
struct ReproductionSettings {
    original_chance: f32,
    chance: f32,
    sigma: f32,
    immigrants: usize,
    single_parent: bool,
}
fn reproduction_settings(
    recipe: Recipe,
    config: SearchConfig,
    generation: usize,
) -> ReproductionSettings {
    let profile = recipe.mutation as usize - 1;
    let progress = generation as f32 / config.generations as f32;
    let decay = (1. - progress).powi(3);
    let original_chance = 0.25 + ([0.22, 0.35, 0.5][profile] - 0.25) * decay;
    let start = config.generations * 3 / 4;
    let last = config.generations - 1;
    let chance = if config.breeding.gentle_m1() && profile == 0 && generation > start {
        if generation >= last {
            0.03
        } else {
            let fraction = (generation - start) as f32 / (last - start) as f32;
            original_chance + (0.03 - original_chance) * fraction
        }
    } else {
        original_chance
    };
    ReproductionSettings {
        original_chance,
        chance,
        sigma: config.mutation_floor[profile] + [0.18, 0.55, 1.1][profile] * decay,
        immigrants: ([0., 4., 8.][profile] * (1. - progress / 0.7).max(0.)).round() as usize,
        single_parent: config.breeding.copy_late() && generation >= start,
    }
}
fn reproduce(
    pop: &[Genotype],
    order: &[usize],
    recipe: Recipe,
    random: &mut Random,
    generation: usize,
    config: SearchConfig,
    mut capture: ReproductionCapture<'_>,
) -> (Vec<Genotype>, Value) {
    let pool = [40, 20, 8][recipe.selection as usize - 1];
    let settings = reproduction_settings(recipe, config, generation);
    let mut elite = pop[order[0]].clone();
    elite.origin = Origin::Elite;
    let mut next = vec![elite];
    let mut example = Value::Null;
    for child_index in 1..POPULATION {
        if child_index >= POPULATION - settings.immigrants {
            let mut immigrant = genotype(pop[0].kind, random);
            immigrant.origin = Origin::Immigrant;
            next.push(immigrant);
            continue;
        }
        let a = order[random.index(pool)];
        let b = order[random.index(pool)];
        let split = 1 + random.index(pop[a].values.len() - 1);
        let mut child = pop[a].clone();
        child.origin = if settings.single_parent {
            Origin::SingleParent
        } else {
            Origin::Crossover
        };
        if !settings.single_parent {
            child.values[split..].copy_from_slice(&pop[b].values[split..]);
        }
        let crossed = if matches!(&capture, ReproductionCapture::Children(_))
            && DIAGNOSTIC_CHILDREN.contains(&child_index)
        {
            Some(child.clone())
        } else {
            None
        };
        let mut mutated = vec![];
        for (i, w) in child.values.iter_mut().enumerate() {
            let roll = random.unit();
            if roll < settings.original_chance {
                // Keep the original stream aligned even when declining this delta.
                let delta = random.signed() * settings.sigma;
                if roll < settings.chance {
                    let old = *w;
                    *w = (*w + delta).clamp(-5., 5.);
                    if *w != old {
                        mutated.push(i);
                    }
                }
            }
        }
        if matches!(&capture, ReproductionCapture::Example)
            && (example.is_null()
                || (!mutated.is_empty()
                    && example["mutated_indices"]
                        .as_array()
                        .is_some_and(Vec::is_empty)))
        {
            let parents = if settings.single_parent {
                vec![a]
            } else {
                vec![a, b]
            };
            let unused_parents = if settings.single_parent {
                vec![b]
            } else {
                vec![]
            };
            example = json!({"child_index":child_index,"inheritance_kind":if settings.single_parent{"single_parent"}else{"crossover"},"parent_indices":parents,"drawn_parent_indices":[a,b],"unused_drawn_parent_indices":unused_parents,"crossover_at":if settings.single_parent{None}else{Some(split)},"consumed_crossover_at":split,"unused_crossover_at":if settings.single_parent{Some(split)}else{None},"parent_genomes":parents.iter().map(|&index|&pop[index]).collect::<Vec<_>>(),"child_genome":child,"mutated_indices":mutated,"mutation_chance":settings.chance,"mutation_sigma":settings.sigma});
        }
        if let (Some(crossed), ReproductionCapture::Children(out)) = (crossed, &mut capture) {
            out.push(CapturedChild {
                child_index,
                parents: [a, b],
                crossover_at: split,
                crossed,
                changed: mutated,
                chance: settings.chance,
                sigma: settings.sigma,
            });
        }
        next.push(child);
    }
    (next, example)
}
#[derive(Clone)]
struct Checkpoint {
    repeat: usize,
    generation: usize,
    population: Vec<Genotype>,
    random: Random,
}
pub(crate) struct Calculation {
    pub result: Value,
    world: Arc<World>,
    recipe: Recipe,
    config: SearchConfig,
    checkpoints: Vec<Checkpoint>,
    starts: Vec<Vec<[i32; 2]>>,
    cache: Mutex<VecDeque<((usize, usize), Value)>>,
}
fn genome_metadata(kind: ControllerKind) -> (Vec<String>, Value) {
    let units = hidden_units(kind);
    if units == 0 {
        return (
            LABELS.iter().map(|s| (*s).to_owned()).collect(),
            json!([{"key":"choice","label":"Выбор","indices":(0..8).collect::<Vec<_>>()}]),
        );
    }
    let mut labels = vec![];
    let mut signals = vec![];
    let mut memory = vec![];
    let mut choice = vec![];
    for hidden in 1..=units {
        for feature in LABELS {
            signals.push(labels.len());
            labels.push(format!("{feature} → память {hidden}"));
        }
        for previous in 1..=units {
            memory.push(labels.len());
            labels.push(format!("Память {previous} → память {hidden}"));
        }
        memory.push(labels.len());
        labels.push(format!("Постоянный сигнал → память {hidden}"));
    }
    for hidden in 1..=units {
        choice.push(labels.len());
        labels.push(format!("Память {hidden} → выбор"));
    }
    choice.push(labels.len());
    labels.push("Постоянный сигнал → выбор".into());
    (
        labels,
        json!([{"key":"signals","label":"Сигналы","indices":signals},{"key":"memory","label":"Память","indices":memory},{"key":"choice","label":"Выбор","indices":choice}]),
    )
}
pub(crate) fn controller(kind: ControllerKind) -> Value {
    let (full_labels, layout) = genome_metadata(kind);
    json!({"kind":kind,"version":VERSION,"labels":LABELS,"hidden_units":hidden_units(kind),"full_labels":full_labels,"layout":layout})
}
fn starting_positions(world: &World, seed: u64, spread: u8) -> Vec<[i32; 2]> {
    // Separate randomness preserves identical inherited initial values across arms.
    let mut random = Random::new(seed ^ 0x6a09e667f3bcc909);
    let radius = i32::from(spread);
    (0..POPULATION)
        .map(|_| {
            let mut p = world.spec.start;
            for _ in 0..16 {
                let q = [
                    world.spec.start[0] + random.index((radius * 2 + 1) as usize) as i32 - radius,
                    world.spec.start[1] + random.index((radius * 2 + 1) as usize) as i32 - radius,
                ];
                if !world.blocked(q) {
                    p = q;
                    break;
                }
            }
            p
        })
        .collect()
}
pub(crate) fn configured_course(spec: &CourseSpec, config: SearchConfig) -> CourseSpec {
    let mut spec = spec.clone();
    if let Some(limit) = config.hunger_limit {
        spec.hunger.limit = limit;
    }
    spec
}
pub(crate) fn calculate(
    recipe: Recipe,
    seeds: [u64; 3],
    spec: &CourseSpec,
    kind: ControllerKind,
) -> Calculation {
    calculate_config(recipe, seeds, spec, kind, SearchConfig::default())
}
pub(crate) fn calculate_config(
    recipe: Recipe,
    seeds: [u64; 3],
    spec: &CourseSpec,
    kind: ControllerKind,
    config: SearchConfig,
) -> Calculation {
    calculate_controlled(recipe, seeds, spec, kind, config, None, |_| true).unwrap()
}
pub(crate) fn calculate_controlled(
    recipe: Recipe,
    seeds: [u64; 3],
    spec: &CourseSpec,
    kind: ControllerKind,
    config: SearchConfig,
    deadline: Option<Instant>,
    mut on_progress: impl FnMut(Value) -> bool,
) -> Option<Calculation> {
    let started = Instant::now();
    let spec = configured_course(spec, config);
    let world = Arc::new(World::new(spec.clone()));
    let mut repeats = vec![];
    let mut progress = vec![];
    let mut checkpoints = vec![];
    let mut proof_rows = vec![];
    let mut final_origins = vec![];
    let starts = seeds
        .iter()
        .map(|&seed| starting_positions(&world, seed, config.start_spread))
        .collect::<Vec<_>>();
    for (repeat, seed) in seeds.iter().enumerate() {
        let mut random = Random::new(*seed);
        let mut population = (0..POPULATION)
            .map(|_| genotype(kind, &mut random))
            .collect::<Vec<_>>();
        let mut arrivals = 0;
        let mut prefix_population = config.breeding_proof.then(Sha256::new);
        let mut prefix_rng = config.breeding_proof.then(Sha256::new);
        for generation in 1..=config.generations {
            if generation <= config.generations * 3 / 4 {
                if let Some(hash) = prefix_population.as_mut() {
                    hash.update((generation as u64).to_le_bytes());
                    update_population_hash(hash, &population);
                }
                if let Some(hash) = prefix_rng.as_mut() {
                    hash.update((generation as u64).to_le_bytes());
                    hash.update(random.0.to_le_bytes());
                }
            }
            if config.replay_generations().contains(&generation) {
                checkpoints.push(Checkpoint {
                    repeat,
                    generation,
                    population: population.clone(),
                    random: random.clone(),
                });
            }
            let mut flights = Vec::with_capacity(POPULATION);
            for (g, &start) in population.iter().zip(&starts[repeat]) {
                if deadline.is_some_and(|limit| Instant::now() >= limit) {
                    return None;
                }
                flights.push(fly(g, &world, recipe, config, start, false, false));
            }
            arrivals = flights.iter().filter(|f| f.arrived).count();
            let order = rank(&flights);
            progress.push(json!({"repeat":repeat,"generation":generation,"arrivals":arrivals,"best_distance":flights[order[0]].best}));
            if !on_progress(
                json!({"completed":repeat*config.generations+generation,"total":seeds.len()*config.generations,"repeat":repeat,"generation":generation,"elapsed_ms":started.elapsed().as_secs_f64()*1000.}),
            ) {
                return None;
            }
            if generation < config.generations {
                population = reproduce(
                    &population,
                    &order,
                    recipe,
                    &mut random,
                    generation,
                    config,
                    ReproductionCapture::None,
                )
                .0;
            }
        }
        repeats.push(json!({"seed":seed,"arrivals":arrivals}));
        let mut counts = BTreeMap::new();
        for genome in &population {
            *counts.entry(origin_name(genome.origin)).or_insert(0usize) += 1;
        }
        final_origins.push(json!({"repeat":repeat,"counts":counts}));
        if let (Some(population_digest), Some(rng_digest)) = (prefix_population, prefix_rng) {
            proof_rows.push(json!({"repeat":repeat,"prefix_population_hash":finish_hash(population_digest),"prefix_rng_hash":finish_hash(rng_digest),"final_population_hash":population_hash(&population),"final_rng_hash":rng_hash(&random)}));
        }
    }
    let mut counts = repeats
        .iter()
        .map(|r| r["arrivals"].as_u64().unwrap())
        .collect::<Vec<_>>();
    counts.sort_unstable();
    let median = counts[1];
    let median_index = repeats
        .iter()
        .position(|r| r["arrivals"] == median)
        .unwrap();
    let mut result = json!({"kind":"bats","repeats":repeats,"median_arrivals":median,"median_repeat_index":median_index,"progress":progress,"course":spec,"target_arrivals":spec.target_arrivals,"reached_target":median>=spec.target_arrivals as u64,"engine_version":VERSION,"engine_fingerprint":fingerprint(),"controller":controller(kind),"budgets":config.budgets(),"breeding":config.breeding_metadata(recipe),"final_origins":final_origins,"recipe":recipe,"traits":traits(recipe),"seeds":seeds,"replay_generations":config.replay_generations(),"demo_generations":[1,1,1,config.generations/2,config.generations],"elapsed_ms":started.elapsed().as_secs_f64()*1000.});
    if config.breeding_proof {
        result["breeding_proof"] =
            json!({"prefix_generations":config.generations*3/4,"repeats":proof_rows});
    }
    Some(Calculation {
        result,
        world,
        recipe,
        config,
        checkpoints,
        starts,
        cache: Mutex::new(VecDeque::new()),
    })
}
impl Calculation {
    /// Observe the original operator on local checkpoint copies after the run.
    pub fn breeding_diagnostics(&self) -> Value {
        let started = Instant::now();
        let generations = [
            self.config.generations / 4,
            self.config.generations / 2,
            self.config.generations * 3 / 4,
        ];
        let mut samples = vec![];
        let mut checks = vec![];
        let mut extra_flights = 0;
        let mut all_match = true;
        for cp in self
            .checkpoints
            .iter()
            .filter(|cp| generations.contains(&cp.generation))
        {
            let current = cp
                .population
                .iter()
                .zip(&self.starts[cp.repeat])
                .map(|(genome, &start)| {
                    fly(
                        genome,
                        &self.world,
                        self.recipe,
                        self.config,
                        start,
                        false,
                        false,
                    )
                })
                .collect::<Vec<_>>();
            extra_flights += current.len();
            let order = rank(&current);
            let mut ranks = vec![0; POPULATION];
            for (rank, &index) in order.iter().enumerate() {
                ranks[index] = rank;
            }
            let mut local_random = cp.random.clone();
            let mut captured = vec![];
            let next = reproduce(
                &cp.population,
                &order,
                self.recipe,
                &mut local_random,
                cp.generation,
                self.config,
                ReproductionCapture::Children(&mut captured),
            )
            .0;
            let next_flights = next
                .iter()
                .zip(&self.starts[cp.repeat])
                .map(|(genome, &start)| {
                    fly(
                        genome,
                        &self.world,
                        self.recipe,
                        self.config,
                        start,
                        false,
                        false,
                    )
                })
                .collect::<Vec<_>>();
            extra_flights += next_flights.len();
            let next_order = rank(&next_flights);
            let actual_current = json!({"arrivals":current.iter().filter(|f|f.arrived).count(),"best_distance":current[order[0]].best});
            let actual_next = json!({"arrivals":next_flights.iter().filter(|f|f.arrived).count(),"best_distance":next_flights[next_order[0]].best});
            let expected = |generation| {
                let saved = self.result["progress"]
                    .as_array()
                    .unwrap()
                    .iter()
                    .find(|p| p["repeat"] == cp.repeat && p["generation"] == generation)
                    .unwrap();
                json!({"arrivals":saved["arrivals"],"best_distance":saved["best_distance"]})
            };
            let expected_current = expected(cp.generation);
            let expected_next = expected(cp.generation + 1);
            let matches = actual_current == expected_current && actual_next == expected_next;
            all_match &= matches && captured.len() == DIAGNOSTIC_CHILDREN.len();
            checks.push(json!({"repeat":cp.repeat,"generation":cp.generation,"next_generation":cp.generation+1,"actual_current":actual_current,"saved_current":expected_current,"actual_next":actual_next,"saved_next":expected_next,"matches":matches}));
            for child in captured {
                let [a, b] = child.parents;
                let crossed = fly(
                    &child.crossed,
                    &self.world,
                    self.recipe,
                    self.config,
                    self.starts[cp.repeat][child.child_index],
                    false,
                    false,
                );
                extra_flights += 1;
                samples.push(json!({"repeat":cp.repeat,"generation":cp.generation,"child_generation":cp.generation+1,"child_index":child.child_index,"parent_indices":[a,b],"parent_ranks":[ranks[a],ranks[b]],"self_mating":a==b,"same_genome_parents":cp.population[a].values==cp.population[b].values,"parents":[{"genome":cp.population[a],"flight":diagnostic_flight(&current[a])},{"genome":cp.population[b],"flight":diagnostic_flight(&current[b])}],"crossover_at":child.crossover_at,"crossed":{"genome":child.crossed,"flight":diagnostic_flight(&crossed)},"child":{"genome":next[child.child_index],"flight":diagnostic_flight(&next_flights[child.child_index])},"changed_indices":child.changed,"mutation_chance":child.chance,"mutation_sigma":child.sigma}));
            }
        }
        json!({"schema":"db2-breeding-diagnostic-v1","checkpoint_generations":generations,"child_indices":DIAGNOSTIC_CHILDREN,"normal_flight_evaluations":POPULATION*self.config.generations*self.starts.len(),"extra_flight_evaluations":extra_flights,"normal_progress_matches":all_match,"checkpoint_checks":checks,"samples":samples,"rng_source":"local_checkpoint_clone","elapsed_ms":started.elapsed().as_secs_f64()*1000.})
    }

    pub fn replay(&self, repeat: usize, generation: usize) -> Value {
        if let Ok(cache) = self.cache.lock() {
            if let Some((_, v)) = cache.iter().find(|(key, _)| *key == (repeat, generation)) {
                return v.clone();
            }
        }
        let cp = self
            .checkpoints
            .iter()
            .filter(|c| c.repeat == repeat && c.generation <= generation)
            .max_by_key(|c| c.generation)
            .unwrap();
        let mut pop = cp.population.clone();
        let mut random = cp.random.clone();
        for g in cp.generation..generation {
            let flights = pop
                .iter()
                .zip(&self.starts[repeat])
                .map(|(v, &start)| {
                    fly(
                        v,
                        &self.world,
                        self.recipe,
                        self.config,
                        start,
                        false,
                        false,
                    )
                })
                .collect::<Vec<_>>();
            pop = reproduce(
                &pop,
                &rank(&flights),
                self.recipe,
                &mut random,
                g,
                self.config,
                ReproductionCapture::None,
            )
            .0;
        }
        let flights = pop
            .iter()
            .zip(&self.starts[repeat])
            .map(|(v, &start)| fly(v, &self.world, self.recipe, self.config, start, true, false))
            .collect::<Vec<_>>();
        let order = rank(&flights);
        let mut ranks = vec![0; POPULATION];
        for (rank, &i) in order.iter().enumerate() {
            ranks[i] = rank;
        }
        let leader = fly(
            &pop[order[0]],
            &self.world,
            self.recipe,
            self.config,
            self.starts[repeat][order[0]],
            true,
            true,
        );
        let example = if generation < self.config.generations {
            reproduce(
                &pop,
                &order,
                self.recipe,
                &mut random,
                generation,
                self.config,
                ReproductionCapture::Example,
            )
            .1
        } else {
            Value::Null
        };
        let value = json!({"repeat":repeat,"generation":generation,"course":self.world.spec,"budgets":self.config.budgets(),"breeding":self.config.breeding_metadata(self.recipe),"horizon":self.config.horizon,"engine_fingerprint":fingerprint(),"controller":controller(pop[0].kind),"traits":traits(self.recipe),"recipe":self.recipe,"individuals":flights.iter().enumerate().map(|(i,f)|json!({"points":f.points,"arrived":f.arrived,"crashed":false,"rank":ranks[i],"hunger":f.hunger,"pickups":f.pickups,"exhausted":f.exhausted,"stop_reason":f.stop_reason,"bumps":f.bumps,"origin":pop[i].origin})).collect::<Vec<_>>(),"best_genome":pop[order[0]],"parent_pool_size":([40,20,8][self.recipe.selection as usize-1]),"eligible_parent_indices":order[..[40,20,8][self.recipe.selection as usize-1]].to_vec(),"breeding_example":example,"leader_trace":{"individual_index":order[0],"memory_initial":0,"observations":leader.observations}});
        if let Ok(mut cache) = self.cache.lock() {
            cache.push_back(((repeat, generation), value.clone()));
            while cache.len() > 2 {
                cache.pop_front();
            }
        }
        value
    }
}

fn diagnostic_flight(flight: &Flight) -> Value {
    json!({"arrived":flight.arrived,"best_distance":flight.best,"final_distance":flight.final_distance,"steps":flight.steps,"hunger_end":flight.hunger_end,"bumps":flight.bumps_count,"stop_reason":flight.stop_reason,"exhausted":flight.exhausted})
}

/// Necessary physical checks precede actual menu qualification; successful flights
/// are the resource-feasible witnesses, never inputs to evolved controllers.
pub(crate) fn geometry_summary(spec: &CourseSpec) -> Value {
    let world = World::new(spec.clone());
    let distance = world.distance(spec.start);
    json!({"connected":distance!=u16::MAX,"shortest":if distance==u16::MAX{Value::Null}else{json!(distance)}})
}
