//! Qualification is a measured menu audit, separate from flight decisions.
use crate::bats_v4::{self as engine, ControllerKind, CourseSpec, Recipe};
use serde::{Deserialize, Serialize};
use serde_json::{json, Value};

pub(crate) const DEVELOPMENT_STARTS: [[u64; 3]; 3] = [
    [314159, 271828, 161803],
    [4248371487, 2506840368, 4051070756],
    [386300352, 1287833218, 598781722],
];
pub(crate) const MAX_POOL: usize = 48;
#[derive(Serialize, Deserialize)]
pub(crate) struct QualifiedMap {
    pub course: CourseSpec,
    pub evidence: Value,
}
#[derive(Serialize, Deserialize)]
struct Pool {
    fingerprint: String,
    initial_ids: Vec<String>,
    maps: Vec<QualifiedMap>,
}
pub(crate) struct Audit {
    pub map: QualifiedMap,
    pub accepted: bool,
    pub reason: String,
}
pub(crate) fn recipes() -> Vec<Recipe> {
    let mut out = vec![];
    for mutation in 1..=3 {
        for selection in 1..=3 {
            for echo in 1..=3 {
                for pace in 1..=3 {
                    out.push(Recipe {
                        mutation,
                        selection,
                        echo,
                        pace,
                    });
                }
            }
        }
    }
    out
}

pub(crate) fn qualify(
    mut course: CourseSpec,
    kind: ControllerKind,
    complete_menu: bool,
    mut progress: impl FnMut(usize) -> bool,
) -> Option<Audit> {
    course.hunger.enabled = true;
    course.target_arrivals = 30;
    let geometry = engine::geometry_summary(&course);
    if geometry["connected"] != true
        || geometry["shortest"].as_u64().unwrap_or(u64::MAX) > engine::HORIZON as u64
        || course.qualification["dead_ends"].as_u64().unwrap_or(0) < 3
    {
        return Some(Audit {
            map: QualifiedMap {
                course,
                evidence: json!({"geometry":geometry,"recipes":[]}),
            },
            accepted: false,
            reason: "Нет подходящих проходов и тупиков.".into(),
        });
    }
    let mut entries = vec![];
    let mut passing = [0usize; 3];
    let mut stable = 0usize;
    let mut weak = 0usize;
    let mut slow_feasible = false;
    for (index, recipe) in recipes().into_iter().enumerate() {
        let mut medians = [0u64; 3];
        let mut repeats = vec![];
        for (start, seeds) in DEVELOPMENT_STARTS.iter().enumerate() {
            if !progress(index * 3 + start) {
                return None;
            }
            let result = engine::calculate(recipe, *seeds, &course, kind).result;
            if recipe.pace == 1
                && result["repeats"]
                    .as_array()
                    .unwrap()
                    .iter()
                    .any(|r| r["arrivals"].as_u64().unwrap() > 0)
            {
                slow_feasible = true;
            }
            medians[start] = result["median_arrivals"].as_u64().unwrap();
            if medians[start] >= 30 {
                passing[start] += 1;
            }
            repeats.push(
                result["repeats"]
                    .as_array()
                    .unwrap()
                    .iter()
                    .map(|r| r["arrivals"].clone())
                    .collect::<Vec<_>>(),
            );
        }
        let successes = medians.iter().filter(|&&n| n >= 30).count();
        stable += usize::from(successes >= 2);
        weak += usize::from(successes < 3);
        entries.push(json!({"recipe":recipe,"medians":medians,"repeats":repeats}));
        if !complete_menu && slow_feasible && passing.iter().all(|&n| n >= 3) {
            break;
        }
    }
    if !progress(entries.len() * 3) {
        return None;
    }
    let accepted = slow_feasible && passing.iter().all(|&n| n >= 3);
    let reason = if accepted {
        "Карта проверена."
    } else if !slow_feasible {
        "Не найден путь для медленной мыши."
    } else {
        "Недостаточно разных удачных настроек."
    }
    .to_string();
    course.qualification = json!({"generator_profile":course.qualification["generator_profile"],"status":if accepted{"qualified"}else{"experimental"},"target":30,"hunger":"normal","required_passing":3,"slow_feasible":slow_feasible,"audited_recipes":entries.len(),"budgets":engine::SearchConfig::default().budgets(),"passing_recipes":passing.iter().min(),"stable_recipes":stable,"minimum_passing":passing.iter().min(),"passing_per_start":passing,"weak_recipes":weak,"starts_tested":3,"starts":DEVELOPMENT_STARTS,"version":engine::VERSION,"fingerprint":engine::fingerprint(),"controller":kind,"physical_shortest":geometry["shortest"],"dead_ends":course.qualification["dead_ends"],"room_edges":course.qualification["room_edges"],"room_route":course.qualification["room_route"]});
    let evidence =
        json!({"development_starts":DEVELOPMENT_STARTS,"geometry":geometry,"recipes":entries});
    Some(Audit {
        map: QualifiedMap { course, evidence },
        accepted,
        reason,
    })
}

