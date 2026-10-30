use serde::{Deserialize, Serialize};

#[derive(Clone, Copy, Debug, Deserialize, Serialize, PartialEq, Eq)]
#[serde(rename_all = "snake_case")]
pub enum Game {
    Life,
    Bats,
}

#[derive(Clone, Debug, Deserialize, Serialize)]
pub struct Warning {
    pub code: String,
    pub message: String,
    #[serde(default)]
    pub field: Option<String>,
}

#[derive(Clone, Debug, Deserialize, Serialize)]
pub struct Submission {
    pub team: u8,
    pub game: Game,
    #[serde(default)]
    pub life_mode: LifeMode,
    #[serde(default)]
    pub cells: Vec<[i32; 2]>,
    #[serde(default)]
    pub mutation: Option<u8>,
    #[serde(default)]
    pub selection: Option<u8>,
    #[serde(default)]
    pub echo: Option<u8>,
    #[serde(default)]
    pub pace: Option<u8>,
}

#[derive(Clone, Debug, Deserialize, Serialize)]
pub struct Draft {
    pub id: String,
    pub team: Option<u8>,
    pub game: Game,
    #[serde(default)]
    pub life_mode: LifeMode,
    #[serde(default)]
    pub cells: Vec<[i32; 2]>,
    #[serde(default)]
    pub mutation: Option<u8>,
    #[serde(default)]
    pub selection: Option<u8>,
    #[serde(default)]
    pub echo: Option<u8>,
    #[serde(default)]
    pub pace: Option<u8>,
    #[serde(default)]
    pub warnings: Vec<Warning>,
    /// Fields explicitly awaiting teacher review; Start must acknowledge each.
    #[serde(default)]
    pub unresolved_fields: Vec<String>,
    pub source: String,
}

#[derive(Clone, Copy, Debug, Default, Deserialize, Serialize, PartialEq, Eq)]
#[serde(rename_all = "snake_case")]
pub enum LifeMode {
    #[default]
    Finite,
    Endless,
}
