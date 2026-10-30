import { createRequire } from 'node:module';
import { mkdtempSync, readFileSync, writeFileSync, openSync, closeSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { spawn, execFileSync } from 'node:child_process';
import net from 'node:net';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../../../', import.meta.url));
const binary = process.env.DB2_ACCEPTANCE_BINARY || root + '.local/releases/revision5/bin/ec-games';
const appRoot = process.env.DB2_ACCEPTANCE_ROOT || root + '.local/releases/revision5';
const photo = process.env.DB2_ACCEPTANCE_PHOTO;
if (!photo) throw new Error('Set DB2_ACCEPTANCE_PHOTO to the local development HEIC; no photographs are bundled.');
const expectedFingerprint = process.env.DB2_ACCEPTANCE_FINGERPRINT;
if (!expectedFingerprint) throw new Error('Set the independently checked frozen source fingerprint.');
const require = createRequire(root + 'web/package.json');
const { chromium, expect } = require('@playwright/test');
const offlineProfile = fileURLToPath(new URL('../revision2-evidence/ec-games-offline.sb', import.meta.url));
const work = mkdtempSync(tmpdir() + '/ec-games-revision5-acceptance-');
const listener = net.createServer();
await new Promise(resolve => listener.listen(0, '127.0.0.1', resolve));
const port = listener.address().port;
await new Promise(resolve => listener.close(resolve));
const base = `http://127.0.0.1:${port}`;
const log = openSync(work + '/server.log', 'w');
const server = spawn('/usr/bin/sandbox-exec', ['-f', offlineProfile, binary, '--bind', `127.0.0.1:${port}`], { cwd: appRoot, env: { ...process.env, EC_GAMES_MODEL: appRoot + '/models/omr_model.onnx', EC_GAMES_MODEL_SHA256: readFileSync(appRoot + '/model.sha256', 'utf8').trim(), ORT_DYLIB_PATH: appRoot + '/models/libonnxruntime.dylib' }, stdio: ['ignore', log, log] });
let browser;
const pause = ms => new Promise(resolve => setTimeout(resolve, ms));
async function call(path, data) {
    const response = await fetch(base + path, data === undefined ? {} : { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
    const value = await response.json();
    if (!response.ok) throw new Error(`${path}: ${response.status} ${JSON.stringify(value)}`);
    return value;
}
async function completed(id) {
    for (let attempt = 0; attempt < 1000; attempt++) {
        const run = await call('/api/runs/' + id);
        if (run.status === 'complete') return run;
        if (run.status === 'failed') throw new Error(JSON.stringify(run));
        await pause(20);
    }
    throw new Error('Calculation timeout');
}
try {
    let ready = false;
    for (let attempt = 0; attempt < 100; attempt++) {
        if (server.exitCode !== null) throw new Error('Owned rehearsal server stopped');
        try { await call('/api/health'); ready = true; break; } catch { await pause(25); }
    }
    if (!ready) throw new Error('Owned rehearsal server did not become ready');
    browser = await chromium.launch({ headless: true, executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' });
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const external = [], errors = [];
    await context.route('**/*', async route => {
        const url = new URL(route.request().url());
        if (['http:', 'https:'].includes(url.protocol) && url.origin !== base) { external.push(url.href); await route.abort(); }
        else await route.continue();
    });
    context.on('page', page => page.on('pageerror', error => errors.push(error.message)));
    await call('/api/display', { view: 'teams', game: 'bats', focus_team: null });
    const initial = await call('/api/state');
    expect(initial.settings.courses).toHaveLength(6);
    expect(new Set(initial.settings.courses.map(course => course.id)).size).toBe(6);
    expect(new Set(initial.settings.courses.map(course => course.family)).size).toBe(3);
    expect(initial.settings.courses.every(course => course.qualification.status === 'qualified')).toBe(true);
    const teacher = await context.newPage(); await teacher.goto(base);
    const wall = await context.newPage(); await wall.goto(base + '/wall');
    await expect(wall.getByTestId('wall-pane')).toHaveCount(6);
    const phone = await context.newPage(); await phone.setViewportSize({ width: 390, height: 844 }); await phone.goto(base + '/capture');
    const certificates = await call('/api/bats/benchmarks');
    expect(certificates.ready).toBe(true);
    expect(certificates.engine_fingerprint).toBe(expectedFingerprint);
    const recipes = certificates.teams.map(entry => {
        expect(entry.certified).toBe(true);
        expect(entry.profile_matches_current).toBe(true);
        expect(entry.passing_recipes.length).toBeGreaterThanOrEqual(3);
        expect(entry.default_recipe).not.toBeNull();
        return entry.default_recipe;
    });
    expect(recipes).toHaveLength(6);
    const previews = await Promise.all(recipes.map((recipe, i) => call('/api/preview', { input: `${i + 1} E ${recipe.mutation} ${recipe.selection} ${recipe.echo} ${recipe.pace}` })));
    const started = performance.now();
    const scanResponse = phone.waitForResponse(response => response.url() === base + '/api/scans' && response.request().method() === 'POST');
    const measurements = previews.map(async ({ draft }, i) => {
        const teamStart = performance.now();
        const accepted = await call('/api/run', { draft_id: draft.id, submission: { ...draft, team: i + 1, ...recipes[i] } });
        const run = await completed(accepted.run_id);
        return { run, wall_ms: Math.round(performance.now() - teamStart) };
    });
    await phone.locator('#photo-file').setInputFiles(photo);
    const scan = await (await scanResponse).json();
    await expect(phone.locator('.capture-status.success')).toBeVisible();
    const incoming = teacher.getByTestId('runner').nth(0);
    await expect(incoming.locator('.draft-team')).toBeVisible();
    const photoToPreview = Math.round(performance.now() - started);
    const runs = await Promise.all(measurements);
    runs.forEach(({ run }, i) => {
        expect(run.result.course.id).toBe(initial.settings.courses[i].id);
        expect(run.result.recipe).toEqual(recipes[i]);
        expect(run.result.seeds).toEqual(initial.settings.seeds);
        expect(run.result.budgets.population).toBe(80);
        expect(run.result.engine_fingerprint).toBe(expectedFingerprint);
    });
    const after = await call('/api/state');
    runs.forEach(({ run, wall_ms }, i) => {
        expect(run.result.median_arrivals).toBeGreaterThanOrEqual(30);
        expect(wall_ms).toBeLessThanOrEqual(10_000);
        expect(after.teams[i].run.id).toBe(run.id);
        const record = certificates.teams[i].passing_recipes.find(entry => ['mutation', 'selection', 'echo', 'pace'].every(key => entry.recipe[key] === recipes[i][key]));
        expect(record).toBeTruthy();
        expect(run.result.median_arrivals).toBe(record.median_arrivals);
        expect(run.result.repeats.map(repeat => repeat.arrivals)).toEqual(record.repeats.map(repeat => repeat.arrivals));
    });
    const expectedCells = [[2,2],[5,2],[1,3],[1,4],[5,4],[1,5],[2,5],[3,5],[4,5]];
    expect(after.teams[0].draft.team).toBe(1);
    expect(after.teams[0].draft.cells.slice().sort()).toEqual(expectedCells.sort());
    expect(after.teams[0].draft.unresolved_fields || []).toEqual([]);
    expect(after.teams[0].draft.warnings).toEqual([]);
    await expect(incoming.getByRole('button', { name: 'Старт', exact: true })).toBeEnabled();
    expect(scan.scan.model_available).toBe(true);
    const first = runs[0].run.result;
    const replayStart = performance.now();
    const replay = await call(`/api/runs/${runs[0].run.id}/replay?repeat=${first.median_repeat_index}&generation=${first.budgets.generations}`);
    const replayMs = performance.now() - replayStart;
    expect(replay.individuals).toHaveLength(80);
    expect(replay.individuals.every(individual => individual.points.length === individual.hunger.length)).toBe(true);
    for (const { run } of runs) {
        await call('/api/runs/' + run.id + '/control', { action: 'reset' });
        await call('/api/runs/' + run.id + '/control', { action: 'pause' });
    }
    for (const { run } of runs) await call('/api/runs/' + run.id + '/control', { action: 'resume' });
    await pause(300);
    await wall.screenshot({ path: root + 'docs/images/user-guide-active-castles.png' });
    await teacher.screenshot({ path: root + 'docs/images/user-guide-teacher.png' });
    await phone.screenshot({ path: root + 'docs/images/user-guide-phone.png' });
    const intervals = await wall.evaluate(() => new Promise(resolve => {
        const values = []; let last = 0;
        function frame(now) { if (last) values.push(now - last); last = now; if (values.length < 90) requestAnimationFrame(frame); else resolve(values.sort((a, b) => a - b)); }
        requestAnimationFrame(frame);
    }));
    for (const { run } of runs) await call('/api/runs/' + run.id + '/control', { action: 'finish' });
    await pause(700);
    await wall.screenshot({ path: root + 'docs/images/user-guide-overview.png' });
    const areas = await wall.getByTestId('wall-pane').locator('canvas').evaluateAll(canvases => canvases.map(canvas => ({ width: canvas.clientWidth, height: canvas.clientHeight })));
    await call('/api/display', { focus_team: 3 }); await pause(500);
    await wall.screenshot({ path: root + 'docs/images/user-guide-castle.png' });
    await call('/api/display', { view: 'demo', demo: { kind: 'life', preset: 'P9', stage: 1, motion: false, loop: false, playing: false } }); await pause(800);
    await wall.screenshot({ path: root + 'docs/images/user-guide-life-demo.png' });
    await teacher.screenshot({ path: root + 'docs/images/user-guide-classic-controls.png' });
    await call('/api/display', { view: 'demo', demo: { kind: 'bats', stage: 2, motion: false, loop: false, playing: false } }); await pause(1300);
    await wall.screenshot({ path: root + 'docs/images/user-guide-bats-demo.png' });
    const resident = Number(execFileSync('ps', ['-o', 'rss=', '-p', String(server.pid)], { encoding: 'utf8' }).trim()) / 1024;
    expect(external).toEqual([]); expect(errors).toEqual([]);
    const report = {
        recipes, courses: initial.settings.courses.map(course => ({ id: course.id, family: course.family, seed: course.seed, qualification: course.qualification })),
        results: runs.map(({ run, wall_ms }) => ({ id: run.id, median: run.result.median_arrivals, target: run.result.target_arrivals, calculation_ms: run.result.elapsed_ms, start_to_complete_ms: wall_ms, controller: run.result.controller, budgets: run.result.budgets })),
        local_heic_upload_to_editable_preview_ms: photoToPreview, scan: scan.scan, replay_ms: replayMs,
        six_canvas_areas: areas, resident_mb: Math.round(resident), animation_callback_median_ms: intervals[Math.floor(intervals.length * .5)], animation_callback_p95_ms: intervals[Math.floor(intervals.length * .95)],
        external_app_requests: external.length, browser_errors: errors.length, development_heic_exact: true, uploaded_preview_never_started: true, ideal_three_second_target_met: runs.every(entry => entry.wall_ms <= 3000), expected_engine_fingerprint: expectedFingerprint,
    };
    writeFileSync('/private/tmp/ec-games-revision5-release-report.json', JSON.stringify(report, null, 2));
    console.log(JSON.stringify({ ...report, local_diagnostics: work }, null, 2));
} finally {
    if (browser) await browser.close();
    if (server.exitCode === null) { server.kill('SIGTERM'); await new Promise(resolve => server.once('exit', resolve)); }
    closeSync(log);
}