pub(crate) fn certified(course: &CourseSpec) -> bool {
    let q = &course.qualification;
    q["status"] == "qualified"
        && q["fingerprint"] == engine::fingerprint()
        && q["version"] == engine::VERSION
        && q["target"] == 30
        && q["hunger"] == "normal"
        && q["controller"] == json!(engine::SELECTED)
        && q["generator_profile"] == json!(engine::SELECTED_GENERATOR)
        && q["starts"] == json!(DEVELOPMENT_STARTS)
        && q["budgets"] == engine::SearchConfig::default().budgets()
        && q["required_passing"] == 3
        && q["slow_feasible"] == true
        && q["dead_ends"].as_u64().is_some_and(|n| n >= 3)
        && q["physical_shortest"]
            .as_u64()
            .is_some_and(|n| n <= engine::HORIZON as u64)
        && q["passing_per_start"]
            .as_array()
            .is_some_and(|n| n.len() == 3 && n.iter().all(|v| v.as_u64().is_some_and(|v| v >= 3)))
}

pub(crate) fn bundled() -> Vec<QualifiedMap> {
    let Ok(pool) = serde_json::from_str::<Pool>(include_str!("../assets/bats/qualified-pool.json"))
    else {
        return vec![];
    };
    let initial_unique = pool
        .initial_ids
        .iter()
        .collect::<std::collections::BTreeSet<_>>();
    if pool.fingerprint != engine::fingerprint()
        || pool.maps.len() > MAX_POOL
        || pool.initial_ids.len() != 6
        || initial_unique.len() != 6
    {
        return vec![];
    }
    let mut maps = pool
        .maps
        .into_iter()
        .filter_map(|item| {
            if !certified(&item.course)
                || item.evidence["development_starts"] != json!(DEVELOPMENT_STARTS)
            {
                return None;
            }
            let mut expected = engine::generate(item.course.seed, &item.course.family);
            for key in ["dead_ends", "room_edges", "room_route"] {
                if expected.qualification[key] != item.course.qualification[key] {
                    return None;
                }
            }
            let geometry = engine::geometry_summary(&expected);
            if item.evidence["geometry"] != geometry
                || item.course.qualification["physical_shortest"] != geometry["shortest"]
            {
                return None;
            }
            expected.qualification = item.course.qualification.clone();
            if expected != item.course {
                return None;
            }
            let records = item.evidence["recipes"].as_array()?;
            let mut seen = std::collections::BTreeSet::new();
            let mut counts = [0usize; 3];
            let mut stable = 0;
            let mut weak = 0;
            let mut slow_feasible = false;
            for record in records {
                let recipe = serde_json::from_value::<Recipe>(record["recipe"].clone()).ok()?;
                if !recipe.valid()
                    || !seen.insert((recipe.mutation, recipe.selection, recipe.echo, recipe.pace))
                {
                    return None;
                }
                let medians = record["medians"].as_array()?;
                let repeats = record["repeats"].as_array()?;
                if medians.len() != 3 || repeats.len() != 3 {
                    return None;
                }
                let mut wins = 0;
                for (i, n) in medians.iter().enumerate() {
                    let mut values = repeats[i]
                        .as_array()?
                        .iter()
                        .map(Value::as_u64)
                        .collect::<Option<Vec<_>>>()?;
                    if values.len() != 3 || values.iter().any(|&n| n > 80) {
                        return None;
                    }
                    slow_feasible |= recipe.pace == 1 && values.iter().any(|&n| n > 0);
                    values.sort_unstable();
                    if n.as_u64()? != values[1] {
                        return None;
                    }
                    if values[1] >= 30 {
                        counts[i] += 1;
                        wins += 1;
                    }
                }
                stable += usize::from(wins >= 2);
                weak += usize::from(wins < 3);
            }
            let q = &item.course.qualification;
            if records.len() > 81
                || !slow_feasible
                || q["slow_feasible"] != json!(slow_feasible)
                || counts.iter().any(|&n| n < 3)
                || q["passing_recipes"] != json!(counts.iter().min())
                || q["stable_recipes"] != json!(stable)
                || q["audited_recipes"] != json!(records.len())
                || q["passing_per_start"] != json!(counts)
                || q["weak_recipes"] != json!(weak)
            {
                return None;
            }
            Some(item)
        })
        .collect::<Vec<_>>();
    let unique = maps
        .iter()
        .map(|c| &c.course.id)
        .collect::<std::collections::BTreeSet<_>>();
    if unique.len() != maps.len()
        || ["corridors", "branches", "foraging"]
            .iter()
            .any(|family| maps.iter().filter(|c| c.course.family == *family).count() < 2)
    {
        vec![]
    } else {
        for id in &pool.initial_ids {
            let Some(item) = maps.iter().find(|m| m.course.id == *id) else {
                return vec![];
            };
            if item.evidence["recipes"]
                .as_array()
                .is_none_or(|r| r.len() != 81)
                || teacher_summary(&item.evidence, 0)["benchmarks"]
                    .as_array()
                    .is_none_or(|r| r.len() != 3)
            {
                return vec![];
            }
        }
        maps.sort_by_key(|m| {
            pool.initial_ids
                .iter()
                .position(|id| *id == m.course.id)
                .unwrap_or(6)
        });
        maps
    }
}

