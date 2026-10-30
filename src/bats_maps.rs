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
    mut progress: impl FnMut(usize) -> bool,
) -> Option<Audit> {
    course.hunger.enabled = true;
    course.target_arrivals = 30;
    let geometry = engine::geometry_summary(&course);
    if geometry["connected"] != true
        || geometry["shortest"].as_u64().unwrap_or(u64::MAX) > engine::HORIZON as u64 * 3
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
    for (index, recipe) in recipes().into_iter().enumerate() {
        let mut medians = [0u64; 3];
        let mut repeats = vec![];
        for (start, seeds) in DEVELOPMENT_STARTS.iter().enumerate() {
            if !progress(index * 3 + start) {
                return None;
            }
            let result = engine::calculate(recipe, *seeds, &course, kind).result;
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
    }
    if !progress(243) {
        return None;
    }
    let accepted = stable >= 12 && passing.iter().all(|&n| n >= 8) && weak >= 6;
    let reason = if accepted {
        "Карта проверена."
    } else {
        "Недостаточно разных удачных настроек."
    }
    .to_string();
    course.qualification = json!({"status":if accepted{"qualified"}else{"experimental"},"target":30,"hunger":"normal","passing_recipes":stable,"minimum_passing":passing.iter().min(),"passing_per_start":passing,"weak_recipes":weak,"starts_tested":3,"starts":DEVELOPMENT_STARTS,"version":engine::VERSION,"fingerprint":engine::fingerprint(),"controller":kind,"physical_shortest":geometry["shortest"],"dead_ends":course.qualification["dead_ends"],"room_edges":course.qualification["room_edges"],"room_route":course.qualification["room_route"]});
    let evidence =
        json!({"development_starts":DEVELOPMENT_STARTS,"geometry":geometry,"recipes":entries});
    Some(Audit {
        map: QualifiedMap { course, evidence },
        accepted,
        reason,
    })
}

pub(crate) fn bundled() -> Vec<CourseSpec> {
    let Ok(pool) = serde_json::from_str::<Pool>(include_str!("../assets/bats/qualified-pool.json"))
    else {
        return vec![];
    };
    if pool.fingerprint != engine::fingerprint() {
        return vec![];
    }
    pool.maps
        .into_iter()
        .filter_map(|item| {
            let q = &item.course.qualification;
            let records = item.evidence["recipes"].as_array()?;
            let mut counts = [0usize; 3];
            let mut stable = 0;
            let mut weak = 0;
            for record in records {
                let medians = record["medians"].as_array()?;
                if medians.len() != 3 {
                    return None;
                }
                let mut wins = 0;
                for (i, n) in medians.iter().enumerate() {
                    if n.as_u64()? >= 30 {
                        counts[i] += 1;
                        wins += 1;
                    }
                }
                stable += usize::from(wins >= 2);
                weak += usize::from(wins < 3);
            }
            if records.len() != 81
                || stable < 12
                || counts.iter().any(|&n| n < 8)
                || weak < 6
                || q["status"] != "qualified"
                || q["fingerprint"] != engine::fingerprint()
                || q["hunger"] != "normal"
                || q["controller"] != json!(engine::SELECTED)
                || item.course.food.len() > 16
            {
                return None;
            }
            Some(item.course)
        })
        .collect()
}
