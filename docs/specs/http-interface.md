# Current revision-2 HTTP interface

All JSON errors contain `{error:{code,message}}` with simple Russian messages. Runtime state is transient. No API requires or emits group/session or attempt data. Existing printed attempt boxes are ignored.

## Submission and draft

Submission: `{team:1..6,game:"life"|"bats",life_mode:"finite"|"endless",cells:[[x,y]],mutation:null|1..3,selection:null|1..3}`. `life_mode` defaults to `finite`. Finite Life requires 1–12 unique cells inside `[0,7]²`; endless seeds may have up to 20,000 cells and coordinates ±1,000,000. Evolution is not bounded to the paper. A draft adds `id`, `source`, `warnings`, and permits null team/choices until teacher correction.

- `POST /api/preview` accepts `{input:"3 L P6"}`, `{input:"3 L C4 D5 E3 E4 E5"}`, `{input:"3 E 2 1"}`, or `{submission}`; returns `{draft}` without starting.
- `POST /api/scans` multipart `image`, optional `template` and `rotation`; returns `{draft,scan}`. No auto-start.
- `POST /api/drafts/assign` accepts `{draft_id,team}`; returns `{draft}`. Reject occupied targets or consumed drafts.
- `POST /api/run` accepts `{draft_id,submission}`; returns HTTP202 `{run_id,status:"running"}`. Fresh deliberate preview/Start cycles are unlimited. Reusing a consumed draft conflicts.

## State and display

`GET /api/state` returns `{boot_id,revision,server_time_ms,teams,unassigned,display,settings}`. Six slots contain `{team,draft,run}`. Run summaries include `id,game,status,error,playback,generation`; full simulation frames are omitted. IDs are unique across boots. Poll without overlap, honor changed boot IDs, and preserve local edits. Limit pending unassigned sheets to 12; current runs/drafts replace previous data for that slot.

`POST /api/display` partially updates `{view:"teams"|"demo",game:"life"|"bats",focus_team:null|1..6,demo:{kind:"life"|"bats",preset:"P1".."P13",stage:0..10000,motion:boolean,loop:boolean,playing:boolean}}`; returns `{display}`. Omitted fields remain unchanged. Each demo update sets `updated_at_ms` for shared autoplay clocks. Changing pattern should include stage0 and motion/playing false. Default display is all teams/Life. Browser routes: `/` or `/teacher` for controls, `/wall` for projection, `/team/1`..`/team/6`, `/demo`, `/capture` (trailing slashes accepted). Unknown assets/API paths remain404.

## Runs and shared playback

`GET /api/runs/{id}` returns `{id,submission,status,result,error,demo,playback}`. Status is `running` while finite calculation is in progress, `complete` after calculation; visual completion is separately represented by playback. Endless status stays running until stopped.

Playback is `{paused,position_ms,updated_at_ms,speed,finished,duration_ms}`. Calculate visual position as `position_ms + (server_now-updated_at_ms)*speed` unless paused/finished. Clamp finite position to duration; reaching duration means visual completion even before a poll. The server starts this clock when finite calculation finishes. Finite Life duration is7200ms; bats6000ms. Align client time using `server_time_ms`. Show large goal results at visual completion or explicit finish.

`POST /api/runs/{id}/control` accepts `{action:"pause"|"resume"|"reset"|"stop"|"finish"|"speed",speed?:0.25..8}` and returns `{run}`. Reset restarts the same seed/replay. Stop freezes endless simulation and finish jumps finite playback to results. Pause/resume is shared across all browser windows. Endless runs advance in Rust at20 steps/second times speed, retaining at most8 recent frames, plus the initial seed/current world. A resource limit pauses visibly without deleting cells.

Finite Life result remains `{kind:"life",peak_population,first_peak_generation,pulse_period,travel,frames,elapsed_ms}` with generations0–40. Endless result adds `mode:"endless",population,generation` and `frames` contains only the latest bounded window; free observations are not 40-step scored goals. Full run retrieval updates continuously with the current frames.

Bats result remains `{kind:"bats",repeats,median_arrivals,median_repeat_index,progress,course,elapsed_ms}`. `GET /api/runs/{id}/replay?repeat=0&generation=60` returns80 true trajectories and reproduction metadata, using the run's snapshotted course/seeds even after shared settings change. Replay cache keys must include run ID. Remove old run caches when a slot is replaced.

## Shared bats setup

Settings contain `{seeds:[u64,u64,u64],course:{width,height,start,target,target_radius,walls},maze_seed}`. `POST /api/settings/shuffle` makes a new shared set of starts for future team runs and returns `{settings}`. `POST /api/settings/maze` changes the shared constrained calibrated maze for future runs and returns `{settings}`. Neither changes existing runs or clears results. The maze endpoint is enabled only after calibration succeeds.

## Presets and demos

`GET /api/presets` returns all13 `{id,name,cells,advanced,demo_steps}` entries. P1–P8 retain the original seeds, P9Pulsar, P10pentadecathlon, P11Acorn, P12Diehard, P13Gosper glider gun. Use the Russian picker label “Паттерны”. Larger seeds are valid only in endless/free mode or unscored demos.

`GET /api/demos/life/{preset}` returns the unscored Life result with sufficient frames for that example's `demo_steps` (at least40; up to160 for long examples). The original goals are meaningful only over40 steps; demos may have a longer motion horizon. `POST /api/demos/bats` returns `{run_id,status}` for one genuine successful separate-seed example on the shared current maze. Changing shared maze discards the old demo cache; actual team runs remain immutable. Shared display.demo controls select annotated stage or fast repeating motion; timers are based on its timestamp and must cancel on mode changes.