/// Select only retained actual measurements; this lookup never evolves a controller.
pub(crate) fn teacher_summary(evidence: &Value, start: usize) -> Value {
    let mut passing = evidence["recipes"]
        .as_array()
        .into_iter()
        .flatten()
        .filter_map(|record| {
            let median = record["medians"][start].as_u64()?;
            if median < 30 {
                return None;
            }
            let values = record["repeats"][start].as_array()?;
            let repeats = DEVELOPMENT_STARTS[start]
                .iter()
                .zip(values)
                .map(|(seed, arrivals)| json!({"seed":seed,"arrivals":arrivals}))
                .collect::<Vec<_>>();
            Some(json!({"recipe":record["recipe"],"median_arrivals":median,"repeats":repeats}))
        })
        .collect::<Vec<_>>();
    passing.sort_by_key(|record| std::cmp::Reverse(record["median_arrivals"].as_u64().unwrap()));
    let mut benchmarks = vec![];
    for (band, low, high, center) in [
        ("passing", 30, 44, 37),
        ("middle", 45, 64, 54),
        ("strong", 65, 80, 73),
    ] {
        if let Some(record) = passing
            .iter()
            .filter(|r| (low..=high).contains(&r["median_arrivals"].as_i64().unwrap()))
            .min_by_key(|r| (r["median_arrivals"].as_i64().unwrap() - center).abs())
        {
            let mut entry = record.clone();
            entry["band"] = json!(band);
            benchmarks.push(entry);
        }
    }
    json!({"default_recipe":passing.first().map(|r|r["recipe"].clone()),"available_bands":benchmarks.iter().map(|r|r["band"].clone()).collect::<Vec<_>>(),"benchmarks":benchmarks,"passing_recipes":passing})
}
