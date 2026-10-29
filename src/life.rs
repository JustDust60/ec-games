use serde_json::{json, Value};
use std::{
    collections::{BTreeMap, BTreeSet},
    time::Instant,
};

pub(crate) fn calculate(seed: &[[i32; 2]]) -> Value {
    let started = Instant::now();
    let initial = seed.iter().copied().collect::<BTreeSet<_>>();
    let mut cells = initial.clone();
    let mut frames = Vec::with_capacity(41);
    let mut seen = BTreeMap::<Vec<[i32; 2]>, usize>::new();
    let mut pulse = None;
    let mut peak = 0;
    let mut first_peak = 0;
    for generation in 0..=40 {
        let sorted = cells.iter().copied().collect::<Vec<_>>();
        if cells.len() > peak {
            peak = cells.len();
            first_peak = generation;
        }
        if !cells.is_empty() {
            if let Some(previous) = seen.get(&sorted) {
                let period = generation - previous;
                if period > 1 {
                    pulse = Some(pulse.map_or(period, |p: usize| p.min(period)));
                }
            }
            // Keep the latest occurrence so a stable state remains period one.
            seen.insert(sorted.clone(), generation);
        }
        frames.push(json!({"generation":generation,"cells":sorted}));
        if generation < 40 {
            let mut counts = BTreeMap::<[i32; 2], u8>::new();
            for &[x, y] in &cells {
                for dx in -1..=1 {
                    for dy in -1..=1 {
                        if dx != 0 || dy != 0 {
                            *counts.entry([x + dx, y + dy]).or_default() += 1;
                        }
                    }
                }
            }
            cells = counts
                .into_iter()
                .filter_map(|(cell, count)| {
                    (count == 3 || (count == 2 && cells.contains(&cell))).then_some(cell)
                })
                .collect();
        }
    }
    let travel = if !initial.is_empty() && initial.len() == cells.len() {
        let a = initial.first().unwrap();
        let b = cells.first().unwrap();
        let dx = b[0] - a[0];
        let dy = b[1] - a[1];
        if (dx != 0 || dy != 0)
            && initial
                .iter()
                .all(|[x, y]| cells.contains(&[x + dx, y + dy]))
        {
            json!({"dx":dx,"dy":dy,"score":dx.abs().max(dy.abs())})
        } else {
            Value::Null
        }
    } else {
        Value::Null
    };
    json!({"kind":"life","peak_population":peak,"first_peak_generation":first_peak,"pulse_period":pulse,"travel":travel,"frames":frames,"elapsed_ms":started.elapsed().as_secs_f64()*1000.0})
}

/// One simultaneous B3/S23 step on the unbounded sparse lattice.
pub(crate) fn step(cells: &BTreeSet<[i32; 2]>) -> BTreeSet<[i32; 2]> {
    let mut counts = BTreeMap::<[i32; 2], u8>::new();
    for &[x, y] in cells {
        for dx in -1..=1 {
            for dy in -1..=1 {
                if dx != 0 || dy != 0 {
                    *counts.entry([x + dx, y + dy]).or_default() += 1;
                }
            }
        }
    }
    counts
        .into_iter()
        .filter_map(|(cell, count)| {
            (count == 3 || (count == 2 && cells.contains(&cell))).then_some(cell)
        })
        .collect()
}

/// Demos may run longer without changing the 40-step goal calculations.
pub(crate) fn demo(seed: &[[i32; 2]], horizon: usize) -> Value {
    let mut result = calculate(seed);
    if horizon > 40 {
        let mut cells = result["frames"][40]["cells"]
            .as_array()
            .unwrap()
            .iter()
            .map(|v| [v[0].as_i64().unwrap() as i32, v[1].as_i64().unwrap() as i32])
            .collect::<BTreeSet<_>>();
        let frames = result["frames"].as_array_mut().unwrap();
        for generation in 41..=horizon {
            cells = step(&cells);
            frames.push(json!({"generation":generation,"cells":cells}));
        }
    }
    result
}
