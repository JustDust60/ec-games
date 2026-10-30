# Current revision-3 HTTP interface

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

Bats result is `{kind:"bats",repeats,median_arrivals,median_repeat_index,progress,course,target_arrivals,reached_target,engine_version,elapsed_ms}`. `target_arrivals` and `reached_target` use the run's target, never the current teacher setting; the raw score stays the median out of80. The engine version is `db2-maze-v3`. `GET /api/runs/{id}/replay?repeat=0&generation=60` returns80 true trajectories and reproduction metadata, using the run's snapshotted course/seeds even after shared settings change. Replay cache keys must include run ID. Remove old run caches when a slot is replaced.

## Shared bats setup

Settings contain `{seeds:[u64,u64,u64],course,maze_seed,hunger:"off"|"normal",target:1..80}`. `POST /api/settings/shuffle` makes a new shared set of starts for future team runs and returns `{settings}`. `POST /api/settings/maze` cycles the six calibrated branching castles and returns `{settings}`. Neither changes existing runs or clears results.

`POST /api/settings/bats` accepts a partial `{hunger:"off"|"normal",target:1..80}` and returns `{settings}`. Omitted values remain unchanged. Invalid values/unknown keys return400 without partially changing settings. Initial setup is normal hunger and target30; [calibration](../validation/revision3-runtime.md) supports that flock goal. Printed M/O choices stay unchanged.

Course snapshots contain `{width:100,height:80,start:[10,40],target:[88,40],target_radius:5,walls,runes,food,hunger,target_arrivals}`:

- `walls` and `runes`: `[x,y,width,height][]`, with inclusive rectangle boundaries. Walls stop flights; runes charge extra hunger.
- `food`: `{position:[x,y],radius:number}[]`. Each bat can collect each item once, independently of other bats.
- `hunger`: `{enabled,initial:20,limit:120,move_cost:1,rune_cost:3,food_relief:15}`. Hunger increases; food reduces it, clamped at zero. A rune move costs3 total.
- `target_arrivals`: snapshotted goal1..80.

Replay individuals contain `{points,arrived,crashed,rank,hunger,pickups,exhausted,stop_reason}`. `hunger:number[]` aligns one-for-one with `points`; `pickups:{tick,item}[]` indexes movement points and the snapshotted food array. `stop_reason` is `"arrived"|"wall"|"hunger"|"plan_end"`. Insufficient hunger budget can stop a bat below120 when the next legal movement costs3; `exhausted` indicates this stop, not a collision.

Check collision first, then ability to pay; pay before movement, move, collect food, record point/hunger, then check exit. Arrival at the hunger limit counts. A non-arriving bat at the limit stops. A failed payment adds no movement point and cannot collect food. Hunger-off traces contain zero/no pickups; inactive rune/food geometry remains snapshotted but should be hidden.

Selection uses a static reverse Dijkstra cost field: movement counts when hunger is off, hunger costs when on. Non-arrival `best_distance` is the best remaining static cost reached by a prefix that still has enough hunger budget for that cost. This conservative guidance ignores future one-time food, which can make other routes feasible; it does not steer a bat or supply genomes. Every initial plan and all replay movement remain actual genetic simulation.

## Presets and demos

`GET /api/presets` returns all13 `{id,name,cells,advanced,demo_steps}` entries. P1–P8 retain the original seeds, P9Pulsar, P10pentadecathlon, P11Acorn, P12Diehard, P13Gosper glider gun. Use the Russian picker label “Паттерны”. Larger seeds are valid only in endless/free mode or unscored demos.

`GET /api/demos/life/{preset}` returns the unscored Life result with sufficient frames for that example's `demo_steps` (at least40; up to160 for long examples). The original goals are meaningful only over40 steps; demos may have a longer motion horizon.

`POST /api/demos/bats` returns `{run_id,status}` for a genuine separate-seed teaching example on the fixed original single-wall course (`walls:[[44,0,8,54]]`), hunger disabled and target1. Team maze, shuffle, hunger and target changes never invalidate or replace its cache. Demo seeds are `[42424242,42424243,42424244]`; its unchanged M2/O3 simulation really succeeds. Demo runs stay outside team slots.

Shared `display.demo` fields remain compatible. The teaching interface exposes one motion-loop control; manual navigation stops it. Shared timestamps synchronize teacher and projector motion, including late loading. Timers must cancel on mode changes; loop the selected scene rather than advancing the whole lesson.
